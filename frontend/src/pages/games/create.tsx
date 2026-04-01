import { View, Text, Input, Button, Picker } from '@tarojs/components'
import Taro, { useRouter, useDidShow } from '@tarojs/taro'
import { useState, useEffect } from 'react'
import api from '../../utils/request'
import { GameType, Merchant, Room } from '../../types'
import styles from './create.module.scss'

export default function CreateGame() {
  const router = useRouter()
  const [form, setForm] = useState({
    title: '',
    gameType: GameType.SICHUAN,
    maxPlayers: 4,
    location: '',
    merchantId: '',
    roomId: '',
    scheduledTime: '',
    duration: 3,
    deposit: '',
    fee: '',
    isPrivate: false,
    password: '',
    description: ''
  })
  
  const [gameTypeIndex, setGameTypeIndex] = useState(0)
  const [dateIndex, setDateIndex] = useState(0)
  const [timeIndex, setTimeIndex] = useState(0)
  const [merchantIndex, setMerchantIndex] = useState(-1)
  const [roomIndex, setRoomIndex] = useState(-1)
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(false)

  useDidShow(() => {
    fetchMerchants()
  })

  useEffect(() => {
    if (router.params.merchantId && merchants.length > 0) {
      const idx = merchants.findIndex(m => m.id === router.params.merchantId)
      if (idx >= 0) {
        setMerchantIndex(idx)
        handleInputChange('merchantId', merchants[idx].id)
        handleInputChange('location', merchants[idx].address || '')
        fetchRooms(merchants[idx].id)
      }
    }
  }, [router.params.merchantId, merchants])

  useEffect(() => {
    if (router.params.roomId && rooms.length > 0) {
      const idx = rooms.findIndex(r => r.id === router.params.roomId)
      if (idx >= 0) {
        setRoomIndex(idx)
        handleInputChange('roomId', rooms[idx].id)
        handleInputChange('maxPlayers', rooms[idx].capacity)
      }
    }
  }, [router.params.roomId, rooms])

  const fetchMerchants = async () => {
    try {
      const res = await api.get<{ merchants: Merchant[] }>('/api/merchants')
      setMerchants(res.merchants || [])
    } catch (error) {
      console.error(error)
    }
  }

  const fetchRooms = async (merchantId: string) => {
    try {
      const res = await api.get<Merchant>(`/api/merchants/${merchantId}`)
      setRooms(res.rooms || [])
    } catch (error) {
      console.error(error)
      setRooms([])
    }
  }

  const gameTypes = [
    { value: GameType.SICHUAN, label: '四川麻将' },
    { value: GameType.GUOBIAO, label: '国标麻将' },
    { value: GameType.GUANGDONG, label: '广东麻将' },
    { value: GameType.OTHER, label: '其他' }
  ]

  const generateDates = () => {
    const dates = []
    const now = new Date()
    for (let i = 0; i < 7; i++) {
      const date = new Date(now.getTime() + i * 24 * 60 * 60 * 1000)
      dates.push({
        value: date.toISOString().split('T')[0],
        label: i === 0 ? '今天' : i === 1 ? '明天' : `${date.getMonth() + 1}月${date.getDate()}日`
      })
    }
    return dates
  }

  const generateTimes = () => {
    const times = []
    for (let h = 8; h <= 23; h++) {
      times.push({
        value: `${h.toString().padStart(2, '0')}:00`,
        label: `${h}:00`
      })
    }
    return times
  }

  const dates = generateDates()
  const times = generateTimes()

  const handleInputChange = (field: string, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const handleGameTypeChange = (e) => {
    const index = e.detail.value
    setGameTypeIndex(index)
    handleInputChange('gameType', gameTypes[index].value)
  }

  const handleMerchantChange = (e) => {
    const pickerIndex = parseInt(e.detail.value)
    setRoomIndex(-1)
    setRooms([])
    handleInputChange('roomId', '')
    
    if (pickerIndex === 0) {
      setMerchantIndex(-1)
      handleInputChange('merchantId', '')
    } else {
      const merchantIdx = pickerIndex - 1
      setMerchantIndex(merchantIdx)
      if (merchants[merchantIdx]) {
        handleInputChange('merchantId', merchants[merchantIdx].id)
        handleInputChange('location', merchants[merchantIdx].address || '')
        fetchRooms(merchants[merchantIdx].id)
      }
    }
  }

  const handleRoomChange = (e) => {
    const pickerIndex = parseInt(e.detail.value)
    if (pickerIndex === 0) {
      setRoomIndex(-1)
      handleInputChange('roomId', '')
    } else {
      const roomIdx = pickerIndex - 1
      setRoomIndex(roomIdx)
      if (rooms[roomIdx]) {
        handleInputChange('roomId', rooms[roomIdx].id)
        handleInputChange('maxPlayers', rooms[roomIdx].capacity)
      }
    }
  }

  const handleDateChange = (e) => {
    const index = e.detail.value
    setDateIndex(index)
    updateScheduledTime(index, timeIndex)
  }

  const handleTimeChange = (e) => {
    const index = e.detail.value
    setTimeIndex(index)
    updateScheduledTime(dateIndex, index)
  }

  const updateScheduledTime = (dateIdx: number, timeIdx: number) => {
    const date = dates[dateIdx]?.value || dates[0].value
    const time = times[timeIdx]?.value || times[0].value
    const scheduledTime = `${date}T${time}:00`
    handleInputChange('scheduledTime', scheduledTime)
  }

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      Taro.showToast({ title: '请输入标题', icon: 'none' })
      return
    }
    
    if (!form.scheduledTime) {
      updateScheduledTime(0, 0)
    }

    setLoading(true)
    try {
      const data = {
        ...form,
        deposit: form.deposit ? Number(form.deposit) : null,
        fee: form.fee ? Number(form.fee) : null,
        maxPlayers: Number(form.maxPlayers),
        duration: Number(form.duration)
      }
      
      await api.post('/api/games', data)
      Taro.showToast({ title: '创建成功', icon: 'success' })
      setTimeout(() => {
        Taro.navigateBack()
      }, 1500)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const merchantOptions = [
    { id: '', name: '不选择商家' },
    ...merchants.map(m => ({ id: m.id, name: m.name }))
  ]

  const roomOptions = [
    { id: '', name: '不选择房间' },
    ...rooms.map(r => ({ id: r.id, name: `${r.name} (${r.capacity}人)` }))
  ]

  return (
    <View className={styles['create-page']}>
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
              <Text>{gameTypes[gameTypeIndex].label}</Text>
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

        <Picker mode='selector' range={merchantOptions} rangeKey='name' value={merchantIndex < 0 ? 0 : merchantIndex + 1} onChange={handleMerchantChange}>
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>选择商家</Text>
            <View className={styles['form-picker']}>
              <Text>{merchantIndex >= 0 && merchants[merchantIndex] ? merchants[merchantIndex].name : '不选择商家'}</Text>
              <Text className={styles['picker-arrow']}>&gt;</Text>
            </View>
          </View>
        </Picker>

        {rooms.length > 0 && (
          <Picker mode='selector' range={roomOptions} rangeKey='name' value={roomIndex < 0 ? 0 : roomIndex + 1} onChange={handleRoomChange}>
            <View className={styles['form-item']}>
              <Text className={styles['form-label']}>选择房间</Text>
              <View className={styles['form-picker']}>
                <Text>{roomIndex >= 0 && rooms[roomIndex] ? `${rooms[roomIndex].name} (${rooms[roomIndex].capacity}人)` : '不选择房间'}</Text>
                <Text className={styles['picker-arrow']}>&gt;</Text>
              </View>
            </View>
          </Picker>
        )}

        <View className={styles['form-row']}>
          <Picker mode='selector' range={dates} rangeKey='label' value={dateIndex} onChange={handleDateChange}>
            <View className={`${styles['form-item']} ${styles.half}`}>
              <Text className={styles['form-label']}>日期</Text>
              <View className={styles['form-picker']}>
                <Text>{dates[dateIndex].label}</Text>
                <Text className={styles['picker-arrow']}>&gt;</Text>
              </View>
            </View>
          </Picker>

          <Picker mode='selector' range={times} rangeKey='label' value={timeIndex} onChange={handleTimeChange}>
            <View className={`${styles['form-item']} ${styles.half}`}>
              <Text className={styles['form-label']}>时间</Text>
              <View className={styles['form-picker']}>
                <Text>{times[timeIndex].label}</Text>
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
            value={form.duration.toString()}
            onInput={(e) => handleInputChange('duration', e.detail.value)}
          />
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>地点</Text>
          <Input
            className={styles['form-input']}
            placeholder='请输入地点'
            value={form.location}
            onInput={(e) => handleInputChange('location', e.detail.value)}
          />
        </View>

        <View className={styles['form-row']}>
          <View className={`${styles['form-item']} ${styles.half}`}>
            <Text className={styles['form-label']}>押金(元)</Text>
            <Input
              className={styles['form-input']}
              type='digit'
              placeholder='选填'
              value={form.deposit}
              onInput={(e) => handleInputChange('deposit', e.detail.value)}
            />
          </View>

          <View className={`${styles['form-item']} ${styles.half}`}>
            <Text className={styles['form-label']}>费用(元)</Text>
            <Input
              className={styles['form-input']}
              type='digit'
              placeholder='选填'
              value={form.fee}
              onInput={(e) => handleInputChange('fee', e.detail.value)}
            />
          </View>
        </View>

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
          发起组局
        </Button>
      </View>
    </View>
  )
}
