import {
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator'
import { Type } from 'class-transformer'
import { MessageType } from '../im.types'

export class MessageAttachmentDto {
  @IsString()
  @MaxLength(1000)
  url: string

  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string

  @IsOptional()
  @IsNumber()
  size?: number

  @IsOptional()
  @IsString()
  @MaxLength(120)
  mimeType?: string

  @IsOptional()
  @IsNumber()
  width?: number

  @IsOptional()
  @IsNumber()
  height?: number

  @IsOptional()
  @IsNumber()
  duration?: number

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  thumbnailUrl?: string
}

export class SendMessageDto {
  @IsOptional()
  @IsIn(['text', 'image', 'video', 'emoji', 'voice'])
  messageType?: MessageType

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
