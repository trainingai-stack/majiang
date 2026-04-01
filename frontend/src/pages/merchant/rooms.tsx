import { View, Text, Button } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Room } from '../../types'
import api from '../../utils/request'
import { getRoomStatusText, formatPrice } from '../../utils/format'
import styles from './rooms.module.scss'

export default function MerchantRooms() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)

  useDidShow(() => {
    fetchRooms()
  })

  const fetchRooms = async () => {
    try {
      setLoading(true)
      const res = await api.get<Room[]>('/api/rooms/merchant/my')
      setRooms(res || [])
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (room: Room, status: string) => {
    try {
      await api.put(`/api/rooms/${room.id}/status`, { status })
      Taro.showToast({ title: '状态已更新', icon: 'success' })
      fetchRooms()
    } catch (error) {
      console.error(error)
    }
  }

  const goToEdit = (roomId?: string) => {
    if (roomId) {
      Taro.navigateTo({ url: `/pages/merchant/room-edit?id=${roomId}` })
    } else {
      Taro.navigateTo({ url: '/pages/merchant/room-edit' })
    }
  }

  return (
    <View className={styles['rooms-page']}>
      <View className={styles.header}>
        <Text className={styles.title}>房间管理</Text>
        <View className={styles['add-btn']} onClick={() => goToEdit()}>+ 添加房间</View>
      </View>

      {loading ? (
        <View className={styles.loading}>加载中...</View>
      ) : rooms.length === 0 ? (
        <View className={styles['empty-state']}>
          <Text className={styles['empty-icon']}>🏠</Text>
          <Text className={styles['empty-text']}>暂无房间</Text>
          <View className={styles['add-room-btn']} onClick={() => goToEdit()}>添加房间</View>
        </View>
      ) : (
        <View className={styles['room-list']}>
          {rooms.map(room => (
            <View key={room.id} className={styles['room-card']}>
              <View className={styles['room-header']}>
                <Text className={styles['room-name']}>{room.name}</Text>
                <View className={`${styles['room-status']} ${styles[`status-${room.status.toLowerCase()}`]}`}>
                  {getRoomStatusText(room.status)}
                </View>
              </View>
              
              <View className={styles['room-info']}>
                <View className={styles['info-item']}>
                  <Text className={styles['info-label']}>容纳人数：</Text>
                  <Text className={styles['info-value']}>{room.capacity}人</Text>
                </View>
                <View className={styles['info-item']}>
                  <Text className={styles['info-label']}>时价：</Text>
                  <Text className={`${styles['info-value']} ${styles.price}`}>{formatPrice(room.hourlyPrice)}/小时</Text>
                </View>
                {room.facilities && (
                  <View className={styles['info-item']}>
                    <Text className={styles['info-label']}>设施：</Text>
                    <Text className={styles['info-value']}>{room.facilities}</Text>
                  </View>
                )}
              </View>
              
              <View className={styles['room-actions']}>
                <View className={styles['status-actions']}>
                  <View 
                    className={`${styles['status-btn']} ${room.status === 'AVAILABLE' ? styles.active : ''}`}
                    onClick={() => handleStatusChange(room, 'AVAILABLE')}
                  >
                    空闲
                  </View>
                  <View 
                    className={`${styles['status-btn']} ${room.status === 'MAINTENANCE' ? styles.active : ''}`}
                    onClick={() => handleStatusChange(room, 'MAINTENANCE')}
                  >
                    维护
                  </View>
                </View>
                <View className={styles['edit-btn']} onClick={() => goToEdit(room.id)}>编辑</View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
