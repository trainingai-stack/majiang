import { View, Text } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState, useCallback } from 'react'
import { Game } from '../../types'
import api from '../../utils/request'
import { getGameStatusText, formatTime } from '../../utils/format'
import styles from './games.module.scss'

export default function UserGamesPage() {
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')

  const fetchGames = useCallback(async (status: string) => {
    try {
      setLoading(true)
      const params: any = { page: 1, limit: 20 }
      if (status !== 'all') {
        params.status = status.toUpperCase()
      }
      
      const res = await api.get<{ games: Game[] }>('/api/users/games', params)
      setGames(res.games || [])
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }, [])

  useDidShow(() => {
    fetchGames(activeTab)
  })

  const handleTabChange = (tab: string) => {
    if (tab !== activeTab) {
      setActiveTab(tab)
      fetchGames(tab)
    }
  }

  const goToDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/games/detail?id=${id}` })
  }

  const goToSharePost = (event: any, id: string) => {
    event.stopPropagation()
    Taro.navigateTo({ url: `/pages/user/posts?gameId=${id}` })
  }

  return (
    <View className={styles['user-games-page']}>
      <View className={styles.tabs}>
        <View className={`${styles['tab-item']} ${activeTab === 'all' ? styles.active : ''}`} onClick={() => handleTabChange('all')}>全部</View>
        <View className={`${styles['tab-item']} ${activeTab === 'pending' ? styles.active : ''}`} onClick={() => handleTabChange('pending')}>待开始</View>
        <View className={`${styles['tab-item']} ${activeTab === 'ongoing' ? styles.active : ''}`} onClick={() => handleTabChange('ongoing')}>进行中</View>
        <View className={`${styles['tab-item']} ${activeTab === 'finished' ? styles.active : ''}`} onClick={() => handleTabChange('finished')}>已结束</View>
      </View>

      {loading ? (
        <View className={styles.loading}>加载中...</View>
      ) : games.length === 0 ? (
        <View className={styles['empty-state']}>
          <Text className={styles['empty-icon']}>🎲</Text>
          <Text className={styles['empty-text']}>暂无对局记录</Text>
        </View>
      ) : (
        <View className={styles['game-list']}>
          {games.map(game => (
            <View key={game.id} className={styles['game-card']} onClick={() => goToDetail(game.id)}>
              <View className={styles['game-header']}>
                <Text className={styles['game-title']}>{game.title}</Text>
                <View className={`${styles['game-status']} ${styles[`status-${game.status.toLowerCase()}`]}`}>
                  {getGameStatusText(game.status)}
                </View>
              </View>
              <View className={styles['game-info']}>
                <Text className={styles['info-text']}>时间：{formatTime(game.scheduledTime)}</Text>
                <Text className={styles['info-text']}>地点：{game.location || '待定'}</Text>
              </View>
              {game.status === 'FINISHED' && (
                <View className={styles['game-actions']}>
                  <View className={styles['share-btn']} onClick={(event) => goToSharePost(event, game.id)}>分享战绩</View>
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
