import { View, Text, Input, Button, Image } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { FriendContact, FriendRequest, User } from '../../types'
import api from '../../utils/request'
import imApi, { DirectGreetingRequest } from '../../utils/im'
import { getGameTypeText, getSkillLevelText } from '../../utils/format'
import styles from './friends.module.scss'

export default function FriendsPage() {
  const [contacts, setContacts] = useState<FriendContact[]>([])
  const [requests, setRequests] = useState<FriendRequest[]>([])
  const [greetingRequests, setGreetingRequests] = useState<DirectGreetingRequest[]>([])
  const [editingTargetId, setEditingTargetId] = useState('')
  const [remark, setRemark] = useState('')
  const [groupName, setGroupName] = useState('常玩搭子')
  const [tags, setTags] = useState('四川,晚间')
  const [loading, setLoading] = useState(false)
  const [chattingTargetId, setChattingTargetId] = useState('')
  const [respondingRequestId, setRespondingRequestId] = useState('')

  useDidShow(() => {
    fetchContacts()
  })

  const fetchContacts = async () => {
    try {
      setLoading(true)
      const [contactRes, requestRes, greetingRes] = await Promise.all([
        api.get<{ contacts: FriendContact[] }>('/api/friend-contacts', undefined, { showError: false }),
        api.get<{ requests: FriendRequest[] }>('/api/friend-contacts/requests', { direction: 'incoming' }, { showError: false }).catch(() => ({ requests: [] })),
        imApi.listDirectGreetings('incoming').catch(() => [])
      ])
      setContacts(contactRes.contacts || [])
      setRequests(requestRes.requests || [])
      setGreetingRequests(greetingRes || [])
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const respondRequest = async (request: FriendRequest, action: 'accept' | 'reject') => {
    try {
      setRespondingRequestId(request.id)
      await api.post<FriendRequest>(`/api/friend-contacts/requests/${request.id}/respond`, { action })
      const greeting = greetingRequests.find(item => item.requesterId === request.requesterId && item.status === 'pending')
      if (greeting) {
        await imApi.respondDirectGreeting(greeting.id, action === 'accept' ? 'accept' : 'decline').catch(error => {
          console.error(error)
        })
      }
      Taro.showToast({ title: action === 'accept' ? '已同意' : '已拒绝', icon: 'success' })
      await fetchContacts()
    } catch (error: any) {
      Taro.showToast({ title: error.message || '处理失败', icon: 'none' })
    } finally {
      setRespondingRequestId('')
    }
  }

  const startEditContact = (contact: FriendContact) => {
    setEditingTargetId(contact.targetId)
    setRemark(contact.remark || contact.target?.nickname || '')
    setGroupName(contact.groupName || '常玩搭子')
    setTags((contact.tags || []).join(',') || '四川,晚间')
  }

  const saveContact = async () => {
    if (!editingTargetId) return

    try {
      await api.put(`/api/friend-contacts/${editingTargetId}`, {
        remark,
        groupName,
        tags: tags.split(/[,，\s]+/).map(item => item.trim()).filter(Boolean),
        source: 'friends'
      })
      setEditingTargetId('')
      await fetchContacts()
      Taro.showToast({ title: '已保存', icon: 'success' })
    } catch (error: any) {
      Taro.showToast({ title: error.message || '保存失败', icon: 'none' })
    }
  }

  const openChat = async (contact: FriendContact) => {
    const peer = contact.target
    if (!peer?.id) return

    try {
      setChattingTargetId(peer.id)
      const channel = await imApi.createDirectChannel({
        peerId: peer.id,
        metadata: { greeting: '我们已经是好友，开始聊天吧。' }
      })
      Taro.navigateTo({
        url: `/pages/user/direct-chat?channelId=${channel.id}&peerId=${peer.id}&name=${encodeURIComponent(contact.remark || peer.nickname || '麻友')}&avatar=${encodeURIComponent(peer.avatar || '')}`
      })
    } catch (error: any) {
      Taro.showToast({ title: error.message || '进入私信失败', icon: 'none' })
    } finally {
      setChattingTargetId('')
    }
  }

  return (
    <View className={styles['friends-page']}>
      <View className={styles.section}>
        <View className={styles['section-heading']}>
          <Text className={styles['section-title']}>好友申请</Text>
          {requests.length > 0 ? <Text className={styles.count}>{requests.length}</Text> : null}
        </View>
        {loading ? (
          <View className={styles.loading}>加载中...</View>
        ) : requests.length === 0 ? (
          <View className={styles['request-empty']}>暂无新的好友申请</View>
        ) : requests.map(request => (
          <View key={request.id} className={styles['request-card']}>
            <Avatar user={request.requester} />
            <View className={styles.info}>
              <Text className={styles.nickname}>{request.requester?.nickname || '麻友'}</Text>
              <Text className={styles.meta}>{request.message || '想加你为好友，一起组局。'}</Text>
              <Text className={styles.meta}>信用 {request.requester?.creditScore || 100} · {getSkillLevelText(request.requester?.skillLevel || '')}</Text>
            </View>
            <View className={styles.actions}>
              <Button
                className={styles['ghost-btn']}
                loading={respondingRequestId === request.id}
                onClick={() => respondRequest(request, 'reject')}
              >
                拒绝
              </Button>
              <Button
                className={styles['primary-btn']}
                loading={respondingRequestId === request.id}
                onClick={() => respondRequest(request, 'accept')}
              >
                同意
              </Button>
            </View>
          </View>
        ))}
      </View>

      {editingTargetId && (
        <View className={styles.section}>
          <Text className={styles['section-title']}>编辑好友资料</Text>
          <Input className={styles.input} placeholder='备注名' value={remark} onInput={event => setRemark(event.detail.value)} />
          <Input className={styles.input} placeholder='分组' value={groupName} onInput={event => setGroupName(event.detail.value)} />
          <Input className={styles.input} placeholder='标签，用逗号分隔' value={tags} onInput={event => setTags(event.detail.value)} />
          <View className={styles['edit-actions']}>
            <Button className={styles['ghost-btn']} onClick={() => setEditingTargetId('')}>取消</Button>
            <Button className={styles['primary-btn']} onClick={saveContact}>保存</Button>
          </View>
        </View>
      )}

      <View className={styles.section}>
        <Text className={styles['section-title']}>我的好友</Text>
        {loading ? (
          <View className={styles.loading}>加载中...</View>
        ) : contacts.length === 0 ? (
          <View className={styles.empty}>还没有好友。去组局详情里点麻友头像添加。</View>
        ) : contacts.map(contact => (
          <View key={contact.id} className={styles['friend-card']}>
            <Avatar user={contact.target} />
            <View className={styles.info}>
              <Text className={styles.nickname}>{contact.remark || contact.target?.nickname || '麻友'}</Text>
              <Text className={styles.meta}>
                {contact.groupName || '未分组'} · {(contact.tags || []).join(' / ') || '未加标签'}
              </Text>
              <Text className={styles.meta}>
                信用 {contact.target?.creditScore || 100} · {getSkillLevelText(contact.target?.skillLevel || '')} · {getGameTypeText(contact.target?.gamePreference || '')}
              </Text>
            </View>
            <View className={styles.actions}>
              <Button className={styles['ghost-btn']} onClick={() => startEditContact(contact)}>备注</Button>
              <Button
                className={styles['primary-btn']}
                loading={chattingTargetId === contact.targetId}
                onClick={() => openChat(contact)}
              >
                私信
              </Button>
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}

function Avatar({ user }: { user?: Partial<User> | null }) {
  if (user?.avatar) {
    return <Image className={styles.avatar} src={getAssetUrl(user.avatar)} mode='aspectFill' />
  }

  return (
    <View className={styles.avatar}>
      <Text>{user?.nickname?.charAt(0) || '麻'}</Text>
    </View>
  )
}

function getAssetUrl(url: string) {
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
    return url
  }

  return `${api.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`
}
