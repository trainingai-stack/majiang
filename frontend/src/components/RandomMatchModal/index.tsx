import { View, Text, Picker } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import api from '../../utils/request'
import { regions, Region } from '../../data/regions'
import styles from './RandomMatchModal.module.scss'

interface RandomMatchModalProps {
  visible: boolean
  onClose: () => void
  onSuccess: (gameId: string) => void
  onJoined: () => void
}

const gameTypes = [
  { value: 'SICHUAN', label: '四川麻将' },
  { value: 'GUANGDONG', label: '广东麻将' },
  { value: 'BEIJING', label: '北京麻将' },
  { value: 'SHANGHAI', label: '上海麻将' },
  { value: 'WUHAN', label: '武汉麻将' },
  { value: 'CHANGSHA', label: '长沙麻将' },
  { value: 'OTHER', label: '其他' }
]

export default function RandomMatchModal({ visible, onClose, onSuccess, onJoined }: RandomMatchModalProps) {
  const [gameType, setGameType] = useState(gameTypes[0].value)
  const [gameTypeIndex, setGameTypeIndex] = useState(0)
  const [provinceCode, setProvinceCode] = useState(regions[0]?.code || '')
  const [cityCode, setCityCode] = useState(regions[0]?.children?.[0]?.code || '')
  const [districtCode, setDistrictCode] = useState(regions[0]?.children?.[0]?.children?.[0]?.code || '')
  const [regionIndex, setRegionIndex] = useState([0, 0, 0])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (visible) {
      loadUserProfile()
    }
  }, [visible])

  const loadUserProfile = async () => {
    try {
      const res = await api.get<{ user: any }>('/api/users/profile')
      const user = res.user
      
      if (user.gamePreference) {
        const idx = gameTypes.findIndex(t => t.value === user.gamePreference)
        if (idx >= 0) {
          setGameTypeIndex(idx)
          setGameType(gameTypes[idx].value)
        }
      }
      
      if (user.region) {
        const path = findRegionPathByName(user.region)
        if (path) {
          setProvinceCode(path.province.code)
          setCityCode(path.city.code)
          setDistrictCode(path.district.code)
          
          const pIdx = regions.findIndex(p => p.code === path.province.code)
          if (pIdx >= 0) {
            const cIdx = regions[pIdx].children?.findIndex(c => c.code === path.city.code) || 0
            const dIdx = regions[pIdx].children?.[cIdx]?.children?.findIndex(d => d.code === path.district.code) || 0
            setRegionIndex([pIdx, cIdx, dIdx])
          }
        }
      }
    } catch (error) {
      console.error(error)
    }
  }

  const findRegionPathByName = (regionName: string) => {
    for (const province of regions) {
      if (province.children) {
        for (const city of province.children) {
          if (city.children) {
            for (const district of city.children) {
              if (district.name === regionName || 
                  district.code === regionName ||
                  regionName.includes(district.name) ||
                  `${province.name}${district.name}` === regionName) {
                return { province, city, district }
              }
            }
          }
        }
      }
    }
    return null
  }

  const getRegionRange = () => {
    const cities = regions[regionIndex[0]]?.children || []
    const districts = cities[regionIndex[1]]?.children || []
    
    return [
      regions.map(p => p.name),
      cities.map(c => c.name),
      districts.map(d => d.name)
    ]
  }

  const handleGameTypeChange = (e) => {
    const idx = e.detail.value
    setGameTypeIndex(idx)
    setGameType(gameTypes[idx].value)
  }

  const handleRegionChange = (e) => {
    const [pIdx, cIdx, dIdx] = e.detail.value
    setRegionIndex([pIdx, cIdx, dIdx])
    
    const province = regions[pIdx]
    const city = province?.children?.[cIdx]
    const district = city?.children?.[dIdx]
    
    if (province) setProvinceCode(province.code)
    if (city) setCityCode(city.code)
    if (district) setDistrictCode(district.code)
  }

  const handleConfirm = async () => {
    if (!gameType) {
      Taro.showToast({ title: '请选择麻将种类', icon: 'none' })
      return
    }
    
    if (!districtCode) {
      Taro.showToast({ title: '请选择地区', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      const res = await api.post<{ matchId: string; gameId?: string; matched: boolean }>('/api/matching/random', {
        gameType,
        provinceCode,
        cityCode,
        districtCode
      })
      
      if (res.matched && res.gameId) {
        onSuccess(res.gameId)
      } else {
        Taro.showToast({ title: '已加入匹配池', icon: 'success' })
        setTimeout(() => {
          onJoined()
        }, 500)
      }
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '匹配失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  if (!visible) return null

  return (
    <View className={styles['random-match-overlay']} onClick={onClose}>
      <View className={styles['random-match-container']} onClick={(e) => e.stopPropagation()}>
        <View className={styles['modal-header']}>
          <Text className={styles['modal-title']}>随机匹配</Text>
          <Text className={styles['modal-close']} onClick={onClose}>×</Text>
        </View>
        
        <View className={styles['modal-body']}>
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>麻将种类</Text>
            <Picker mode='selector' range={gameTypes} rangeKey='label' value={gameTypeIndex} onChange={handleGameTypeChange}>
              <View className={styles['picker-value']}>
                <Text>{gameTypes[gameTypeIndex]?.label || '请选择'}</Text>
                <Text className={styles['picker-arrow']}>›</Text>
              </View>
            </Picker>
          </View>
          
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>地区</Text>
            <Picker mode='multiSelector' range={getRegionRange()} value={regionIndex} onChange={handleRegionChange}>
              <View className={styles['picker-value']}>
                <Text>
                  {regions[regionIndex[0]]?.name || '请选择'}
                  {regions[regionIndex[0]]?.children?.[regionIndex[1]]?.name || ''}
                  {regions[regionIndex[0]]?.children?.[regionIndex[1]]?.children?.[regionIndex[2]]?.name || ''}
                </Text>
                <Text className={styles['picker-arrow']}>›</Text>
              </View>
            </Picker>
          </View>
          
          <View className={styles['form-tip']}>
            <Text>将根据您的选择自动匹配相同麻将种类和地区的麻友</Text>
          </View>
        </View>
        
        <View className={styles['modal-footer']}>
          <Text className={styles['btn-cancel']} onClick={onClose}>取消</Text>
          <Text className={`${styles['btn-confirm']} ${loading ? styles.disabled : ''}`} onClick={handleConfirm}>
            {loading ? '匹配中...' : '开始匹配'}
          </Text>
        </View>
      </View>
    </View>
  )
}
