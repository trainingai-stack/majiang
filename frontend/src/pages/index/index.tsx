import { View, Text, Image, Swiper, SwiperItem } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Game, Merchant } from '../../types'
import api from '../../utils/request'
import { getGameTypeText, getGameStatusText, formatTime } from '../../utils/format'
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

export default function Index() {
  const [games, setGames] = useState<Game[]>([])
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [loading, setLoading] = useState(true)
  const [showRandomMatch, setShowRandomMatch] = useState(false)
  const [showConditionMatch, setShowConditionMatch] = useState(false)
  const [matchedGames, setMatchedGames] = useState<Game[]>([])
  const [matchingStatus, setMatchingStatus] = useState<MatchingStatus | null>(null)
  const [showMatchingStatus, setShowMatchingStatus] = useState(false)

  useDidShow(() => {
    fetchData()
    fetchMatchedGames()
    fetchMatchingStatus()
  })

  const fetchData = async () => {
    try {
      setLoading(true)
      const [gamesRes, merchantsRes] = await Promise.all([
        api.get<{ games: Game[] }>('/api/games/nearby', { limit: 5 }),
        api.get<{ merchants: Merchant[] }>('/api/merchants/nearby', { limit: 5 })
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

  const goToGameDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/games/detail?id=${id}` })
  }

  const goToMerchantDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/merchants/detail?id=${id}` })
  }

  const goToCreateGame = () => {
    Taro.navigateTo({ url: '/pages/games/create' })
  }

  const handleMatchSuccess = (gameId: string) => {
    setShowRandomMatch(false)
    setShowConditionMatch(false)
    fetchMatchedGames()
    fetchMatchingStatus()
    Taro.showToast({ title: '匹配成功！', icon: 'success' })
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

  const handleMatchingCardClick = () => {
    if (matchingStatus) {
      setShowMatchingStatus(true)
    }
  }

  return (
    <View className={styles['index-page']}>
      <Swiper
        className={styles.banner}
        indicatorDots
        autoplay
        circular
        indicatorColor='rgba(255, 255, 255, 0.5)'
        indicatorActiveColor='#fff'
      >
        <SwiperItem>
          <View className={`${styles['banner-item']} ${styles['banner-1']}`}>
            <Text className={styles['banner-title']}>找麻友，上麻友圈</Text>
            <Text className={styles['banner-desc']}>快速找到附近的麻将爱好者</Text>
          </View>
        </SwiperItem>
        <SwiperItem>
          <View className={`${styles['banner-item']} ${styles['banner-2']}`}>
            <Text className={styles['banner-title']}>一键组局</Text>
            <Text className={styles['banner-desc']}>轻松发起或加入麻将局</Text>
          </View>
        </SwiperItem>
        <SwiperItem>
          <View className={`${styles['banner-item']} ${styles['banner-3']}`}>
            <Text className={styles['banner-title']}>预约棋牌室</Text>
            <Text className={styles['banner-desc']}>附近优质棋牌室一键预约</Text>
          </View>
        </SwiperItem>
      </Swiper>

      <View className={styles['quick-actions']}>
        <View className={styles['action-item']} onClick={() => setShowRandomMatch(true)}>
          <View className={`${styles['action-icon']} ${styles['action-icon-random']}`} />
          <Text className={styles['action-text']}>随机匹配</Text>
        </View>
        <View className={styles['action-item']} onClick={() => setShowConditionMatch(true)}>
          <View className={`${styles['action-icon']} ${styles['action-icon-condition']}`} />
          <Text className={styles['action-text']}>条件匹配</Text>
        </View>
        <View className={styles['action-item']} onClick={goToCreateGame}>
          <View className={`${styles['action-icon']} ${styles['action-icon-create']}`} />
          <Text className={styles['action-text']}>发起组局</Text>
        </View>
        <View className={styles['action-item']} onClick={() => Taro.navigateTo({ url: '/pages/merchants/index' })}>
          <View className={`${styles['action-icon']} ${styles['action-icon-room']}`} />
          <Text className={styles['action-text']}>预约棋牌室</Text>
        </View>
      </View>

      {matchingStatus && (
        <View className={styles['matching-section']}>
          <View className={styles['section-header']}>
            <Text className={styles['section-title']}>匹配状态</Text>
          </View>
          <View className={styles['matching-card']} onClick={handleMatchingCardClick}>
            <View className={styles['matching-animation']}>
              <View className={styles['matching-spinner']} />
            </View>
            <View className={styles['matching-info']}>
              <Text className={styles['matching-title']}>
                {matchingStatus.type === 'random' ? '正在随机匹配中...' : '正在条件匹配中...'}
              </Text>
              <View className={styles['matching-conditions']}>
                {matchingStatus.gameType && (
                  <Text className={styles['matching-tag']}>{getGameTypeText(matchingStatus.gameType)}</Text>
                )}
                {matchingStatus.type === 'condition' && matchingStatus.gender && (
                  <Text className={styles['matching-tag']}>{matchingStatus.gender === 'male' ? '男' : '女'}</Text>
                )}
                {matchingStatus.type === 'condition' && matchingStatus.skillLevel && (
                  <Text className={styles['matching-tag']}>
                    {matchingStatus.skillLevel === 'BEGINNER' ? '新手' : 
                     matchingStatus.skillLevel === 'INTERMEDIATE' ? '中等' :
                     matchingStatus.skillLevel === 'ADVANCED' ? '高手' : '专家'}
                  </Text>
                )}
              </View>
              <Text className={styles['matching-desc']}>点击查看详情或取消匹配</Text>
            </View>
            <Text className={styles['matching-arrow']}>›</Text>
          </View>
        </View>
      )}

      {matchedGames.length > 0 && (
        <View className={styles['matched-section']}>
          <View className={styles['section-header']}>
            <Text className={styles['section-title']}>匹配成功</Text>
          </View>
          <View className={styles['matched-list']}>
            {matchedGames.map(game => (
              <View key={game.id} className={styles['matched-card']} onClick={() => goToGameDetail(game.id)}>
                <View className={styles['matched-header']}>
                  <Text className={styles['matched-title']}>{game.title}</Text>
                  <View className={styles['matched-badge']}>待确认</View>
                </View>
                <View className={styles['matched-info']}>
                  <Text className={styles['matched-type']}>{getGameTypeText(game.gameType)}</Text>
                  <Text className={styles['matched-players']}>{game.currentPlayers}/{game.maxPlayers}人</Text>
                  <Text className={styles['matched-time']}>{formatTime(game.scheduledTime)}</Text>
                </View>
                {game.location && (
                  <Text className={styles['matched-location']}>📍 {game.location}</Text>
                )}
              </View>
            ))}
          </View>
        </View>
      )}

      <View className={styles.section}>
        <View className={styles['section-header']}>
          <Text className={styles['section-title']}>附近组局</Text>
          <Text className={styles['section-more']} onClick={() => Taro.navigateTo({ url: '/pages/games/index' })}>
            更多
          </Text>
        </View>
        
        {loading ? (
          <View className={styles.loading}>加载中...</View>
        ) : games.length === 0 ? (
          <View className={styles['empty-state']}>
            <Text className={styles['empty-text']}>暂无组局，快来发起一个吧</Text>
          </View>
        ) : (
          <View className={styles['game-list']}>
            {games.map(game => (
              <View key={game.id} className={styles['game-card']} onClick={() => goToGameDetail(game.id)}>
                <View className={styles['game-header']}>
                  <Text className={styles['game-title']}>{game.title}</Text>
                  <View className={`${styles['game-status']} ${styles[`status-${game.status.toLowerCase()}`]}`}>
                    {getGameStatusText(game.status)}
                  </View>
                </View>
                <View className={styles['game-info']}>
                  <View className={styles['info-item']}>
                    <Text className={styles['info-label']}>类型：</Text>
                    <Text className={styles['info-value']}>{getGameTypeText(game.gameType)}</Text>
                  </View>
                  <View className={styles['info-item']}>
                    <Text className={styles['info-label']}>人数：</Text>
                    <Text className={styles['info-value']}>{game.currentPlayers}/{game.maxPlayers}</Text>
                  </View>
                  <View className={styles['info-item']}>
                    <Text className={styles['info-label']}>时间：</Text>
                    <Text className={styles['info-value']}>{formatTime(game.scheduledTime)}</Text>
                  </View>
                </View>
                {game.location && (
                  <View className={styles['game-location']}>
                    <Text className={styles['location-icon']}>📍</Text>
                    <Text className={styles['location-text']}>{game.location}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </View>

      <View className={styles.section}>
        <View className={styles['section-header']}>
          <Text className={styles['section-title']}>附近棋牌室</Text>
          <Text className={styles['section-more']} onClick={() => Taro.navigateTo({ url: '/pages/merchants/index' })}>
            更多
          </Text>
        </View>
        
        {loading ? (
          <View className={styles.loading}>加载中...</View>
        ) : merchants.length === 0 ? (
          <View className={styles['empty-state']}>
            <Text className={styles['empty-text']}>暂无棋牌室</Text>
          </View>
        ) : (
          <View className={styles['merchant-list']}>
            {merchants.map(merchant => (
              <View key={merchant.id} className={styles['merchant-card']} onClick={() => goToMerchantDetail(merchant.id)}>
                <Image 
                  className={styles['merchant-logo']} 
                  src={merchant.logo || 'https://via.placeholder.com/120'} 
                  mode='aspectFill'
                />
                <View className={styles['merchant-info']}>
                  <Text className={styles['merchant-name']}>{merchant.name}</Text>
                  <View className={styles['merchant-rating']}>
                    <Text className={styles['rating-star']}>⭐</Text>
                    <Text className={styles['rating-value']}>{merchant.rating?.toFixed(1) || '暂无评分'}</Text>
                    <Text className={styles['rating-count']}>({merchant.reviewCount || 0}条评价)</Text>
                  </View>
                  <Text className={styles['merchant-address']}>{merchant.address}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <RandomMatchModal
        visible={showRandomMatch}
        onClose={() => setShowRandomMatch(false)}
        onSuccess={handleMatchSuccess}
        onJoined={handleMatchJoined}
      />

      <ConditionMatchModal
        visible={showConditionMatch}
        onClose={() => setShowConditionMatch(false)}
        onSuccess={handleMatchSuccess}
        onJoined={handleMatchJoined}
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
