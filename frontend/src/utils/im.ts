import Taro from '@tarojs/taro'

const runtimeEnv = getRuntimeEnv()
const isH5 = runtimeEnv.TARO_ENV === 'h5'
const defaultHttpBaseUrl = getDefaultImHttpBaseUrl(isH5)
const IM_HTTP_BASE_URL = runtimeEnv.TARO_APP_IM_HTTP_URL || defaultHttpBaseUrl
const IM_WS_BASE_URL = runtimeEnv.TARO_APP_IM_WS_URL || getDefaultImWsBaseUrl(isH5, IM_HTTP_BASE_URL)
const IM_KEY = runtimeEnv.TARO_APP_IM_KEY || 'majiang-local-im-key'

export type ImChannelType = 'room' | 'direct'
export type ImMessageType = 'text' | 'image' | 'video' | 'emoji' | 'voice'
export type ImMessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed' | 'revoked'
export type VoiceSignalType = 'offer' | 'answer' | 'ice-candidate' | 'mute' | 'unmute'
export type DirectGreetingStatus = 'pending' | 'accepted' | 'declined' | 'cancelled'
export type ImReconnectState = 'connected' | 'disconnected' | 'reconnecting' | 'failed'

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
  type: ImChannelType
  title?: string
  createdBy: string
  participantIds: string[]
  maxParticipants?: number
  metadata?: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export interface ImMessage {
  id: string
  channelId: string
  senderId: string
  clientMessageId?: string
  messageType: ImMessageType
  content: string
  attachments?: ImMessageAttachment[]
  status: ImMessageStatus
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
  status: 'ringing' | 'active' | 'ended'
  startedAt: string
  endedAt?: string
}

export interface CreateRoomPayload {
  title?: string
  participantIds?: string[]
  maxParticipants?: number
  metadata?: Record<string, unknown>
}

export interface CreateDirectChannelPayload {
  peerId: string
  metadata?: Record<string, unknown>
}

