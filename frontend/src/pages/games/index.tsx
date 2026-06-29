import { View, Text, Image } from '@tarojs/components'
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { useMemo, useState } from 'react'
import { FriendContact, FriendRequest, Game, User } from '../../types'
import api from '../../utils/request'
import imApi, { ImChannel } from '../../utils/im'
import { formatRelativeTime, getGameStatusText } from '../../utils/format'
import styles from './index.module.scss'

type MessageCategory = 'all' | 'group' | 'private' | 'system'

interface MessageRow {
  id: string
  category: Exclude<MessageCategory, 'all'>
  title: string
  subtitle: string
  time: string
  badge?: string
  unread?: boolean
  avatarText: string
  avatarUrl?: string
  gameId?: string
  channelId?: string
  peerId?: string
  peerName?: string
  navigateUrl?: string
}

const categories: Array<{ key: MessageCategory; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'group', label: '组局' },
  { key: 'private', label: '私信' },
  { key: 'system', label: '系统' }
]

export default function GamesPage() {
  const [games, setGames] = useState<Game[]>([])
  const [contacts, setContacts] = useState<FriendContact[]>([])
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([])
  const [channels, setChannels] = useState<ImChannel[]>([])
  const [activeCategory, setActiveCategory] = useState<MessageCategory>('all')
  const [loading, setLoading] = useState(true)
  const [openingPeerId, setOpeningPeerId] = useState('')

  const currentUser = useMemo(() => Taro.getStorageSync('userInfo') as User | null, [])

  useDidShow(() => {
    fetchMessages()
  })

  usePullDownRefresh(() => {
    fetchMessages().finally(() => Taro.stopPullDownRefresh())
  })

  const rows = useMemo(() => {
    const allRows = [
      ...buildSystemRows(),
      ...buildFriendRequestRows(friendRequests),
      ...buildGroupRows(games),
      ...buildPrivateRows(channels, contacts, currentUser?.id)
    ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())

    if (activeCategory === 'all') {
      return allRows
    }
    return allRows.filter(row => row.category === activeCategory)
  }, [activeCategory, channels, contacts, currentUser?.id, friendRequests, games])

  const counts = useMemo(() => ({
    group: games.length,
    private: Math.max(channels.filter(channel => channel.type === 'direct' && channel.metadata?.directStatus === 'accepted').length, contacts.length),
    system: 2 + friendRequests.length
  }), [channels, contacts, friendRequests.length, games])

  const fetchMessages = async () => {
    try {
      setLoading(true)
      const [myGamesRes, contactsRes, requestRes, channelRes] = await Promise.all([
        api.get<{ games: Game[] }>('/api/games/my', { limit: 12 }, { showError: false }).catch(() => ({ games: [] })),
        api.get<{ contacts: FriendContact[] }>('/api/friend-contacts', undefined, { showError: false }).catch(() => ({ contacts: [] })),
        api.get<{ requests: FriendRequest[] }>('/api/friend-contacts/requests', { direction: 'incoming' }, { showError: false }).catch(() => ({ requests: [] })),
        imApi.listChannels().catch(() => [])
      ])
      setGames(myGamesRes.games || [])
      setContacts(contactsRes.contacts || [])
      setFriendRequests(requestRes.requests || [])
      setChannels(channelRes || [])
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleRowClick = async (row: MessageRow) => {
    if (row.category === 'group' && row.gameId) {
      Taro.navigateTo({ url: `/pages/games/chat?id=${row.gameId}` })
      return
    }

    if (row.category === 'private' && row.peerId) {
      await openPrivateChat(row)
      return
    }

    if (row.navigateUrl) {
      Taro.navigateTo({ url: row.navigateUrl })
      return
    }

    Taro.showModal({
      title: row.title,
      content: row.subtitle,
      showCancel: false,
      confirmText: '知道了'
    })
  }

  const openPrivateChat = async (row: MessageRow) => {
    if (!row.peerId) return

    try {
      setOpeningPeerId(row.peerId)
      const channel = row.channelId
        ? { id: row.channelId }
        : await imApi.createDirectChannel({
          peerId: row.peerId,
          metadata: { source: 'messages-tab' }
        })

      Taro.navigateTo({
        url: `/pages/user/direct-chat?channelId=${channel.id}&peerId=${row.peerId}&name=${encodeURIComponent(row.peerName || row.title)}&avatar=${encodeURIComponent(row.avatarUrl || '')}`
      })
    } catch (error: any) {
      Taro.showToast({ title: error.message || '进入私信失败', icon: 'none' })
    } finally {
      setOpeningPeerId('')
    }
  }

  return (
    <View className={styles['messages-page']}>
      <View className={styles.header}>
        <Text className={styles.title}>消息</Text>
      </View>

      <View className={styles['category-tabs']}>
        {categories.map(item => (
          <View
            key={item.key}
            className={`${styles['category-tab']} ${activeCategory === item.key ? styles.active : ''}`}
            onClick={() => setActiveCategory(item.key)}
          >
            <Text>{categoryLabel(item, counts, rows.length)}</Text>
          </View>
        ))}
      </View>

      <View className={styles['message-list']}>
        {loading ? (
          <View className={styles.loading}>加载中...</View>
        ) : rows.length === 0 ? (
          <View className={styles['empty-state']}>
            <Text className={styles['empty-title']}>暂无消息</Text>
            <Text className={styles['empty-desc']}>参加一局或添加好友后，消息会在这里汇总。</Text>
            <View className={styles['empty-btn']} onClick={() => Taro.switchTab({ url: '/pages/index/index' })}>去广场看看</View>
          </View>
        ) : (
          rows.map(row => (
            <View key={row.id} className={styles['message-row']} onClick={() => handleRowClick(row)}>
              <Avatar row={row} />
              <View className={styles['message-main']}>
                <View className={styles['message-title-row']}>
                  <Text className={styles['message-title']}>{row.title}</Text>
                  <Text className={styles.time}>{formatRelativeTime(row.time)}</Text>
                </View>
                <Text className={styles.subtitle}>{row.subtitle}</Text>
                <View className={styles['message-meta']}>
                  <Text className={`${styles.badge} ${styles[row.category]}`}>{row.badge || categoryText(row.category)}</Text>
                  {row.peerId && openingPeerId === row.peerId ? <Text className={styles.opening}>进入中</Text> : null}
                </View>
              </View>
              {row.unread && <View className={styles['unread-dot']} />}
            </View>
          ))
        )}
      </View>
    </View>
  )
}

function Avatar({ row }: { row: MessageRow }) {
  if (row.avatarUrl) {
    return <Image className={styles.avatar} src={getAssetUrl(row.avatarUrl)} mode='aspectFill' />
  }

  return (
    <View className={`${styles.avatar} ${styles[`avatar-${row.category}`]}`}>
      <Text>{row.avatarText}</Text>
    </View>
  )
}

function buildSystemRows(): MessageRow[] {
  const now = new Date().toISOString()
  return [
    {
      id: 'system-credit',
      category: 'system',
      title: '系统消息',
      subtitle: '实名认证、信用分和支付规则会影响发起组局、进局和预约。',
      time: now,
      badge: '系统',
      avatarText: '系'
    },
    {
      id: 'system-safety',
      category: 'system',
      title: '系统消息',
      subtitle: '线下打牌请确认门店、时间和费用，异常行为可在对局内举报。',
      time: now,
      badge: '系统',
      avatarText: '系'
    }
  ]
}

function buildFriendRequestRows(requests: FriendRequest[]): MessageRow[] {
  return requests.map(request => {
    const requesterName = request.requester?.nickname || '麻友'
    return {
      id: `friend-request-${request.id}`,
      category: 'system',
      title: '好友申请',
      subtitle: `${requesterName}：${request.message || '想加你为好友，一起组局。'}`,
      time: request.updatedAt || request.createdAt,
      badge: '申请',
      unread: true,
      avatarText: '友',
      avatarUrl: request.requester?.avatar,
      navigateUrl: '/pages/user/friends'
    }
  })
}

function buildGroupRows(games: Game[]): MessageRow[] {
  return games.map(game => {
    const seatsLeft = Math.max(game.maxPlayers - game.currentPlayers, 0)
    return {
      id: `game-${game.id}`,
      category: 'group',
      title: game.title,
      subtitle: `${getGameStatusText(game.status)} · ${game.currentPlayers}/${game.maxPlayers}人 · ${seatsLeft > 0 ? `还差${seatsLeft}人` : '人数已满'}`,
      time: game.updatedAt || game.scheduledTime || game.createdAt,
      badge: '组局',
      unread: game.status === 'PENDING' && seatsLeft > 0,
      avatarText: '局',
      gameId: game.id
    }
  })
}

function buildPrivateRows(channels: ImChannel[], contacts: FriendContact[], currentUserId?: string): MessageRow[] {
  const directChannels = channels.filter(channel => channel.type === 'direct' && channel.metadata?.directStatus === 'accepted')
  const rows: MessageRow[] = directChannels.map(channel => {
    const peerId = channel.participantIds.find(id => id !== currentUserId) || ''
    const contact = contacts.find(item => item.targetId === peerId)
    const peer = contact?.target
    const peerName = contact?.remark || peer?.nickname || '麻友'
    return {
      id: `direct-${channel.id}`,
      category: 'private' as const,
      title: peerName,
      subtitle: '私信会话，点击继续聊天',
      time: channel.updatedAt || channel.createdAt,
      badge: '私信',
      avatarText: peerName.charAt(0) || '私',
      avatarUrl: peer?.avatar,
      channelId: channel.id,
      peerId,
      peerName
    }
  })

  const channelPeerIds = new Set(rows.map(row => row.peerId).filter(Boolean))
  contacts.forEach(contact => {
    if (!contact.targetId || channelPeerIds.has(contact.targetId)) return
    const peerName = contact.remark || contact.target?.nickname || '麻友'
    rows.push({
      id: `contact-${contact.targetId}`,
      category: 'private',
      title: peerName,
      subtitle: `${contact.groupName || '好友'} · 点击发起私信`,
      time: contact.updatedAt || contact.createdAt,
      badge: '好友',
      avatarText: peerName.charAt(0) || '私',
      avatarUrl: contact.target?.avatar,
      peerId: contact.targetId,
      peerName
    })
  })

  return rows
}

function categoryText(category: Exclude<MessageCategory, 'all'>) {
  const text = {
    group: '组局',
    private: '私信',
    system: '系统'
  }
  return text[category]
}

function categoryLabel(
  item: { key: MessageCategory; label: string },
  counts: { group: number; private: number; system: number },
  total: number
) {
  if (item.key === 'all') return `${item.label} ${total}`
  return `${item.label} ${counts[item.key]}`
}

function getAssetUrl(url: string) {
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
    return url
  }

  return `${api.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`
}
