import { View, Text, Button, Input } from '@tarojs/components'
import Taro, { useRouter, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Game } from '../../types'
import api from '../../utils/request'
import styles from './finish.module.scss'

export default function GameFinishPage() {
  const router = useRouter()
  const [game, setGame] = useState<Game | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [scores, setScores] = useState<Record<string, string>>({})

  useDidShow(() => {
    if (router.params.id) {
      fetchGame(router.params.id)
    }
  })

  const fetchGame = async (id: string) => {
    try {
      setLoading(true)
      const res = await api.get<Game>(`/api/games/${id}`)
      setGame(res)
      const nextScores: Record<string, string> = {}
      ;(res.participants || []).forEach(participant => {
        nextScores[participant.id] = String(participant.score || 0)
      })
      setScores(nextScores)
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleFinish = async () => {
    if (!game) return
    
    const { confirm } = await Taro.showModal({
      title: '确认结束',
      content: '确定要结束这个对局吗？结束后将对商家和参与者进行评价。'
    })
    
    if (!confirm) return
    
    setSubmitting(true)
    try {
      await api.post(`/api/games/${game.id}/finish`, {
        scores: (game.participants || []).map(participant => ({
          participantId: participant.id,
          userId: participant.userId,
          score: Number(scores[participant.id] || 0),
          baseScore: Number(scores[participant.id] || 0),
          bonusScore: 0,
          penaltyScore: 0,
          detail: { source: 'finish-page' },
        })),
        replayEvents: [{
          eventType: 'SCORE_CONFIRMED',
          title: '确认结算分数',
          detail: '创建者在结束对局页录入每位玩家分数',
        }],
      })
      Taro.showToast({ title: '对局已结束', icon: 'success' })
      setTimeout(() => {
        Taro.redirectTo({ url: `/pages/games/review?id=${game.id}` })
      }, 1500)
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  if (!game) {
    return <View className={styles['empty-state']}>对局不存在</View>
  }

  return (
    <View className={styles['finish-page']}>
      <View className={styles['page-header']}>
        <Text className={styles['page-title']}>结束对局</Text>
        <Text className={styles['game-title']}>{game.title}</Text>
      </View>

      <View className={styles.section}>
        <View className={styles['section-title']}>对局信息</View>
        <View className={styles['info-list']}>
          <View className={styles['info-item']}>
            <Text className={styles['info-label']}>对局状态</Text>
            <Text className={`${styles['info-value']} ${styles['status-ongoing']}`}>进行中</Text>
          </View>
          <View className={styles['info-item']}>
            <Text className={styles['info-label']}>参与人数</Text>
            <Text className={styles['info-value']}>{game.currentPlayers}人</Text>
          </View>
          {game.location && (
            <View className={styles['info-item']}>
              <Text className={styles['info-label']}>对局地点</Text>
              <Text className={styles['info-value']}>{game.location}</Text>
            </View>
          )}
        </View>
      </View>

      <View className={styles.section}>
        <View className={styles['section-title']}>参与者</View>
        <View className={styles['participant-list']}>
          {game.participants?.map(p => (
            <View key={p.id} className={styles['participant-item']}>
              <View className={styles['participant-avatar']}>
                <Text>{p.user?.nickname?.charAt(0) || '?'}</Text>
              </View>
              <View className={styles['participant-info']}>
                <Text className={styles['participant-name']}>{p.user?.nickname || '未知用户'}</Text>
                {p.isCreator && <View className={styles.badge}>创建者</View>}
              </View>
              <Input
                className={styles['score-input']}
                type='number'
                value={scores[p.id] || '0'}
                onInput={event => setScores(prev => ({ ...prev, [p.id]: event.detail.value }))}
              />
            </View>
          ))}
        </View>
      </View>

      <View className={styles['tips-section']}>
        <Text className={styles['tips-icon']}>💡</Text>
        <Text className={styles['tips-text']}>结束后您将对商家和其他参与者进行评价，请确认所有参与者都已到场。</Text>
      </View>

      <View className={styles['action-section']}>
        <Button 
          className={styles['finish-btn']}
          onClick={handleFinish}
          loading={submitting}
          disabled={submitting}
        >
          确认结束对局
        </Button>
      </View>
    </View>
  )
}
