import { View, Text, Input, Button } from '@tarojs/components'
import Taro, { useRouter, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Game } from '../../types'
import api from '../../utils/request'
import styles from './review.module.scss'

interface PlayerReview {
  honesty: number
  personality: number
  skill: number
  comment: string
}

interface MerchantReview {
  environment: number
  service: number
  catering: number
  comment: string
}

export default function GameReviewPage() {
  const router = useRouter()
  const [game, setGame] = useState<Game | null>(null)
  const [loading, setLoading] = useState(true)
  const [merchantReview, setMerchantReview] = useState<MerchantReview>({
    environment: 5,
    service: 5,
    catering: 5,
    comment: ''
  })
  const [playerReviews, setPlayerReviews] = useState<{ [key: string]: PlayerReview }>({})
  const [submitting, setSubmitting] = useState(false)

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
      
      if (res.participants) {
        const userInfo = Taro.getStorageSync('userInfo')
        const initialReviews: { [key: string]: PlayerReview } = {}
        res.participants
          .filter(p => p.userId !== userInfo?.id)
          .forEach(p => {
            initialReviews[p.userId] = {
              honesty: 5,
              personality: 5,
              skill: 5,
              comment: ''
            }
          })
        setPlayerReviews(initialReviews)
      }
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleMerchantRatingChange = (field: keyof MerchantReview, value: number | string) => {
    setMerchantReview(prev => ({ ...prev, [field]: value }))
  }

  const handlePlayerRatingChange = (userId: string, field: keyof PlayerReview, value: number | string) => {
    setPlayerReviews(prev => ({
      ...prev,
      [userId]: { ...prev[userId], [field]: value }
    }))
  }

  const handleSubmit = async () => {
    if (!game) return
    
    setSubmitting(true)
    try {
      const reviewData: any = {}
      
      if (game.merchantId && merchantReview) {
        reviewData.merchantReview = {
          environment: merchantReview.environment,
          service: merchantReview.service,
          catering: merchantReview.catering,
          comment: merchantReview.comment || ''
        }
      }
      
      if (Object.keys(playerReviews).length > 0) {
        reviewData.playerReviews = Object.entries(playerReviews).map(([userId, data]) => ({
          userId,
          honesty: data.honesty,
          personality: data.personality,
          skill: data.skill,
          comment: data.comment || ''
        }))
      }
      
      await api.post(`/api/games/${game.id}/review`, reviewData)
      Taro.showToast({ title: '评价成功', icon: 'success' })
      setTimeout(() => {
        Taro.navigateBack({ delta: 2 })
      }, 1500)
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '评价失败', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }

  const renderStars = (rating: number, onChange?: (rating: number) => void) => {
    return (
      <View className={styles.stars}>
        {[1, 2, 3, 4, 5].map(star => (
          <Text
            key={star}
            className={`${styles.star} ${star <= rating ? styles.active : ''}`}
            onClick={() => onChange?.(star)}
          >
            ★
          </Text>
        ))}
      </View>
    )
  }

  const renderRatingItem = (label: string, rating: number, onChange: (rating: number) => void) => {
    return (
      <View className={styles['rating-item']}>
        <Text className={styles['rating-label']}>{label}</Text>
        {renderStars(rating, onChange)}
      </View>
    )
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  if (!game) {
    return <View className={styles['empty-state']}>对局不存在</View>
  }

  const userInfo = Taro.getStorageSync('userInfo')
  const otherParticipants = game.participants?.filter(p => p.userId !== userInfo?.id) || []

  return (
    <View className={styles['review-page']}>
      <View className={styles['page-header']}>
        <Text className={styles['page-title']}>评价</Text>
        <Text className={styles['game-title']}>{game.title}</Text>
      </View>

      {game.merchantId && (
        <View className={styles.section}>
          <View className={styles['section-title']}>🏪 商家评价</View>
          <View className={styles['review-card']}>
            {renderRatingItem('环境', merchantReview.environment, (v) => handleMerchantRatingChange('environment', v))}
            {renderRatingItem('服务', merchantReview.service, (v) => handleMerchantRatingChange('service', v))}
            {renderRatingItem('餐饮配套', merchantReview.catering, (v) => handleMerchantRatingChange('catering', v))}
            <Input
              className={styles['comment-input']}
              placeholder='评价商家的整体体验（可选）'
              maxlength={200}
              value={merchantReview.comment}
              onInput={(e) => handleMerchantRatingChange('comment', e.detail.value)}
            />
          </View>
        </View>
      )}

      {otherParticipants.length > 0 && (
        <View className={styles.section}>
          <View className={styles['section-title']}>👥 麻友评价</View>
          <View className={styles['review-list']}>
            {otherParticipants.map(p => (
              <View key={p.id} className={`${styles['review-card']} ${styles['player-review']}`}>
                <View className={styles['player-header']}>
                  <View className={styles['player-avatar']}>
                    <Text>{p.user?.nickname?.charAt(0) || '?'}</Text>
                  </View>
                  <Text className={styles['player-name']}>{p.user?.nickname || '未知用户'}</Text>
                </View>
                <View className={styles['rating-list']}>
                  {renderRatingItem('诚信', playerReviews[p.userId]?.honesty || 5, (v) => handlePlayerRatingChange(p.userId, 'honesty', v))}
                  {renderRatingItem('性格', playerReviews[p.userId]?.personality || 5, (v) => handlePlayerRatingChange(p.userId, 'personality', v))}
                  {renderRatingItem('麻将技术', playerReviews[p.userId]?.skill || 5, (v) => handlePlayerRatingChange(p.userId, 'skill', v))}
                </View>
                <Input
                  className={styles['comment-input']}
                  placeholder='评价这位麻友的表现（可选）'
                  maxlength={200}
                  value={playerReviews[p.userId]?.comment || ''}
                  onInput={(e) => handlePlayerRatingChange(p.userId, 'comment', e.detail.value)}
                />
              </View>
            ))}
          </View>
        </View>
      )}

      <View className={styles['tips-section']}>
        <Text className={styles['tips-text']}>您的评价将帮助其他用户做出更好的选择，请客观公正地评价。</Text>
      </View>

      <View className={styles['action-section']}>
        <Button
          className={styles['submit-btn']}
          onClick={handleSubmit}
          loading={submitting}
          disabled={submitting}
        >
          提交评价
        </Button>
      </View>
    </View>
  )
}
