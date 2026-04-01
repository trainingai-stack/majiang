import { View, Text } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Order } from '../../types'
import api from '../../utils/request'
import { getOrderStatusText, formatTime, formatPrice } from '../../utils/format'
import styles from './index.module.scss'

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')

  const tabs = [
    { key: 'all', label: '全部' },
    { key: 'PENDING_PAYMENT', label: '待支付' },
    { key: 'PENDING_CHECKIN', label: '待核销' },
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
      
      const res = await api.get<{ orders: Order[] }>('/api/orders/my', params)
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

  const goToDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/orders/detail?id=${id}` })
  }

  const handlePay = async (order: Order) => {
    try {
      const payment = await api.post('/api/payments/create', {
        orderId: order.id,
        amount: order.finalPrice,
        type: 'order',
        method: 'wechat'
      })
      
      await api.post('/api/payments/mock-pay', { paymentId: payment.paymentId })
      
      Taro.showToast({ title: '支付成功', icon: 'success' })
      fetchOrders()
    } catch (error) {
      console.error(error)
    }
  }

  const handleCancel = async (order: Order) => {
    const { confirm } = await Taro.showModal({
      title: '确认取消',
      content: '确定要取消此订单吗？'
    })
    
    if (confirm) {
      try {
        await api.post(`/api/orders/${order.id}/cancel`)
        Taro.showToast({ title: '已取消', icon: 'success' })
        fetchOrders()
      } catch (error) {
        console.error(error)
      }
    }
  }

  return (
    <View className={styles['orders-page']}>
      <View className={styles.tabs}>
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
        <View className={styles.loading}>加载中...</View>
      ) : orders.length === 0 ? (
        <View className={styles['empty-state']}>
          <Text className={styles['empty-icon']}>📋</Text>
          <Text className={styles['empty-text']}>暂无订单</Text>
        </View>
      ) : (
        <View className={styles['order-list']}>
          {orders.map(order => (
            <View key={order.id} className={styles['order-card']} onClick={() => goToDetail(order.id)}>
              <View className={styles['order-header']}>
                <Text className={styles['merchant-name']}>{order.merchant?.name}</Text>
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
              
              {order.status === 'PENDING_PAYMENT' && (
                <View className={styles['order-actions']}>
                  <View className={`${styles['action-btn']} ${styles['btn-cancel']}`} onClick={(e) => { e.stopPropagation(); handleCancel(order); }}>
                    取消订单
                  </View>
                  <View className={`${styles['action-btn']} ${styles['btn-pay']}`} onClick={(e) => { e.stopPropagation(); handlePay(order); }}>
                    立即支付
                  </View>
                </View>
              )}
              
              {order.status === 'PENDING_CHECKIN' && order.checkinCode && (
                <View className={styles['checkin-code']}>
                  <Text className={styles['code-label']}>核销码：</Text>
                  <Text className={styles['code-value']}>{order.checkinCode}</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
