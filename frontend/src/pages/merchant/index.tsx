import { View, Text } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Merchant } from '../../types'
import api from '../../utils/request'
import { getMerchantStatusText } from '../../utils/format'
import styles from './index.module.scss'

export default function MerchantPage() {
  const [merchant, setMerchant] = useState<Merchant | null>(null)
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<any>(null)
  const [error, setError] = useState(false)

  useDidShow(() => {
    fetchMerchant()
  })

  const fetchMerchant = async () => {
    setLoading(true)
    setError(false)
    
    const token = Taro.getStorageSync('token')
    if (!token) {
      setMerchant(null)
      setLoading(false)
      return
    }
    
    api.get<Merchant>('/api/merchants/my', undefined, { showError: false })
      .then(res => {
        setMerchant(res || null)
        
        if (res && res.status === 'APPROVED') {
          api.get('/api/merchants/my/stats', undefined, { showError: false })
            .then(statsRes => {
              setStats(statsRes || {})
            })
            .catch(statsError => {
              console.error('Failed to fetch stats:', statsError)
              setStats({})
            })
        }
      })
      .catch(error => {
        console.error('Failed to fetch merchant:', error)
        setMerchant(null)
      })
      .finally(() => {
        setLoading(false)
      })
  }

  const goToRooms = () => {
    Taro.navigateTo({ url: '/pages/merchant/rooms' })
  }

  const goToOrders = () => {
    Taro.navigateTo({ url: '/pages/merchant/orders' })
  }

  const goToStats = () => {
    Taro.navigateTo({ url: '/pages/merchant/stats' })
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  if (!merchant) {
    return (
      <View className={styles['merchant-page']}>
        <View className={styles['not-merchant']}>
          <Text className={styles.icon}>🏪</Text>
          <Text className={styles.title}>成为商家</Text>
          <Text className={styles.desc}>入驻麻友圈，承接更多客户</Text>
          <View className={styles['apply-btn']} onClick={() => Taro.navigateTo({ url: '/pages/merchant/apply' })}>
            立即入驻
          </View>
        </View>
      </View>
    )
  }

  return (
    <View className={styles['merchant-page']}>
      <View className={styles.header}>
        <View className={styles['merchant-info']}>
          <Text className={styles['merchant-name']}>{merchant?.name || '商家'}</Text>
          <View className={`${styles.status} ${styles[`status-${(merchant?.status || 'PENDING').toLowerCase()}`]}`}>
            {getMerchantStatusText(merchant?.status || 'PENDING')}
          </View>
        </View>
        {merchant?.status === 'APPROVED' && (
          <View className={styles['stats-row']}>
            <View className={styles['stat-item']}>
              <Text className={styles['stat-value']}>¥{(stats?.totalRevenue || 0).toFixed(2)}</Text>
              <Text className={styles['stat-label']}>总收入</Text>
            </View>
            <View className={styles['stat-item']}>
              <Text className={styles['stat-value']}>{stats?.totalOrders || 0}</Text>
              <Text className={styles['stat-label']}>订单数</Text>
            </View>
            <View className={styles['stat-item']}>
              <Text className={styles['stat-value']}>{merchant?.rooms?.length || 0}</Text>
              <Text className={styles['stat-label']}>房间数</Text>
            </View>
          </View>
        )}
      </View>

      {merchant?.status === 'PENDING' && (
        <View className={styles['notice-card']}>
          <Text className={styles['notice-icon']}>⏳</Text>
          <Text className={styles['notice-text']}>您的入驻申请正在审核中，请耐心等待</Text>
        </View>
      )}

      {merchant?.status === 'REJECTED' && (
        <View className={`${styles['notice-card']} ${styles.error}`}>
          <Text className={styles['notice-icon']}>✕</Text>
          <Text className={styles['notice-text']}>您的入驻申请未通过，请修改后重新提交</Text>
          {merchant.rejectReason ? (
            <View className={styles['reject-reason']}>
              <Text className={styles['reject-label']}>驳回原因</Text>
              <Text className={styles['reject-text']}>{merchant.rejectReason}</Text>
            </View>
          ) : null}
          <View className={styles['retry-btn']} onClick={() => Taro.navigateTo({ url: '/pages/merchant/apply' })}>
            重新申请
          </View>
        </View>
      )}

      {merchant?.status === 'APPROVED' && (
        <View className={styles['menu-section']}>
          <View className={styles['menu-item']} onClick={goToRooms}>
            <Text className={styles['menu-icon']}>🏠</Text>
            <Text className={styles['menu-text']}>房间管理</Text>
            <Text className={styles['menu-arrow']}>&gt;</Text>
          </View>
          <View className={styles['menu-item']} onClick={goToOrders}>
            <Text className={styles['menu-icon']}>📋</Text>
            <Text className={styles['menu-text']}>订单管理</Text>
            <Text className={styles['menu-arrow']}>&gt;</Text>
          </View>
          <View className={styles['menu-item']} onClick={goToStats}>
            <Text className={styles['menu-icon']}>📊</Text>
            <Text className={styles['menu-text']}>经营数据</Text>
            <Text className={styles['menu-arrow']}>&gt;</Text>
          </View>
          <View className={styles['menu-item']} onClick={() => Taro.navigateTo({ url: '/pages/merchant/shop-edit' })}>
            <Text className={styles['menu-icon']}>🏪</Text>
            <Text className={styles['menu-text']}>店铺信息</Text>
            <Text className={styles['menu-arrow']}>&gt;</Text>
          </View>
          <View className={styles['menu-item']} onClick={() => Taro.navigateTo({ url: '/pages/merchant/reviews' })}>
            <Text className={styles['menu-icon']}>⭐</Text>
            <Text className={styles['menu-text']}>评价管理</Text>
            <Text className={styles['menu-arrow']}>&gt;</Text>
          </View>
        </View>
      )}
    </View>
  )
}
