export type ChannelType = 'room' | 'direct'
export type MessageType = 'text' | 'image' | 'video' | 'emoji' | 'voice'
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed' | 'revoked'
export type CallStatus = 'ringing' | 'active' | 'ended'
export type VoiceSignalType = 'offer' | 'answer' | 'ice-candidate' | 'mute' | 'unmute'
export type DirectChannelStatus = 'pending' | 'accepted' | 'declined' | 'blocked'
export type GreetingRequestStatus = 'pending' | 'accepted' | 'declined' | 'cancelled'

export interface ImMessageReceipt {
  userId: string
  deliveredAt?: string
  readAt?: string
}

export interface ImMessageAttachment {
  url: string
  name?: string
  size?: number
  mimeType?: string
  width?: number
  height?: number
  duration?: number
  thumbnailUrl?: string
}

export interface ImChannel {
  id: string
  type: ChannelType
  title?: string
  createdBy: string
  participantIds: string[]
  maxParticipants?: number
  metadata?: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export interface DirectGreetingRequest {
  id: string
  channelId: string
  requesterId: string
  targetId: string
  message?: string
  status: GreetingRequestStatus
  createdAt: string
  updatedAt: string
  respondedAt?: string
}

export interface DirectPrivacySettings {
  userId: string
  allowStrangerMessages: boolean
  blockNonFriendMessages: boolean
  updatedAt: string
}

export interface ImMessage {
  id: string
  channelId: string
  senderId: string
  clientMessageId?: string
  messageType: MessageType
  content: string
  attachments?: ImMessageAttachment[]
  status: MessageStatus
  receipts: ImMessageReceipt[]
  revokedAt?: string
  revokedBy?: string
  createdAt: string
  updatedAt: string
}

export interface VoiceCall {
  id: string
  channelId: string
  createdBy: string
  participantIds: string[]
  status: CallStatus
  startedAt: string
  endedAt?: string
}

export interface RealtimeEvent {
  event: string
  channelId?: string
  targetUserId?: string
  data: unknown
}
