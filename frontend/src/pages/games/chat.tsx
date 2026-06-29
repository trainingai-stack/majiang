import { View, Text, Input, Button, ScrollView, Image } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Game, User } from '../../types'
import api from '../../utils/request'
import imApi, { createImSocket, ImMessage, ImReconnectState, VoiceCall, VoiceSignalPayload } from '../../utils/im'
import { formatTimeOnly } from '../../utils/format'
import ChatComposer from '../../components/ChatComposer'
import styles from './chat.module.scss'

interface ImChannelResponse {
  gameId: string
  imChannelId: string | null
}

type VoiceState = 'idle' | 'starting' | 'ringing' | 'connected' | 'ending'
type ComposerMode = 'text' | 'voice'
export default function GameChatPage() {
  const router = useRouter()
  const gameId = router.params.id || ''
  const socketRef = useRef<ReturnType<typeof createImSocket> | null>(null)
  const participantIdsRef = useRef<string[]>([])
  const localStreamRef = useRef<any>(null)
  const peerConnectionsRef = useRef<Record<string, any>>({})
  const remoteAudiosRef = useRef<Record<string, any>>({})
  const pendingVoiceSignalsRef = useRef<Array<VoiceSignalPayload & { fromUserId: string; sentAt: string }>>([])
  const activeCallRef = useRef<VoiceCall | null>(null)
  const channelIdRef = useRef('')
  const recorderManagerRef = useRef<any>(null)
  const recordStartedAtRef = useRef(0)
  const recordingCancelledRef = useRef(false)
  const [game, setGame] = useState<Game | null>(null)
  const [channelId, setChannelId] = useState('')
  const [messages, setMessages] = useState<ImMessage[]>([])
  const [input, setInput] = useState('')
  const [composerMode, setComposerMode] = useState<ComposerMode>('text')
  const [recording, setRecording] = useState(false)
  const [mediaPanelOpen, setMediaPanelOpen] = useState(false)
  const [mediaUrl, setMediaUrl] = useState('')
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [setupError, setSetupError] = useState('')
  const [connectionState, setConnectionState] = useState<ImReconnectState>('disconnected')
  const [activeCall, setActiveCallState] = useState<VoiceCall | null>(null)
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [voiceMuted, setVoiceMuted] = useState(false)
  const [voiceError, setVoiceError] = useState('')

  const currentUser = useMemo(() => Taro.getStorageSync('userInfo') as User | null, [])
  const scrollIntoView = messages.length > 0 ? `message-${messages[messages.length - 1].id}` : ''

  useDidShow(() => {
    if (gameId) {
      setupChat(gameId)
    }
  })

  useEffect(() => {
    return () => {
      socketRef.current?.close()
      socketRef.current = null
      cleanupVoiceSession()
    }
  }, [])

  useEffect(() => {
    channelIdRef.current = channelId
  }, [channelId])

  const setActiveCall = (call: VoiceCall | null) => {
    activeCallRef.current = call
    setActiveCallState(call)
  }

  const setupChat = async (id: string) => {
    try {
      setLoading(true)
      setSetupError('')
      setConnectionState('disconnected')
      const detail = await api.get<Game>(`/api/games/${id}`)
      setGame(detail)

      const participantIds = (detail.participants || []).map(item => item.userId)
      participantIdsRef.current = participantIds
      const existing = await api.get<ImChannelResponse>(`/api/games/${id}/im-channel`)
      let nextChannelId = existing.imChannelId

      if (!nextChannelId) {
        nextChannelId = await createAndBindChannel(id, detail, participantIds)
      } else {
        try {
          await imApi.joinRoom(nextChannelId)
        } catch (error) {
          console.warn('IM room missing, recreating room channel:', error)
          nextChannelId = await createAndBindChannel(id, detail, participantIds, true)
        }
      }

      setChannelId(nextChannelId)
      const history = await imApi.listMessages(nextChannelId, 100)
      setMessages(history)
      connectSocket(nextChannelId)
    } catch (error) {
      console.error(error)
      socketRef.current?.close()
      socketRef.current = null
      setChannelId('')
      setSetupError(getChatSetupError(error))
      Taro.showToast({ title: '进入聊天失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const connectSocket = (nextChannelId: string) => {
    socketRef.current?.close()
    socketRef.current = createImSocket({
      onReconnectState: ({ state }) => setConnectionState(state),
      onReady: () => {
        socketRef.current?.joinChannel(nextChannelId)
      },
      onMessage: (message) => {
        if (message.channelId !== nextChannelId) return
        setMessages(prev => upsertMessage(prev, message))
        if (message.senderId !== currentUser?.id) {
          socketRef.current?.markRead(nextChannelId, message.id)
        }
      },
      onMessageStatus: ({ messageId, clientMessageId, status, updatedAt }) => {
        setMessages(prev => prev.map(message =>
          message.id === messageId || (clientMessageId && message.clientMessageId === clientMessageId)
            ? { ...message, status, updatedAt }
            : message
        ))
      },
      onMessageRead: ({ messageId, status, updatedAt }) => {
        setMessages(prev => prev.map(message => message.id === messageId ? { ...message, status, updatedAt } : message))
      },
      onError: error => console.error('IM socket error:', error)
    })
  }

  const createAndBindChannel = async (id: string, detail: Game, participantIds: string[], replace = false) => {
    const channel = await imApi.createRoom({
      title: detail.title,
      participantIds,
      maxParticipants: detail.maxPlayers,
      metadata: {
        gameId: id,
        source: 'game-chat'
      }
    })
    await api.post(`/api/games/${id}/im-channel`, { imChannelId: channel.id, replace }, { showError: false })
    return channel.id
  }

  const handleSend = async () => {
    const content = input.trim()
    if (!content || sending) return

    if (!channelId) {
      if (gameId) {
        await setupChat(gameId)
      }
      return
    }

    const clientMessageId = `local-${Date.now()}`
    const localMessage: ImMessage = {
      id: clientMessageId,
      channelId,
      senderId: currentUser?.id || '',
      clientMessageId,
      messageType: 'text',
      content,
      status: 'sending',
      receipts: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    setMessages(prev => [...prev, localMessage])
    setInput('')
    setSending(true)
    try {
      socketRef.current?.sendText(channelId, { content, messageType: 'text', clientMessageId })
    } catch (error) {
      console.error(error)
      setMessages(prev => prev.map(message => message.clientMessageId === clientMessageId ? { ...message, status: 'failed' } : message))
    } finally {
      setSending(false)
    }
  }

  const handleSendImage = async (filePath: string) => {
    const nextChannelId = channelIdRef.current
    if (!nextChannelId || sending) return

    setSending(true)
    try {
      const fileUrl = await uploadImageFile(filePath)
      const clientMessageId = `image-${Date.now()}`
      const localMessage: ImMessage = {
        id: clientMessageId,
        channelId: nextChannelId,
        senderId: currentUser?.id || '',
        clientMessageId,
        messageType: 'image',
        content: '[图片]',
        attachments: [{ url: fileUrl, name: '图片消息' }],
        status: 'sending',
        receipts: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }

      setMessages(prev => [...prev, localMessage])
      socketRef.current?.sendText(nextChannelId, {
        content: '[图片]',
        messageType: 'image',
        attachments: localMessage.attachments,
        clientMessageId
      })
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '图片发送失败', icon: 'none' })
    } finally {
      setSending(false)
    }
  }

  const handleSendMedia = async () => {
    const url = mediaUrl.trim()
    if (!url || sending || !channelId) return

    const clientMessageId = `media-${Date.now()}`
    const localMessage: ImMessage = {
      id: clientMessageId,
      channelId,
      senderId: currentUser?.id || '',
      clientMessageId,
      messageType: mediaType,
      content: url,
      attachments: [{ url, name: mediaType === 'image' ? '图片消息' : '视频消息' }],
      status: 'sending',
      receipts: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    setMessages(prev => [...prev, localMessage])
    setMediaUrl('')
    setMediaPanelOpen(false)
    setSending(true)
    try {
      socketRef.current?.sendText(channelId, {
        content: url,
        messageType: mediaType,
        attachments: localMessage.attachments,
        clientMessageId
      })
    } catch (error) {
      console.error(error)
      setMessages(prev => prev.map(message => message.clientMessageId === clientMessageId ? { ...message, status: 'failed' } : message))
    } finally {
      setSending(false)
    }
  }

  const toggleComposerMode = () => {
    setComposerMode(prev => prev === 'text' ? 'voice' : 'text')
    setMediaPanelOpen(false)
  }

  const startVoiceRecord = () => {
    if (!channelId) {
      Taro.showToast({ title: '聊天通道未连接', icon: 'none' })
      return
    }

    const recorder = getRecorderManager()
    if (!recorder) {
      Taro.showToast({ title: '当前端暂不支持录音', icon: 'none' })
      return
    }

    recorder.offStop?.()
    recorder.offError?.()
    recorder.onStop?.((result: any) => {
      void handleVoiceRecordStop(result)
    })
    recorder.onError?.((error: any) => {
      console.error(error)
      setRecording(false)
      Taro.showToast({ title: '录音失败，请重试', icon: 'none' })
    })

    recordingCancelledRef.current = false
    recordStartedAtRef.current = Date.now()
    setRecording(true)
    try {
      recorder.start({
        duration: 60000,
        sampleRate: 16000,
        numberOfChannels: 1,
        encodeBitRate: 24000,
        format: 'mp3'
      })
    } catch (error) {
      console.error(error)
      setRecording(false)
      Taro.showToast({ title: '录音启动失败', icon: 'none' })
    }
  }

  const stopVoiceRecord = () => {
    if (!recording) return
    getRecorderManager()?.stop()
  }

  const cancelVoiceRecord = () => {
    if (!recording) return
    recordingCancelledRef.current = true
    getRecorderManager()?.stop()
  }

  const handleVoiceRecordStop = async (result: any) => {
    setRecording(false)
    if (recordingCancelledRef.current) {
      recordingCancelledRef.current = false
      return
    }

    const durationMs = Date.now() - recordStartedAtRef.current
    if (!result?.tempFilePath || durationMs < 800) {
      Taro.showToast({ title: '说话时间太短', icon: 'none' })
      return
    }

    await sendVoiceMessage(result.tempFilePath, Math.max(1, Math.round(durationMs / 1000)))
  }

  const sendVoiceMessage = async (filePath: string, duration: number) => {
    const nextChannelId = channelIdRef.current
    if (!nextChannelId || sending) return

    setSending(true)
    try {
      const fileUrl = await uploadVoiceFile(filePath, duration)
      const clientMessageId = `voice-${Date.now()}`
      const localMessage: ImMessage = {
        id: clientMessageId,
        channelId: nextChannelId,
        senderId: currentUser?.id || '',
        clientMessageId,
        messageType: 'voice',
        content: '[语音]',
        attachments: [{ url: fileUrl, name: '语音消息', mimeType: 'audio/mpeg', duration }],
        status: 'sending',
        receipts: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }

      setMessages(prev => [...prev, localMessage])
      socketRef.current?.sendText(nextChannelId, {
        content: '[语音]',
        messageType: 'voice',
        attachments: localMessage.attachments,
        clientMessageId
      })
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '语音发送失败', icon: 'none' })
    } finally {
      setSending(false)
    }
  }

  const uploadVoiceFile = async (filePath: string, duration: number) => {
    const token = Taro.getStorageSync('token')
    const response = await Taro.uploadFile({
      url: `${api.getBaseUrl()}/api/upload?type=voice`,
      filePath,
      name: 'file',
      formData: { duration },
      header: token ? { Authorization: `Bearer ${token}` } : {}
    })
    const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data
    if (response.statusCode >= 400 || data?.error || !data?.url) {
      throw new Error(data?.error || '上传失败')
    }
    return data.url as string
  }

  const uploadImageFile = async (filePath: string) => {
    const token = Taro.getStorageSync('token')
    const response = await Taro.uploadFile({
      url: `${api.getBaseUrl()}/api/upload?type=chat`,
      filePath,
      name: 'file',
      header: token ? { Authorization: `Bearer ${token}` } : {}
    })
    const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data
    if (response.statusCode >= 400 || data?.error || !data?.url) {
      throw new Error(data?.error || '上传失败')
    }
    return data.url as string
  }

  const playVoiceMessage = (message: ImMessage) => {
    const url = message.attachments?.[0]?.url
    if (!url) return
    const audio = Taro.createInnerAudioContext()
    audio.src = getAssetUrl(url)
    audio.onError(error => {
      console.error(error)
      Taro.showToast({ title: '语音播放失败', icon: 'none' })
    })
    audio.onEnded(() => audio.destroy())
    audio.play()
  }

  const getRecorderManager = () => {
    if (recorderManagerRef.current) {
      return recorderManagerRef.current
    }

    const manager = (Taro as any).getRecorderManager?.()
    recorderManagerRef.current = manager || null
    return recorderManagerRef.current
  }

  const handleVoiceToggle = async () => {
    if (activeCallRef.current) {
      await endVoiceCall(activeCallRef.current.id)
      return
    }

    if (!channelId) {
      Taro.showToast({ title: '聊天通道未连接', icon: 'none' })
      if (gameId) {
        await setupChat(gameId)
      }
      return
    }

    if (!isBrowserVoiceSupported()) {
      Taro.showToast({ title: '当前端暂不支持语音通话', icon: 'none' })
      return
    }

    const peerIds = getVoicePeerIds()
    if (peerIds.length === 0) {
      Taro.showToast({ title: '暂无可通话的麻友', icon: 'none' })
      return
    }

    try {
      setVoiceState('starting')
      setVoiceError('')
      const stream = await ensureLocalVoiceStream()
      const call = await imApi.createCall(channelId)
      setActiveCall(call)
      await Promise.all(peerIds.map(peerId => createOfferForPeer(call, peerId, stream)))
      setVoiceState('connected')
    } catch (error) {
      console.error(error)
      setVoiceError(getVoiceError(error))
      cleanupVoiceSession()
      Taro.showToast({ title: '语音发起失败', icon: 'none' })
    }
  }

  const goToGameDetail = () => {
    if (!gameId) return
    Taro.navigateTo({ url: `/pages/games/detail?id=${gameId}` })
  }

  const handleVoiceCallStarted = (call: VoiceCall) => {
    if (call.createdBy === currentUser?.id) {
      setActiveCall(call)
      return
    }

    if (activeCallRef.current && activeCallRef.current.id !== call.id) {
      return
    }

    setActiveCall(call)
    setVoiceState('ringing')
    setVoiceError('')
    Taro.showModal({
      title: '语音通话',
      content: `${getUserName(call.createdBy)} 发起了语音通话`,
      confirmText: '接听',
      cancelText: '拒绝'
    }).then(async result => {
      if (result.confirm) {
        await acceptVoiceCall(call)
      } else {
        await endVoiceCall(call.id)
      }
    })
  }

  const handleVoiceCallEnded = (call: VoiceCall) => {
    if (activeCallRef.current?.id !== call.id) return
    cleanupVoiceSession()
    Taro.showToast({ title: '语音已结束', icon: 'none' })
  }

  const acceptVoiceCall = async (call: VoiceCall) => {
    try {
      setVoiceState('starting')
      setVoiceError('')
      setActiveCall(call)
      await ensureLocalVoiceStream()
      await flushPendingVoiceSignals(call.id)
      setVoiceState('connected')
    } catch (error) {
      console.error(error)
      setVoiceError(getVoiceError(error))
      await endVoiceCall(call.id)
      Taro.showToast({ title: '接听失败', icon: 'none' })
    }
  }

  const endVoiceCall = async (callId: string) => {
    try {
      setVoiceState('ending')
      await imApi.endCall(callId)
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '结束通话失败', icon: 'none' })
    } finally {
      cleanupVoiceSession()
    }
  }

  const handleVoiceSignal = async (signal: VoiceSignalPayload & { fromUserId: string; sentAt: string }) => {
    if (signal.targetUserId !== currentUser?.id) return

    const call = activeCallRef.current
    if (!call || call.id !== signal.callId || !localStreamRef.current) {
      pendingVoiceSignalsRef.current.push(signal)
      return
    }

    try {
      await applyVoiceSignal(call, signal)
    } catch (error) {
      console.error('Voice signal failed:', error)
      setVoiceError(getVoiceError(error))
    }
  }

  const flushPendingVoiceSignals = async (callId: string) => {
    const pending = pendingVoiceSignalsRef.current
    pendingVoiceSignalsRef.current = []
    for (const signal of pending) {
      if (signal.callId === callId) {
        await handleVoiceSignal(signal)
      } else {
        pendingVoiceSignalsRef.current.push(signal)
      }
    }
  }

  const applyVoiceSignal = async (
    call: VoiceCall,
    signal: VoiceSignalPayload & { fromUserId: string; sentAt: string }
  ) => {
    const stream = await ensureLocalVoiceStream()
    const pc = getPeerConnection(signal.fromUserId, call, stream)
    if (signal.signalType === 'offer') {
      await pc.setRemoteDescription(createSessionDescription(signal.payload))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      sendVoiceSignal(call, signal.fromUserId, 'answer', pickSessionDescription(answer))
      setVoiceState('connected')
      return
    }

    if (signal.signalType === 'answer') {
      await pc.setRemoteDescription(createSessionDescription(signal.payload))
      setVoiceState('connected')
      return
    }

    if (signal.signalType === 'ice-candidate' && signal.payload) {
      await pc.addIceCandidate(createIceCandidate(signal.payload))
      return
    }
  }

  const createOfferForPeer = async (call: VoiceCall, peerId: string, stream: any) => {
    const pc = getPeerConnection(peerId, call, stream)
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    sendVoiceSignal(call, peerId, 'offer', pickSessionDescription(offer))
  }

  const getPeerConnection = (peerId: string, call: VoiceCall, stream: any) => {
    if (peerConnectionsRef.current[peerId]) {
      return peerConnectionsRef.current[peerId]
    }

    const PeerConnection = (globalThis as any).RTCPeerConnection
    const pc = new PeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    })

    stream.getTracks().forEach((track: any) => pc.addTrack(track, stream))
    pc.onicecandidate = (event: any) => {
      if (!event.candidate) return
      sendVoiceSignal(call, peerId, 'ice-candidate', pickIceCandidate(event.candidate))
    }
    pc.ontrack = (event: any) => {
      const remoteStream = event.streams?.[0]
      if (remoteStream) {
        remoteAudiosRef.current[peerId] = attachRemoteAudio(peerId, remoteStream)
      }
    }
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setVoiceState('connected')
      }
      if (pc.connectionState === 'failed') {
        setVoiceError('语音连接失败，请挂断后重试。')
      }
    }

    peerConnectionsRef.current[peerId] = pc
    return pc
  }

  const ensureLocalVoiceStream = async () => {
    if (localStreamRef.current) {
      return localStreamRef.current
    }

    const mediaDevices = (globalThis as any).navigator?.mediaDevices
    const stream = await mediaDevices.getUserMedia({ audio: true, video: false })
    localStreamRef.current = stream
    return stream
  }

  const sendVoiceSignal = (
    call: VoiceCall,
    targetUserId: string,
    signalType: VoiceSignalPayload['signalType'],
    payload: Record<string, unknown>
  ) => {
    socketRef.current?.sendVoiceSignal({
      channelId: call.channelId,
      callId: call.id,
      targetUserId,
      signalType,
      payload
    })
  }

  const toggleVoiceMute = () => {
    const nextMuted = !voiceMuted
    localStreamRef.current?.getAudioTracks?.().forEach((track: any) => {
      track.enabled = !nextMuted
    })
    setVoiceMuted(nextMuted)

    const call = activeCallRef.current
    if (call) {
      getVoicePeerIds().forEach(peerId => {
        sendVoiceSignal(call, peerId, nextMuted ? 'mute' : 'unmute', { muted: nextMuted })
      })
    }
  }

  const cleanupVoiceSession = () => {
    Object.values(peerConnectionsRef.current).forEach((pc: any) => pc.close?.())
    peerConnectionsRef.current = {}

    localStreamRef.current?.getTracks?.().forEach((track: any) => track.stop?.())
    localStreamRef.current = null

    Object.values(remoteAudiosRef.current).forEach((audio: any) => audio.remove?.())
    remoteAudiosRef.current = {}
    pendingVoiceSignalsRef.current = []
    setActiveCall(null)
    setVoiceState('idle')
    setVoiceMuted(false)
  }

  const getVoicePeerIds = () => {
    const ids = participantIdsRef.current.length
      ? participantIdsRef.current
      : (game?.participants || []).map(item => item.userId)
    return ids.filter(id => id && id !== currentUser?.id)
  }

  if (loading) {
    return <View className={styles.loading}>正在进入聊天...</View>
  }

  return (
    <View className={styles['chat-page']}>
      <View className={styles.header}>
        <View className={styles['header-main']}>
          <Text className={styles.title}>{game?.title || '对局聊天'}</Text>
          <Text className={styles.subtitle}>{connectionText(connectionState)}</Text>
        </View>
        <View className={styles['header-actions']}>
          <View className={styles['detail-btn']} onClick={goToGameDetail}>详情</View>
        </View>
      </View>

      <ScrollView className={styles['message-list']} scrollY scrollIntoView={scrollIntoView}>
        {setupError ? (
          <View className={styles['empty-state']}>
            <Text className={styles['empty-title']}>聊天通道暂时不可用</Text>
            <Text className={styles['empty-desc']}>{setupError}</Text>
            <Button className={styles['retry-btn']} onClick={() => gameId && setupChat(gameId)}>
              重试连接
            </Button>
          </View>
        ) : messages.length === 0 ? (
          <View className={styles['empty-state']}>还没有消息，先打个招呼吧</View>
        ) : messages.map(message => {
          const mine = message.senderId === currentUser?.id
          const sender = getUserProfile(message.senderId)
          const senderName = getUserName(message.senderId)
          return (
            <View
              key={message.id}
              id={`message-${message.id}`}
              className={`${styles['message-row']} ${mine ? styles.mine : styles.other}`}
            >
              {!mine && renderAvatar(sender, senderName)}
              <View className={styles['message-body']}>
                <Text className={styles.sender}>{senderName}</Text>
                <View className={styles.bubble}>
                  {message.messageType === 'image' && message.attachments?.[0]?.url ? (
                    <Image className={styles['message-image']} src={getAssetUrl(message.attachments[0].url)} mode='aspectFill' />
                  ) : message.messageType === 'video' && message.attachments?.[0]?.url ? (
                    <View className={styles['message-video']}>
                      <Text className={styles['video-label']}>视频消息</Text>
                      <Text className={styles['video-url']}>{message.attachments[0].url}</Text>
                    </View>
                  ) : message.messageType === 'voice' ? (
                    <View className={styles['voice-message']} onClick={() => playVoiceMessage(message)}>
                      <Text className={styles['voice-play']}>▶</Text>
                      <Text className={styles['voice-duration']}>{message.attachments?.[0]?.duration || 1}"</Text>
                    </View>
                  ) : (
                    <Text className={styles.content}>{message.content}</Text>
                  )}
                </View>
                <Text className={styles.meta}>
                  {formatTimeOnly(message.createdAt)} {mine ? statusText(message.status) : ''}
                </Text>
              </View>
              {mine && renderAvatar(sender, senderName)}
            </View>
          )
        })}
      </ScrollView>

      {false && recording && (
        <View className={styles['recording-mask']}>
          <View className={styles['recording-panel']}>
            <Text className={styles['recording-icon']}>●</Text>
            <Text className={styles['recording-title']}>正在说话</Text>
            <Text className={styles['recording-desc']}>松开发送，上滑取消</Text>
          </View>
        </View>
      )}

      {false && (
      <View className={styles.composer}>
        <View className={styles['composer-icon-btn']} onClick={toggleComposerMode}>
          {composerMode === 'voice' ? '键盘' : '语音'}
        </View>
        {composerMode === 'voice' ? (
          <View
            className={`${styles['voice-hold-btn']} ${recording ? styles.recording : ''}`}
            onTouchStart={startVoiceRecord}
            onTouchEnd={stopVoiceRecord}
            onTouchCancel={cancelVoiceRecord}
          >
            {recording ? '松开发送' : '按住 说话'}
          </View>
        ) : (
          <Input
            className={styles.input}
            placeholder='输入消息'
            value={input}
            confirmType='send'
            onInput={event => setInput(event.detail.value)}
            onConfirm={handleSend}
          />
        )}
        {composerMode === 'text' && input.trim() ? (
          <View className={styles['send-btn']} onClick={handleSend}>
            {channelId ? '发送' : '重试'}
          </View>
        ) : (
          <View className={styles['composer-icon-btn']} onClick={() => setMediaPanelOpen(value => !value)}>+</View>
        )}
      </View>
      )}
      <ChatComposer
        value={input}
        disabled={Boolean(setupError)}
        sending={sending}
        onChange={setInput}
        onSendText={handleSend}
        onSendImage={handleSendImage}
        onSendVoice={sendVoiceMessage}
      />
    </View>
  )

  function getUserName(userId: string): string {
    const profile = getUserProfile(userId)
    return profile?.nickname || (userId === currentUser?.id ? '我' : '麻友')
  }

  function getUserProfile(userId: string): Partial<User> | null {
    if (userId === currentUser?.id) {
      return currentUser
    }
    const participant = game?.participants?.find(item => item.userId === userId)
    return participant?.user || null
  }

  function renderAvatar(user: Partial<User> | null, name: string) {
    if (user?.avatar) {
      return <Image className={styles.avatar} src={getAssetUrl(user.avatar)} mode='aspectFill' />
    }

    return (
      <View className={styles.avatar}>
        <Text>{name.charAt(0) || '麻'}</Text>
      </View>
    )
  }
}

