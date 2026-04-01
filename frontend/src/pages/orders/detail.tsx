import { View, Text, Button } from '@tarojs/components'
import Taro, { useRouter, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Order } from '../../types'
import api from '../../utils/request'
import { getOrderStatusText, formatTime, formatPrice } from '../../utils/format'
import styles from './detail.module.scss'

export default function OrderDetail() {
  const router = useRouter()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  useDidShow(() => {
    if (router.params.id) {
      fetchOrder(router.params.id)
    }
  })

  const fetchOrder = async (id: string) => {
    try {
      setLoading(true)
      const res = await api.get<Order>(`/api/orders/${id}`)
      setOrder(res)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handlePay = async () => {
    if (!order) return
    
    try {
      const payment = await api.post('/api/payments/create', {
        orderId: order.id,
        amount: order.finalPrice,
        type: 'order',
        method: 'wechat'
      })
      
      await api.post('/api/payments/mock-pay', { paymentId: payment.paymentId })
      
      Taro.showToast({ title: '支付成功', icon: 'success' })
      fetchOrder(order.id)
    } catch (error) {
      console.error(error)
    }
  }

  const handleCancel = async () => {
    if (!order) return
    
    const { confirm } = await Taro.showModal({
      title: '确认取消',
      content: '确定要取消此订单吗？'
    })
    
    if (confirm) {
      try {
        await api.post(`/api/orders/${order.id}/cancel`)
        Taro.showToast({ title: '已取消', icon: 'success' })
        fetchOrder(order.id)
      } catch (error) {
        console.error(error)
      }
    }
  }

  const handleReview = () => {
    Taro.navigateTo({ url: `/pages/orders/review?id=${order?.id}` })
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  if (!order) {
    return <View className={styles['empty-state']}>订单不存在</View>
  }

  return (
    <View className={styles['order-detail-page']}>
      <View className={styles['status-card']}>
        <View className={`${styles['status-icon']} ${styles[`status-${order.status.toLowerCase()}`]}`}>
          {order.status === 'PENDING_PAYMENT' && '💰'}
          {order.status === 'PENDING_CHECKIN' && '🎫'}
          {order.status === 'ONGOING' && '🎮'}
          {order.status === 'COMPLETED' && '✓'}
          {order.status === 'CANCELLED' && '✕'}
        </View>
        <Text className={styles['status-text']}>{getOrderStatusText(order.status)}</Text>
      </View>

      <View className={styles.section}>
        <View className={styles['section-title']}>订单信息</View>
        <View className={styles['info-list']}>
          <View className={styles['info-item']}>
            <Text className={styles['info-label']}>订单编号</Text>
            <Text className={styles['info-value']}>{order.orderNo}</Text>
          </View>
          <View className={styles['info-item']}>
            <Text className={styles['info-label']}>商家</Text>
            <Text className={styles['info-value']}>{order.merchant?.name}</Text>
          </View>
          <View className={styles['info-item']}>
            <Text className={styles['info-label']}>房间</Text>
            <Text className={styles['info-value']}>{order.room?.name}</Text>
          </View>
          <View className={styles['info-item']}>
            <Text className={styles['info-label']}>预约日期</Text>
            <Text className={styles['info-value']}>{formatTime(order.scheduledDate)}</Text>
          </View>
          <View className={styles['info-item']}>
            <Text className={styles['info-label']}>预约时段</Text>
            <Text className={styles['info-value']}>{order.startTime} - {order.endTime}</Text>
          </View>
          <View className={styles['info-item']}>
            <Text className={styles['info-label']}>时长</Text>
            <Text className={styles['info-value']}>{order.duration}小时</Text>
          </View>
        </View>
      </View>

      <View className={styles.section}>
        <View className={styles['section-title']}>费用明细</View>
        <View className={styles['info-list']}>
          <View className={styles['info-item']}>
            <Text className={styles['info-label']}>原价</Text>
            <Text className={styles['info-value']}>{formatPrice(order.originalPrice)}</Text>
          </View>
          {order.discountAmount > 0 && (
            <View className={styles['info-item']}>
              <Text className={styles['info-label']}>优惠</Text>
              <Text className={`${styles['info-value']} ${styles.discount}`}>-{formatPrice(order.discountAmount)}</Text>
            </View>
          )}
          <View className={`${styles['info-item']} ${styles.total}`}>
            <Text className={styles['info-label']}>实付</Text>
            <Text className={`${styles['info-value']} ${styles.price}`}>{formatPrice(order.finalPrice)}</Text>
          </View>
        </View>
      </View>

      {order.checkinCode && order.status === 'PENDING_CHECKIN' && (
        <View className={styles['checkin-section']}>
          <Text className={styles['checkin-label']}>核销码</Text>
          <Text className={styles['checkin-code']}>{order.checkinCode}</Text>
          <Text className={styles['checkin-tip']}>到店后出示此核销码</Text>
        </View>
      )}

      <View className={styles['action-bar']}>
        {order.status === 'PENDING_PAYMENT' && (
          <>
            <Button className={`${styles['action-btn']} ${styles['btn-secondary']}`} onClick={handleCancel}>取消订单</Button>
            <Button className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={handlePay}>立即支付</Button>
          </>
        )}
        {order.status === 'COMPLETED' && (
          <Button className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={handleReview}>去评价</Button>
        )}
      </View>
    </View>
  )
}
