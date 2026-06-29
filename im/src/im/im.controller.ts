import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common'
import { CurrentUser } from '../auth/current-user.decorator'
import { ImAuthGuard, ImUser } from '../auth/im-auth.guard'
import { CreateDirectChannelDto } from './dto/create-direct-channel.dto'
import { CreateRoomDto } from './dto/create-room.dto'
import {
  BlockUserDto,
  CreateGreetingRequestDto,
  RespondGreetingRequestDto,
  UpdateDirectPrivacyDto,
} from './dto/greeting.dto'
import { SendMessageDto } from './dto/send-message.dto'
import { ImService } from './im.service'

@UseGuards(ImAuthGuard)
@Controller('im')
export class ImController {
  constructor(private readonly imService: ImService) {}

  @Get('channels')
  listChannels(@CurrentUser() user: ImUser) {
    return this.imService.listChannels(user.userId)
  }

  @Get('channels/:channelId')
  getChannel(@CurrentUser() user: ImUser, @Param('channelId') channelId: string) {
    return this.imService.getChannelForUser(user.userId, channelId)
  }

  @Get('channels/:channelId/messages')
  listMessages(
    @CurrentUser() user: ImUser,
    @Param('channelId') channelId: string,
    @Query('limit') limit?: string,
  ) {
    return this.imService.listMessages(user.userId, channelId, Number(limit || 50))
  }

  @Post('channels/:channelId/messages')
  sendMessage(
    @CurrentUser() user: ImUser,
    @Param('channelId') channelId: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.imService.createMessage(user.userId, channelId, dto)
  }

  @Post('channels/:channelId/messages/read')
  readMessage(
    @CurrentUser() user: ImUser,
    @Param('channelId') channelId: string,
    @Body('messageId') messageId: string,
  ) {
    return this.imService.markMessageRead(user.userId, channelId, messageId)
  }

  @Delete('channels/:channelId/messages/:messageId')
  revokeMessage(
    @CurrentUser() user: ImUser,
    @Param('channelId') channelId: string,
    @Param('messageId') messageId: string,
  ) {
    return this.imService.revokeMessage(user.userId, channelId, messageId)
  }

  @Post('channels/:channelId/media-upload')
  createMediaUpload(
    @CurrentUser() user: ImUser,
    @Param('channelId') channelId: string,
    @Body('fileName') fileName: string,
    @Body('mediaType') mediaType: 'image' | 'video' | 'voice',
  ) {
    return this.imService.createMediaUpload(user.userId, channelId, fileName, mediaType)
  }

  @Post('channels/:channelId/calls')
  createCall(@CurrentUser() user: ImUser, @Param('channelId') channelId: string) {
    return this.imService.createCall(user.userId, channelId)
  }

  @Post('calls/:callId/end')
  endCall(@CurrentUser() user: ImUser, @Param('callId') callId: string) {
    return this.imService.endCall(user.userId, callId)
  }

  @Post('rooms')
  createRoom(@CurrentUser() user: ImUser, @Body() dto: CreateRoomDto) {
    return this.imService.createRoom(user.userId, dto)
  }

  @Post('rooms/:channelId/join')
  joinRoom(@CurrentUser() user: ImUser, @Param('channelId') channelId: string) {
    return this.imService.joinRoom(user.userId, channelId)
  }

  @Post('rooms/:channelId/leave')
  leaveRoom(@CurrentUser() user: ImUser, @Param('channelId') channelId: string) {
    return this.imService.leaveRoom(user.userId, channelId)
  }

  @Post('direct-channels')
  createDirectChannel(@CurrentUser() user: ImUser, @Body() dto: CreateDirectChannelDto) {
    return this.imService.createDirectChannel(user.userId, dto)
  }

  @Get('direct-greetings')
  listGreetingRequests(
    @CurrentUser() user: ImUser,
    @Query('direction') direction?: 'incoming' | 'outgoing' | 'all',
  ) {
    return this.imService.listGreetingRequests(user.userId, direction || 'incoming')
  }

  @Post('direct-greetings')
  createGreetingRequest(@CurrentUser() user: ImUser, @Body() dto: CreateGreetingRequestDto) {
    return this.imService.createGreetingRequest(user.userId, dto)
  }

  @Post('direct-greetings/:requestId/respond')
  respondGreetingRequest(
    @CurrentUser() user: ImUser,
    @Param('requestId') requestId: string,
    @Body() dto: RespondGreetingRequestDto,
  ) {
    return this.imService.respondGreetingRequest(user.userId, requestId, dto)
  }

  @Get('privacy')
  getPrivacySettings(@CurrentUser() user: ImUser) {
    return this.imService.getPrivacySettings(user.userId)
  }

  @Post('privacy')
  updatePrivacySettings(@CurrentUser() user: ImUser, @Body() dto: UpdateDirectPrivacyDto) {
    return this.imService.updatePrivacySettings(user.userId, dto)
  }

  @Get('blocked-users')
  listBlockedUsers(@CurrentUser() user: ImUser) {
    return this.imService.listBlockedUsers(user.userId)
  }

  @Post('blocked-users')
  blockUser(@CurrentUser() user: ImUser, @Body() dto: BlockUserDto) {
    return this.imService.blockUser(user.userId, dto)
  }

  @Delete('blocked-users/:targetUserId')
  unblockUser(@CurrentUser() user: ImUser, @Param('targetUserId') targetUserId: string) {
    return this.imService.unblockUser(user.userId, targetUserId)
  }
}
