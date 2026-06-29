import { View, Text, Input, Button, ScrollView, Image } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useEffect, useMemo, useRef, useState } from 'react'
import { User } from '../../types'
import api from '../../utils/request'
import imApi, { createImSocket, ImMessage, ImReconnectState } from '../../utils/im'
import { formatTimeOnly } from '../../utils/format'
import ChatComposer from '../../components/ChatComposer'
import styles from './direct-chat.module.scss'

export default function DirectChatPage() {
  const router = useRouter()
  const channelId = router.params.channelId || ''
  const peerId = router.params.peerId || ''
  const peerName = decodeURIComponent(router.params.name || '麻友')
  const peerAvatar = decodeURIComponent(router.params.avatar || '')
  const socketRef = useRef<ReturnType<typeof createImSocket> | null>(null)
  const [messages, setMessages] = useState<ImMessage[]>([])
  const [input, setInput] = useState('')
  const [mediaPanelOpen, setMediaPanelOpen] = useState(false)
  const [mediaUrl, setMediaUrl] = useState('')
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [setupError, setSetupError] = useState('')
  const [connectionState, setConnectionState] = useState<ImReconnectState>('disconnected')

  const currentUser = useMemo(() => Taro.getStorageSync('userInfo') as User | null, [])
  const scrollIntoView = messages.length > 0 ? `direct-message-${messages[messages.length - 1].id}` : ''

  useEffect(() => {
    setup()
    return () => {
      socketRef.current?.close()
      socketRef.current = null
    }
  }, [channelId])

  useEffect(() => {
    Taro.setNavigationBarTitle({ title: peerName || '私聊' })
  }, [peerName])

  const setup = async () => {
    if (!channelId) {
      setSetupError('缺少私聊通道，请先通过打招呼申请。')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setSetupError('')
      const channel = await imApi.getChannel(channelId)
      if (peerId && channel.type === 'direct' && channel.metadata?.directStatus !== 'accepted') {
        setSetupError('对方同意好友申请后才能继续私聊')
        return
      }
      const [history, blockedUsers] = await Promise.all([
        imApi.listMessages(channelId, 100),
        imApi.listBlockedUsers().catch(() => [])
      ])
      setMessages(history)
      setBlocked(Boolean(peerId && blockedUsers.some(item => item.targetUserId === peerId)))
      connectSocket()
    } catch (error: any) {
      console.error(error)
      setSetupError(error.message || '进入私聊失败')
    } finally {
      setLoading(false)
    }
  }

  const connectSocket = () => {
    socketRef.current?.close()
    socketRef.current = createImSocket({
      onReconnectState: ({ state }) => setConnectionState(state),
      onReady: () => {
        socketRef.current?.joinChannel(channelId)
      },
      onMessage: (message) => {
        if (message.channelId !== channelId) return
        setMessages(prev => upsertMessage(prev, message))
        if (message.senderId !== currentUser?.id) {
          socketRef.current?.markRead(channelId, message.id)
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
      onChannelEvent: (event, data) => {
        if (event === 'direct.user_blocked') {
          const payload = data as { ownerId?: string; targetUserId?: string }
          if (payload.ownerId === currentUser?.id && payload.targetUserId === peerId) {
            setBlocked(true)
          }
        }
      },
      onError: error => console.error('Direct IM socket error:', error)
    })
  }

  const handleSend = async () => {
    const content = input.trim()
    if (!content || sending || !channelId || blocked) return

    const clientMessageId = `direct-${Date.now()}`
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
    if (!channelId || sending || blocked) return

    setSending(true)
    try {
      const fileUrl = await uploadImageFile(filePath)
      const clientMessageId = `direct-image-${Date.now()}`
      const localMessage: ImMessage = {
        id: clientMessageId,
        channelId,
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
      socketRef.current?.sendText(channelId, {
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

  const sendVoiceMessage = async (filePath: string, duration: number) => {
    if (!channelId || sending || blocked) return

    setSending(true)
    try {
      const fileUrl = await uploadVoiceFile(filePath, duration)
      const clientMessageId = `direct-voice-${Date.now()}`
      const localMessage: ImMessage = {
        id: clientMessageId,
        channelId,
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
      socketRef.current?.sendText(channelId, {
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

  const handleSendMedia = async () => {
    const url = mediaUrl.trim()
    if (!url || sending || !channelId || blocked) return

    const clientMessageId = `direct-media-${Date.now()}`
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

  const toggleBlock = async () => {
    if (!peerId) return

    if (!blocked) {
      const result = await Taro.showModal({
        title: '拉黑确认',
        content: `拉黑后，你和 ${peerName} 将不能继续私聊，对方也会从后续推荐里过滤。`,
        confirmText: '拉黑',
        confirmColor: '#dc2626'
      })
      if (!result.confirm) return

      try {
        await imApi.blockUser({ targetUserId: peerId, reason: '私聊拉黑' })
        await api.post('/api/users/blacklist', { targetId: peerId, reason: '私聊拉黑' }, { showError: false }).catch(() => undefined)
        setBlocked(true)
        Taro.showToast({ title: '已拉黑', icon: 'success' })
      } catch (error: any) {
        Taro.showToast({ title: error.message || '拉黑失败', icon: 'none' })
      }
      return
    }

    const result = await Taro.showModal({
      title: '解除拉黑',
      content: `解除后可以继续和 ${peerName} 私聊。`,
      confirmText: '解除'
    })
    if (!result.confirm) return

    try {
      await imApi.unblockUser(peerId)
      await api.delete(`/api/users/blacklist/${peerId}`, undefined, { showError: false }).catch(() => undefined)
      setBlocked(false)
      Taro.showToast({ title: '已解除', icon: 'success' })
    } catch (error: any) {
      Taro.showToast({ title: error.message || '解除失败', icon: 'none' })
    }
  }

  const reportPeer = async () => {
    if (!peerId) return
    const result = await Taro.showModal({
      title: '举报骚扰',
      content: `确认举报 ${peerName} 的私聊骚扰行为？系统会扣减对方信用分并记录处理。`,
      confirmText: '举报',
      confirmColor: '#dc2626'
    })
    if (!result.confirm) return

    try {
      await api.post('/api/reports', {
        targetId: peerId,
        reason: 'HARASSMENT',
        description: `私聊通道 ${channelId} 中存在骚扰行为`
      })
      Taro.showToast({ title: '已举报', icon: 'success' })
    } catch (error) {
      console.error(error)
    }
  }

  if (loading) {
    return <View className={styles.loading}>正在进入私聊...</View>
  }

  return (
    <View className={styles['direct-chat-page']}>
      <ScrollView className={styles['message-list']} scrollY scrollIntoView={scrollIntoView}>
        {!setupError && (
          <View className={`${styles['status-strip']} ${blocked ? styles.blocked : ''}`}>
            <Text>{blocked ? '已拉黑，私聊已阻断' : connectionText(connectionState)}</Text>
          </View>
        )}
        {setupError ? (
          <View className={styles['empty-state']}>
            <Text className={styles['empty-title']}>私聊不可用</Text>
            <Text className={styles['empty-desc']}>{setupError}</Text>
            <Button className={styles['retry-btn']} onClick={setup}>重试</Button>
          </View>
        ) : messages.length === 0 ? (
          <View className={styles['empty-state']}>
            <Text className={styles['empty-title']}>还没有消息</Text>
            <Text className={styles['empty-desc']}>发一句问候，开始聊这局麻将。</Text>
          </View>
        ) : messages.map(message => {
          const mine = message.senderId === currentUser?.id
          const senderName = getSenderName(message.senderId)
          const senderAvatar = getSenderAvatar(message.senderId)
          return (
            <View
              key={message.id}
              id={`direct-message-${message.id}`}
              className={`${styles['message-row']} ${mine ? styles.mine : styles.other}`}
            >
              {!mine && renderAvatar(senderAvatar, senderName)}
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
              {mine && renderAvatar(senderAvatar, senderName)}
            </View>
          )
        })}
      </ScrollView>

      {false && (
      <View className={styles.composer}>
        <Button className={styles['media-btn']} onClick={() => setMediaPanelOpen(value => !value)}>
          {mediaPanelOpen ? '×' : '+'}
        </Button>
        <Input
          className={styles.input}
          placeholder={blocked ? '已拉黑，不能发送消息' : '输入消息'}
          value={input}
          disabled={blocked}
          confirmType='send'
          onInput={event => setInput(event.detail.value)}
          onConfirm={handleSend}
        />
        <Button className={styles['send-btn']} disabled={!input.trim() || Boolean(setupError) || blocked} onClick={handleSend}>
          发送
        </Button>
      </View>
      )}
      <ChatComposer
        value={input}
        disabled={Boolean(setupError) || blocked}
        sending={sending}
        placeholder={blocked ? '已拉黑，不能发送消息' : '输入消息'}
        onChange={setInput}
        onSendText={handleSend}
        onSendImage={handleSendImage}
        onSendVoice={sendVoiceMessage}
      />
    </View>
  )

  function getSenderName(senderId: string): string {
    if (senderId === currentUser?.id) {
      return currentUser?.nickname || '我'
    }
    return peerName || '麻友'
  }

  function getSenderAvatar(senderId: string): string {
    if (senderId === currentUser?.id) {
      return currentUser?.avatar || ''
    }
    return peerAvatar
  }

  function renderAvatar(avatar: string, name: string) {
    if (avatar) {
      return <Image className={styles.avatar} src={getAssetUrl(avatar)} mode='aspectFill' />
    }

    return (
      <View className={styles.avatar}>
        <Text>{name.charAt(0) || '麻'}</Text>
      </View>
    )
  }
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

function getAssetUrl(url: string) {
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
    return url
  }

  return `${api.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`
}
