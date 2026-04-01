import { View, Text, Image } from '@tarojs/components'
import Taro, { useRouter, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import api from '../../utils/request'
import { formatTime } from '../../utils/format'
import styles from './reviews.module.scss'

interface MerchantReview {
  id: string
  userId: string
  user?: {
    id: string
    nickname: string
    avatar: string
  }
  rating: number
  environmentRating?: number
  serviceRating?: number
  facilityRating?: number
  comment?: string
  reply?: string
  repliedAt?: string
  createdAt: string
}

export default function MerchantReviewsPage() {
  const router = useRouter()
  const [reviews, setReviews] = useState<MerchantReview[]>([])
  const [loading, setLoading] = useState(true)
  const [merchantName, setMerchantName] = useState('')

  useDidShow(() => {
    if (router.params.id) {
      fetchReviews(router.params.id)
    }
  })

  const fetchReviews = async (merchantId: string) => {
    try {
      setLoading(true)
      const res = await api.get<{ reviews: MerchantReview[], merchant?: { name: string } }>(`/api/merchants/${merchantId}/reviews`)
      setReviews(res.reviews || [])
      setMerchantName(res.merchant?.name || '')
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const renderStars = (rating: number) => {
    return (
      <View className={styles.stars}>
        {[1, 2, 3, 4, 5].map(star => (
          <Text key={star} className={`${styles.star} ${star <= rating ? styles.active : ''}`}>★</Text>
        ))}
      </View>
    )
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  return (
    <View className={styles['reviews-page']}>
      <View className={styles.header}>
        <Text className={styles.title}>{merchantName} - 用户评价</Text>
        <Text className={styles.count}>共{reviews.length}条评价</Text>
      </View>

      {reviews.length === 0 ? (
        <View className={styles['empty-state']}>
          <Text className={styles['empty-icon']}>📝</Text>
          <Text className={styles['empty-text']}>暂无评价</Text>
        </View>
      ) : (
        <View className={styles['review-list']}>
          {reviews.map(review => (
            <View key={review.id} className={styles['review-card']}>
              <View className={styles['review-header']}>
                <View className={styles['user-info']}>
                  <Image 
                    className={styles['user-avatar']} 
                    src={review.user?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'}
                  />
                  <Text className={styles['user-name']}>{review.user?.nickname || '匿名用户'}</Text>
                </View>
                <Text className={styles['review-time']}>{formatTime(review.createdAt)}</Text>
              </View>
              
              <View className={styles['rating-section']}>
                <View className={styles['rating-row']}>
                  <Text className={styles['rating-label']}>综合评分</Text>
                  {renderStars(review.rating)}
                </View>
                {review.environmentRating && (
                  <View className={styles['rating-row']}>
                    <Text className={styles['rating-label']}>环境</Text>
                    {renderStars(review.environmentRating)}
                  </View>
                )}
                {review.serviceRating && (
                  <View className={styles['rating-row']}>
                    <Text className={styles['rating-label']}>服务</Text>
                    {renderStars(review.serviceRating)}
                  </View>
                )}
                {review.facilityRating && (
                  <View className={styles['rating-row']}>
                    <Text className={styles['rating-label']}>设施</Text>
                    {renderStars(review.facilityRating)}
                  </View>
                )}
              </View>
              
              {review.comment && (
                <View className={styles['comment-section']}>
                  <Text className={styles['comment-text']}>{review.comment}</Text>
                </View>
              )}
              
              {review.reply && (
                <View className={styles['reply-section']}>
                  <Text className={styles['reply-label']}>商家回复：</Text>
                  <Text className={styles['reply-text']}>{review.reply}</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
