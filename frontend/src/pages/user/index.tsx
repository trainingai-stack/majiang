import { View, Text, Image, Button } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { User } from '../../types'
import api from '../../utils/request'
import { getCreditLevel, getSkillLevelText, getGameTypeText } from '../../utils/format'
import { getToken, getUserInfo } from '../../utils/storage'
import styles from './index.module.scss'

export default function UserPage() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [loading, setLoading] = useState(true)

  useDidShow(() => {
    checkLogin()
  })

  const checkLogin = async () => {
    const token = getToken()
    const userInfo = getUserInfo<User>()
    
    if (token && userInfo) {
      setIsLoggedIn(true)
      setUser(userInfo)
      fetchUserInfo()
    } else {
      setIsLoggedIn(false)
      setLoading(false)
    }
  }

  const fetchUserInfo = async () => {
    try {
      setLoading(true)
      const res = await api.get<User>('/api/auth/me')
      setUser(res)
      Taro.setStorageSync('userInfo', res)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const goToLogin = () => {
    Taro.navigateTo({ url: '/pages/auth/login' })
  }

  const goToProfile = () => {
    Taro.navigateTo({ url: '/pages/user/profile' })
  }

  const goToGames = () => {
    Taro.navigateTo({ url: '/pages/user/games' })
  }

  const goToReviews = () => {
    Taro.navigateTo({ url: '/pages/user/reviews' })
  }

  const goToCredit = () => {
    Taro.navigateTo({ url: '/pages/user/credit' })
  }

  const goToPosts = () => {
    Taro.navigateTo({ url: '/pages/user/posts' })
  }

  const goToFriends = () => {
    Taro.navigateTo({ url: '/pages/user/friends' })
  }

  const goToClubs = () => {
    Taro.navigateTo({ url: '/pages/user/clubs' })
  }

  const goToOrders = () => {
    Taro.navigateTo({ url: '/pages/orders/index' })
  }

  const goToMerchant = () => {
    if (user?.merchant) {
      Taro.navigateTo({ url: '/pages/merchant/index' })
    } else {
      Taro.navigateTo({ url: '/pages/merchant/apply' })
    }
  }

  const handleLogout = () => {
    Taro.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          Taro.removeStorageSync('token')
          Taro.removeStorageSync('userInfo')
          setIsLoggedIn(false)
          setUser(null)
        }
      }
    })
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  if (!isLoggedIn || !user) {
    return (
      <View className={styles['user-page']}>
        <View className={styles['not-logged']}>
          <View className={styles['avatar-placeholder']}>
            <Text className={styles['avatar-icon']}>👤</Text>
          </View>
          <Text className={styles['login-tip']}>登录后查看更多功能</Text>
          <Button className={styles['login-btn']} onClick={goToLogin}>立即登录</Button>
        </View>
      </View>
    )
  }

  const creditInfo = getCreditLevel(user.creditScore)
  const displayName = user.nickname || `麻友${user.phone?.slice(-4) || ''}`
  const avatarText = user.nickname?.charAt(0) || '麻'
  const profileHint = user.nickname ? '查看并编辑个人资料' : '完善昵称、头像和基础资料'

  return (
    <View className={styles['user-page']}>
      <View className={styles.header}>
        <View className={styles['user-info']} onClick={goToProfile}>
          <View className={styles.avatar}>
            {user.avatar ? (
              <Image className={styles['avatar-image']} src={getAssetUrl(user.avatar)} mode='aspectFill' />
            ) : (
              <Text>{avatarText}</Text>
            )}
          </View>
          <View className={styles.info}>
            <Text className={styles.nickname}>{displayName}</Text>
            <Text className={styles['profile-hint']}>{profileHint}</Text>
            <View className={styles.tags}>
              <View className={`${styles.tag} ${user.isVerified ? styles['tag-verified'] : styles['tag-unverified']}`}>
                {user.isVerified ? '已实名' : '未实名'}
              </View>
              <View className={styles.tag}>
                信用{creditInfo.level}
              </View>
            </View>
          </View>
          <View className={styles.arrow}>
            <Text>&gt;</Text>
          </View>
        </View>
      </View>

      <View className={styles['stats-card']}>
        <View className={styles['stat-item']} onClick={goToGames}>
          <Text className={styles['stat-value']}>{user.totalGames || 0}</Text>
          <Text className={styles['stat-label']}>对局</Text>
        </View>
        <View className={styles['stat-divider']} />
        <View className={styles['stat-item']} onClick={goToReviews}>
          <Text className={styles['stat-value']}>{user.winCount || 0}</Text>
          <Text className={styles['stat-label']}>胜场</Text>
        </View>
        <View className={styles['stat-divider']} />
        <View className={styles['stat-item']} onClick={goToCredit}>
          <Text className={styles['stat-value']}>{user.creditScore}</Text>
          <Text className={styles['stat-label']}>信用分</Text>
        </View>
      </View>

      <View className={styles['menu-section']}>
        <View className={styles['menu-item']} onClick={goToOrders}>
          <View className={`${styles['menu-icon']} ${styles['icon-game']}`} />
          <Text className={styles['menu-text']}>我的订单</Text>
          <View className={styles['menu-arrow']} />
        </View>
        <View className={styles['menu-item']} onClick={goToGames}>
          <View className={`${styles['menu-icon']} ${styles['icon-game']}`} />
          <Text className={styles['menu-text']}>我的对局</Text>
          <View className={styles['menu-arrow']} />
        </View>
        <View className={styles['menu-item']} onClick={goToReviews}>
          <View className={`${styles['menu-icon']} ${styles['icon-review']}`} />
          <Text className={styles['menu-text']}>我的评价</Text>
          <View className={styles['menu-arrow']} />
        </View>
        <View className={styles['menu-item']} onClick={goToCredit}>
          <View className={`${styles['menu-icon']} ${styles['icon-credit']}`} />
          <Text className={styles['menu-text']}>信用记录</Text>
          <View className={styles['menu-arrow']} />
        </View>
        <View className={styles['menu-item']} onClick={goToPosts}>
          <View className={`${styles['menu-icon']} ${styles['icon-posts']}`} />
          <Text className={styles['menu-text']}>麻友动态</Text>
          <View className={styles['menu-arrow']} />
        </View>
        <View className={styles['menu-item']} onClick={goToFriends}>
          <View className={`${styles['menu-icon']} ${styles['icon-friends']}`} />
          <Text className={styles['menu-text']}>我的好友</Text>
          <View className={styles['menu-arrow']} />
        </View>
        <View className={styles['menu-item']} onClick={goToClubs}>
          <View className={`${styles['menu-icon']} ${styles['icon-friends']}`} />
          <Text className={styles['menu-text']}>同城俱乐部</Text>
          <View className={styles['menu-arrow']} />
        </View>
        <View className={styles['menu-item']} onClick={() => Taro.navigateTo({ url: '/pages/user/blacklist' })}>
          <View className={`${styles['menu-icon']} ${styles['icon-blacklist']}`} />
          <Text className={styles['menu-text']}>黑名单</Text>
          <View className={styles['menu-arrow']} />
        </View>
      </View>

      <View className={styles['menu-section']}>
        <View className={styles['menu-item']} onClick={goToMerchant}>
          <View className={`${styles['menu-icon']} ${styles['icon-game']}`} />
          <Text className={styles['menu-text']}>商家中心</Text>
          <View className={styles['menu-arrow']} />
        </View>
        <View className={styles['menu-item']} onClick={() => Taro.navigateTo({ url: '/pages/user/settings' })}>
          <View className={`${styles['menu-icon']} ${styles['icon-setting']}`} />
          <Text className={styles['menu-text']}>设置</Text>
          <View className={styles['menu-arrow']} />
        </View>
      </View>

      <View className={styles['logout-section']}>
        <Button className={styles['logout-btn']} onClick={handleLogout}>退出登录</Button>
      </View>
    </View>
  )
}

function getAssetUrl(url: string) {
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
    return url
  }

  return `${api.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`
}
