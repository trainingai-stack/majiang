import { View, Text, Input, Image } from '@tarojs/components'
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { useState, useCallback } from 'react'
import { Merchant } from '../../types'
import { Region } from '../../data/regions'
import api from '../../utils/request'
import { getCurrentLocation, getStoredLocation, storeLocation, LocationInfo } from '../../utils/location'
import RegionPicker from '../../components/RegionPicker'
import styles from './index.module.scss'

const parseImageList = (images?: string) => {
  return (images || '').split(',').map(image => image.trim()).filter(Boolean)
}

const getVenueCover = (merchant: Merchant) => {
  const merchantCover = parseImageList(merchant.images)[0]
  const roomCover = (merchant.rooms || [])
    .map(room => parseImageList(room.images)[0])
    .find(Boolean)

  return merchantCover || roomCover || merchant.logo || ''
}

const getVenuePrice = (merchant: Merchant) => {
  const prices = (merchant.rooms || [])
    .map(room => room.hourlyPrice)
    .filter(price => typeof price === 'number' && price > 0)

  return prices.length > 0 ? Math.min(...prices) : 60
}

export default function MerchantsPage() {
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [loading, setLoading] = useState(true)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  
  const [locationInfo, setLocationInfo] = useState<LocationInfo | null>(null)
  const [showRegionPicker, setShowRegionPicker] = useState(false)
  const [isLocating, setIsLocating] = useState(false)
  const [bookingGameId, setBookingGameId] = useState('')
  const [bookingGameTitle, setBookingGameTitle] = useState('')
  const [bookingReturnToCreate, setBookingReturnToCreate] = useState(false)

  const filters = [
    { key: 'all', label: '全部' },
    { key: 'nearby', label: '附近' },
    { key: 'rating', label: '好评优先' },
    { key: 'price_low', label: '价格从低到高' },
    { key: 'price_high', label: '价格从高到低' }
  ]

  useDidShow(() => {
    setBookingGameId(Taro.getStorageSync('bookingForGameId') || '')
    setBookingGameTitle(Taro.getStorageSync('bookingForGameTitle') || '')
    setBookingReturnToCreate(Taro.getStorageSync('bookingReturnToCreateGame') === '1')
    initLocation()
  })

  usePullDownRefresh(() => {
    setPage(1)
    setHasMore(true)
    fetchMerchants().then(() => {
      Taro.stopPullDownRefresh()
    })
  })

  const initLocation = async () => {
    const stored = getStoredLocation()
    if (stored) {
      setLocationInfo(stored)
      fetchMerchants(true, stored)
    } else {
      await handleAutoLocate()
    }
  }

  const handleAutoLocate = async () => {
    setIsLocating(true)
    const location = await getCurrentLocation()
    setIsLocating(false)
    
    if (location) {
      setLocationInfo(location)
      storeLocation(location)
      setPage(1)
      setHasMore(true)
      fetchMerchants(true, location)
    } else {
      const defaultLocation: LocationInfo = {
        province: { code: '110000', name: '北京市' },
        city: { code: '110100', name: '北京市' },
        district: { code: '110105', name: '朝阳区' },
        latitude: 0,
        longitude: 0
      }
      setLocationInfo(defaultLocation)
      storeLocation(defaultLocation)
      setPage(1)
      setHasMore(true)
      fetchMerchants(true, defaultLocation)
    }
  }

  const fetchMerchants = async (refresh = false, locationOverride?: LocationInfo | null) => {
    try {
      setLoading(refresh)
      const currentPage = refresh ? 1 : page
      const currentLocation = locationOverride === undefined ? locationInfo : locationOverride
      const res = await api.get<{ merchants: Merchant[], pagination: any }>('/api/merchants/nearby', {
        page: currentPage,
        limit: 10,
        province: currentLocation?.province?.code,
        city: currentLocation?.city?.code,
        district: currentLocation?.district?.code
      })
      
      if (refresh) {
        setMerchants(res.merchants || [])
      } else {
        setMerchants(prev => [...prev, ...(res.merchants || [])])
      }
      
      setHasMore(res.pagination?.page < res.pagination?.totalPages)
      if (!refresh) {
        setPage(prev => prev + 1)
      }
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    setPage(1)
    setHasMore(true)
    fetchMerchants(true)
  }

  const handleFilterChange = (key: string) => {
    setActiveFilter(key)
    setPage(1)
    setHasMore(true)
    fetchMerchants(true)
  }

  const handleLocationClick = () => {
    setShowRegionPicker(true)
  }

  const handleRegionConfirm = useCallback((province: Region, city: Region, district: Region) => {
    const newLocation: LocationInfo = {
      province,
      city,
      district,
      latitude: locationInfo?.latitude || 0,
      longitude: locationInfo?.longitude || 0
    }
    setLocationInfo(newLocation)
    storeLocation(newLocation)
    setPage(1)
    setHasMore(true)
    fetchMerchants(true, newLocation)
  }, [locationInfo])

  const goToDetail = (id: string) => {
    const query = bookingGameId ? `&gameId=${bookingGameId}` : ''
    Taro.navigateTo({ url: `/pages/merchants/detail?id=${id}${query}` })
  }

  const clearBookingGame = () => {
    Taro.removeStorageSync('bookingForGameId')
    Taro.removeStorageSync('bookingForGameTitle')
    Taro.removeStorageSync('bookingReturnToCreateGame')
    setBookingGameId('')
    setBookingGameTitle('')
    setBookingReturnToCreate(false)
  }

  const getStatusText = (merchant: Merchant) => {
    return merchant.status === 'APPROVED' ? '营业中' : '休息中'
  }

  const getLocationText = () => {
    if (locationInfo) {
      return `${locationInfo.province.name} ${locationInfo.city.name} ${locationInfo.district.name}`
    }
    return '点击选择地区'
  }

  return (
    <View className={styles['venues-page']}>
      {(bookingGameId || bookingReturnToCreate) && (
        <View className={styles['booking-context']}>
          <View>
            <Text className={styles['booking-context-title']}>{bookingGameId ? '正在为组局订房' : '订完回到创建组局'}</Text>
            <Text className={styles['booking-context-desc']}>
              {bookingGameId ? (bookingGameTitle || '选择房间后会同步到组局，并推送到群聊') : '选择房间并支付后，会自动回到创建页使用这个房间'}
            </Text>
          </View>
          <Text className={styles['booking-context-clear']} onClick={clearBookingGame}>取消</Text>
        </View>
      )}

      <View className={styles['search-section']}>
        <View className={styles['search-box']}>
          <View className={styles['search-icon']} />
          <Input
            className={styles['search-input']}
            placeholder='搜索棋牌室名称'
            value={searchKeyword}
            onInput={(e) => setSearchKeyword(e.detail.value)}
            onConfirm={handleSearch}
          />
        </View>
      </View>

      <View className={styles['location-row']}>
        <View className={styles['location-section']} onClick={handleLocationClick}>
          <View className={styles['location-icon']} />
          <Text className={styles['location-text']}>{getLocationText()}</Text>
          <View className={styles['location-arrow']} />
        </View>
        <View className={`${styles['locate-button']} ${isLocating ? styles.locating : ''}`} onClick={handleAutoLocate}>
          <View className={styles['locate-icon']} />
          <Text className={styles['locate-text']}>{isLocating ? '定位中' : '定位'}</Text>
        </View>
      </View>

      <View className={styles['filter-tags']}>
        {filters.map(filter => (
          <Text
            key={filter.key}
            className={`${styles['filter-tag']} ${activeFilter === filter.key ? styles.active : ''}`}
            onClick={() => handleFilterChange(filter.key)}
          >
            {filter.label}
          </Text>
        ))}
      </View>

      {loading && page === 1 ? (
        <View className={styles.loading}>加载中...</View>
      ) : merchants.length === 0 ? (
        <View className={styles['empty-state']}>
          <View className={styles['empty-icon']} />
          <Text className={styles['empty-text']}>暂无棋牌室</Text>
          <Text className={styles['empty-desc']}>该地区还没有棋牌室，请尝试切换地区</Text>
        </View>
      ) : (
        <View className={styles['venue-list']}>
          {merchants.map(merchant => (
            <View
              key={merchant.id}
              className={styles['venue-card']}
              onClick={() => goToDetail(merchant.id)}
            >
              <View className={styles['venue-image']}>
                {getVenueCover(merchant) ? (
                  <Image className={styles['venue-cover']} src={getVenueCover(merchant)} mode='aspectFill' />
                ) : null}
                <View className={styles['venue-rating']}>
                  <View className={styles['rating-star']} />
                  <Text className={styles['rating-value']}>{merchant.rating?.toFixed(1) || '4.5'}</Text>
                </View>
              </View>
              <View className={styles['venue-info']}>
                <View className={styles['venue-header']}>
                  <Text className={styles['venue-name']}>{merchant.name}</Text>
                  <Text className={`${styles['venue-status']} ${styles[`status-${merchant.status === 'APPROVED' ? 'open' : 'closed'}`]}`}>
                    {getStatusText(merchant)}
                  </Text>
                </View>
                <View className={styles['venue-features']}>
                  <Text className={styles['feature-tag']}>免费停车</Text>
                  <Text className={styles['feature-tag']}>空调开放</Text>
                  <Text className={styles['feature-tag']}>免费茶水</Text>
                </View>
                <View className={styles['venue-footer']}>
                  <View className={styles['venue-location']}>
                    <View className={styles['location-icon-small']} />
                    <Text className={styles['location-address']}>{merchant.address || '距离1.5km'}</Text>
                  </View>
                  <View className={styles['venue-price']}>
                    <Text className={styles['price-unit']}>¥</Text>
                    <Text className={styles['price-value']}>{getVenuePrice(merchant)}</Text>
                    <Text className={styles['price-unit']}>/小时</Text>
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      <RegionPicker
        visible={showRegionPicker}
        onClose={() => setShowRegionPicker(false)}
        onConfirm={handleRegionConfirm}
        defaultProvinceCode={locationInfo?.province?.code}
        defaultCityCode={locationInfo?.city?.code}
        defaultDistrictCode={locationInfo?.district?.code}
      />
    </View>
  )
}
