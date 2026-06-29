import { View, Text, Image } from '@tarojs/components'
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { useMemo, useState } from 'react'
import { Game, Merchant, User } from '../../types'
import { Region, regions } from '../../data/regions'
import api from '../../utils/request'
import { getGameTypeText, getGameStatusText, formatTime } from '../../utils/format'
import { getCurrentLocation, getStoredLocation, storeLocation, LocationInfo } from '../../utils/location'
import RegionPicker from '../../components/RegionPicker'
import RandomMatchModal from '../../components/RandomMatchModal'
import ConditionMatchModal from '../../components/ConditionMatchModal'
import MatchingStatusModal from '../../components/MatchingStatusModal'
import styles from './index.module.scss'

interface MatchingStatus {
  id: string
  type: 'random' | 'condition'
  gameType?: string
  provinceCode?: string
  cityCode?: string
  districtCode?: string
  gender?: string
  skillLevel?: string
  personalityTags?: string[]
  createdAt: string
}

type FeedFilter = 'all' | 'needPlayers' | 'today'
type ScopeMode = 'district' | 'radius'
type RadiusOption = 3 | 5 | 10

const SCOPE_MODE_STORAGE_KEY = 'squareScopeMode'
const RADIUS_STORAGE_KEY = 'squareRadiusKm'
const SQUARE_LOCATION_STORAGE_KEY = 'squareLocation'
const SQUARE_DISTRICT_LOCATION_STORAGE_KEY = 'squareDistrictLocation'
const SQUARE_RADIUS_LOCATION_STORAGE_KEY = 'squareRadiusLocation'

const feedFilters: Array<{ key: FeedFilter; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'needPlayers', label: '缺人' },
  { key: 'today', label: '今天' }
]

const radiusOptions: RadiusOption[] = [3, 5, 10]

