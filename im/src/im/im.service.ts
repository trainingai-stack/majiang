import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common'
import { Pool, PoolClient } from 'pg'
import { Subject } from 'rxjs'
import { v4 as uuidv4 } from 'uuid'
import { CreateDirectChannelDto } from './dto/create-direct-channel.dto'
import { CreateRoomDto } from './dto/create-room.dto'
import { BlockUserDto, CreateGreetingRequestDto, RespondGreetingRequestDto, UpdateDirectPrivacyDto } from './dto/greeting.dto'
import { SendMessageDto } from './dto/send-message.dto'
import {
  DirectGreetingRequest,
  DirectPrivacySettings,
  ImChannel,
  ImMessage,
  ImMessageAttachment,
  ImMessageReceipt,
  MessageStatus,
  MessageType,
  RealtimeEvent,
  VoiceCall,
} from './im.types'

type DbExecutor = Pool | PoolClient
type JsonRecord = Record<string, unknown>

interface ChannelRow {
  id: string
  type: 'room' | 'direct'
  title?: string | null
  created_by: string
  participant_ids: unknown
  max_participants?: number | null
  metadata?: unknown
  created_at: string | Date
  updated_at: string | Date
}

interface MessageRow {
  id: string
  channel_id: string
  sender_id: string
  client_message_id?: string | null
  message_type: MessageType
  content: string
  attachments?: unknown
  status: MessageStatus
  receipts: unknown
  revoked_at?: string | Date | null
  revoked_by?: string | null
  created_at: string | Date
  updated_at: string | Date
}

interface GreetingRow {
  id: string
  channel_id: string
  requester_id: string
  target_id: string
  message?: string | null
  status: 'pending' | 'accepted' | 'declined' | 'cancelled'
  created_at: string | Date
  updated_at: string | Date
  responded_at?: string | Date | null
}

interface PrivacyRow {
  user_id: string
  allow_stranger_messages: boolean
  block_non_friend_messages: boolean
  updated_at: string | Date
}

interface VoiceCallRow {
  id: string
  channel_id: string
  created_by: string
  participant_ids: unknown
  status: 'ringing' | 'active' | 'ended'
  started_at: string | Date
  ended_at?: string | Date | null
}

@Injectable()
export class ImService implements OnModuleInit, OnModuleDestroy {
  private readonly pool = new Pool({
    connectionString: process.env.IM_DATABASE_URL || process.env.DATABASE_URL || 'postgresql://majiang_im:majiang_im@localhost:5432/majiang_im',
  })

  readonly realtimeEvents$ = new Subject<RealtimeEvent>()

  async onModuleInit(): Promise<void> {
    await this.initSchema()
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end()
  }

  async createRoom(userId: string, dto: CreateRoomDto): Promise<ImChannel> {
    const participantIds = unique([userId, ...(dto.participantIds || [])])
    if (dto.maxParticipants && participantIds.length > dto.maxParticipants) {
      throw new BadRequestException('Participant count exceeds maxParticipants')
    }

    const channel = await this.createChannel({
      type: 'room',
      createdBy: userId,
      title: dto.title,
      participantIds,
      maxParticipants: dto.maxParticipants,
      metadata: dto.metadata,
    })

    this.emit({
      event: 'channel.created',
      channelId: channel.id,
      data: channel,
    })

    return channel
  }

  async createDirectChannel(userId: string, dto: CreateDirectChannelDto): Promise<ImChannel> {
    if (dto.peerId === userId) {
      throw new BadRequestException('Cannot create direct channel with yourself')
    }
    await this.assertNotBlocked(userId, dto.peerId)

    const key = directKey(userId, dto.peerId)
    const existingChannelId = await this.getDirectChannelId(key)
    if (existingChannelId) {
      const existingChannel = await this.getChannelForUser(userId, existingChannelId)
      if (existingChannel.metadata?.directStatus === 'accepted') {
        return existingChannel
      }
      throw new ForbiddenException('Please wait until the friend request is accepted before messaging')
    }

    throw new ForbiddenException('Please send a friend request before messaging')
  }

