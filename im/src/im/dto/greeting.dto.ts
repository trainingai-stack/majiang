import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator'

export class CreateGreetingRequestDto {
  @IsString()
  peerId: string

  @IsOptional()
  @IsString()
  @MaxLength(200)
  message?: string
}

export class RespondGreetingRequestDto {
  @IsIn(['accept', 'decline'])
  action: 'accept' | 'decline'
}

export class UpdateDirectPrivacyDto {
  @IsOptional()
  @IsBoolean()
  allowStrangerMessages?: boolean

  @IsOptional()
  @IsBoolean()
  blockNonFriendMessages?: boolean
}

export class BlockUserDto {
  @IsString()
  targetUserId: string

  @IsOptional()
  @IsString()
  @MaxLength(200)
  reason?: string
}