export interface DirectGreetingRequest {
  id: string
  channelId: string
  requesterId: string
  targetId: string
  message?: string
  status: DirectGreetingStatus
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

export interface BlockedUser {
  ownerId: string
  targetUserId: string
  reason?: string
  blockedAt?: string
  unblockedAt?: string
}

export interface SendMessagePayload {
  content: string
  messageType?: ImMessageType
  attachments?: ImMessageAttachment[]
  clientMessageId?: string
}

export interface MediaUploadTicket {
  mediaId: string
  uploadUrl: string
  fileUrl: string
  thumbnailUrl?: string
  expiresAt: string
}

export interface VoiceSignalPayload {
  channelId: string
  callId: string
  targetUserId: string
  signalType: VoiceSignalType
  payload?: Record<string, unknown>
}

export interface ImSocketHandlers {
  onReady?: (data: { userId: string; connectedAt: string }) => void
  onReconnectState?: (data: { state: ImReconnectState; attempt: number; nextDelayMs?: number }) => void
  onPong?: (data: { userId: string; nonce?: string; serverTime: string }) => void
  onMessage?: (message: ImMessage) => void
  onMessageStatus?: (data: {
    channelId: string
    messageId: string
    clientMessageId?: string
    status: ImMessageStatus
    updatedAt: string
  }) => void
  onMessageRead?: (data: {
    channelId: string
    messageId: string
    userId: string
    readAt: string
    status: ImMessageStatus
    updatedAt: string
  }) => void
  onMessageRevoked?: (message: ImMessage) => void
  onDirectGreeting?: (event: string, request: DirectGreetingRequest) => void
  onChannelEvent?: (event: string, data: unknown) => void
  onVoiceCallStarted?: (call: VoiceCall) => void
  onVoiceCallEnded?: (call: VoiceCall) => void
  onVoiceSignal?: (data: VoiceSignalPayload & { fromUserId: string; sentAt: string }) => void
  onError?: (error: unknown) => void
  onClose?: () => void
}

export interface ImSocketOptions {
  autoReconnect?: boolean
  maxReconnectAttempts?: number
  reconnectBaseDelayMs?: number
  heartbeatIntervalMs?: number
}

export const imApi = {
  listChannels() {
    return requestIm<ImChannel[]>('/api/im/channels')
  },

  getChannel(channelId: string) {
    return requestIm<ImChannel>(`/api/im/channels/${channelId}`)
  },

  createRoom(data: CreateRoomPayload) {
    return requestIm<ImChannel>('/api/im/rooms', {
      method: 'POST',
      data,
    })
  },

  createDirectChannel(data: CreateDirectChannelPayload) {
    return requestIm<ImChannel>('/api/im/direct-channels', {
      method: 'POST',
      data,
    })
  },

  listDirectGreetings(direction: 'incoming' | 'outgoing' | 'all' = 'incoming') {
    return requestIm<DirectGreetingRequest[]>('/api/im/direct-greetings', {
      data: { direction },
    })
  },

  createDirectGreeting(data: { peerId: string; message?: string }) {
    return requestIm<DirectGreetingRequest>('/api/im/direct-greetings', {
      method: 'POST',
      data,
    })
  },

  respondDirectGreeting(requestId: string, action: 'accept' | 'decline') {
    return requestIm<DirectGreetingRequest>(`/api/im/direct-greetings/${requestId}/respond`, {
      method: 'POST',
      data: { action },
    })
  },

  getPrivacySettings() {
    return requestIm<DirectPrivacySettings>('/api/im/privacy')
  },

  updatePrivacySettings(data: Partial<Pick<DirectPrivacySettings, 'allowStrangerMessages' | 'blockNonFriendMessages'>>) {
    return requestIm<DirectPrivacySettings>('/api/im/privacy', {
      method: 'POST',
      data,
    })
  },

  listBlockedUsers() {
    return requestIm<BlockedUser[]>('/api/im/blocked-users')
  },

  blockUser(data: { targetUserId: string; reason?: string }) {
    return requestIm<BlockedUser>('/api/im/blocked-users', {
      method: 'POST',
      data,
    })
  },

  unblockUser(targetUserId: string) {
    return requestIm<BlockedUser>(`/api/im/blocked-users/${targetUserId}`, {
      method: 'DELETE',
    })
  },

  joinRoom(channelId: string) {
    return requestIm<ImChannel>(`/api/im/rooms/${channelId}/join`, {
      method: 'POST',
    })
  },

  leaveRoom(channelId: string) {
    return requestIm<ImChannel>(`/api/im/rooms/${channelId}/leave`, {
      method: 'POST',
    })
  },

  listMessages(channelId: string, limit = 50) {
    return requestIm<ImMessage[]>(`/api/im/channels/${channelId}/messages`, {
      data: { limit },
    })
  },

  sendMessage(channelId: string, data: SendMessagePayload) {
    return requestIm<ImMessage>(`/api/im/channels/${channelId}/messages`, {
      method: 'POST',
      data,
    })
  },

  markMessageRead(channelId: string, messageId: string) {
    return requestIm<ImMessage>(`/api/im/channels/${channelId}/messages/read`, {
      method: 'POST',
      data: { messageId },
    })
  },

  revokeMessage(channelId: string, messageId: string) {
    return requestIm<ImMessage>(`/api/im/channels/${channelId}/messages/${messageId}`, {
      method: 'DELETE',
    })
  },

  createMediaUpload(channelId: string, data: { fileName: string; mediaType: 'image' | 'video' | 'voice' }) {
    return requestIm<MediaUploadTicket>(`/api/im/channels/${channelId}/media-upload`, {
      method: 'POST',
      data,
    })
  },

  createCall(channelId: string) {
    return requestIm<VoiceCall>(`/api/im/channels/${channelId}/calls`, {
      method: 'POST',
    })
  },

  endCall(callId: string) {
    return requestIm<VoiceCall>(`/api/im/calls/${callId}/end`, {
      method: 'POST',
    })
  },
}

export function createImSocket(handlers: ImSocketHandlers = {}, options: ImSocketOptions = {}) {
  const autoReconnect = options.autoReconnect !== false
  const maxReconnectAttempts = options.maxReconnectAttempts ?? 8
  const reconnectBaseDelayMs = options.reconnectBaseDelayMs ?? 1000
  const heartbeatIntervalMs = options.heartbeatIntervalMs ?? 25000
  const joinedChannelIds = new Set<string>()
  let socketTask: any = null
  let reconnectAttempts = 0
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  let heartbeatTimer: ReturnType<typeof setInterval> | undefined
  let manuallyClosed = false
  let socketVersion = 0

  const connect = () => {
    const userId = getImUserId()
    if (!userId) {
      handlers.onError?.(new Error('Missing IM user id'))
      handlers.onReconnectState?.({ state: 'failed', attempt: reconnectAttempts })
      return
    }

    const currentVersion = socketVersion + 1
    socketVersion = currentVersion
    socketTask = Taro.connectSocket({
      url: `${IM_WS_BASE_URL}/realtime?key=${encodeURIComponent(IM_KEY)}&userId=${encodeURIComponent(userId)}`,
      success: () => undefined,
      fail: (error) => {
        handlers.onError?.(error)
        scheduleReconnect()
      },
    })

    resolveSocketTask(socketTask)
      .then((task) => {
        if (currentVersion !== socketVersion || manuallyClosed) return

        task.onMessage((result) => {
          handleSocketMessage(String(result.data))
        })
        task.onError((error) => {
          handlers.onError?.(error)
        })
        task.onClose(() => {
          stopHeartbeat()
          handlers.onClose?.()
          if (!manuallyClosed) {
            handlers.onReconnectState?.({ state: 'disconnected', attempt: reconnectAttempts })
            scheduleReconnect()
          }
        })
      })
      .catch((error) => {
        handlers.onError?.(error)
        scheduleReconnect()
      })
  }

  const handleSocketMessage = (rawData: string) => {
    try {
      const payload = JSON.parse(rawData) as { event: string; data: unknown }
      if (payload.event === 'connection.ready') {
        reconnectAttempts = 0
        handlers.onReconnectState?.({ state: 'connected', attempt: 0 })
        handlers.onReady?.(payload.data as { userId: string; connectedAt: string })
        joinedChannelIds.forEach(channelId => sendSocketEvent(socketTask, 'channel.join', { channelId }))
        startHeartbeat()
        return
      }
      if (payload.event === 'connection.pong') {
        handlers.onPong?.(payload.data as { userId: string; nonce?: string; serverTime: string })
        return
      }
      if (payload.event === 'message.created') {
        handlers.onMessage?.(payload.data as ImMessage)
        return
      }
      if (payload.event === 'message.status') {
        handlers.onMessageStatus?.(payload.data as {
          channelId: string
          messageId: string
          clientMessageId?: string
          status: ImMessageStatus
          updatedAt: string
        })
        return
      }
      if (payload.event === 'message.read') {
        handlers.onMessageRead?.(payload.data as {
          channelId: string
          messageId: string
          userId: string
          readAt: string
          status: ImMessageStatus
          updatedAt: string
        })
        return
      }
      if (payload.event === 'message.revoked') {
        handlers.onMessageRevoked?.(payload.data as ImMessage)
        return
      }
      if (payload.event.startsWith('direct.greeting.')) {
        handlers.onDirectGreeting?.(payload.event, payload.data as DirectGreetingRequest)
        return
      }
      if (payload.event === 'voice.call.started') {
        handlers.onVoiceCallStarted?.(payload.data as VoiceCall)
        return
      }
      if (payload.event === 'voice.call.ended') {
        handlers.onVoiceCallEnded?.(payload.data as VoiceCall)
        return
      }
      if (payload.event === 'voice.signal') {
        handlers.onVoiceSignal?.(payload.data as VoiceSignalPayload & { fromUserId: string; sentAt: string })
        return
      }

      handlers.onChannelEvent?.(payload.event, payload.data)
    } catch (error) {
      handlers.onError?.(error)
    }
  }

  const scheduleReconnect = () => {
    if (!autoReconnect || manuallyClosed || reconnectTimer) {
      return
    }

    reconnectAttempts += 1
    if (reconnectAttempts > maxReconnectAttempts) {
      handlers.onReconnectState?.({ state: 'failed', attempt: reconnectAttempts })
      return
    }

    const nextDelayMs = Math.min(reconnectBaseDelayMs * 2 ** (reconnectAttempts - 1), 15000)
    handlers.onReconnectState?.({ state: 'reconnecting', attempt: reconnectAttempts, nextDelayMs })
    reconnectTimer = setTimeout(() => {
      reconnectTimer = undefined
      connect()
    }, nextDelayMs)
  }

  const startHeartbeat = () => {
    stopHeartbeat()
    heartbeatTimer = setInterval(() => {
      sendSocketEvent(socketTask, 'connection.ping', { nonce: `${Date.now()}` })
    }, heartbeatIntervalMs)
  }

  const stopHeartbeat = () => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer)
      heartbeatTimer = undefined
    }
  }

  connect()

  return {
    joinChannel(channelId: string) {
      joinedChannelIds.add(channelId)
      sendSocketEvent(socketTask, 'channel.join', { channelId })
    },

    leaveChannel(channelId: string) {
      joinedChannelIds.delete(channelId)
      sendSocketEvent(socketTask, 'channel.leave', { channelId })
    },

    sendText(channelId: string, data: SendMessagePayload) {
      sendSocketEvent(socketTask, 'message.send', {
        channelId,
        ...data,
      })
    },

    markRead(channelId: string, messageId: string) {
      sendSocketEvent(socketTask, 'message.read', {
        channelId,
        messageId,
      })
    },

    setTyping(channelId: string, isTyping: boolean) {
      sendSocketEvent(socketTask, 'typing', {
        channelId,
        isTyping,
      })
    },

    startCall(channelId: string) {
      sendSocketEvent(socketTask, 'voice.call.start', { channelId })
    },

    endCall(callId: string) {
      sendSocketEvent(socketTask, 'voice.call.end', { callId })
    },

    sendVoiceSignal(data: VoiceSignalPayload) {
      sendSocketEvent(socketTask, 'voice.signal', data)
    },

    close() {
      manuallyClosed = true
      socketVersion += 1
      stopHeartbeat()
      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
        reconnectTimer = undefined
      }
      closeSocketTask(socketTask)
    },
  }
}