  async createGreetingRequest(userId: string, dto: CreateGreetingRequestDto): Promise<DirectGreetingRequest> {
    if (dto.peerId === userId) {
      throw new BadRequestException('Cannot create direct channel with yourself')
    }
    await this.assertNotBlocked(userId, dto.peerId)
    await this.assertCanSendGreeting(dto.peerId)
    await this.assertGreetingAllowed(userId, dto.peerId)

    const key = directKey(userId, dto.peerId)
    const existingChannelId = await this.getDirectChannelId(key)
    if (existingChannelId) {
      const existingChannel = await this.getChannelForUser(userId, existingChannelId)
      const existingRequest = await this.getLatestGreetingByDirectKey(key)
      if (existingRequest && existingRequest.status === 'pending') {
        return existingRequest
      }
      if (existingChannel.metadata?.directStatus === 'accepted') {
        throw new BadRequestException('Direct channel already accepted')
      }
      if (existingRequest && existingRequest.status === 'declined') {
        throw new ForbiddenException('The user declined recently; you cannot send another private message before becoming friends')
      }
    }

    const channel = existingChannelId
      ? await this.updateChannelMetadata(existingChannelId, { directStatus: 'pending' })
      : await this.createChannel({
        type: 'direct',
        createdBy: userId,
        participantIds: [userId, dto.peerId],
        metadata: { directStatus: 'pending' },
      })

    await this.setDirectChannel(key, channel.id)

    const request: DirectGreetingRequest = {
      id: uuidv4(),
      channelId: channel.id,
      requesterId: userId,
      targetId: dto.peerId,
      message: dto.message,
      status: 'pending',
      createdAt: now(),
      updatedAt: now(),
    }
    await this.pool.query(
      `insert into im_greeting_requests (
        id, direct_key, channel_id, requester_id, target_id, message, status, created_at, updated_at
      ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [request.id, key, request.channelId, request.requesterId, request.targetId, request.message || null, request.status, request.createdAt, request.updatedAt],
    )

    this.emit({
      event: 'direct.greeting.requested',
      channelId: channel.id,
      targetUserId: dto.peerId,
      data: request,
    })

    this.emit({
      event: 'direct.greeting.requested',
      channelId: channel.id,
      targetUserId: userId,
      data: request,
    })

    return request
  }

  async respondGreetingRequest(userId: string, requestId: string, dto: RespondGreetingRequestDto): Promise<DirectGreetingRequest> {
    const request = await this.getGreetingRequest(requestId)
    if (!request) {
      throw new NotFoundException('Greeting request not found')
    }
    if (request.targetId !== userId) {
      throw new ForbiddenException('Only target user can respond to greeting request')
    }
    if (request.status !== 'pending') {
      return request
    }
    await this.assertNotBlocked(request.requesterId, request.targetId)

    const status = dto.action === 'accept' ? 'accepted' : 'declined'
    const respondedAt = now()
    const rows = await this.pool.query<GreetingRow>(
      `update im_greeting_requests
       set status = $1, responded_at = $2, updated_at = $2
       where id = $3
       returning *`,
      [status, respondedAt, requestId],
    )
    const updatedRequest = rowToGreeting(rows.rows[0])
    await this.updateChannelMetadata(request.channelId, {
      directStatus: status === 'accepted' ? 'accepted' : 'declined',
    }, updatedRequest.updatedAt)

    this.emit({
      event: updatedRequest.status === 'accepted' ? 'direct.greeting.accepted' : 'direct.greeting.declined',
      channelId: request.channelId,
      data: updatedRequest,
    })

    return updatedRequest
  }

  async listGreetingRequests(userId: string, direction: 'incoming' | 'outgoing' | 'all' = 'incoming'): Promise<DirectGreetingRequest[]> {
    const where = direction === 'incoming'
      ? 'target_id = $1'
      : direction === 'outgoing'
        ? 'requester_id = $1'
        : '(target_id = $1 or requester_id = $1)'
    const rows = await this.pool.query<GreetingRow>(
      `select * from im_greeting_requests where ${where} order by updated_at desc`,
      [userId],
    )
    return rows.rows.map(rowToGreeting)
  }

  async getPrivacySettings(userId: string): Promise<DirectPrivacySettings> {
    return this.ensurePrivacySettings(userId)
  }

  async updatePrivacySettings(userId: string, dto: UpdateDirectPrivacyDto): Promise<DirectPrivacySettings> {
    const existing = await this.ensurePrivacySettings(userId)
    const settings: DirectPrivacySettings = {
      userId,
      allowStrangerMessages: dto.allowStrangerMessages ?? existing.allowStrangerMessages,
      blockNonFriendMessages: dto.blockNonFriendMessages ?? existing.blockNonFriendMessages,
      updatedAt: now(),
    }
    const rows = await this.pool.query<PrivacyRow>(
      `insert into im_privacy_settings (user_id, allow_stranger_messages, block_non_friend_messages, updated_at)
       values ($1, $2, $3, $4)
       on conflict (user_id) do update set
         allow_stranger_messages = excluded.allow_stranger_messages,
         block_non_friend_messages = excluded.block_non_friend_messages,
         updated_at = excluded.updated_at
       returning *`,
      [userId, settings.allowStrangerMessages, settings.blockNonFriendMessages, settings.updatedAt],
    )
    return rowToPrivacy(rows.rows[0])
  }

  async blockUser(userId: string, dto: BlockUserDto): Promise<{ ownerId: string; targetUserId: string; reason?: string; blockedAt: string }> {
    if (dto.targetUserId === userId) {
      throw new BadRequestException('Cannot block yourself')
    }

    const blockedAt = now()
    await this.pool.query(
      `insert into im_blocked_users (owner_id, target_user_id, reason, blocked_at)
       values ($1, $2, $3, $4)
       on conflict (owner_id, target_user_id) do update set
         reason = excluded.reason,
         blocked_at = excluded.blocked_at`,
      [userId, dto.targetUserId, dto.reason || null, blockedAt],
    )

    const key = directKey(userId, dto.targetUserId)
    const channelId = await this.getDirectChannelId(key)
    if (channelId) {
      const channel = await this.updateChannelMetadata(channelId, { directStatus: 'blocked', blockedBy: userId })
      this.emit({
        event: 'direct.user_blocked',
        channelId,
        data: { channelId, ownerId: userId, targetUserId: dto.targetUserId, reason: dto.reason, blockedAt: channel.updatedAt },
      })
    }

    return { ownerId: userId, targetUserId: dto.targetUserId, reason: dto.reason, blockedAt }
  }

  async unblockUser(userId: string, targetUserId: string): Promise<{ ownerId: string; targetUserId: string; unblockedAt: string }> {
    await this.pool.query(
      'delete from im_blocked_users where owner_id = $1 and target_user_id = $2',
      [userId, targetUserId],
    )
    return { ownerId: userId, targetUserId, unblockedAt: now() }
  }

  async listBlockedUsers(userId: string): Promise<Array<{ ownerId: string; targetUserId: string }>> {
    const rows = await this.pool.query<{ target_user_id: string }>(
      'select target_user_id from im_blocked_users where owner_id = $1 order by blocked_at desc',
      [userId],
    )
    return rows.rows.map((row) => ({ ownerId: userId, targetUserId: row.target_user_id }))
  }

  async listChannels(userId: string): Promise<ImChannel[]> {
    const rows = await this.pool.query<ChannelRow>(
      `select * from im_channels
       where participant_ids ? $1
       order by updated_at desc`,
      [userId],
    )
    return rows.rows.map(rowToChannel)
  }

  async getChannelForUser(userId: string, channelId: string): Promise<ImChannel> {
    const channel = await this.getChannel(channelId)
    this.assertParticipant(userId, channel)
    return channel
  }

  async joinRoom(userId: string, channelId: string): Promise<ImChannel> {
    const channel = await this.getChannel(channelId)
    if (channel.type !== 'room') {
      throw new BadRequestException('Only room channels can be joined')
    }
    if (channel.participantIds.includes(userId)) {
      return channel
    }
    if (channel.maxParticipants && channel.participantIds.length >= channel.maxParticipants) {
      throw new BadRequestException('Room is full')
    }

    const participantIds = [...channel.participantIds, userId]
    const updatedAt = now()
    const rows = await this.pool.query<ChannelRow>(
      `update im_channels
       set participant_ids = $1::jsonb, updated_at = $2
       where id = $3
       returning *`,
      [JSON.stringify(participantIds), updatedAt, channelId],
    )
    const updatedChannel = rowToChannel(rows.rows[0])
    this.emit({
      event: 'channel.member_joined',
      channelId,
      data: {
        channelId,
        userId,
        participantIds: updatedChannel.participantIds,
      },
    })

    return updatedChannel
  }

  async leaveRoom(userId: string, channelId: string): Promise<ImChannel> {
    const channel = await this.getChannelForUser(userId, channelId)
    if (channel.type !== 'room') {
      throw new BadRequestException('Only room channels can be left')
    }

    const participantIds = channel.participantIds.filter((participantId) => participantId !== userId)
    const updatedAt = now()
    const rows = await this.pool.query<ChannelRow>(
      `update im_channels
       set participant_ids = $1::jsonb, updated_at = $2
       where id = $3
       returning *`,
      [JSON.stringify(participantIds), updatedAt, channelId],
    )
    const updatedChannel = rowToChannel(rows.rows[0])
    this.emit({
      event: 'channel.member_left',
      channelId,
      data: {
        channelId,
        userId,
        participantIds: updatedChannel.participantIds,
      },
    })

    return updatedChannel
  }

  async listMessages(userId: string, channelId: string, limit = 50): Promise<ImMessage[]> {
    await this.getChannelForUser(userId, channelId)
    const requestedLimit = Number.isFinite(limit) ? limit : 50
    const normalizedLimit = Math.min(Math.max(requestedLimit, 1), 100)
    const rows = await this.pool.query<MessageRow>(
      `select * from im_messages
       where channel_id = $1
       order by created_at desc
       limit $2`,
      [channelId, normalizedLimit],
    )
    return rows.rows.reverse().map(rowToMessage)
  }

  async createMessage(userId: string, channelId: string, dto: SendMessageDto): Promise<ImMessage> {
    const channel = await this.getChannelForUser(userId, channelId)
    await this.assertCanUseChannel(userId, channel)
    const participantIds = channel.participantIds.filter((participantId) => participantId !== userId)
    const timestamp = now()
    const message: ImMessage = {
      id: uuidv4(),
      channelId,
      senderId: userId,
      clientMessageId: dto.clientMessageId,
      messageType: dto.messageType || 'text',
      content: dto.content,
      attachments: dto.attachments as ImMessageAttachment[] | undefined,
      status: participantIds.length > 0 ? 'delivered' : 'sent',
      receipts: participantIds.map<ImMessageReceipt>((participantId) => ({
        userId: participantId,
        deliveredAt: timestamp,
      })),
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    await this.pool.query(
      `insert into im_messages (
        id, channel_id, sender_id, client_message_id, message_type, content,
        attachments, status, receipts, created_at, updated_at
      ) values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9::jsonb, $10, $11)`,
      [
        message.id,
        message.channelId,
        message.senderId,
        message.clientMessageId || null,
        message.messageType,
        message.content,
        JSON.stringify(message.attachments || []),
        message.status,
        JSON.stringify(message.receipts),
        message.createdAt,
        message.updatedAt,
      ],
    )
    await this.pool.query(
      'update im_channels set updated_at = $1 where id = $2',
      [message.createdAt, channelId],
    )
    await this.trimMessages(channelId)

    this.emit({
      event: 'message.created',
      channelId,
      data: message,
    })

    this.emit({
      event: 'message.status',
      channelId,
      data: {
        channelId,
        messageId: message.id,
        clientMessageId: message.clientMessageId,
        status: message.status,
        updatedAt: message.updatedAt,
      },
    })

    return message
  }

  async markMessageRead(userId: string, channelId: string, messageId: string): Promise<ImMessage> {
    await this.getChannelForUser(userId, channelId)
    const message = await this.getMessage(channelId, messageId)
    if (message.senderId === userId) {
      return message
    }
    if (message.status === 'revoked') {
      return message
    }

    const receipt = ensureReceipt(message.receipts, userId)
    if (!receipt.deliveredAt) {
      receipt.deliveredAt = now()
    }
    if (!receipt.readAt) {
      receipt.readAt = now()
    }

    message.status = message.receipts.every((item) => item.readAt) ? 'read' : 'delivered'
    message.updatedAt = now()
    const rows = await this.pool.query<MessageRow>(
      `update im_messages
       set receipts = $1::jsonb, status = $2, updated_at = $3
       where id = $4 and channel_id = $5
       returning *`,
      [JSON.stringify(message.receipts), message.status, message.updatedAt, messageId, channelId],
    )
    const updatedMessage = rowToMessage(rows.rows[0])

    this.emit({
      event: 'message.read',
      channelId,
      data: {
        channelId,
        messageId,
        userId,
        readAt: receipt.readAt,
        status: updatedMessage.status,
        updatedAt: updatedMessage.updatedAt,
      },
    })

    this.emit({
      event: 'message.status',
      channelId,
      data: {
        channelId,
        messageId: updatedMessage.id,
        clientMessageId: updatedMessage.clientMessageId,
        status: updatedMessage.status,
        updatedAt: updatedMessage.updatedAt,
      },
    })

    return updatedMessage
  }

  async revokeMessage(userId: string, channelId: string, messageId: string): Promise<ImMessage> {
    await this.getChannelForUser(userId, channelId)
    const message = await this.getMessage(channelId, messageId)
    if (message.senderId !== userId) {
      throw new ForbiddenException('You can only revoke your own message')
    }
    if (message.status === 'revoked') {
      return message
    }

    const revokedAt = now()
    const rows = await this.pool.query<MessageRow>(
      `update im_messages
       set status = 'revoked',
           content = $1,
           attachments = '[]'::jsonb,
           revoked_at = $2,
           revoked_by = $3,
           updated_at = $2
       where id = $4 and channel_id = $5
       returning *`,
      ['消息已撤回', revokedAt, userId, messageId, channelId],
    )
    const revokedMessage = rowToMessage(rows.rows[0])

    this.emit({
      event: 'message.revoked',
      channelId,
      data: revokedMessage,
    })

    this.emit({
      event: 'message.status',
      channelId,
      data: {
        channelId,
        messageId: revokedMessage.id,
        clientMessageId: revokedMessage.clientMessageId,
        status: revokedMessage.status,
        updatedAt: revokedMessage.updatedAt,
      },
    })

    return revokedMessage
  }

  async createMediaUpload(userId: string, channelId: string, fileName: string, mediaType: 'image' | 'video' | 'voice') {
    const channel = await this.getChannelForUser(userId, channelId)
    await this.assertCanUseChannel(userId, channel)
    const safeName = (fileName || `${mediaType}-${uuidv4()}`).replace(/[^\w.-]/g, '_')
    const mediaId = uuidv4()
    const basePath = `/uploads/im/${channelId}/${mediaId}-${safeName}`

    return {
      mediaId,
      uploadUrl: basePath,
      fileUrl: basePath,
      thumbnailUrl: mediaType === 'video' ? `${basePath}.thumb.jpg` : undefined,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    }
  }

  async createCall(userId: string, channelId: string): Promise<VoiceCall> {
    const channel = await this.getChannelForUser(userId, channelId)
    await this.assertCanUseChannel(userId, channel)
    const call: VoiceCall = {
      id: uuidv4(),
      channelId,
      createdBy: userId,
      participantIds: channel.participantIds,
      status: 'ringing',
      startedAt: now(),
    }

    await this.pool.query(
      `insert into im_voice_calls (id, channel_id, created_by, participant_ids, status, started_at)
       values ($1, $2, $3, $4::jsonb, $5, $6)`,
      [call.id, call.channelId, call.createdBy, JSON.stringify(call.participantIds), call.status, call.startedAt],
    )
    this.emit({
      event: 'voice.call.started',
      channelId,
      data: call,
    })

    return call
  }

  async endCall(userId: string, callId: string): Promise<VoiceCall> {
    const existing = await this.pool.query<VoiceCallRow>(
      'select * from im_voice_calls where id = $1',
      [callId],
    )
    if (!existing.rows[0]) {
      throw new NotFoundException('Call not found')
    }

    const call = rowToVoiceCall(existing.rows[0])
    await this.getChannelForUser(userId, call.channelId)
    const endedAt = now()
    const rows = await this.pool.query<VoiceCallRow>(
      `update im_voice_calls
       set status = 'ended', ended_at = $1
       where id = $2
       returning *`,
      [endedAt, callId],
    )
    const endedCall = rowToVoiceCall(rows.rows[0])

    this.emit({
      event: 'voice.call.ended',
      channelId: endedCall.channelId,
      data: endedCall,
    })

    return endedCall
  }

  emit(event: RealtimeEvent): void {
    this.realtimeEvents$.next(event)
  }

  private async createChannel(input: Omit<ImChannel, 'id' | 'createdAt' | 'updatedAt'>): Promise<ImChannel> {
    const timestamp = now()
    const channel: ImChannel = {
      ...input,
      id: uuidv4(),
      participantIds: unique(input.participantIds),
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    const rows = await this.pool.query<ChannelRow>(
      `insert into im_channels (
        id, type, title, created_by, participant_ids, max_participants, metadata, created_at, updated_at
      ) values ($1, $2, $3, $4, $5::jsonb, $6, $7::jsonb, $8, $9)
      returning *`,
      [
        channel.id,
        channel.type,
        channel.title || null,
        channel.createdBy,
        JSON.stringify(channel.participantIds),
        channel.maxParticipants || null,
        JSON.stringify(channel.metadata || {}),
        channel.createdAt,
        channel.updatedAt,
      ],
    )
    return rowToChannel(rows.rows[0])
  }

  private async getChannel(channelId: string): Promise<ImChannel> {
    const rows = await this.pool.query<ChannelRow>('select * from im_channels where id = $1', [channelId])
    if (!rows.rows[0]) {
      throw new NotFoundException('Channel not found')
    }

    return rowToChannel(rows.rows[0])
  }

  private async getMessage(channelId: string, messageId: string): Promise<ImMessage> {
    const rows = await this.pool.query<MessageRow>(
      'select * from im_messages where channel_id = $1 and id = $2',
      [channelId, messageId],
    )
    if (!rows.rows[0]) {
      throw new NotFoundException('Message not found')
    }

    return rowToMessage(rows.rows[0])
  }

  private assertParticipant(userId: string, channel: ImChannel): void {
    if (!channel.participantIds.includes(userId)) {
      throw new ForbiddenException('You are not a channel participant')
    }
  }

  private async assertCanUseChannel(userId: string, channel: ImChannel): Promise<void> {
    if (channel.type !== 'direct') {
      return
    }

    const peerId = channel.participantIds.find((participantId) => participantId !== userId)
    if (!peerId) {
      return
    }
    await this.assertNotBlocked(userId, peerId)

    if (channel.metadata?.directStatus !== 'accepted') {
      throw new ForbiddenException('Please wait until the greeting request is accepted before messaging')
    }
  }

  private async assertNotBlocked(leftUserId: string, rightUserId: string): Promise<void> {
    const rows = await this.pool.query(
      `select 1 from im_blocked_users
       where (owner_id = $1 and target_user_id = $2)
          or (owner_id = $2 and target_user_id = $1)
       limit 1`,
      [leftUserId, rightUserId],
    )
    if (!rows.rowCount) {
      return
    }

    const leftBlocked = await this.pool.query(
      'select 1 from im_blocked_users where owner_id = $1 and target_user_id = $2 limit 1',
      [leftUserId, rightUserId],
    )
    if (leftBlocked.rowCount) {
      throw new ForbiddenException('You have blocked this user')
    }
    throw new ForbiddenException('The user is not accepting messages from you')
  }

  private async assertCanSendGreeting(targetUserId: string): Promise<void> {
    const settings = await this.ensurePrivacySettings(targetUserId)
    if (!settings.allowStrangerMessages || settings.blockNonFriendMessages) {
      throw new ForbiddenException('The user only accepts messages from accepted contacts')
    }
  }

  private async assertGreetingAllowed(requesterId: string, targetId: string): Promise<void> {
    const nowTime = Date.now()
    const oneDay = 24 * 60 * 60 * 1000
    const sevenDays = 7 * oneDay
    const rows = await this.pool.query<GreetingRow>(
      'select * from im_greeting_requests where requester_id = $1 order by created_at desc',
      [requesterId],
    )
    const requests = rows.rows.map(rowToGreeting)

    const pendingOutgoingCount = requests.filter((request) => request.status === 'pending').length
    if (pendingOutgoingCount >= 20) {
      throw new ForbiddenException('Too many pending greeting requests')
    }

    const recentTargetRequests = requests.filter((request) =>
      request.targetId === targetId
      && nowTime - new Date(request.createdAt).getTime() <= sevenDays
    )
    if (recentTargetRequests.length >= 3) {
      throw new ForbiddenException('Too many greeting requests to this user')
    }

    const recentDeclined = recentTargetRequests.find((request) =>
      request.status === 'declined'
      && request.respondedAt
      && nowTime - new Date(request.respondedAt).getTime() <= oneDay
    )
    if (recentDeclined) {
      throw new ForbiddenException('The user declined recently; please try later')
    }
  }

  private async ensurePrivacySettings(userId: string): Promise<DirectPrivacySettings> {
    const existing = await this.pool.query<PrivacyRow>(
      'select * from im_privacy_settings where user_id = $1',
      [userId],
    )
    if (existing.rows[0]) {
      return rowToPrivacy(existing.rows[0])
    }

    const rows = await this.pool.query<PrivacyRow>(
      `insert into im_privacy_settings (user_id, allow_stranger_messages, block_non_friend_messages, updated_at)
       values ($1, true, false, $2)
       on conflict (user_id) do nothing
       returning *`,
      [userId, now()],
    )
    if (rows.rows[0]) {
      return rowToPrivacy(rows.rows[0])
    }
    const retry = await this.pool.query<PrivacyRow>('select * from im_privacy_settings where user_id = $1', [userId])
    return rowToPrivacy(retry.rows[0])
  }

  private async getDirectChannelId(key: string): Promise<string | undefined> {
    const rows = await this.pool.query<{ channel_id: string }>(
      'select channel_id from im_direct_channels where direct_key = $1',
      [key],
    )
    return rows.rows[0]?.channel_id
  }

  private async setDirectChannel(key: string, channelId: string): Promise<void> {
    await this.pool.query(
      `insert into im_direct_channels (direct_key, channel_id, updated_at)
       values ($1, $2, $3)
       on conflict (direct_key) do update set channel_id = excluded.channel_id, updated_at = excluded.updated_at`,
      [key, channelId, now()],
    )
  }

  private async getLatestGreetingByDirectKey(key: string): Promise<DirectGreetingRequest | undefined> {
    const rows = await this.pool.query<GreetingRow>(
      'select * from im_greeting_requests where direct_key = $1 order by updated_at desc limit 1',
      [key],
    )
    return rows.rows[0] ? rowToGreeting(rows.rows[0]) : undefined
  }

  private async getGreetingRequest(requestId: string): Promise<DirectGreetingRequest | undefined> {
    const rows = await this.pool.query<GreetingRow>(
      'select * from im_greeting_requests where id = $1',
      [requestId],
    )
    return rows.rows[0] ? rowToGreeting(rows.rows[0]) : undefined
  }

  private async updateChannelMetadata(channelId: string, metadataPatch: JsonRecord, updatedAt = now()): Promise<ImChannel> {
    const channel = await this.getChannel(channelId)
    const metadata = { ...(channel.metadata || {}), ...metadataPatch }
    const rows = await this.pool.query<ChannelRow>(
      `update im_channels
       set metadata = $1::jsonb, updated_at = $2
       where id = $3
       returning *`,
      [JSON.stringify(metadata), updatedAt, channelId],
    )
    return rowToChannel(rows.rows[0])
  }

  private async acceptDirectChannel(userId: string, channelId: string): Promise<ImChannel> {
    const channel = await this.getChannelForUser(userId, channelId)
    if (channel.metadata?.directStatus === 'accepted') {
      return channel
    }

    const updatedChannel = await this.updateChannelMetadata(channelId, { directStatus: 'accepted' })
    await this.pool.query(
      `update im_greeting_requests
       set status = 'accepted', responded_at = coalesce(responded_at, $1), updated_at = $1
       where channel_id = $2 and status = 'pending'`,
      [updatedChannel.updatedAt, channelId],
    )
    return updatedChannel
  }

  private async trimMessages(channelId: string): Promise<void> {
    await this.pool.query(
      `delete from im_messages
       where channel_id = $1
         and id not in (
           select id from im_messages
           where channel_id = $1
           order by created_at desc
           limit 500
         )`,
      [channelId],
    )
  }

  private async initSchema(): Promise<void> {
    await this.pool.query(`
      create table if not exists im_channels (
        id text primary key,
        type text not null check (type in ('room', 'direct')),
        title text,
        created_by text not null,
        participant_ids jsonb not null default '[]'::jsonb,
        max_participants integer,
        metadata jsonb not null default '{}'::jsonb,
        created_at timestamptz not null,
        updated_at timestamptz not null
      );

      create index if not exists idx_im_channels_participant_ids on im_channels using gin (participant_ids);
      create index if not exists idx_im_channels_updated_at on im_channels (updated_at desc);

      create table if not exists im_direct_channels (
        direct_key text primary key,
        channel_id text not null references im_channels(id) on delete cascade,
        updated_at timestamptz not null
      );

      create table if not exists im_greeting_requests (
        id text primary key,
        direct_key text not null,
        channel_id text not null references im_channels(id) on delete cascade,
        requester_id text not null,
        target_id text not null,
        message text,
        status text not null check (status in ('pending', 'accepted', 'declined', 'cancelled')),
        created_at timestamptz not null,
        updated_at timestamptz not null,
        responded_at timestamptz
      );

      create index if not exists idx_im_greeting_direct_key on im_greeting_requests (direct_key, updated_at desc);
      create index if not exists idx_im_greeting_requester on im_greeting_requests (requester_id, created_at desc);
      create index if not exists idx_im_greeting_target on im_greeting_requests (target_id, updated_at desc);

      create table if not exists im_privacy_settings (
        user_id text primary key,
        allow_stranger_messages boolean not null default true,
        block_non_friend_messages boolean not null default false,
        updated_at timestamptz not null
      );

      create table if not exists im_blocked_users (
        owner_id text not null,
        target_user_id text not null,
        reason text,
        blocked_at timestamptz not null,
        primary key (owner_id, target_user_id)
      );

      create index if not exists idx_im_blocked_target on im_blocked_users (target_user_id);

      create table if not exists im_messages (
        id text primary key,
        channel_id text not null references im_channels(id) on delete cascade,
        sender_id text not null,
        client_message_id text,
        message_type text not null check (message_type in ('text', 'image', 'video', 'emoji', 'voice')),
        content text not null,
        attachments jsonb not null default '[]'::jsonb,
        status text not null check (status in ('sending', 'sent', 'delivered', 'read', 'failed', 'revoked')),
        receipts jsonb not null default '[]'::jsonb,
        revoked_at timestamptz,
        revoked_by text,
        created_at timestamptz not null,
        updated_at timestamptz not null
      );

      create index if not exists idx_im_messages_channel_created on im_messages (channel_id, created_at desc);
      create index if not exists idx_im_messages_client_id on im_messages (client_message_id);

      create table if not exists im_voice_calls (
        id text primary key,
        channel_id text not null references im_channels(id) on delete cascade,
        created_by text not null,
        participant_ids jsonb not null default '[]'::jsonb,
        status text not null check (status in ('ringing', 'active', 'ended')),
        started_at timestamptz not null,
        ended_at timestamptz
      );
    `)
  }
}

function rowToChannel(row: ChannelRow): ImChannel {
  return {
    id: row.id,
    type: row.type,
    title: row.title || undefined,
    createdBy: row.created_by,
    participantIds: jsonArray<string>(row.participant_ids),
    maxParticipants: row.max_participants || undefined,
    metadata: jsonObject(row.metadata),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  }
}

function rowToMessage(row: MessageRow): ImMessage {
  return {
    id: row.id,
    channelId: row.channel_id,
    senderId: row.sender_id,
    clientMessageId: row.client_message_id || undefined,
    messageType: row.message_type,
    content: row.content,
    attachments: jsonArray<ImMessageAttachment>(row.attachments),
    status: row.status,
    receipts: jsonArray<ImMessageReceipt>(row.receipts),
    revokedAt: row.revoked_at ? toIso(row.revoked_at) : undefined,
    revokedBy: row.revoked_by || undefined,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  }
}

function rowToGreeting(row: GreetingRow): DirectGreetingRequest {
  return {
    id: row.id,
    channelId: row.channel_id,
    requesterId: row.requester_id,
    targetId: row.target_id,
    message: row.message || undefined,
    status: row.status,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    respondedAt: row.responded_at ? toIso(row.responded_at) : undefined,
  }
}

function rowToPrivacy(row: PrivacyRow): DirectPrivacySettings {
  return {
    userId: row.user_id,
    allowStrangerMessages: Boolean(row.allow_stranger_messages),
    blockNonFriendMessages: Boolean(row.block_non_friend_messages),
    updatedAt: toIso(row.updated_at),
  }
}

function rowToVoiceCall(row: VoiceCallRow): VoiceCall {
  return {
    id: row.id,
    channelId: row.channel_id,
    createdBy: row.created_by,
    participantIds: jsonArray<string>(row.participant_ids),
    status: row.status,
    startedAt: toIso(row.started_at),
    endedAt: row.ended_at ? toIso(row.ended_at) : undefined,
  }
}

function now(): string {
  return new Date().toISOString()
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))]
}

function ensureReceipt(receipts: ImMessageReceipt[], userId: string): ImMessageReceipt {
  let receipt = receipts.find((item) => item.userId === userId)
  if (!receipt) {
    receipt = { userId }
    receipts.push(receipt)
  }
  return receipt
}

function directKey(left: string, right: string): string {
  return [left, right].sort().join(':')
}

function jsonArray<T>(value: unknown): T[] {
  const parsed = parseJson(value)
  return Array.isArray(parsed) ? parsed as T[] : []
}

function jsonObject(value: unknown): JsonRecord {
  const parsed = parseJson(value)
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as JsonRecord : {}
}

function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value
  }
  try {
    return JSON.parse(value) as unknown
  } catch {
    return undefined
  }
}

function toIso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}
