import { Logger, OnModuleDestroy, UnauthorizedException } from '@nestjs/common'
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets'
import { IncomingMessage } from 'http'
import { Subscription } from 'rxjs'
import { Server, WebSocket } from 'ws'
import { getImAuthFromRequest, validateImAuth } from '../auth/im-auth.guard'
import {
  ConnectionPingDto,
  JoinChannelDto,
  ReadMessageDto,
  SendRealtimeMessageDto,
  TypingDto,
  VoiceSignalDto,
} from './dto/realtime.dto'
import { ImService } from './im.service'

interface AuthenticatedSocket extends WebSocket {
  userId?: string
  subscribedChannelIds?: Set<string>
}

@WebSocketGateway({
  path: '/realtime',
  cors: {
    origin: '*',
  },
})
export class ImGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy {
  @WebSocketServer()
  private server: Server

  private readonly logger = new Logger(ImGateway.name)
  private readonly userSockets = new Map<string, Set<AuthenticatedSocket>>()
  private readonly eventSubscription: Subscription

  constructor(private readonly imService: ImService) {
    this.eventSubscription = this.imService.realtimeEvents$.subscribe((event) => {
      if (event.targetUserId) {
        this.sendToUser(event.targetUserId, event.event, event.data)
        return
      }

      if (event.channelId) {
        this.broadcastToChannel(event.channelId, event.event, event.data)
      }
    })
  }

  handleConnection(client: AuthenticatedSocket, request: IncomingMessage) {
    try {
      const user = validateImAuth(getImAuthFromRequest(request))
      client.userId = user.userId
      client.subscribedChannelIds = new Set()

      const sockets = this.userSockets.get(user.userId) || new Set<AuthenticatedSocket>()
      sockets.add(client)
      this.userSockets.set(user.userId, sockets)

      this.send(client, 'connection.ready', {
        userId: user.userId,
        connectedAt: new Date().toISOString(),
      })
    } catch (error) {
      const reason = error instanceof UnauthorizedException ? error.message : 'Unauthorized'
      this.send(client, 'connection.error', { reason })
      client.close(1008, reason)
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (!client.userId) {
      return
    }

    const sockets = this.userSockets.get(client.userId)
    sockets?.delete(client)
    if (!sockets?.size) {
      this.userSockets.delete(client.userId)
    }
  }

  onModuleDestroy() {
    this.eventSubscription.unsubscribe()
  }

  @SubscribeMessage('channel.join')
  async joinChannel(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() dto: JoinChannelDto) {
    const userId = requireUser(client)
    const channel = await this.imService.getChannelForUser(userId, dto.channelId)
    client.subscribedChannelIds?.add(channel.id)

    this.send(client, 'channel.joined', {
      channelId: channel.id,
      participantIds: channel.participantIds,
    })
  }

  @SubscribeMessage('connection.ping')
  ping(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() dto: ConnectionPingDto) {
    const userId = requireUser(client)
    this.send(client, 'connection.pong', {
      userId,
      nonce: dto?.nonce,
      serverTime: new Date().toISOString(),
    })
  }

  @SubscribeMessage('channel.leave')
  leaveChannel(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() dto: JoinChannelDto) {
    requireUser(client)
    client.subscribedChannelIds?.delete(dto.channelId)

    this.send(client, 'channel.left', {
      channelId: dto.channelId,
    })
  }

  @SubscribeMessage('message.send')
  async sendMessage(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() dto: SendRealtimeMessageDto) {
    const userId = requireUser(client)
    return this.imService.createMessage(userId, dto.channelId, {
      messageType: dto.messageType,
      content: dto.content,
      attachments: dto.attachments,
      clientMessageId: dto.clientMessageId,
    })
  }

  @SubscribeMessage('message.read')
  async readMessage(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() dto: ReadMessageDto) {
    const userId = requireUser(client)
    return this.imService.markMessageRead(userId, dto.channelId, dto.messageId)
  }

  @SubscribeMessage('typing')
  async typing(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() dto: TypingDto) {
    const userId = requireUser(client)
    await this.imService.getChannelForUser(userId, dto.channelId)
    this.imService.emit({
      event: 'typing',
      channelId: dto.channelId,
      data: {
        channelId: dto.channelId,
        userId,
        isTyping: dto.isTyping,
        at: new Date().toISOString(),
      },
    })
  }

  @SubscribeMessage('voice.call.start')
  async startCall(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() dto: JoinChannelDto) {
    const userId = requireUser(client)
    return this.imService.createCall(userId, dto.channelId)
  }

  @SubscribeMessage('voice.call.end')
  async endCall(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() dto: { callId: string }) {
    const userId = requireUser(client)
    return this.imService.endCall(userId, dto.callId)
  }

  @SubscribeMessage('voice.signal')
  async voiceSignal(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() dto: VoiceSignalDto) {
    const userId = requireUser(client)
    await this.imService.getChannelForUser(userId, dto.channelId)
    this.imService.emit({
      event: 'voice.signal',
      channelId: dto.channelId,
      targetUserId: dto.targetUserId,
      data: {
        channelId: dto.channelId,
        callId: dto.callId,
        fromUserId: userId,
        targetUserId: dto.targetUserId,
        signalType: dto.signalType,
        payload: dto.payload || {},
        sentAt: new Date().toISOString(),
      },
    })
  }

  private broadcastToChannel(channelId: string, event: string, data: unknown): void {
    let delivered = 0
    this.server.clients.forEach((client) => {
      const socket = client as AuthenticatedSocket
      if (socket.readyState !== WebSocket.OPEN) {
        return
      }
      if (!socket.subscribedChannelIds?.has(channelId)) {
        return
      }

      this.send(socket, event, data)
      delivered += 1
    })

    this.logger.debug(`Broadcasted ${event} to ${delivered} socket(s) in channel ${channelId}`)
  }

  private sendToUser(userId: string, event: string, data: unknown): void {
    const sockets = this.userSockets.get(userId)
    sockets?.forEach((socket) => this.send(socket, event, data))
  }

  private send(client: WebSocket, event: string, data: unknown): void {
    if (client.readyState !== WebSocket.OPEN) {
      return
    }

    client.send(JSON.stringify({ event, data }))
  }
}

function requireUser(client: AuthenticatedSocket): string {
  if (!client.userId) {
    throw new UnauthorizedException('Socket is not authenticated')
  }

  return client.userId
}
