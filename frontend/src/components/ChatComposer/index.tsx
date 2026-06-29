import { View, Text, Input } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useRef, useState } from 'react'
import styles from './index.module.scss'

type ComposerMode = 'text' | 'voice'
type PanelType = 'emoji' | 'more' | null
type ImageSource = 'album' | 'camera'

interface ChatComposerProps {
  value: string
  disabled?: boolean
  sending?: boolean
  placeholder?: string
  onChange: (value: string) => void
  onSendText: () => void
  onSendImage: (filePath: string, source: ImageSource) => Promise<void> | void
  onSendVoice?: (filePath: string, duration: number) => Promise<void> | void
}

const recentEmojis = ['😎', '👌', '😂', '👍', '🥺', '😁', '🤫', '😳']
const emojis = [
  '🙂', '😢', '😍', '😳', '😎', '😭', '😴', '😬',
  '😌', '😖', '😡', '😠', '😉', '😁', '😱', '🙁',
  '🥺', '😆', '🥲', '🤭', '😊', '😮', '😋', '😇',
  '😅', '🤣', '😄', '😃', '😏', '🤔', '🙄', '😤'
]

export default function ChatComposer({
  value,
  disabled = false,
  sending = false,
  placeholder = '输入消息',
  onChange,
  onSendText,
  onSendImage,
  onSendVoice
}: ChatComposerProps) {
  const [mode, setMode] = useState<ComposerMode>('text')
  const [panel, setPanel] = useState<PanelType>(null)
  const [recording, setRecording] = useState(false)
  const recorderManagerRef = useRef<any>(null)
  const recordStartedAtRef = useRef(0)
  const recordingCancelledRef = useRef(false)

  const canSendText = value.trim().length > 0 && !disabled && !sending

  const toggleMode = () => {
    setMode(prev => prev === 'text' ? 'voice' : 'text')
    setPanel(null)
  }

  const togglePanel = (nextPanel: Exclude<PanelType, null>) => {
    setMode('text')
    setPanel(prev => prev === nextPanel ? null : nextPanel)
  }

  const appendEmoji = (emoji: string) => {
    onChange(`${value}${emoji}`)
  }

  const chooseImage = async (source: ImageSource) => {
    if (disabled || sending) return

    try {
      const result = await Taro.chooseImage({
        count: source === 'album' ? 9 : 1,
        sizeType: ['compressed'],
        sourceType: [source]
      })
      for (const filePath of result.tempFilePaths || []) {
        await onSendImage(filePath, source)
      }
      setPanel(null)
    } catch (error) {
      if (!isCancelError(error)) {
        console.error(error)
        Taro.showToast({ title: '选择图片失败', icon: 'none' })
      }
    }
  }

  const startRecord = () => {
    if (disabled || sending || !onSendVoice) return

    const recorder = getRecorderManager()
    if (!recorder) {
      Taro.showToast({ title: '当前端暂不支持录音', icon: 'none' })
      return
    }

    recorder.offStop?.()
    recorder.offError?.()
    recorder.onStop?.((result: any) => {
      void handleRecordStop(result)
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

  const stopRecord = () => {
    if (!recording) return
    getRecorderManager()?.stop()
  }

  const cancelRecord = () => {
    if (!recording) return
    recordingCancelledRef.current = true
    getRecorderManager()?.stop()
  }

  const handleRecordStop = async (result: any) => {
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

    await onSendVoice?.(result.tempFilePath, Math.max(1, Math.round(durationMs / 1000)))
  }

  const getRecorderManager = () => {
    if (recorderManagerRef.current) {
      return recorderManagerRef.current
    }

    const manager = (Taro as any).getRecorderManager?.()
    recorderManagerRef.current = manager || null
    return recorderManagerRef.current
  }

  return (
    <View className={styles.composer}>
      {recording && (
        <View className={styles['recording-mask']}>
          <View className={styles['recording-panel']}>
            <Text className={styles['recording-icon']}>●</Text>
            <Text className={styles['recording-title']}>正在说话</Text>
            <Text className={styles['recording-desc']}>松开发送，上滑取消</Text>
          </View>
        </View>
      )}

      <View className={styles.bar}>
        <View className={styles['icon-btn']} onClick={toggleMode}>
          {mode === 'voice' ? (
            <Text className={styles['keyboard-icon']}>⌨</Text>
          ) : (
            <View className={styles['mic-icon']}>
              <View className={styles['mic-head']} />
              <View className={styles['mic-neck']} />
              <View className={styles['mic-base']} />
            </View>
          )}
        </View>

        {mode === 'voice' ? (
          <View
            className={`${styles['voice-btn']} ${recording ? styles.recording : ''}`}
            onTouchStart={startRecord}
            onTouchEnd={stopRecord}
            onTouchCancel={cancelRecord}
          >
            <Text>{recording ? '松开 发送' : '按住 说话'}</Text>
          </View>
        ) : (
          <View className={styles['input-wrap']}>
            <Input
              className={styles.input}
              value={value}
              disabled={disabled}
              confirmType='send'
              placeholder={disabled ? '' : placeholder}
              onInput={event => onChange(event.detail.value)}
              onConfirm={onSendText}
            />
            <Text className={styles['mic-mark']}>⌕</Text>
          </View>
        )}

        <View className={`${styles['icon-btn']} ${panel === 'emoji' ? styles.active : ''}`} onClick={() => togglePanel('emoji')}>
          <Text>☺</Text>
        </View>

        {canSendText ? (
          <View className={styles['send-btn']} onClick={onSendText}>
            <Text>发送</Text>
          </View>
        ) : (
          <View className={`${styles['icon-btn']} ${panel === 'more' ? styles.active : ''}`} onClick={() => togglePanel('more')}>
            <Text>＋</Text>
          </View>
        )}
      </View>

      {panel === 'emoji' && (
        <View className={styles['emoji-panel']}>
          <View className={styles['emoji-tabs']}>
            <Text className={styles['emoji-tab']}>⌕</Text>
            <Text className={`${styles['emoji-tab']} ${styles.active}`}>☺</Text>
            <Text className={styles['emoji-tab']}>♡</Text>
            <Text className={styles['emoji-tab']}>✌</Text>
          </View>
          <Text className={styles['panel-title']}>最近使用</Text>
          <View className={styles['emoji-grid']}>
            {recentEmojis.map(emoji => (
              <Text key={`recent-${emoji}`} className={styles.emoji} onClick={() => appendEmoji(emoji)}>{emoji}</Text>
            ))}
          </View>
          <Text className={styles['panel-title']}>所有表情</Text>
          <View className={styles['emoji-grid']}>
            {emojis.map((emoji, index) => (
              <Text key={`${emoji}-${index}`} className={styles.emoji} onClick={() => appendEmoji(emoji)}>{emoji}</Text>
            ))}
          </View>
        </View>
      )}

      {panel === 'more' && (
        <View className={styles['more-panel']}>
          <View className={styles['action-grid']}>
            <View className={styles['action-item']} onClick={() => chooseImage('album')}>
              <View className={styles['action-icon']}><Text>▧</Text></View>
              <Text className={styles['action-label']}>相册</Text>
            </View>
            <View className={styles['action-item']} onClick={() => chooseImage('camera')}>
              <View className={styles['action-icon']}><Text>◙</Text></View>
              <Text className={styles['action-label']}>拍摄</Text>
            </View>
            <View className={styles['action-item']} onClick={() => showComingSoon('位置')}>
              <View className={styles['action-icon']}><Text>⌖</Text></View>
              <Text className={styles['action-label']}>位置</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}

function showComingSoon(label: string) {
  Taro.showToast({ title: `${label}暂未开放`, icon: 'none' })
}

function isCancelError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || '')
  return /cancel|abort|fail cancel/i.test(message)
}