function isBrowserVoiceSupported(): boolean {
  return Boolean((globalThis as any).navigator?.mediaDevices?.getUserMedia)
    && typeof (globalThis as any).RTCPeerConnection !== 'undefined'
}

function attachRemoteAudio(peerId: string, stream: any): any {
  const browserDocument = (globalThis as any).document
  const browserWindow = (globalThis as any).window
  if (!browserDocument || !browserWindow) return null

  const audioMap = browserWindow.__majiangImRemoteAudios || {}
  let audio = audioMap[peerId]
  if (!audio) {
    audio = browserDocument.createElement('audio')
    audio.autoplay = true
    audio.playsInline = true
    audio.style.display = 'none'
    browserDocument.body.appendChild(audio)
    audioMap[peerId] = audio
    browserWindow.__majiangImRemoteAudios = audioMap
  }
  audio.srcObject = stream
  return audio
}

function pickSessionDescription(description: any): Record<string, unknown> {
  return {
    type: description.type,
    sdp: description.sdp
  }
}

function createSessionDescription(payload?: Record<string, unknown>): unknown {
  const SessionDescription = (globalThis as any).RTCSessionDescription
  return SessionDescription ? new SessionDescription(payload) : payload
}

function pickIceCandidate(candidate: any): Record<string, unknown> {
  return candidate.toJSON ? candidate.toJSON() : {
    candidate: candidate.candidate,
    sdpMid: candidate.sdpMid,
    sdpMLineIndex: candidate.sdpMLineIndex
  }
}

