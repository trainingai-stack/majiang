import { View, Text, Button, Picker, Input } from '@tarojs/components'
import Taro, { useRouter, useDidShow } from '@tarojs/taro'
import { useMemo, useState } from 'react'
import { Merchant, Order, Room } from '../../types'
import api from '../../utils/request'
import imApi from '../../utils/im'
import { payOrder } from '../../utils/wechatPay'
import { formatPrice } from '../../utils/format'
import styles from './create.module.scss'

function addHours(time: string, hours: number) {
  const [startHour, startMinute] = time.split(':').map(Number)
  const endHour = Math.min(startHour + hours, 24)
  return `${String(endHour).padStart(2, '0')}:${String(startMinute || 0).padStart(2, '0')}`
}

export default function CreateOrderPage() {
  const router = useRouter()
  const bookingGameId = router.params.gameId || ''
  const [merchant, setMerchant] = useState<Merchant | null>(null)
  const [room, setRoom] = useState<Room | null>(null)
  const [dateIndex, setDateIndex] = useState(0)
  const [timeIndex, setTimeIndex] = useState(0)
  const [durationIndex, setDurationIndex] = useState(2)
  const [remark, setRemark] = useState('')
  const [loading, setLoading] = useState(false)

  const dates = useMemo(() => {
    const nextDates: Array<{ value: string; label: string }> = []
    const now = new Date()
    for (let i = 0; i < 14; i++) {
      const date = new Date(now.getTime() + i * 24 * 60 * 60 * 1000)
      nextDates.push({
        value: date.toISOString().split('T')[0],
        label: i === 0 ? '今天' : i === 1 ? '明天' : `${date.getMonth() + 1}月${date.getDate()}日`
      })
    }
    return nextDates
  }, [])

  const times = useMemo(() => {
    const nextTimes: Array<{ value: string; label: string }> = []
    for (let hour = 8; hour <= 22; hour += 1) {
      nextTimes.push({
        value: `${String(hour).padStart(2, '0')}:00`,
        label: `${hour}:00`
      })
    }
    return nextTimes
  }, [])

  const durations = [1, 2, 3, 4, 5, 6, 7, 8].map(value => ({
    value,
    label: `${value}小时`
  }))

  useDidShow(() => {
    if (router.params.merchantId) {
      fetchMerchant(router.params.merchantId, router.params.roomId)
    }
  })

  const fetchMerchant = async (merchantId: string, roomId?: string) => {
    try {
      const data = await api.get<Merchant>(`/api/merchants/${merchantId}`)
      const selectedRoom = (data.rooms || []).find(item => item.id === roomId) || data.rooms?.[0] || null
      setMerchant(data)
      setRoom(selectedRoom)
    } catch (error) {
      console.error(error)
    }
  }

  const selectedDate = dates[dateIndex] || dates[0]
  const selectedTime = times[timeIndex] || times[0]
  const selectedDuration = durations[durationIndex] || durations[0]
  const endTime = addHours(selectedTime.value, selectedDuration.value)
  const totalAmount = room ? room.hourlyPrice * selectedDuration.value : 0

  const handleSubmit = async () => {
    if (!merchant || !room || loading) {
      return
    }

    setLoading(true)
    try {
      let paid = false
      const order = await api.post<Order>('/api/orders', {
        merchantId: merchant.id,
        roomId: room.id,
        scheduledDate: selectedDate.value,
        startTime: selectedTime.value,
        endTime,
        duration: selectedDuration.value,
        remark
      })

      try {
        await payOrder(order.id)
        paid = true
        if (bookingGameId) {
          try {
            await syncBookingToGame(order)
          } catch (syncError) {
            console.error(syncError)
            Taro.showToast({ title: '支付成功，组局同步失败', icon: 'none' })
            return
          }
        }
        Taro.showToast({ title: '支付成功', icon: 'success' })
      } catch (paymentError) {
        console.error(paymentError)
        Taro.showToast({ title: '订单已创建，可稍后支付', icon: 'none' })
      }

      setTimeout(() => {
        const shouldReturnToCreate = !bookingGameId && paid && Taro.getStorageSync('bookingReturnToCreateGame') === '1'
        if (shouldReturnToCreate) {
          Taro.setStorageSync('createGameSelectedOrderId', order.id)
          Taro.redirectTo({ url: '/pages/games/create' })
          return
        }

        if (!bookingGameId) {
          Taro.removeStorageSync('bookingReturnToCreateGame')
        }
        Taro.redirectTo({ url: bookingGameId ? `/pages/games/detail?id=${bookingGameId}` : `/pages/orders/detail?id=${order.id}` })
      }, 1200)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const syncBookingToGame = async (order: Order) => {
    const result = await api.post<{ message?: string }>(`/api/games/${bookingGameId}/booking`, {
      orderId: order.id
    })

    Taro.removeStorageSync('bookingForGameId')
    Taro.removeStorageSync('bookingForGameTitle')

    try {
      const channel = await api.get<{ imChannelId: string | null }>(`/api/games/${bookingGameId}/im-channel`, undefined, {
        showError: false
      })
      if (channel.imChannelId) {
        await imApi.sendMessage(channel.imChannelId, {
          content: result.message || buildBookingMessage(order),
          messageType: 'text'
        })
      }
    } catch (error) {
      console.error('Failed to push booking message to IM:', error)
    }
  }

  if (!merchant || !room) {
    return <View className={styles.loading}>加载中...</View>
  }

  return (
    <View className={styles['create-order-page']}>
      {bookingGameId && (
        <View className={styles['booking-context']}>
          <Text className={styles['booking-context-title']}>为组局订房</Text>
          <Text className={styles['booking-context-desc']}>支付成功后，房间会同步到组局详情，并在聊天群里通知所有麻友。</Text>
        </View>
      )}

      <View className={styles.header}>
        <Text className={styles['merchant-name']}>{merchant.name}</Text>
        <Text className={styles.address}>{merchant.address}</Text>
      </View>

      <View className={styles.section}>
        <Text className={styles['section-title']}>预约房间</Text>
        <View className={styles['room-card']}>
          <Text className={styles['room-name']}>{room.name}</Text>
          <Text className={styles['room-meta']}>{room.capacity}人 · {formatPrice(room.hourlyPrice)}/小时</Text>
        </View>
      </View>

      <View className={styles.section}>
        <Text className={styles['section-title']}>预约时间</Text>
        <Picker mode='selector' range={dates} rangeKey='label' value={dateIndex} onChange={(event) => setDateIndex(Number(event.detail.value))}>
          <View className={styles['form-row']}>
            <Text className={styles.label}>日期</Text>
            <Text className={styles.value}>{selectedDate.label}</Text>
          </View>
        </Picker>
        <Picker mode='selector' range={times} rangeKey='label' value={timeIndex} onChange={(event) => setTimeIndex(Number(event.detail.value))}>
          <View className={styles['form-row']}>
            <Text className={styles.label}>开始时间</Text>
            <Text className={styles.value}>{selectedTime.label}</Text>
          </View>
        </Picker>
        <Picker mode='selector' range={durations} rangeKey='label' value={durationIndex} onChange={(event) => setDurationIndex(Number(event.detail.value))}>
          <View className={styles['form-row']}>
            <Text className={styles.label}>时长</Text>
            <Text className={styles.value}>{selectedDuration.label}</Text>
          </View>
        </Picker>
        <View className={styles['form-row']}>
          <Text className={styles.label}>结束时间</Text>
          <Text className={styles.value}>{endTime}</Text>
        </View>
      </View>

      <View className={styles.section}>
        <Text className={styles['section-title']}>备注</Text>
        <Input
          className={styles.input}
          placeholder='可填写到店说明'
          value={remark}
          onInput={(event) => setRemark(event.detail.value)}
        />
      </View>

      <View className={styles['price-panel']}>
        <View className={styles['price-row']}>
          <Text className={styles['price-label']}>应付金额</Text>
          <Text className={styles.price}>{formatPrice(totalAmount)}</Text>
        </View>
        <Text className={styles['price-desc']}>
          {formatPrice(room.hourlyPrice)} × {selectedDuration.value}小时
        </Text>
      </View>

      <View className={styles['submit-bar']}>
        <Button
          className={styles['pay-btn']}
          loading={loading}
          disabled={loading}
          onClick={handleSubmit}
        >
          预约并支付
        </Button>
      </View>
    </View>
  )
}

function buildBookingMessage(order: Order) {
  const merchantName = order.merchant?.name || '已订棋牌室'
  const roomName = order.room?.name || '已订房间'
  const date = order.scheduledDate ? order.scheduledDate.slice(0, 10) : ''
  return `房主已订房：${merchantName} · ${roomName}，时间 ${date} ${order.startTime}-${order.endTime}。`
}