async function requestIm<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
    data?: object
  } = {},
): Promise<T> {
  const method = options.method || 'GET'
  const userId = getImUserId()
  if (!userId) {
    throw new Error('Missing IM user id')
  }

  const url = method === 'GET' ? buildUrl(path, options.data) : `${IM_HTTP_BASE_URL}${path}`

  const response = await Taro.request({
    url,
    method,
    data: method === 'GET' ? undefined : options.data,
    header: {
      'X-IM-Key': IM_KEY,
      'X-IM-User-Id': userId,
      'Content-Type': 'application/json',
    },
  })

  if (response.statusCode >= 400) {
    const data = response.data as { message?: string; error?: string }
    throw new Error(data.message || data.error || 'IM request failed')
  }

  return response.data as T
}

function sendSocketEvent(socketTask: any, event: string, data: object) {
  resolveSocketTask(socketTask).then((task) => task.send({
      data: JSON.stringify({ event, data }),
    }))
    .catch(() => undefined)
}

function closeSocketTask(socketTask: any) {
  resolveSocketTask(socketTask)
    .then((task) => task.close({}))
    .catch(() => undefined)
}

function resolveSocketTask(socketTask: any): Promise<Taro.SocketTask> {
  if (!socketTask) {
    return Promise.reject(new Error('Socket is not connected'))
  }

  if (typeof socketTask.then === 'function') {
    return socketTask
  }

  return Promise.resolve(socketTask as Taro.SocketTask)
}

