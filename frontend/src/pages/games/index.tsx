import { View, Text, Picker } from '@tarojs/components'
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { useState } from 'react'
import { Game } from '../../types'
import api from '../../utils/request'
import { getGameTypeText, getGameStatusText, formatTime } from '../../utils/format'
import { regions, Region } from '../../data/regions'
import styles from './index.module.scss'

const gameTypeOptions = [
  { value: '', label: '全部' },
  { value: 'SICHUAN', label: '四川麻将' },
  { value: 'GUANGDONG', label: '广东麻将' },
  { value: 'BEIJING', label: '北京麻将' },
  { value: 'SHANGHAI', label: '上海麻将' },
  { value: 'WUHAN', label: '武汉麻将' },
  { value: 'CHANGSHA', label: '长沙麻将' },
  { value: 'OTHER', label: '其他' }
]

const statusOptions = [
  { value: '', label: '全部' },
  { value: 'PENDING', label: '待开始' },
  { value: 'ONGOING', label: '进行中' },
  { value: 'FINISHED', label: '已结束' }
]

const priceRanges = [
  { value: '', label: '全部', min: 0, max: 999999 },
  { value: '0-50', label: '50元以下', min: 0, max: 50 },
  { value: '50-100', label: '50-100元', min: 50, max: 100 },
  { value: '100-200', label: '100-200元', min: 100, max: 200 },
  { value: '200+', label: '200元以上', min: 200, max: 999999 }
]

