import { View, Text } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import api from '../../utils/request'
import { formatPrice } from '../../utils/format'
import styles from './stats.module.scss'

export default function MerchantStats() {
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useDidShow(() => {
    fetchStats()
  })

  const fetchStats = async () => {
    try {
      setLoading(true)
      const res = await api.get('/api/merchants/my/stats')
      setStats(res)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  return (
    <View className={styles['stats-page']}>
      <View className={styles.overview}>
        <View className={styles['overview-title']}>收入概览</View>
        <View className={styles['overview-value']}>{formatPrice(stats?.totalRevenue || 0)}</View>
      </View>

      <View className={styles['stats-grid']}>
        <View className={styles['stat-card']}>
          <Text className={styles['stat-value']}>{stats?.totalOrders || 0}</Text>
          <Text className={styles['stat-label']}>总订单数</Text>
        </View>
        <View className={styles['stat-card']}>
          <Text className={styles['stat-value']}>{stats?.completedOrders || 0}</Text>
          <Text className={styles['stat-label']}>已完成</Text>
        </View>
        <View className={styles['stat-card']}>
          <Text className={styles['stat-value']}>{stats?.cancelledOrders || 0}</Text>
          <Text className={styles['stat-label']}>已取消</Text>
        </View>
      </View>

      <View className={styles.section}>
        <View className={styles['section-title']}>房间利用率</View>
        {stats?.roomUtilization && stats.roomUtilization.length > 0 ? (
          <View className={styles['room-list']}>
            {stats.roomUtilization.map((room: any) => (
              <View key={room.roomId} className={styles['room-item']}>
                <View className={styles['room-info']}>
                  <Text className={styles['room-name']}>{room.roomName}</Text>
                  <Text className={styles['room-rate']}>{room.utilization}%</Text>
                </View>
                <View className={styles['progress-bar']}>
                  <View 
                    className={styles['progress-fill']} 
                    style={{ width: `${room.utilization}%` }}
                  />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View className={styles['empty-tip']}>暂无数据</View>
        )}
      </View>
    </View>
  )
}
