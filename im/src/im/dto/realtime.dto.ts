import { Type } from 'class-transformer'
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator'
import { VoiceSignalType } from '../im.types'
import { MessageAttachmentDto } from './send-message.dto'

export class JoinChannelDto {
  @IsString()
  channelId: string
}

export class SendRealtimeMessageDto {
  @IsString()
  channelId: string

  @IsOptional()
  @IsIn(['text', 'image', 'video', 'emoji', 'voice'])
  messageType?: 'text' | 'image' | 'video' | 'emoji' | 'voice'

  @IsString()
  @MaxLength(2000)
  content: string

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MessageAttachmentDto)
  attachments?: MessageAttachmentDto[]

  @IsOptional()
  @IsString()
  clientMessageId?: string
}

export class ReadMessageDto {
  @IsString()
  channelId: string

  @IsString()
  messageId: string
}

export class TypingDto {
  @IsString()
  channelId: string

  @IsBoolean()
  isTyping: boolean
}

export class VoiceSignalDto {
  @IsString()
  channelId: string

  @IsString()
  callId: string

  @IsString()
  targetUserId: string

  @IsIn(['offer', 'answer', 'ice-candidate', 'mute', 'unmute'])
  signalType: VoiceSignalType

  @IsOptional()
  @IsObject()
  payload?: Record<string, unknown>
}

export class ConnectionPingDto {
  @IsOptional()
  @IsString()
  nonce?: string
}