export default function Index() {
  const [games, setGames] = useState<Game[]>([])
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [loading, setLoading] = useState(true)
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all')
  const [scopeMode, setScopeMode] = useState<ScopeMode>('district')
  const [locationInfo, setLocationInfo] = useState<LocationInfo | null>(null)
  const [districtLocation, setDistrictLocation] = useState<LocationInfo | null>(null)
  const [radiusLocation, setRadiusLocation] = useState<LocationInfo | null>(null)
  const [showRegionPicker, setShowRegionPicker] = useState(false)
  const [radiusKm, setRadiusKm] = useState<RadiusOption>(5)
  const [locating, setLocating] = useState(false)
  const [showRandomMatch, setShowRandomMatch] = useState(false)
  const [showConditionMatch, setShowConditionMatch] = useState(false)
  const [matchedGames, setMatchedGames] = useState<Game[]>([])
  const [matchingStatus, setMatchingStatus] = useState<MatchingStatus | null>(null)
  const [showMatchingStatus, setShowMatchingStatus] = useState(false)

  useDidShow(() => {
    const initialLocation = resolveInitialLocation()
    const initialScopeMode = readScopeMode()
    const initialRadius = readRadius()
    const initialRadiusLocation = readSquareRadiusLocation()
    const activeLocation = initialScopeMode === 'radius'
      ? (initialRadiusLocation || initialLocation)
      : initialLocation
    setDistrictLocation(initialLocation)
    setRadiusLocation(initialRadiusLocation)
    setLocationInfo(activeLocation)
    setScopeMode(initialScopeMode)
    setRadiusKm(initialRadius)
    fetchData(activeLocation, initialScopeMode, initialRadius)
    fetchMatchedGames()
    fetchMatchingStatus()
  })

  usePullDownRefresh(() => {
    const activeLocation = locationInfo || resolveInitialLocation()
    Promise.all([
      fetchData(activeLocation, scopeMode, radiusKm),
      fetchMatchedGames(),
      fetchMatchingStatus()
    ]).finally(() => {
      Taro.stopPullDownRefresh()
    })
  })

  const scopedGames = useMemo(() => {
    if (scopeMode !== 'district' || !locationInfo) {
      return games
    }
    const filterLocation = districtLocation || locationInfo
    return games.filter(game => isGameInDistrict(game, filterLocation))
  }, [districtLocation, games, locationInfo, scopeMode])

  const visibleGames = useMemo(() => {
    const today = new Date().toDateString()
    return scopedGames.filter(game => {
      if (feedFilter === 'needPlayers') {
        return game.currentPlayers < game.maxPlayers
      }
      if (feedFilter === 'today') {
        return new Date(game.scheduledTime).toDateString() === today
      }
      return true
    })
  }, [feedFilter, scopedGames])

  const openSeatCount = useMemo(
    () => scopedGames.reduce((total, game) => total + Math.max(game.maxPlayers - game.currentPlayers, 0), 0),
    [scopedGames]
  )

  const displayLocation = scopeMode === 'radius'
    ? (radiusLocation || locationInfo)
    : (districtLocation || locationInfo)
  const currentAreaName = displayLocation?.district?.name || '选择区域'
  const currentGeoName = formatLocationName(displayLocation)
  const areaTitle = scopeMode === 'radius' ? `${currentAreaName}附近` : currentAreaName
  const areaMeta = scopeMode === 'radius' ? `${currentGeoName} · ${radiusKm}km` : `${currentGeoName} · 区内`
  const scopeSummary = scopeMode === 'radius' ? `${currentGeoName}附近${radiusKm}km` : '区内推荐'
  const matchRegion = displayLocation
    ? {
        provinceCode: displayLocation.province?.code,
        cityCode: displayLocation.city?.code,
        districtCode: displayLocation.district?.code
      }
    : null

  const fetchData = async (
    nextLocation = locationInfo,
    nextScopeMode = scopeMode,
    nextRadiusKm = radiusKm
  ) => {
    try {
      setLoading(true)
      const hasRadius = nextScopeMode === 'radius' && hasValidCoordinate(nextLocation)
      const gameParams = hasRadius
        ? {
            limit: 12,
            lat: nextLocation?.latitude,
            lng: nextLocation?.longitude,
            distance: nextRadiusKm
          }
        : { limit: 30 }
      const merchantParams = hasValidCoordinate(nextLocation)
        ? {
            limit: 6,
            lat: nextLocation?.latitude,
            lng: nextLocation?.longitude,
            distance: nextRadiusKm
          }
        : {
            limit: 6,
            province: nextLocation?.province?.code,
            city: nextLocation?.city?.code,
            district: nextLocation?.district?.code
          }

      const [gamesRes, merchantsRes] = await Promise.all([
        api.get<{ games: Game[] }>('/api/games/nearby', gameParams),
        api.get<{ merchants: Merchant[] }>('/api/merchants/nearby', merchantParams)
      ])
      setGames(gamesRes.games || [])
      setMerchants(merchantsRes.merchants || [])
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const fetchMatchedGames = async () => {
    try {
      const res = await api.get<{ games: Game[] }>('/api/matching/my-matches', {}, { showError: false })
      setMatchedGames(res.games || [])
    } catch (error) {
      setMatchedGames([])
    }
  }

  const fetchMatchingStatus = async () => {
    try {
      const res = await api.get<MatchingStatus>('/api/matching/status', {}, { showError: false })
      setMatchingStatus(res || null)
    } catch (error) {
      setMatchingStatus(null)
    }
  }

  const handleRegionConfirm = (province: Region, city: Region, district: Region) => {
    const nextLocation: LocationInfo = {
      province,
      city,
      district,
      latitude: locationInfo?.latitude || 0,
      longitude: locationInfo?.longitude || 0
    }
    setLocationInfo(nextLocation)
    setDistrictLocation(nextLocation)
    setScopeMode('district')
    Taro.setStorageSync(SCOPE_MODE_STORAGE_KEY, 'district')
    Taro.setStorageSync(SQUARE_DISTRICT_LOCATION_STORAGE_KEY, JSON.stringify(nextLocation))
    Taro.setStorageSync(SQUARE_LOCATION_STORAGE_KEY, JSON.stringify(nextLocation))
    storeLocation(nextLocation)
    fetchData(nextLocation, 'district', radiusKm)
  }

  const handleScopeChange = async (mode: ScopeMode) => {
    if (mode === scopeMode) return
    if (mode === 'radius') {
      const nextLocation = radiusLocation || locationInfo
      if (hasValidCoordinate(nextLocation)) {
        setLocationInfo(nextLocation)
        setScopeMode('radius')
        Taro.setStorageSync(SCOPE_MODE_STORAGE_KEY, 'radius')
        fetchData(nextLocation, 'radius', radiusKm)
        return
      }
      await handleUseCurrentLocation()
      return
    }

    const nextLocation = districtLocation || locationInfo || resolveInitialLocation()
    setLocationInfo(nextLocation)
    setScopeMode('district')
    Taro.setStorageSync(SCOPE_MODE_STORAGE_KEY, 'district')
    fetchData(nextLocation, 'district', radiusKm)
  }

  const handleUseCurrentLocation = async () => {
    setLocating(true)
    const nextLocation = await getCurrentLocation()
    setLocating(false)

    if (!nextLocation) {
      return
    }

    setLocationInfo(nextLocation)
    setRadiusLocation(nextLocation)
    setScopeMode('radius')
    Taro.setStorageSync(SCOPE_MODE_STORAGE_KEY, 'radius')
    Taro.setStorageSync(SQUARE_RADIUS_LOCATION_STORAGE_KEY, JSON.stringify(nextLocation))
    storeLocation(nextLocation)
    fetchData(nextLocation, 'radius', radiusKm)
  }

  const handleRadiusChange = (nextRadius: RadiusOption) => {
    setRadiusKm(nextRadius)
    Taro.setStorageSync(RADIUS_STORAGE_KEY, nextRadius)
    fetchData(radiusLocation || locationInfo, 'radius', nextRadius)
  }

  const goToGameDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/games/detail?id=${id}` })
  }

  const goToCreateGame = () => {
    Taro.navigateTo({ url: '/pages/games/create' })
  }

  const handleMatchSuccess = () => {
    setShowRandomMatch(false)
    setShowConditionMatch(false)
    fetchMatchedGames()
    fetchMatchingStatus()
    Taro.showToast({ title: '匹配成功', icon: 'success' })
  }

  const handleMatchJoined = () => {
    setShowRandomMatch(false)
    setShowConditionMatch(false)
    fetchMatchingStatus()
  }

  const handleMatchingCancelled = () => {
    setShowMatchingStatus(false)
    setMatchingStatus(null)
    fetchMatchingStatus()
  }

  return (
    <View className={styles['index-page']}>
      <View className={styles['hero-panel']}>
        <View className={styles['scope-panel']}>
          <View className={styles['area-button']} onClick={() => setShowRegionPicker(true)}>
            <View className={styles['area-pin']} />
            <View className={styles['area-main']}>
              <Text className={styles['area-name']}>{areaTitle}</Text>
              <Text className={styles['area-meta']}>{areaMeta}</Text>
            </View>
            <Text className={styles['area-change']}>更换</Text>
          </View>

          <View className={styles['scope-switch']}>
            <View
              className={`${styles['scope-option']} ${scopeMode === 'district' ? styles.active : ''}`}
              onClick={() => handleScopeChange('district')}
            >
              <Text>区内</Text>
            </View>
            <View
              className={`${styles['scope-option']} ${scopeMode === 'radius' ? styles.active : ''}`}
              onClick={() => handleScopeChange('radius')}
            >
              <Text>附近</Text>
            </View>
          </View>
        </View>

        {scopeMode === 'radius' && (
          <View className={styles['radius-row']}>
            {radiusOptions.map(option => (
              <View
                key={option}
                className={`${styles['radius-chip']} ${radiusKm === option ? styles.active : ''}`}
                onClick={() => handleRadiusChange(option)}
              >
                <Text>{option}km</Text>
              </View>
            ))}
            <View className={`${styles['locate-chip']} ${locating ? styles.loading : ''}`} onClick={handleUseCurrentLocation}>
              <Text>{locating ? '定位中' : '重新定位'}</Text>
            </View>
          </View>
        )}

        <View className={styles['hero-message-row']}>
          <View className={styles['hero-copy']}>
            <Text className={styles.title}>今晚凑一桌</Text>
            <Text className={styles['hero-desc']}>找人、开局、订房都从这里开始。</Text>
          </View>

          <View className={styles['floating-note']}>
            <Text className={styles['note-title']}>{visibleGames.length > 0 ? `${visibleGames.length} 桌可加入` : '先开一桌'}</Text>
            <Text className={styles['note-subtitle']}>{visibleGames.length > 0 ? `${currentAreaName}内推荐` : '同区麻友会看到'}</Text>
          </View>
        </View>

        <View className={styles['table-scene']}>
          <View className={styles['table-surface']}>
            <View className={styles['tile-row']}>
              <View className={styles.tile} />
              <View className={styles.tile} />
              <View className={styles.tile} />
              <View className={styles.tile} />
            </View>
          </View>
        </View>

        <View className={styles['hero-actions']}>
          <View className={styles['primary-action']} onClick={() => setShowRandomMatch(true)}>
            <Text>快速凑局</Text>
          </View>
          <View className={styles['secondary-action']} onClick={() => setShowConditionMatch(true)}>
            <Text>条件匹配</Text>
          </View>
        </View>

      </View>

      <View className={styles['quick-strip']}>
        <ActionItem label='我来组局' meta={`面向${currentAreaName}`} onClick={goToCreateGame} />
        <ActionItem label='先订房' meta={`${merchants.length || 0} 家可选`} onClick={() => Taro.switchTab({ url: '/pages/merchants/index' })} />
      </View>

      {matchingStatus && (
        <View className={styles['notice-row']} onClick={() => setShowMatchingStatus(true)}>
          <View className={styles['notice-dot']} />
          <View className={styles['notice-main']}>
            <Text className={styles['notice-title']}>
              {matchingStatus.type === 'random' ? '正在随机匹配' : '正在条件匹配'}
            </Text>
            <Text className={styles['notice-desc']}>
              {matchingStatus.gameType ? getGameTypeText(matchingStatus.gameType) : '点击查看匹配状态'}
            </Text>
          </View>
          <Text className={styles['row-arrow']}>›</Text>
        </View>
      )}

      {matchedGames.length > 0 && (
        <View className={styles.section}>
          <View className={styles['section-header']}>
            <Text className={styles['section-title']}>待确认组局</Text>
            <Text className={styles['section-hint']}>先处理这些</Text>
          </View>
          {matchedGames.slice(0, 2).map(game => (
            <CompactGameCard key={game.id} game={game} onClick={() => goToGameDetail(game.id)} />
          ))}
        </View>
      )}

      <View className={styles.section}>
        <View className={styles['section-header']}>
          <View>
            <Text className={styles['section-title']}>正在等人</Text>
            <Text className={styles['section-subtitle']}>{scopeSummary}，只看当前范围内可加入的局</Text>
          </View>
          <View className={styles['filter-tabs']}>
            {feedFilters.map(item => (
              <View
                key={item.key}
                className={`${styles['filter-tab']} ${feedFilter === item.key ? styles.active : ''}`}
                onClick={() => setFeedFilter(item.key)}
              >
                <Text>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {loading ? (
          <View className={styles.loading}>加载中...</View>
        ) : visibleGames.length === 0 ? (
          <View className={styles['empty-state']}>
            <Text className={styles['empty-title']}>当前范围没有合适的局</Text>
            <Text className={styles['empty-desc']}>可以换个区域，或发起组局让附近麻友加入。</Text>
            <View className={styles['empty-actions']}>
              <View className={styles['empty-btn']} onClick={goToCreateGame}>发起组局</View>
              <View className={styles['empty-link']} onClick={() => setShowRegionPicker(true)}>更换区域</View>
            </View>
          </View>
        ) : (
          <View className={styles['game-feed']}>
            {visibleGames.map(game => (
              <CompactGameCard key={game.id} game={game} onClick={() => goToGameDetail(game.id)} />
            ))}
          </View>
        )}
      </View>

      <RegionPicker
        visible={showRegionPicker}
        onClose={() => setShowRegionPicker(false)}
        onConfirm={handleRegionConfirm}
        defaultProvinceCode={(districtLocation || locationInfo)?.province?.code}
        defaultCityCode={(districtLocation || locationInfo)?.city?.code}
        defaultDistrictCode={(districtLocation || locationInfo)?.district?.code}
      />

      <RandomMatchModal
        visible={showRandomMatch}
        onClose={() => setShowRandomMatch(false)}
        onSuccess={handleMatchSuccess}
        onJoined={handleMatchJoined}
        matchRegion={matchRegion}
      />

      <ConditionMatchModal
        visible={showConditionMatch}
        onClose={() => setShowConditionMatch(false)}
        onSuccess={handleMatchSuccess}
        onJoined={handleMatchJoined}
        matchRegion={matchRegion}
      />

      <MatchingStatusModal
        visible={showMatchingStatus}
        matchingStatus={matchingStatus}
        onClose={() => setShowMatchingStatus(false)}
        onCancelled={handleMatchingCancelled}
      />
    </View>
  )
}

function ActionItem({ label, meta, onClick }: { label: string; meta: string; onClick: () => void }) {
  return (
    <View className={styles['action-item']} onClick={onClick}>
      <Text className={styles['action-label']}>{label}</Text>
      <Text className={styles['action-meta']}>{meta}</Text>
    </View>
  )
}

function CompactGameCard({ game, onClick }: { game: Game; onClick: () => void }) {
  const seatsLeft = Math.max(game.maxPlayers - game.currentPlayers, 0)

  return (
    <View className={styles['game-card']} onClick={onClick}>
      <View className={styles['game-main']}>
        <View className={styles['game-title-row']}>
          <Text className={styles['game-title']}>{game.title}</Text>
          <Text className={`${styles['status-pill']} ${styles[`status-${game.status.toLowerCase()}`]}`}>
            {getGameStatusText(game.status)}
          </Text>
        </View>
        <View className={styles['game-meta-row']}>
          <Text>{getGameTypeText(game.gameType)}</Text>
          <Text>{formatShortTime(game.scheduledTime)}</Text>
        </View>
        <Text className={styles['game-location']}>{game.location || '地点待确认'}</Text>
        <View className={styles['progress-track']}>
          <View className={styles['progress-fill']} style={{ width: `${Math.min((game.currentPlayers / game.maxPlayers) * 100, 100)}%` }} />
        </View>
        <ParticipantStack game={game} />
      </View>
      <View className={styles['game-side']}>
        <Text className={styles['seat-count']}>{game.currentPlayers}/{game.maxPlayers}</Text>
        <Text className={styles['seat-label']}>{seatsLeft > 0 ? `缺${seatsLeft}` : '满员'}</Text>
      </View>
    </View>
  )
}

function ParticipantStack({ game }: { game: Game }) {
  const participants = game.participants || []
  return (
    <View className={styles['participant-row']}>
      {Array.from({ length: Math.min(game.maxPlayers, 4) }).map((_, index) => {
        const participant = participants[index]
        const user = participant?.user
        return (
          <View key={participant?.id || index} className={`${styles['participant-dot']} ${participant ? styles.filled : ''}`}>
            {user?.avatar ? (
              <Image className={styles['participant-avatar']} src={getAssetUrl(user.avatar)} mode='aspectFill' />
            ) : (
              <Text>{participant ? (user?.nickname?.charAt(0) || '麻') : ''}</Text>
            )}
          </View>
        )
      })}
      {game.maxPlayers > 4 && <Text className={styles['participant-more']}>+{game.maxPlayers - 4}</Text>}
    </View>
  )
}

function formatShortTime(value: string) {
  const date = new Date(value)
  const now = new Date()
  const isToday = date.toDateString() === now.toDateString()
  const hour = date.getHours().toString().padStart(2, '0')
  const minute = date.getMinutes().toString().padStart(2, '0')
  if (isToday) {
    return `今天 ${hour}:${minute}`
  }
  return formatTime(value).slice(5, 16)
}

function getAssetUrl(url: string) {
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
    return url
  }

  return `${api.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`
}

function readScopeMode(): ScopeMode {
  const stored = Taro.getStorageSync(SCOPE_MODE_STORAGE_KEY)
  return stored === 'radius' ? 'radius' : 'district'
}

function readRadius(): RadiusOption {
  const stored = Number(Taro.getStorageSync(RADIUS_STORAGE_KEY))
  return radiusOptions.includes(stored as RadiusOption) ? stored as RadiusOption : 5
}

function formatLocationName(location?: LocationInfo | null) {
  if (!location) {
    return '当前位置'
  }
  const cityName = location.city?.name || location.province?.name || ''
  const districtName = location.district?.name || ''
  if (!cityName && !districtName) {
    return '当前位置'
  }
  if (!districtName || cityName === districtName) {
    return cityName || '当前位置'
  }
  return `${cityName} ${districtName}`
}

function resolveInitialLocation(): LocationInfo {
  const squareLocation = readSquareLocation()
  if (squareLocation) {
    return squareLocation
  }

  const userInfo = Taro.getStorageSync('userInfo') as User | null
  const userRegion = userInfo?.region ? findRegionPathByName(userInfo.region) : null
  if (userRegion) {
    return createLocationInfo(userRegion)
  }

  const stored = getStoredLocation()
  if (stored) {
    return stored
  }

  return createLocationInfo(getDefaultRegionPath())
}

function readSquareLocation(): LocationInfo | null {
  try {
    const stored = Taro.getStorageSync(SQUARE_DISTRICT_LOCATION_STORAGE_KEY) || Taro.getStorageSync(SQUARE_LOCATION_STORAGE_KEY)
    return stored ? JSON.parse(stored) : null
  } catch (error) {
    return null
  }
}

function readSquareRadiusLocation(): LocationInfo | null {
  try {
    const stored = Taro.getStorageSync(SQUARE_RADIUS_LOCATION_STORAGE_KEY)
    return stored ? JSON.parse(stored) : null
  } catch (error) {
    return null
  }
}

function getDefaultRegionPath() {
  const province = regions[0]
  const city = province.children?.[0] || province
  const district = city.children?.[0] || city
  return { province, city, district }
}

function createLocationInfo(path: { province: Region; city: Region; district: Region }, latitude = 0, longitude = 0): LocationInfo {
  return {
    province: path.province,
    city: path.city,
    district: path.district,
    latitude,
    longitude
  }
}

function findRegionPathByName(regionName: string) {
  const target = normalizeRegionText(regionName)
  for (const province of regions) {
    for (const city of province.children || []) {
      for (const district of city.children || []) {
        const candidates = [
          province.code,
          city.code,
          district.code,
          province.name,
          city.name,
          district.name,
          `${province.name}${city.name}${district.name}`,
          `${city.name}${district.name}`
        ]
        if (candidates.some(candidate => normalizeRegionText(candidate).includes(target) || target.includes(normalizeRegionText(candidate)))) {
          return { province, city, district }
        }
      }
    }
  }
  return null
}

function isGameInDistrict(game: Game, location: LocationInfo) {
  const sourceText = normalizeRegionText([
    game.location,
    game.merchant?.address,
    game.merchant?.name
  ].filter(Boolean).join(' '))

  if (!sourceText) {
    return false
  }

  const district = normalizeRegionText(location.district.name)
  const city = normalizeRegionText(location.city.name)
  return Boolean(district && sourceText.includes(district)) || Boolean(city && sourceText.includes(city))
}

function normalizeRegionText(value: string) {
  return String(value || '').replace(/\s/g, '').replace(/[省市区县]/g, '')
}

function hasValidCoordinate(location?: LocationInfo | null) {
  if (!location) return false
  return Number.isFinite(location.latitude) && Number.isFinite(location.longitude) && (location.latitude !== 0 || location.longitude !== 0)
}
