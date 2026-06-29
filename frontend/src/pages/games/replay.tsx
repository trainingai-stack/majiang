import { View, Text } from '@tarojs/components'
import { useDidShow, useRouter } from '@tarojs/taro'
import { useState } from 'react'
import { GameReplayEvent } from '../../types'
import api from '../../utils/request'
import styles from './settlement.module.scss'

export default function ReplayPage() {
  const router = useRouter()
  const gameId = router.params.id || ''
  const [events, setEvents] = useState<GameReplayEvent[]>([])
  const [loading, setLoading] = useState(true)

  useDidShow(() => {
    if (gameId) fetchReplay()
  })

  const fetchReplay = async () => {
    try {
      setLoading(true)
      const res = await api.get<{ events: GameReplayEvent[] }>(`/api/games/${gameId}/replay`)
      setEvents(res.events || [])
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  return (
    <View className={styles.page}>
      <View className={styles.header}>
        <Text className={styles.title}>回放追溯</Text>
        <Text className={styles.subtitle}>关键操作、异常提示和结算动作会按时间线留痕。</Text>
      </View>

      <View className={styles.panel}>
        {events.length === 0 ? (
          <View className={styles.empty}>暂无回放记录</View>
        ) : events.map(event => (
          <View key={`${event.source}-${event.id}`} className={styles.timelineRow}>
            <View className={styles.dot} />
            <View className={styles.info}>
              <Text className={styles.name}>{event.title}</Text>
              <Text className={styles.meta}>{event.eventType} · {formatTime(event.occurredAt)}</Text>
              {!!event.detail && <Text className={styles.detail}>{event.detail}</Text>}
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}

function formatTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${date.getMonth() + 1}-${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}
