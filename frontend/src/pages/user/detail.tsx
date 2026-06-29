import { View, Text, Button, Image } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useMemo, useState } from 'react'
import { FriendContact, FriendRequest, User } from '../../types'
import api from '../../utils/request'
import imApi from '../../utils/im'
import { getGameTypeText, getSkillLevelText } from '../../utils/format'
import styles from './detail.module.scss'

const tagLabels: Record<string, string> = {
  friendly: '友善',
  patient: '耐心',
  honest: '诚信',
  calm: '沉稳',
  humorous: '幽默',
  polite: '礼貌',
  fair: '公正',
  reliable: '靠谱',
  fast: '节奏快',
  slow: '慢节奏',
  defensive: '稳健防守',
  aggressive: '进攻型',
  casual: '娱乐为主',
  competitive: '认真竞技',
  talkative: '爱聊天',
  quiet: '安静打牌',
  weekday_morning: '工作日上午',
  weekday_afternoon: '工作日下午',
  weekday_evening: '工作日晚上',
  weekend_daytime: '周末白天',
  weekend_evening: '周末晚上',
  late_night: '夜猫子'
}

interface PublicUser extends Partial<User> {
  id: string
  avgRating?: number
  reviewCount?: number
}

export default function UserDetailPage() {
  const router = useRouter()
  const userId = router.params.id || ''
  const currentUser = useMemo(() => Taro.getStorageSync('userInfo') as User | null, [])
  const [user, setUser] = useState<PublicUser | null>(null)
  const [isFriend, setIsFriend] = useState(false)
  const [pendingRequest, setPendingRequest] = useState<FriendRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useDidShow(() => {
    fetchDetail()
  })

  const fetchDetail = async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const [profile, contactRes, requestRes] = await Promise.all([
        api.get<PublicUser>(`/api/users/${userId}`),
        api.get<{ contacts: FriendContact[] }>('/api/friend-contacts', undefined, { showError: false }).catch(() => ({ contacts: [] })),
        api.get<{ requests: FriendRequest[] }>('/api/friend-contacts/requests', { direction: 'outgoing' }, { showError: false }).catch(() => ({ requests: [] }))
      ])
      setUser(profile)
      setIsFriend(Boolean(contactRes.contacts?.some(contact => contact.targetId === userId)))
      setPendingRequest(requestRes.requests?.find(request => request.targetId === userId && request.status === 'PENDING') || null)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const addFriend = async () => {
    if (!userId || !user || isSelf || pendingRequest) return

    try {
      setSubmitting(true)
      const modal = await Taro.showModal({
        title: '申请好友',
        content: '非好友只能发送 1 条申请私信，对方同意后才能继续聊天。',
        editable: true,
        placeholderText: '写一句申请理由',
        confirmText: '发送'
      } as any)
      if (!modal.confirm) return

      const message = String((modal as any).content || '').trim() || `我是${currentUser?.nickname || '麻友'}，想加你为好友，一起组局。`
      const request = await api.post<FriendRequest>('/api/friend-contacts/requests', {
        targetId: userId,
        message
      })
      setPendingRequest(request)
      try {
        await imApi.createDirectGreeting({ peerId: userId, message })
      } catch (error) {
        console.error(error)
        Taro.showToast({ title: '申请已提交，消息通知暂未送达', icon: 'none' })
        return
      }
      Taro.showToast({ title: '申请已发送', icon: 'success' })
    } catch (error: any) {
      Taro.showToast({ title: error.message || '添加失败', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }

  const openChat = async () => {
    if (!userId || !user || !isFriend || isSelf) return

    try {
      setSubmitting(true)
      const channel = await imApi.createDirectChannel({
        peerId: userId,
        metadata: { greeting: '我们已经是好友，开始聊天吧。' }
      })
      Taro.navigateTo({
        url: `/pages/user/direct-chat?channelId=${channel.id}&peerId=${userId}&name=${encodeURIComponent(user.nickname || '麻友')}&avatar=${encodeURIComponent(user.avatar || '')}`
      })
    } catch (error: any) {
      Taro.showToast({ title: error.message || '进入私信失败', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }

  const isSelf = Boolean(currentUser?.id && currentUser.id === userId)

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  if (!user) {
    return <View className={styles.empty}>用户不存在</View>
  }

  return (
    <View className={styles.page}>
      <View className={styles.profile}>
        <Avatar user={user} />
        <View className={styles.info}>
          <View className={styles.nameRow}>
            <Text className={styles.name}>{user.nickname || '麻友'}</Text>
            <Text className={`${styles.badge} ${user.isVerified ? styles.verified : styles.unverified}`}>
              {user.isVerified ? '已实名' : '未实名'}
            </Text>
          </View>
          <Text className={styles.meta}>{user.region || '未填地区'}</Text>
          <Text className={styles.meta}>
            信用 {user.creditScore || 100} · {getSkillLevelText(user.skillLevel || '')} · {getGameTypeText(user.gamePreference || '')}
          </Text>
        </View>
      </View>

      <View className={styles.stats}>
        <View className={styles.statItem}>
          <Text className={styles.statValue}>{user.totalGames || 0}</Text>
          <Text className={styles.statLabel}>对局</Text>
        </View>
        <View className={styles.statItem}>
          <Text className={styles.statValue}>{user.winCount || 0}</Text>
          <Text className={styles.statLabel}>胜场</Text>
        </View>
        <View className={styles.statItem}>
          <Text className={styles.statValue}>{user.reviewCount || 0}</Text>
          <Text className={styles.statLabel}>评价</Text>
        </View>
      </View>

      <View className={styles.section}>
        <Text className={styles.sectionTitle}>资料</Text>
        <Text className={styles.bio}>{user.bio || '这个麻友还没有填写简介'}</Text>
        <TagList values={user.personalityTags || []} />
        <TagList values={user.playStyleTags || []} />
        <TagList values={user.activeTimeTags || []} />
      </View>

      {!isSelf && (
        <View className={styles.actionBar}>
          {isFriend ? (
            <Button className={styles.primaryBtn} loading={submitting} onClick={openChat}>发私信</Button>
          ) : pendingRequest ? (
            <Button className={styles.primaryBtn} disabled>已申请</Button>
          ) : (
            <Button className={styles.primaryBtn} loading={submitting} onClick={addFriend}>申请好友</Button>
          )}
        </View>
      )}
    </View>
  )
}

function Avatar({ user }: { user: PublicUser }) {
  if (user.avatar) {
    return <Image className={styles.avatar} src={getAssetUrl(user.avatar)} mode='aspectFill' />
  }

  return (
    <View className={styles.avatar}>
      <Text>{user.nickname?.charAt(0) || '麻'}</Text>
    </View>
  )
}

function TagList({ values }: { values: string[] }) {
  if (!values.length) return null

  return (
    <View className={styles.tags}>
      {values.slice(0, 8).map(value => (
        <Text key={value} className={styles.tag}>{tagLabels[value] || value}</Text>
      ))}
    </View>
  )
}

function getAssetUrl(url: string) {
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
    return url
  }

  return `${api.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`
}
