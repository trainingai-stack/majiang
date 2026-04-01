import { View, Text } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Order } from '../../types'
import api from '../../utils/request'
import { getOrderStatusText, formatTime, formatPrice } from '../../utils/format'
import styles from './orders.module.scss'

export default function MerchantOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')

  const tabs = [
    { key: 'all', label: '全部' },
    { key: 'PENDING_CHECKIN', label: '待核销' },
    { key: 'ONGOING', label: '使用中' },
    { key: 'COMPLETED', label: '已完成' }
  ]

  useDidShow(() => {
    fetchOrders()
  })

  const fetchOrders = async () => {
    try {
      setLoading(true)
      const params: any = { page: 1, limit: 20 }
      if (activeTab !== 'all') {
        params.status = activeTab
      }
      
      const res = await api.get<{ orders: Order[] }>('/api/orders/merchant/my', params)
      setOrders(res.orders || [])
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleTabChange = (key: string) => {
    setActiveTab(key)
    setTimeout(() => fetchOrders(), 0)
  }

  const handleCheckin = async (order: Order) => {
    try {
      await api.post(`/api/orders/${order.id}/checkin`)
      Taro.showToast({ title: '核销成功', icon: 'success' })
      fetchOrders()
    } catch (error) {
      console.error(error)
    }
  }

  const handleComplete = async (order: Order) => {
    try {
      await api.post(`/api/orders/${order.id}/complete`)
      Taro.showToast({ title: '已完成', icon: 'success' })
      fetchOrders()
    } catch (error) {
      console.error(error)
    }
  }

  return (
    <View className={styles['merchant-orders-page']}>
      <View className={styles['tabs']}>
        {tabs.map(tab => (
          <View 
            key={tab.key}
            className={`${styles['tab-item']} ${activeTab === tab.key ? styles.active : ''}`}
            onClick={() => handleTabChange(tab.key)}
          >
            {tab.label}
          </View>
        ))}
      </View>

      {loading ? (
        <View className={styles['loading']}>加载中...</View>
      ) : orders.length === 0 ? (
        <View className={styles['empty-state']}>
          <Text className={styles['empty-icon']}>📋</Text>
          <Text className={styles['empty-text']}>暂无订单</Text>
        </View>
      ) : (
        <View className={styles['order-list']}>
          {orders.map(order => (
            <View key={order.id} className={styles['order-card']}>
              <View className={styles['order-header']}>
                <View className={styles['user-info']}>
                  <View className={styles.avatar}>
                    <Text>{order.user?.nickname?.charAt(0) || '?'}</Text>
                  </View>
                  <View className={styles.info}>
                    <Text className={styles.nickname}>{order.user?.nickname || '未知用户'}</Text>
                    <Text className={styles.phone}>{order.user?.phone}</Text>
                  </View>
                </View>
                <View className={`${styles['order-status']} ${styles[`status-${order.status.toLowerCase()}`]}`}>
                  {getOrderStatusText(order.status)}
                </View>
              </View>
              
              <View className={styles['order-info']}>
                <View className={styles['info-row']}>
                  <Text className={styles['info-label']}>房间：</Text>
                  <Text className={styles['info-value']}>{order.room?.name}</Text>
                </View>
                <View className={styles['info-row']}>
                  <Text className={styles['info-label']}>时间：</Text>
                  <Text className={styles['info-value']}>{formatTime(order.scheduledDate)} {order.startTime}-{order.endTime}</Text>
                </View>
                <View className={styles['info-row']}>
                  <Text className={styles['info-label']}>金额：</Text>
                  <Text className={`${styles['info-value']} ${styles.price}`}>{formatPrice(order.finalPrice)}</Text>
                </View>
              </View>
              
              {order.status === 'PENDING_CHECKIN' && (
                <View className={styles['order-actions']}>
                  <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={() => handleCheckin(order)}>
                    核销入场
                  </View>
                </View>
              )}
              
              {order.status === 'ONGOING' && (
                <View className={styles['order-actions']}>
                  <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={() => handleComplete(order)}>
                    结束使用
                  </View>
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
