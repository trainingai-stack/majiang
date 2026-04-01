import { View, Text, Image, Button } from '@tarojs/components'
import Taro, { useRouter, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Merchant, Room } from '../../types'
import api from '../../utils/request'
import { formatPrice, getRoomStatusText } from '../../utils/format'
import styles from './detail.module.scss'

const facilityLabels: Record<string, string> = {
  air_conditioner: '空调',
  toilet: '厕所',
  heating: '暖气',
  auto_mahjong: '自动麻将机',
  bed: '床',
  computer: '电脑',
  tv: '电视',
  wifi: 'WiFi',
  water: '饮用水',
  tea: '茶水',
  snack: '零食',
  parking: '停车位'
}

const formatFacilities = (facilities: string): string => {
  if (!facilities) return ''
  return facilities
    .split(',')
    .filter(f => f)
    .map(f => facilityLabels[f] || f)
    .join('、')
}

export default function MerchantDetail() {
  const router = useRouter()
  const [merchant, setMerchant] = useState<Merchant | null>(null)
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)

  useDidShow(() => {
    if (router.params.id) {
      fetchMerchant(router.params.id)
    }
  })

  const fetchMerchant = async (id: string) => {
    try {
      setLoading(true)
      const res = await api.get<Merchant>(`/api/merchants/${id}`)
      setMerchant(res)
      setRooms(res.rooms || [])
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleBook = (room: Room) => {
    const token = Taro.getStorageSync('token')
    if (!token) {
      Taro.navigateTo({ url: '/pages/auth/login' })
      return
    }
    
    Taro.navigateTo({ 
      url: `/pages/games/create?merchantId=${merchant?.id}&roomId=${room.id}` 
    })
  }

  const handleCall = () => {
    if (merchant?.phone) {
      Taro.makePhoneCall({ phoneNumber: merchant.phone })
    }
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  if (!merchant) {
    return <View className={styles['empty-state']}>商家不存在</View>
  }

  return (
    <View className={styles['detail-page']}>
      <View className={styles.header}>
        <Image 
          className={styles.cover} 
          src={merchant.logo || 'https://via.placeholder.com/400'}
          mode='aspectFill'
        />
        <View className={styles['header-info']}>
          <Text className={styles.name}>{merchant.name}</Text>
          <View className={styles['rating-row']}>
            <Text className={styles.star}>★</Text>
            <Text className={styles.rating}>{merchant.rating?.toFixed(1) || '暂无评分'}</Text>
            <Text className={styles.count}>({merchant.reviewCount || 0}条评价)</Text>
          </View>
        </View>
      </View>

      <View className={styles.section}>
        <View className={styles['info-item']}>
          <Text className={styles['info-icon']}>📍</Text>
          <Text className={styles['info-text']}>{merchant.address}</Text>
        </View>
        <View className={styles['info-item']}>
          <Text className={styles['info-icon']}>📞</Text>
          <Text className={styles['info-text']}>{merchant.phone}</Text>
        </View>
        <View className={styles['info-item']}>
          <Text className={styles['info-icon']}>🕐</Text>
          <Text className={styles['info-text']}>{merchant.businessHours || '全天营业'}</Text>
        </View>
        {merchant.description && (
          <View className={styles.description}>
            <Text className={styles['desc-text']}>{merchant.description}</Text>
          </View>
        )}
      </View>

      <View className={styles.section}>
        <View className={styles['section-header']}>
          <Text className={styles['section-title']}>房间列表</Text>
          <Text className={styles['section-count']}>共{rooms.length}个房间</Text>
        </View>
        
        {rooms.length === 0 ? (
          <View className={styles['empty-rooms']}>暂无房间信息</View>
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
                  <View className={styles['info-row']}>
                    <Text className={styles['info-label']}>容纳人数：</Text>
                    <Text className={styles['info-value']}>{room.capacity}人</Text>
                  </View>
                  <View className={styles['info-row']}>
                    <Text className={styles['info-label']}>时价：</Text>
                    <Text className={`${styles['info-value']} ${styles.price}`}>{formatPrice(room.hourlyPrice)}/小时</Text>
                  </View>
                  {room.facilities && (
                    <View className={styles['info-row']}>
                      <Text className={styles['info-label']}>设施：</Text>
                      <Text className={styles['info-value']}>{formatFacilities(room.facilities)}</Text>
                    </View>
                  )}
                </View>
                
                <View className={styles['room-actions']}>
                  <Button 
                    className={styles['book-btn']} 
                    onClick={() => handleBook(room)}
                    // disabled={room.status === 'MAINTENANCE'}
                  >
                    {room.status === 'MAINTENANCE' ? '维护中' : '发起组局'}
                  </Button>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <View className={styles['action-bar']}>
        <Button className={`${styles['action-btn']} ${styles['btn-secondary']}`} onClick={handleCall}>
          电话咨询
        </Button>
        <Button style={{marginTop:'0px'}} className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={() => Taro.navigateTo({ url: `/pages/merchants/reviews?id=${merchant.id}` })}>
          查看评价
        </Button>
      </View>
    </View>
  )
}
