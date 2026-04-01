import { View, Text, Input } from '@tarojs/components'
import Taro, { useRouter, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Game, GameParticipant } from '../../types'
import api from '../../utils/request'
import { getGameTypeText, getGameStatusText, formatTime } from '../../utils/format'
import styles from './detail.module.scss'

const personalityLabels: Record<string, string> = {
  friendly: '友善',
  patient: '耐心',
  honest: '诚信',
  generous: '大方',
  calm: '沉稳',
  humorous: '幽默',
  polite: '礼貌',
  fair: '公正',
  enthusiastic: '热情',
  careful: '细心',
  decisive: '果断',
  optimistic: '乐观',
  modest: '谦虚',
  reliable: '靠谱',
  easygoing: '随和',
  quickthinking: '思维敏捷'
}

const getPersonalityLabel = (value: string) => personalityLabels[value] || value

export default function GameDetail() {
  const router = useRouter()
  const [game, setGame] = useState<Game | null>(null)
  const [loading, setLoading] = useState(true)
  const [isParticipant, setIsParticipant] = useState(false)
  const [isCreator, setIsCreator] = useState(false)
  const [showPasswordInput, setShowPasswordInput] = useState(false)
  const [password, setPassword] = useState('')
  const [isMatchedGame, setIsMatchedGame] = useState(false)

  useDidShow(() => {
    if (router.params.id) {
      fetchGame(router.params.id)
    }
  })

  const fetchGame = async (id: string) => {
    try {
      setLoading(true)
      const res = await api.get<Game & { isMatchedGame?: boolean }>(`/api/games/${id}`)
      setGame(res)
      setIsMatchedGame(res.isMatchedGame || false)
      
      const userInfo = Taro.getStorageSync('userInfo')
      if (userInfo && res.participants) {
        const participant = res.participants.find(p => p.userId === userInfo.id)
        setIsParticipant(!!participant)
        setIsCreator(participant?.isCreator || false)
      }
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async () => {
    if (!game) return
    
    const token = Taro.getStorageSync('token')
    if (!token) {
      Taro.navigateTo({ url: '/pages/auth/login' })
      return
    }

    if (game.isPrivate && !showPasswordInput) {
      setShowPasswordInput(true)
      return
    }

    try {
      if (game.isPrivate) {
        if (!password) {
          Taro.showToast({ title: '请输入口令', icon: 'none' })
          return
        }
        await api.post(`/api/games/${game.id}/join`, { password })
      } else {
        await api.post(`/api/games/${game.id}/join`)
      }
      
      Taro.showToast({ title: '加入成功', icon: 'success' })
      setShowPasswordInput(false)
      setPassword('')
      fetchGame(game.id)
    } catch (error) {
      console.error(error)
    }
  }

  const handleLeave = async () => {
    if (!game) return
    
    try {
      const res = await api.post<{ gameDeleted?: boolean }>(`/api/games/${game.id}/leave`)
      Taro.showToast({ title: '已退出', icon: 'success' })
      if (res.gameDeleted) {
        setTimeout(() => Taro.navigateBack(), 1500)
      } else {
        fetchGame(game.id)
      }
    } catch (error) {
      console.error(error)
    }
  }

  const handleReady = async () => {
    if (!game) return
    
    try {
      await api.post(`/api/games/${game.id}/ready`)
      fetchGame(game.id)
    } catch (error) {
      console.error(error)
    }
  }

  const handleStart = async () => {
    if (!game) return
    
    try {
      await api.post(`/api/games/${game.id}/start`)
      Taro.showToast({ title: '对局已开始', icon: 'success' })
      fetchGame(game.id)
    } catch (error) {
      console.error(error)
    }
  }

  const handleCancel = async () => {
    if (!game) return
    
    const { confirm } = await Taro.showModal({
      title: '确认取消',
      content: '确定要取消这个对局吗？'
    })
    
    if (confirm) {
      try {
        await api.delete(`/api/games/${game.id}`)
        Taro.showToast({ title: '已取消', icon: 'success' })
        setTimeout(() => Taro.navigateBack(), 1500)
      } catch (error) {
        console.error(error)
      }
    }
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  if (!game) {
    return <View className={styles['empty-state']}>对局不存在</View>
  }

  return (
    <View className={styles['detail-page']}>
      <View className={styles.header}>
        <View className={styles['header-top']}>
          <Text className={styles.title}>{game.title}</Text>
          <View className={`${styles.status} ${styles[`status-${game.status.toLowerCase()}`]}`}>
            {getGameStatusText(game.status)}
          </View>
        </View>
        <View className={styles.tags}>
          <View className={styles.tag}>{getGameTypeText(game.gameType)}</View>
          <View className={styles.tag}>{game.currentPlayers}/{game.maxPlayers}人</View>
          {game.isPrivate && <View className={`${styles.tag} ${styles['tag-private']}`}>私密</View>}
        </View>
      </View>

      <View className={styles.section}>
        <View className={styles['section-title']}>对局信息</View>
        <View className={styles['info-list']}>
          <View className={styles['info-item']}>
            <Text className={styles['info-icon']}>🕐</Text>
            <Text className={styles['info-text']}>{formatTime(game.scheduledTime)}</Text>
          </View>
          {game.duration && (
            <View className={styles['info-item']}>
              <Text className={styles['info-icon']}>⏱️</Text>
              <Text className={styles['info-text']}>{game.duration}小时</Text>
            </View>
          )}
          {game.location && (
            <View className={styles['info-item']}>
              <Text className={styles['info-icon']}>📍</Text>
              <Text className={styles['info-text']}>{game.location}</Text>
            </View>
          )}
          {game.deposit && (
            <View className={styles['info-item']}>
              <Text className={styles['info-icon']}>💰</Text>
              <Text className={styles['info-text']}>押金 ¥{game.deposit}</Text>
            </View>
          )}
          {game.fee && (
            <View className={styles['info-item']}>
              <Text className={styles['info-icon']}>💵</Text>
              <Text className={styles['info-text']}>费用 ¥{game.fee}</Text>
            </View>
          )}
        </View>
        {game.description && (
          <View className={styles.description}>
            <Text className={styles['desc-label']}>备注：</Text>
            <Text className={styles['desc-text']}>{game.description}</Text>
          </View>
        )}
      </View>

      <View className={styles.section}>
        <View className={styles['section-title']}>参与者 ({game.currentPlayers}/{game.maxPlayers})</View>
        <View className={styles['participant-list']}>
          {game.participants?.map(p => (
            <View key={p.id} className={styles['participant-item']}>
              <View className={styles['participant-avatar']}>
                <Text>{p.user?.nickname?.charAt(0) || '?'}</Text>
              </View>
              <View className={styles['participant-info']}>
                <View className={styles['participant-header']}>
                  <Text className={styles['participant-name']}>{p.user?.nickname || '未知用户'}</Text>
                  {p.user?.gender && (
                    <Text className={`${styles['gender-tag']} ${styles[`gender-${p.user.gender === '男' ? 'male' : 'female'}`]}`}>
                      {p.user.gender}
                    </Text>
                  )}
                </View>
                <View className={styles['participant-badges']}>
                  {p.isCreator && <View className={`${styles.badge} ${styles['badge-creator']}`}>创建者</View>}
                  {p.isReady && <View className={`${styles.badge} ${styles['badge-ready']}`}>已准备</View>}
                </View>
                {p.user?.personalityTags && p.user.personalityTags.length > 0 && (
                  <View className={styles['personality-tags']}>
                    {p.user.personalityTags.slice(0, 3).map((tag: string) => (
                      <View key={tag} className={styles['personality-tag']}>{getPersonalityLabel(tag)}</View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      </View>

      {showPasswordInput && (
        <View className={styles['password-modal']}>
          <View className={styles['password-content']}>
            <Text className={styles['password-title']}>请输入口令</Text>
            <Input
              className={styles['password-input']}
              type='text'
              placeholder='请输入私密局口令'
              value={password}
              onInput={(e) => setPassword(e.detail.value)}
            />
            <View className={styles['password-actions']}>
              <View className={styles['cancel-btn']} onClick={() => { setShowPasswordInput(false); setPassword('') }}>取消</View>
              <View className={styles['confirm-btn']} onClick={handleJoin}>确认</View>
            </View>
          </View>
        </View>
      )}

      <View className={styles['action-bar']}>
        {game.status === 'PENDING' && !isParticipant && (
          <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={handleJoin}>
            加入对局
          </View>
        )}
        
        {game.status === 'PENDING' && isParticipant && !isCreator && (
          <>
            <View className={`${styles['action-btn']} ${styles['btn-secondary']}`} onClick={handleLeave}>
              退出
            </View>
            <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={handleReady}>
              准备
            </View>
          </>
        )}
        
        {game.status === 'PENDING' && isCreator && isMatchedGame && (
          <>
            <View className={`${styles['action-btn']} ${styles['btn-secondary']}`} onClick={handleLeave}>
              退出
            </View>
            <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={handleStart}>
              开始对局
            </View>
          </>
        )}
        
        {game.status === 'PENDING' && isCreator && !isMatchedGame && (
          <>
            <View className={`${styles['action-btn']} ${styles['btn-danger']}`} onClick={handleCancel}>
              取消对局
            </View>
            <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={handleStart}>
              开始对局
            </View>
          </>
        )}
        
        {game.status === 'ONGOING' && isCreator && (
          <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={() => Taro.navigateTo({ url: `/pages/games/finish?id=${game.id}` })}>
            结束对局
          </View>
        )}
        
        {game.status === 'FINISHED' && isParticipant && (
          <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={() => Taro.navigateTo({ url: `/pages/games/review?id=${game.id}` })}>
            评价麻友
          </View>
        )}
      </View>
    </View>
  )
}