export default function GamesPage() {
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState({
    gameType: '',
    provinceCode: '',
    cityCode: '',
    districtCode: '',
    status: '',
    priceRange: ''
  })
  const [regionIndex, setRegionIndex] = useState([0, 0, 0])

  useDidShow(() => {
    fetchGames()
  })

  usePullDownRefresh(() => {
    setPage(1)
    setHasMore(true)
    fetchGames().then(() => {
      Taro.stopPullDownRefresh()
    })
  })

  const fetchGames = async (pageNum = 1) => {
    try {
      setLoading(true)
      const params: any = { page: pageNum, limit: 10 }
      
      if (filters.gameType) params.gameType = filters.gameType
      if (filters.status) params.status = filters.status
      if (filters.provinceCode) params.province = filters.provinceCode
      if (filters.cityCode) params.city = filters.cityCode
      if (filters.districtCode) params.district = filters.districtCode
      if (filters.priceRange) {
        const range = priceRanges.find(r => r.value === filters.priceRange)
        if (range) {
          params.minPrice = range.min
          params.maxPrice = range.max
        }
      }
      
      const res = await api.get<{ games: Game[], pagination: any }>('/api/games/nearby', params)
      
      if (pageNum === 1) {
        setGames(res.games || [])
      } else {
        setGames(prev => [...prev, ...(res.games || [])])
      }
      
      setHasMore(res.pagination?.page < res.pagination?.totalPages)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const getCityList = (provinceIndex: number): Region[] => {
    const province = regions[provinceIndex]
    return province?.children || []
  }

  const getDistrictList = (provinceIndex: number, cityIndex: number): Region[] => {
    const city = getCityList(provinceIndex)[cityIndex]
    return city?.children || []
  }

  const getRegionRange = () => {
    const cities = getCityList(regionIndex[0])
    const districts = getDistrictList(regionIndex[0], regionIndex[1])
    
    return [
      regions.map(p => p.name),
      cities.map(c => c.name),
      districts.map(d => d.name)
    ]
  }

  const handleRegionChange = (e) => {
    const [pIdx, cIdx, dIdx] = e.detail.value
    setRegionIndex([pIdx, cIdx, dIdx])
    
    const province = regions[pIdx]
    const city = province?.children?.[cIdx]
    const district = city?.children?.[dIdx]
    
    setFilters({
      ...filters,
      provinceCode: province?.code || '',
      cityCode: city?.code || '',
      districtCode: district?.code || ''
    })
  }

  const handleGameTypeSelect = (value: string) => {
    setFilters({ ...filters, gameType: value })
  }

  const handleStatusSelect = (value: string) => {
    setFilters({ ...filters, status: value })
  }

  const handlePriceSelect = (value: string) => {
    setFilters({ ...filters, priceRange: value })
  }

  const applyFilters = () => {
    setShowFilters(false)
    setPage(1)
    setHasMore(true)
    fetchGames(1)
  }

  const resetFilters = () => {
    setFilters({
      gameType: '',
      provinceCode: '',
      cityCode: '',
      districtCode: '',
      status: '',
      priceRange: ''
    })
    setRegionIndex([0, 0, 0])
  }

  const getActiveFilterCount = () => {
    let count = 0
    if (filters.gameType) count++
    if (filters.districtCode) count++
    if (filters.status) count++
    if (filters.priceRange) count++
    return count
  }

  const goToDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/games/detail?id=${id}` })
  }

  const goToCreate = () => {
    Taro.navigateTo({ url: '/pages/games/create' })
  }

  const handleScrollToLower = () => {
    if (hasMore && !loading) {
      const nextPage = page + 1
      setPage(nextPage)
      fetchGames(nextPage)
    }
  }

  return (
    <View className={styles['games-page']}>
      <View className={styles['filter-bar']}>
        <View className={styles['filter-trigger']} onClick={() => setShowFilters(true)}>
          <Text className={styles['filter-icon']}>🔍</Text>
          <Text className={styles['filter-text']}>筛选</Text>
          {getActiveFilterCount() > 0 && (
            <View className={styles['filter-badge']}>{getActiveFilterCount()}</View>
          )}
        </View>
        
        {getActiveFilterCount() > 0 && (
          <View className={styles['filter-tags']}>
            {filters.gameType && (
              <View className={styles['active-tag']}>
                {gameTypeOptions.find(o => o.value === filters.gameType)?.label}
              </View>
            )}
            {filters.status && (
              <View className={styles['active-tag']}>
                {statusOptions.find(o => o.value === filters.status)?.label}
              </View>
            )}
            {filters.priceRange && (
              <View className={styles['active-tag']}>
                {priceRanges.find(o => o.value === filters.priceRange)?.label}
              </View>
            )}
          </View>
        )}
      </View>

      <View className={styles['game-list']}>
        {loading && games.length === 0 ? (
          <View className={styles['loading']}>加载中...</View>
        ) : games.length === 0 ? (
          <View className={styles['empty-state']}>
            <Text className={styles['empty-icon']}>🎲</Text>
            <Text className={styles['empty-text']}>暂无组局</Text>
            <View className={styles['empty-btn']} onClick={goToCreate}>发起组局</View>
          </View>
        ) : (
          games.map(game => (
            <View key={game.id} className={styles['game-card']} onClick={() => goToDetail(game.id)}>
              <View className={styles['game-header']}>
                <Text className={styles['game-title']}>{game.title}</Text>
                <View className={`${styles['game-status']} ${styles[`status-${game.status.toLowerCase()}`]}`}>
                  {getGameStatusText(game.status)}
                </View>
              </View>
              
              <View className={styles['game-tags']}>
                <View className={styles.tag}>{getGameTypeText(game.gameType)}</View>
                <View className={styles.tag}>{game.currentPlayers}/{game.maxPlayers}人</View>
                {game.isPrivate && <View className={`${styles.tag} ${styles['tag-private']}`}>私密</View>}
              </View>
              
              <View className={styles['game-detail']}>
                <View className={styles['detail-item']}>
                  <Text className={styles['detail-icon']}>🕐</Text>
                  <Text className={styles['detail-text']}>{formatTime(game.scheduledTime)}</Text>
                </View>
                {game.location && (
                  <View className={styles['detail-item']}>
                    <Text className={styles['detail-icon']}>📍</Text>
                    <Text className={styles['detail-text']}>{game.location}</Text>
                  </View>
                )}
                {game.deposit && (
                  <View className={styles['detail-item']}>
                    <Text className={styles['detail-icon']}>💰</Text>
                    <Text className={styles['detail-text']}>押金 ¥{game.deposit}</Text>
                  </View>
                )}
              </View>
              
              {game.participants && game.participants.length > 0 && (
                <View className={styles['game-participants']}>
                  {game.participants.slice(0, 4).map((p, index) => (
                    <View key={p.id} className={styles['participant-avatar']} style={{ zIndex: 4 - index }}>
                      <Text>{p.user?.nickname?.charAt(0) || '?'}</Text>
                    </View>
                  ))}
                  {game.participants.length > 4 && (
                    <View className={styles['participant-more']}>+{game.participants.length - 4}</View>
                  )}
                </View>
              )}
            </View>
          ))
        )}
        
        {hasMore && games.length > 0 && !loading && (
          <View className={styles['load-more']} onClick={handleScrollToLower}>加载更多</View>
        )}
        
        {loading && games.length > 0 && (
          <View className={styles['loading-more']}>加载中...</View>
        )}
        
        {!hasMore && games.length > 0 && (
          <View className={styles['no-more']}>没有更多了</View>
        )}
      </View>

      <View className={styles['create-btn']} onClick={goToCreate}>
        <Text className={styles['create-icon']}>+</Text>
      </View>

      {showFilters && (
        <View className={styles['filter-overlay']} onClick={() => setShowFilters(false)}>
          <View className={styles['filter-panel']} onClick={(e) => e.stopPropagation()}>
            <View className={styles['filter-header']}>
              <Text className={styles['filter-title']}>筛选条件</Text>
              <Text className={styles['filter-reset']} onClick={resetFilters}>重置</Text>
            </View>
            
            <View className={styles['filter-body']}>
              <View className={styles['filter-item']}>
                <Text className={styles['filter-label']}>麻将种类</Text>
                <View className={styles['tag-grid']}>
                  {gameTypeOptions.map(option => (
                    <View
                      key={option.value}
                      className={`${styles['select-tag']} ${filters.gameType === option.value ? styles.active : ''}`}
                      onClick={() => handleGameTypeSelect(option.value)}
                    >
                      <Text>{option.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
              
              <View className={styles['filter-item']}>
                <Text className={styles['filter-label']}>地区</Text>
                <Picker mode='multiSelector' range={getRegionRange()} value={regionIndex} onChange={handleRegionChange}>
                  <View className={styles['picker-value']}>
                    <Text>
                      {regions[regionIndex[0]]?.name || '请选择'}
                      {getCityList(regionIndex[0])[regionIndex[1]]?.name || ''}
                      {getDistrictList(regionIndex[0], regionIndex[1])[regionIndex[2]]?.name || ''}
                    </Text>
                    <Text className={styles['picker-arrow']}>›</Text>
                  </View>
                </Picker>
              </View>
              
              <View className={styles['filter-item']}>
                <Text className={styles['filter-label']}>状态</Text>
                <View className={styles['tag-grid']}>
                  {statusOptions.map(option => (
                    <View
                      key={option.value}
                      className={`${styles['select-tag']} ${filters.status === option.value ? styles.active : ''}`}
                      onClick={() => handleStatusSelect(option.value)}
                    >
                      <Text>{option.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
              
              <View className={styles['filter-item']}>
                <Text className={styles['filter-label']}>价格区间</Text>
                <View className={styles['tag-grid']}>
                  {priceRanges.map(option => (
                    <View
                      key={option.value}
                      className={`${styles['select-tag']} ${filters.priceRange === option.value ? styles.active : ''}`}
                      onClick={() => handlePriceSelect(option.value)}
                    >
                      <Text>{option.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
            
            <View className={styles['filter-footer']}>
              <View className={styles['filter-cancel']} onClick={() => setShowFilters(false)}>取消</View>
              <View className={styles['filter-confirm']} onClick={applyFilters}>确定</View>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
