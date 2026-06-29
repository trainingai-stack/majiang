import { IsObject, IsOptional, IsString } from 'class-validator'

export class CreateDirectChannelDto {
  @IsString()
  peerId: string

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>
}
