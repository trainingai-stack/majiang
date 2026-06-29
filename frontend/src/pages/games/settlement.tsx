import { View, Text } from '@tarojs/components'
import { useDidShow, useRouter } from '@tarojs/taro'
import { useState } from 'react'
import { GameSettlementItem } from '../../types'
import api from '../../utils/request'
import styles from './settlement.module.scss'

export default function SettlementPage() {
  const router = useRouter()
  const gameId = router.params.id || ''
  const [title, setTitle] = useState('')
  const [items, setItems] = useState<GameSettlementItem[]>([])
  const [loading, setLoading] = useState(true)

  useDidShow(() => {
    if (gameId) fetchSettlement()
  })

  const fetchSettlement = async () => {
    try {
      setLoading(true)
      const res = await api.get<{ title: string; items: GameSettlementItem[] }>(`/api/games/${gameId}/settlement`)
      setTitle(res.title)
      setItems(res.items || [])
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
        <Text className={styles.title}>结算明细</Text>
        <Text className={styles.subtitle}>{title}</Text>
      </View>

      <View className={styles.panel}>
        {items.length === 0 ? (
          <View className={styles.empty}>暂无结算明细</View>
        ) : items.map(item => (
          <View key={item.participantId} className={styles.row}>
            <View className={styles.rank}>{item.rank || '-'}</View>
            <View className={styles.info}>
              <Text className={styles.name}>{item.user?.nickname || '麻友'}</Text>
              <Text className={styles.meta}>基础 {item.baseScore} · 奖励 {item.bonusScore} · 扣分 {item.penaltyScore}</Text>
            </View>
            <Text className={`${styles.score} ${item.isWinner ? styles.winner : ''}`}>{item.totalScore}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}