function createIceCandidate(payload: Record<string, unknown>): unknown {
  const IceCandidate = (globalThis as any).RTCIceCandidate
  return IceCandidate ? new IceCandidate(payload) : payload
}

function voiceStateText(state: VoiceState): string {
  const text: Record<VoiceState, string> = {
    idle: '语音未开始',
    starting: '正在连接语音',
    ringing: '等待接听',
    connected: '语音通话中',
    ending: '正在结束'
  }
  return text[state]
}

function getVoiceError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error || '')
  if (/permission|denied|NotAllowed/i.test(message)) {
    return '麦克风权限被拒绝，请允许浏览器使用麦克风。'
  }
  if (/not found|device/i.test(message)) {
    return '没有找到可用麦克风。'
  }
  return message || '语音连接失败，请稍后重试。'
}

function upsertMessage(messages: ImMessage[], nextMessage: ImMessage): ImMessage[] {
  const index = messages.findIndex(message =>
    message.id === nextMessage.id || (
      nextMessage.clientMessageId
      && message.clientMessageId === nextMessage.clientMessageId
    )
  )
  if (index < 0) {
    return [...messages, nextMessage]
  }

  const copy = [...messages]
  copy[index] = nextMessage
  return copy
}

function connectionText(state: ImReconnectState): string {
  const text: Record<ImReconnectState, string> = {
    connected: '已连接',
    disconnected: '已断开',
    reconnecting: '重连中',
    failed: '重连失败'
  }
  return text[state]
}

function statusText(status: string): string {
  const text: Record<string, string> = {
    sending: '发送中',
    sent: '已发送',
    delivered: '已送达',
    read: '已读',
    failed: '发送失败',
    revoked: '已撤回'
  }
  return text[status] || ''
}

function getChatSetupError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error || '')
  if (/fail|refused|network|timeout|request/i.test(message)) {
    return 'IM 服务没有连上，请确认独立 IM 服务已运行，或稍后再试。'
  }

  return message || '创建房间聊天通道失败，请稍后重试。'
}

function getAssetUrl(url: string) {
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
    return url
  }

  return `${api.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`
}
