import { View, Text, Input, Button, Picker } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useMemo, useState } from 'react'
import api from '../../utils/request'
import imApi from '../../utils/im'
import { GameType, Merchant, Order } from '../../types'
import { defaultPlatformOptionGroups, loadPlatformOptionGroups } from '../../utils/platformOptions'
import styles from './create.module.scss'

interface GameForm {
  title: string
  gameType: GameType
  maxPlayers: number
  location: string
  merchantId: string
  roomId: string
  scheduledTime: string
  duration: number | string
  isPrivate: boolean
  password: string
  description: string
}

type VenueFlow = 'BOOKED_FIRST' | 'GROUP_FIRST'

const initialForm: GameForm = {
  title: '',
  gameType: GameType.SICHUAN,
  maxPlayers: 4,
  location: '',
  merchantId: '',
  roomId: '',
  scheduledTime: '',
  duration: 3,
  isPrivate: false,
  password: '',
  description: ''
}

export default function CreateGame() {
  const [form, setForm] = useState<GameForm>(initialForm)
  const [gameTypeIndex, setGameTypeIndex] = useState(0)
  const [dateIndex, setDateIndex] = useState(0)
  const [timeIndex, setTimeIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [venueFlow, setVenueFlow] = useState<VenueFlow>('GROUP_FIRST')
  const [unusedOrders, setUnusedOrders] = useState<Order[]>([])
  const [selectedBookingOrderId, setSelectedBookingOrderId] = useState('')
  const [gameTypes, setGameTypes] = useState(defaultPlatformOptionGroups.gameTypes)

  const dates = useMemo(() => {
    const nextDates: Array<{ value: string; label: string }> = []
    const now = new Date()
    for (let i = 0; i < 7; i++) {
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
    for (let h = 8; h <= 23; h++) {
      nextTimes.push({
        value: `${h.toString().padStart(2, '0')}:00`,
        label: `${h}:00`
      })
    }
    return nextTimes
  }, [])

  const selectedBookingOrder = unusedOrders.find(order => order.id === selectedBookingOrderId)

  useDidShow(() => {
    fetchPlatformOptions()
    fetchUnusedOrders()
  })

  const fetchPlatformOptions = async () => {
    const groups = await loadPlatformOptionGroups()
    setGameTypes(groups.gameTypes)
    const nextIndex = groups.gameTypes.findIndex(item => item.value === form.gameType)
    if (nextIndex >= 0) setGameTypeIndex(nextIndex)
  }

  const fetchUnusedOrders = async () => {
    try {
      const res = await api.get<{ orders: Order[] }>('/api/orders/my', {
        status: 'PENDING_CHECKIN',
        limit: 5
      }, { showError: false })
      const orders = res.orders || []
      setUnusedOrders(orders)

      const preferredOrderId = Taro.getStorageSync('createGameSelectedOrderId')
      const preferredOrder = preferredOrderId ? orders.find(order => order.id === preferredOrderId) : null
      if (preferredOrder) {
        Taro.removeStorageSync('createGameSelectedOrderId')
        Taro.removeStorageSync('bookingReturnToCreateGame')
        await applyUnusedOrder(preferredOrder)
      } else if (selectedBookingOrderId && !orders.some(order => order.id === selectedBookingOrderId)) {
        handleVenueFlowChange('GROUP_FIRST')
      }
    } catch (error) {
      console.error(error)
      setUnusedOrders([])
    }
  }

  const handleInputChange = (field: keyof GameForm, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const handleVenueFlowChange = (nextFlow: VenueFlow) => {
    setVenueFlow(nextFlow)

    if (nextFlow === 'GROUP_FIRST') {
      setSelectedBookingOrderId('')
      setForm(prev => ({
        ...prev,
        merchantId: '',
        roomId: '',
        location: ''
      }))
    }
  }

  const applyUnusedOrder = async (order: Order) => {
    setVenueFlow('BOOKED_FIRST')
    setSelectedBookingOrderId(order.id)

    const scheduledDate = getDateValue(order.scheduledDate)
    const startTime = normalizeTime(order.startTime)
    const nextDateIndex = dates.findIndex(item => item.value === scheduledDate)
    const nextTimeIndex = times.findIndex(item => item.value === startTime)
    if (nextDateIndex >= 0) setDateIndex(nextDateIndex)
    if (nextTimeIndex >= 0) setTimeIndex(nextTimeIndex)

    let selectedRoom = order.room
    try {
      const merchantDetail = await api.get<Merchant>(`/api/merchants/${order.merchantId}`, undefined, { showError: false })
      selectedRoom = (merchantDetail.rooms || []).find(item => item.id === order.roomId) || selectedRoom
    } catch (error) {
      console.error(error)
    }

    setForm(prev => ({
      ...prev,
      merchantId: order.merchantId,
      roomId: order.roomId,
      maxPlayers: selectedRoom?.capacity || prev.maxPlayers,
      scheduledTime: `${scheduledDate}T${startTime}:00`,
      duration: order.duration || prev.duration,
      location: buildOrderLocation(order)
    }))
  }

  const goBookRoom = () => {
    Taro.setStorageSync('bookingReturnToCreateGame', '1')
    Taro.showToast({ title: '订完房会回到这里', icon: 'none' })
    setTimeout(() => {
      Taro.switchTab({ url: '/pages/merchants/index' })
    }, 600)
  }

  const handleGameTypeChange = (e: any) => {
    const index = Number(e.detail.value)
    setGameTypeIndex(index)
    handleInputChange('gameType', gameTypes[index].value)
  }

  const handleDateChange = (e: any) => {
    const index = Number(e.detail.value)
    setDateIndex(index)
    updateScheduledTime(index, timeIndex)
  }

  const handleTimeChange = (e: any) => {
    const index = Number(e.detail.value)
    setTimeIndex(index)
    updateScheduledTime(dateIndex, index)
  }

  const updateScheduledTime = (dateIdx: number, timeIdx: number) => {
    const date = dates[dateIdx]?.value || dates[0].value
    const time = times[timeIdx]?.value || times[0].value
    handleInputChange('scheduledTime', `${date}T${time}:00`)
  }

  const buildGamePayload = (scheduledTime?: string) => {
    const hasBookedRoom = venueFlow === 'BOOKED_FIRST' && Boolean(selectedBookingOrderId)

    return {
      ...form,
      merchantId: hasBookedRoom ? form.merchantId : '',
      roomId: hasBookedRoom ? form.roomId : '',
      location: hasBookedRoom ? form.location : '',
      scheduledTime: selectedBookingOrder ? buildOrderScheduledTime(selectedBookingOrder) : scheduledTime || form.scheduledTime || `${dates[dateIndex].value}T${times[timeIndex].value}:00`,
      deposit: null,
      fee: null,
      maxPlayers: Number(form.maxPlayers),
      duration: selectedBookingOrder ? selectedBookingOrder.duration : Number(form.duration)
    }
  }

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      Taro.showToast({ title: '请输入标题', icon: 'none' })
      return
    }

    if (venueFlow === 'BOOKED_FIRST' && !selectedBookingOrderId) {
      Taro.showToast({ title: '请先选择一个已支付未使用的订房', icon: 'none' })
      return
    }

    const scheduledTime = form.scheduledTime || `${dates[dateIndex].value}T${times[timeIndex].value}:00`

    setLoading(true)
    try {
      const data = buildGamePayload(scheduledTime)

      const game = await api.post<{ id: string; title: string; maxPlayers: number }>('/api/games', data)
      try {
        const channel = await imApi.createRoom({
          title: game.title || data.title,
          maxParticipants: data.maxPlayers,
          metadata: {
            gameId: game.id,
            source: 'game-create'
          }
        })
        await api.post(`/api/games/${game.id}/im-channel`, { imChannelId: channel.id }, { showError: false })
      } catch (imError) {
        console.error('Failed to create IM room:', imError)
      }

      if (venueFlow === 'BOOKED_FIRST' && selectedBookingOrderId) {
        await api.post(`/api/games/${game.id}/booking`, {
          orderId: selectedBookingOrderId
        }, { showError: false })
      }

      Taro.showToast({ title: '创建成功', icon: 'success' })
      setTimeout(() => {
        Taro.redirectTo({ url: `/pages/games/detail?id=${game.id}` })
      }, 1500)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const submitText = venueFlow === 'BOOKED_FIRST'
    ? '用已订房间发起组局'
    : '先发起组局，稍后订房'

  return (
    <View className={styles['create-page']}>
      <View className={styles['flow-section']}>
        {unusedOrders.length > 0 ? (
          <View className={styles['booking-panel']}>
            <View className={styles['booking-panel-head']}>
              <View>
                <Text className={styles['booking-panel-title']}>你有待核销房间</Text>
                <Text className={styles['booking-panel-desc']}>选一个已预订房间，下面只填组局信息就能发起。</Text>
              </View>
              <Text className={styles['flow-badge']}>可直接用</Text>
            </View>
            {unusedOrders.map(order => (
              <View key={order.id} className={`${styles['booked-order']} ${selectedBookingOrderId === order.id ? styles.active : ''}`}>
                <View className={styles['booked-order-main']}>
                  <Text className={styles['booked-order-title']}>{order.merchant?.name || '已订商家'} · {order.room?.name || '房间'}</Text>
                  <Text className={styles['booked-order-meta']}>{getDateValue(order.scheduledDate)} {order.startTime}-{order.endTime} · {order.duration}小时</Text>
                </View>
                <View className={styles['booked-use-btn']} onClick={() => applyUnusedOrder(order)}>{selectedBookingOrderId === order.id ? '已选' : '使用'}</View>
              </View>
            ))}
            <View className={styles['booking-actions']}>
              <View className={`${styles['booking-action']} ${venueFlow === 'BOOKED_FIRST' ? styles.active : ''}`} onClick={goBookRoom}>重新订</View>
              <View className={`${styles['booking-action']} ${venueFlow === 'GROUP_FIRST' ? styles.active : ''}`} onClick={() => handleVenueFlowChange('GROUP_FIRST')}>以后再订</View>
            </View>
            <Text className={styles['booking-choice-note']}>
              {selectedBookingOrder
                ? `当前使用：${selectedBookingOrder.merchant?.name || '已订商家'} · ${selectedBookingOrder.room?.name || '房间'}`
                : venueFlow === 'GROUP_FIRST'
                  ? '当前选择：以后再订，创建后房主可在详情页订房。'
                  : '请选择一个已预订房间。'}
            </Text>
          </View>
        ) : (
          <View className={styles['booking-panel']}>
            <View className={styles['booking-panel-head']}>
              <View>
                <Text className={styles['booking-panel-title']}>还没有预订房间</Text>
                <Text className={styles['booking-panel-desc']}>可以先订房，也可以先发起组局，人数差不多后再订。</Text>
              </View>
            </View>
            <View className={styles['booking-actions']}>
              <View className={styles['booking-action']} onClick={goBookRoom}>预订房间</View>
              <View className={`${styles['booking-action']} ${venueFlow === 'GROUP_FIRST' ? styles.active : ''}`} onClick={() => handleVenueFlowChange('GROUP_FIRST')}>以后再订</View>
            </View>
            <Text className={styles['booking-choice-note']}>当前选择：以后再订，创建后房主可在详情页订房。</Text>
          </View>
        )}
      </View>

      <View className={styles['form-section']}>
        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>标题</Text>
          <Input
            className={styles['form-input']}
            placeholder='请输入组局标题'
            value={form.title}
            onInput={(e) => handleInputChange('title', e.detail.value)}
          />
        </View>

        <Picker mode='selector' range={gameTypes} rangeKey='label' value={gameTypeIndex} onChange={handleGameTypeChange}>
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>麻将类型</Text>
            <View className={styles['form-picker']}>
              <Text className={styles['picker-label']}>{gameTypes[gameTypeIndex].label}</Text>
              <Text className={styles['picker-arrow']}>&gt;</Text>
            </View>
          </View>
        </Picker>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>人数</Text>
          <View className={styles['player-count']}>
            {[2, 3, 4].map(num => (
              <View
                key={num}
                className={`${styles['count-btn']} ${form.maxPlayers === num ? styles.active : ''}`}
                onClick={() => handleInputChange('maxPlayers', num)}
              >
                {num}人
              </View>
            ))}
          </View>
        </View>

        {venueFlow === 'BOOKED_FIRST' ? (
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>时间和时长</Text>
            <View className={styles['locked-booking-time']}>
              <Text className={styles['locked-booking-title']}>
                {selectedBookingOrder ? `${getDateValue(selectedBookingOrder.scheduledDate)} ${selectedBookingOrder.startTime}-${selectedBookingOrder.endTime}` : '选择已订房间后自动带入'}
              </Text>
              <Text className={styles['locked-booking-meta']}>
                {selectedBookingOrder ? `${selectedBookingOrder.duration}小时，创建后按订单时间同步到组局` : '先订房路径不允许手动改时间，避免组局时间和订单冲突。'}
              </Text>
            </View>
          </View>
        ) : (
          <>
            <View className={styles['form-row']}>
              <Picker mode='selector' range={dates} rangeKey='label' value={dateIndex} onChange={handleDateChange}>
                <View className={`${styles['form-item']} ${styles.half}`}>
                  <Text className={styles['form-label']}>日期</Text>
                  <View className={styles['form-picker']}>
                    <Text className={styles['picker-label']}>{dates[dateIndex].label}</Text>
                    <Text className={styles['picker-arrow']}>&gt;</Text>
                  </View>
                </View>
              </Picker>

              <Picker mode='selector' range={times} rangeKey='label' value={timeIndex} onChange={handleTimeChange}>
                <View className={`${styles['form-item']} ${styles.half}`}>
                  <Text className={styles['form-label']}>时间</Text>
                  <View className={styles['form-picker']}>
                    <Text className={styles['picker-label']}>{times[timeIndex].label}</Text>
                    <Text className={styles['picker-arrow']}>&gt;</Text>
                  </View>
                </View>
              </Picker>
            </View>

            <View className={styles['form-item']}>
              <Text className={styles['form-label']}>时长(小时)</Text>
              <Input
                className={styles['form-input']}
                type='number'
                placeholder='请输入时长'
                value={String(form.duration)}
                onInput={(e) => handleInputChange('duration', e.detail.value)}
              />
            </View>
          </>
        )}

        {venueFlow === 'BOOKED_FIRST' && (
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>地点</Text>
            <View className={styles['locked-booking-time']}>
              <Text className={styles['locked-booking-title']}>{selectedBookingOrder ? buildOrderLocation(selectedBookingOrder) : '选择已订房间后自动带入'}</Text>
              <Text className={styles['locked-booking-meta']}>地点来自订单，创建后会显示为“已订房”。</Text>
            </View>
          </View>
        )}

        {venueFlow === 'GROUP_FIRST' && (
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>地点</Text>
            <View className={styles['locked-booking-time']}>
              <Text className={styles['locked-booking-title']}>暂不填写地点</Text>
              <Text className={styles['locked-booking-meta']}>先把人凑起来，房主在组局详情订房后再同步地点并通知群聊。</Text>
            </View>
          </View>
        )}

        <View className={styles['form-item']}>
          <View className={styles['form-switch-row']}>
            <Text className={styles['form-label']}>私密局</Text>
            <View
              className={`${styles.switch} ${form.isPrivate ? styles.active : ''}`}
              onClick={() => handleInputChange('isPrivate', !form.isPrivate)}
            >
              <View className={styles['switch-dot']} />
            </View>
          </View>
          {form.isPrivate && (
            <Input
              className={`${styles['form-input']} ${styles['mt-20']}`}
              placeholder='请输入口令'
              value={form.password}
              onInput={(e) => handleInputChange('password', e.detail.value)}
            />
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>备注</Text>
          <Input
            className={styles['form-input']}
            placeholder='其他说明'
            value={form.description}
            onInput={(e) => handleInputChange('description', e.detail.value)}
          />
        </View>
      </View>

      <View className={styles['submit-section']}>
        <Button
          className={styles['submit-btn']}
          onClick={handleSubmit}
          loading={loading}
          disabled={loading}
        >
          {submitText}
        </Button>
      </View>
    </View>
  )
}

function getDateValue(date: string) {
  if (!date) return new Date().toISOString().split('T')[0]
  if (/^\d{4}-\d{2}-\d{2}/.test(date)) return date.slice(0, 10)
  return new Date(date).toISOString().split('T')[0]
}

function normalizeTime(time: string) {
  if (!time) return '08:00'
  const [hour = '08', minute = '00'] = time.split(':')
  return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
}

function buildOrderScheduledTime(order: Order) {
  return `${getDateValue(order.scheduledDate)}T${normalizeTime(order.startTime)}:00`
}

function buildOrderLocation(order: Order) {
  const merchantName = order.merchant?.name || '已订棋牌室'
  const roomName = order.room?.name || '已订房间'
  const address = order.merchant?.address ? ` · ${order.merchant.address}` : ''
  return `${merchantName} · ${roomName}${address}`
}
