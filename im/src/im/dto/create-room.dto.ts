import { ArrayMaxSize, IsArray, IsInt, IsObject, IsOptional, IsString, Max, Min } from 'class-validator'

export class CreateRoomDto {
  @IsOptional()
  @IsString()
  title?: string

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(99)
  @IsString({ each: true })
  participantIds?: string[]

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(100)
  maxParticipants?: number

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>
}
