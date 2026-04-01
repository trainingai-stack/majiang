import { View, Text, Image, Input } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import api from '../../utils/request'
import styles from './reviews.module.scss'

interface Review {
  id: number
  orderId: number
  userId: number
  userName: string
  userAvatar: string
  rating: number
  content: string
  reply: string
  images: string[]
  roomName: string
  createdAt: string
  status: 'pending' | 'replied'
}

export default function MerchantReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [replyText, setReplyText] = useState<{ [key: number]: string }>({})
  const [replyingId, setReplyingId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useDidShow(() => {
    fetchReviews()
  })

  const fetchReviews = async () => {
    try {
      setLoading(true)
      // const res = await api.get('/api/merchants/reviews')
      // 模拟数据
      const mockReviews: Review[] = [
        {
          id: 1,
          orderId: 1001,
          userId: 1,
          userName: '麻将爱好者',
          userAvatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=cute%20asian%20girl%20avatar%20cartoon%20style&image_size=square_hd',
          rating: 5,
          content: '环境很好，房间干净整洁，麻将机也很新。老板娘服务态度很好，下次还会再来！',
          reply: '',
          images: [],
          roomName: '豪华大包间',
          createdAt: '2024-01-15 14:30',
          status: 'pending'
        },
        {
          id: 2,
          orderId: 1002,
          userId: 2,
          userName: '雀神小白',
          userAvatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=young%20man%20avatar%20cartoon%20style%20smiling&image_size=square_hd',
          rating: 4,
          content: '整体体验不错，就是停车位有点紧张。房间设施都很好，推荐！',
          reply: '感谢您的评价，我们门口有合作的停车场，下次来可以提前联系我们预留车位哦~',
          images: [],
          roomName: '舒适中包间',
          createdAt: '2024-01-14 20:00',
          status: 'replied'
        },
        {
          id: 3,
          orderId: 1003,
          userId: 3,
          userName: '周末娱乐',
          userAvatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=happy%20family%20avatar%20cartoon%20style&image_size=square_hd',
          rating: 5,
          content: '周末和朋友一起来的，环境很棒，价格也实惠，茶水供应及时，非常满意！',
          reply: '',
          images: [],
          roomName: '经济小包间',
          createdAt: '2024-01-13 16:45',
          status: 'pending'
        }
      ]
      setReviews(mockReviews)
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
          <Text 
            key={star} 
            className={`${styles.star} ${star <= rating ? styles.filled : ''}`}
          >
            ★
          </Text>
        ))}
      </View>
    )
  }

  const handleReply = async (reviewId: number) => {
    const content = replyText[reviewId]
    if (!content || !content.trim()) {
      Taro.showToast({ title: '请输入回复内容', icon: 'none' })
      return
    }

    setSubmitting(true)
    try {
      // await api.post(`/api/merchants/reviews/${reviewId}/reply`, { content })
      setReviews(prev => prev.map(review => 
        review.id === reviewId 
          ? { ...review, reply: content, status: 'replied' as const }
          : review
      ))
      setReplyText(prev => ({ ...prev, [reviewId]: '' }))
      setReplyingId(null)
      Taro.showToast({ title: '回复成功', icon: 'success' })
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '回复失败，请重试', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  return (
    <View className={styles['reviews-page']}>
      <View className={styles['page-header']}>
        <Text className={styles['page-title']}>评价管理</Text>
        <Text className={styles['page-subtitle']}>共 {reviews.length} 条评价</Text>
      </View>

      {reviews.length === 0 ? (
        <View className={styles['empty-state']}>
          <Text className={styles['empty-icon']}>📝</Text>
          <Text className={styles['empty-text']}>暂无评价</Text>
        </View>
      ) : (
        <View className={styles['reviews-list']}>
          {reviews.map(review => (
            <View key={review.id} className={styles['review-card']}>
              <View className={styles['review-header']}>
                <View className={styles['user-info']}>
                  <Image 
                    className={styles['user-avatar']} 
                    src={review.userAvatar} 
                    mode='aspectFill'
                  />
                  <View className={styles['user-detail']}>
                    <Text className={styles['user-name']}>{review.userName}</Text>
                    <View className={styles['review-meta']}>
                      {renderStars(review.rating)}
                      <Text className={styles['review-date']}>{review.createdAt}</Text>
                    </View>
                  </View>
                </View>
                <View className={`${styles['status-badge']} ${styles[review.status]}`}>
                  {review.status === 'pending' ? '待回复' : '已回复'}
                </View>
              </View>

              <View className={styles['room-info']}>
                <Text className={styles['room-label']}>订单房间：</Text>
                <Text className={styles['room-name']}>{review.roomName}</Text>
              </View>

              <View className={styles['review-content']}>
                <Text className={styles['content-text']}>{review.content}</Text>
              </View>

              {review.reply && (
                <View className={styles['reply-section']}>
                  <View className={styles['reply-label']}>
                    <Text className={styles['reply-icon']}>💬</Text>
                    <Text className={styles['reply-title']}>商家回复</Text>
                  </View>
                  <Text className={styles['reply-content']}>{review.reply}</Text>
                </View>
              )}

              {!review.reply && (
                <View className={styles['reply-input-section']}>
                  {replyingId === review.id ? (
                    <View className={styles['reply-input-wrapper']}>
                      <Input
                        className={styles['reply-input']}
                        placeholder='请输入回复内容...'
                        maxlength={200}
                        value={replyText[review.id] || ''}
                        onInput={(e) => setReplyText(prev => ({
                          ...prev,
                          [review.id]: e.detail.value
                        }))}
                      />
                      <View className={styles['reply-actions']}>
                        <Text 
                          className={styles['cancel-btn']}
                          onClick={() => {
                            setReplyingId(null)
                            setReplyText(prev => ({ ...prev, [review.id]: '' }))
                          }}
                        >
                          取消
                        </Text>
                        <Text 
                          className={`${styles['submit-btn']} ${submitting ? styles.disabled : ''}`}
                          onClick={() => !submitting && handleReply(review.id)}
                        >
                          {submitting ? '发送中...' : '发送'}
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <Text 
                      className={styles['reply-trigger']}
                      onClick={() => setReplyingId(review.id)}
                    >
                      点击回复用户
                    </Text>
                  )}
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
