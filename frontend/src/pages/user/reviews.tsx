import { View, Text } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Review } from '../../types'
import api from '../../utils/request'
import { formatRelativeTime } from '../../utils/format'
import styles from './reviews.module.scss'

export default function UserReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ avgRating: 0, total: 0 })

  useDidShow(() => {
    fetchReviews()
  })

  const fetchReviews = async () => {
    try {
      setLoading(true)
      const res = await api.get<{ reviews: Review[] }>('/api/users/reviews')
      setReviews(res.reviews || [])
      
      if (res.reviews && res.reviews.length > 0) {
        const avg = res.reviews.reduce((sum, r) => sum + r.rating, 0) / res.reviews.length
        setStats({ avgRating: avg, total: res.reviews.length })
      }
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className={styles['reviews-page']}>
      <View className={styles['page-header']}>
        <Text className={styles['page-title']}>我的评价</Text>
      </View>
      
      <View className={styles['stats-card']}>
        <View className={styles['stat-item']}>
          <Text className={styles['stat-value']}>{stats.avgRating.toFixed(1)}</Text>
          <Text className={styles['stat-label']}>平均评分</Text>
        </View>
        <View className={styles['stat-divider']} />
        <View className={styles['stat-item']}>
          <Text className={styles['stat-value']}>{stats.total}</Text>
          <Text className={styles['stat-label']}>评价数</Text>
        </View>
      </View>

      {loading ? (
        <View className={styles.loading}>加载中...</View>
      ) : reviews.length === 0 ? (
        <View className={styles['empty-state']}>
          <Text className={styles['empty-icon']}>📝</Text>
          <Text className={styles['empty-text']}>暂无评价</Text>
        </View>
      ) : (
        <View className={styles['review-list']}>
          {reviews.map(review => (
            <View key={review.id} className={styles['review-card']}>
              <View className={styles['review-header']}>
                <View className={styles['reviewer-info']}>
                  <View className={styles['reviewer-avatar']}>
                    <Text>{review.user?.nickname?.charAt(0) || '?'}</Text>
                  </View>
                  <Text className={styles['reviewer-name']}>{review.user?.nickname || '匿名用户'}</Text>
                </View>
                <View className={styles.rating}>
                  {[1, 2, 3, 4, 5].map(i => (
                    <Text key={i} className={`${styles.star} ${i <= review.rating ? styles.active : ''}`}>★</Text>
                  ))}
                </View>
              </View>
              {review.tags && (
                <View className={styles['review-tags']}>
                  {review.tags.split(',').map((tag, idx) => (
                    <View key={idx} className={styles.tag}>{tag}</View>
                  ))}
                </View>
              )}
              {review.comment && (
                <Text className={styles['review-content']}>{review.comment}</Text>
              )}
              <Text className={styles['review-time']}>{formatRelativeTime(review.createdAt)}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