function buildUrl(path: string, data?: object): string {
  if (!data || Object.keys(data).length === 0) {
    return `${IM_HTTP_BASE_URL}${path}`
  }

  const params = new URLSearchParams()
  Object.entries(data as Record<string, unknown>).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      params.append(key, String(value))
    }
  })

  const queryString = params.toString()
  return queryString ? `${IM_HTTP_BASE_URL}${path}?${queryString}` : `${IM_HTTP_BASE_URL}${path}`
}

function toWsUrl(httpUrl: string): string {
  return httpUrl.replace(/^http/, 'ws')
}

function getDefaultImHttpBaseUrl(isH5Runtime: boolean): string {
  return isH5Runtime ? getBrowserProxyBaseUrl('im-api', 'http') : 'http://localhost:3002'
}

function getDefaultImWsBaseUrl(isH5Runtime: boolean, httpBaseUrl: string): string {
  return isH5Runtime ? getBrowserProxyBaseUrl('im-realtime', 'ws') : toWsUrl(httpBaseUrl)
}

function getBrowserProxyBaseUrl(path: string, protocol: 'http' | 'ws'): string {
  const browserWindow = (globalThis as any).window
  if (!browserWindow) {
    return ''
  }

  const browserProtocol = protocol === 'ws'
    ? browserWindow.location.protocol.replace(/^http/, 'ws')
    : browserWindow.location.protocol
  return `${browserProtocol}//${browserWindow.location.host}/${path}`
}

function getRuntimeEnv(): Record<string, string | undefined> {
  if (typeof process !== 'undefined' && process.env) {
    return process.env as Record<string, string | undefined>
  }

  return {}
}

function getImUserId(): string {
  const userInfo = Taro.getStorageSync('userInfo') as { id?: string } | undefined
  return userInfo?.id || ''
}

export default imApi
