import { View, Text, Input } from '@tarojs/components'
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { useState } from 'react'
import { Venue } from '../../types'
import api from '../../utils/request'
import styles from './index.module.scss'

export default function VenuesPage() {
  const [venues, setVenues] = useState<Venue[]>([])
  const [loading, setLoading] = useState(true)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  const filters = [
    { key: 'all', label: '全部' },
    { key: 'nearby', label: '附近' },
    { key: 'rating', label: '好评优先' },
    { key: 'price_low', label: '价格从低到高' },
    { key: 'price_high', label: '价格从高到低' }
  ]

  useDidShow(() => {
    fetchVenues()
  })

  usePullDownRefresh(() => {
    setPage(1)
    setHasMore(true)
    fetchVenues().then(() => {
      Taro.stopPullDownRefresh()
    })
  })

  const fetchVenues = async (refresh = false) => {
    try {
      setLoading(refresh)
      const currentPage = refresh ? 1 : page
      const res = await api.get<{ list: Venue[], total: number }>('/api/venues', {
        params: {
          keyword: searchKeyword,
          filter: activeFilter,
          page: currentPage,
          pageSize: 10
        }
      })
      
      if (refresh) {
        setVenues(res.list)
      } else {
        setVenues(prev => [...prev, ...res.list])
      }
      
      setHasMore(res.list.length > 0 && venues.length + res.list.length < res.total)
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
    fetchVenues(true)
  }

  const handleFilterChange = (key: string) => {
    setActiveFilter(key)
    setPage(1)
    setHasMore(true)
    fetchVenues(true)
  }

  const goToVenueDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/venues/detail?id=${id}` })
  }

  const getStatusText = (status: number) => {
    return status === 1 ? '营业�? : '休息�?
  }

  return (
    <View className={styles['venues-page']}>
      <View className={styles['page-header']}>
        <Text className={styles['page-title']}>棋牌�?/Text>
      </View>

      <View className={styles['search-section']}>
        <View className={styles['search-box']}>
          <View className={styles['search-icon']} />
          <Input
            className={styles['search-input']}
            placeholder='搜索棋牌室名�?
            value={searchKeyword}
            onInput={(e) => setSearchKeyword(e.detail.value)}
            onConfirm={handleSearch}
          />
        </View>
      </View>

      <View className={styles['location-section']}>
        <View className={styles['location-icon']} />
        <Text className={styles['location-text']}>北京市朝阳区</Text>
        <View className={styles['location-arrow']} />
      </View>

      <View className={styles['filter-tags']}>
        {filters.map(filter => (
          <Text
            key={filter.key}
            className={`filter-tag ${activeFilter === filter.key ? 'active' : ''}`}
            onClick={() => handleFilterChange(filter.key)}
          >
            {filter.label}
          </Text>
        ))}
      </View>

      {loading && page === 1 ? (
        <View className={styles['loading']}>加载�?..</View>
      ) : venues.length === 0 ? (
        <View className={styles['empty-state']}>
          <View className={styles['empty-icon']} />
          <Text className={styles['empty-text']}>暂无棋牌�?/Text>
          <Text className={styles['empty-desc']}>附近还没有棋牌室，敬请期�?/Text>
        </View>
      ) : (
        <View className={styles['venue-list']}>
          {venues.map(venue => (
            <View
              key={venue.id}
              className={styles['venue-card']}
              onClick={() => goToVenueDetail(venue.id)}
            >
              <View className={styles['venue-image']}>
                <View className={styles['venue-rating']}>
                  <View className={styles['rating-star']} />
                  <Text className={styles['rating-value']}>{venue.rating?.toFixed(1) || '4.5'}</Text>
                </View>
              </View>
              <View className={styles['venue-info']}>
                <View className={styles['venue-header']}>
                  <Text className={styles['venue-name']}>{venue.name}</Text>
                  <Text className={`venue-status status-${venue.status === 1 ? 'open' : 'closed'}`}>
                    {getStatusText(venue.status)}
                  </Text>
                </View>
                <View className={styles['venue-features']}>
                  <Text className={styles['feature-tag']}>免费停车</Text>
                  <Text className={styles['feature-tag']}>空调开�?/Text>
                  <Text className={styles['feature-tag']}>免费茶水</Text>
                </View>
                <View className={styles['venue-footer']}>
                  <View className={styles['venue-location']}>
                    <View className={styles['location-icon-small']} />
                    <Text className={styles['location-address']}>{venue.address || '距离�?.5km'}</Text>
                  </View>
                  <View className={styles['venue-price']}>
                    <Text className={styles['price-unit']}>¥</Text>
                    <Text className={styles['price-value']}>{venue.pricePerHour || 60}</Text>
                    <Text className={styles['price-unit']}>/小时</Text>
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
