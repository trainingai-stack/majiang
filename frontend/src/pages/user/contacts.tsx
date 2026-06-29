import { View, Text, Input, Button } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { FriendContact, User } from '../../types'
import api from '../../utils/request'
import styles from './contacts.module.scss'

export default function ContactsPage() {
  const [contacts, setContacts] = useState<FriendContact[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [keyword, setKeyword] = useState('')
  const [editingTargetId, setEditingTargetId] = useState('')
  const [remark, setRemark] = useState('')
  const [groupName, setGroupName] = useState('常玩搭子')
  const [tags, setTags] = useState('四川,晚间')
  const [loading, setLoading] = useState(false)

  useDidShow(() => {
    fetchContacts()
    fetchRecommendations()
  })

  const fetchContacts = async () => {
    const res = await api.get<{ contacts: FriendContact[] }>('/api/friend-contacts', undefined, { showError: false })
    setContacts(res.contacts || [])
  }

  const fetchRecommendations = async () => {
    const res = await api.get<{ users: User[] }>('/api/users/recommendations', {
      keyword,
      minCreditScore: 80,
      limit: 10,
    }, { showError: false })
    setUsers(res.users || [])
  }

  const startEdit = (targetId: string, current?: FriendContact) => {
    setEditingTargetId(targetId)
    setRemark(current?.remark || current?.target?.nickname || '')
    setGroupName(current?.groupName || '常玩搭子')
    setTags((current?.tags || []).join(',') || '四川,晚间')
  }

  const saveContact = async () => {
    if (!editingTargetId) return
    try {
      setLoading(true)
      await api.put(`/api/friend-contacts/${editingTargetId}`, {
        remark,
        groupName,
        tags: tags.split(/[,，\s]+/).map(item => item.trim()).filter(Boolean),
        source: 'profile',
      })
      setEditingTargetId('')
      await fetchContacts()
      Taro.showToast({ title: '已保存', icon: 'success' })
    } finally {
      setLoading(false)
    }
  }

  const removeContact = async (targetId: string) => {
    await api.delete(`/api/friend-contacts/${targetId}`)
    await fetchContacts()
    Taro.showToast({ title: '已移除', icon: 'success' })
  }

  return (
    <View className={styles.page}>
      <View className={styles.header}>
        <Text className={styles.title}>好友管理</Text>
        <Text className={styles.subtitle}>给常玩搭子加备注、分组和标签，组局时更快找到合适的人。</Text>
      </View>

      {editingTargetId && (
        <View className={styles.panel}>
          <Text className={styles.panelTitle}>编辑好友资料</Text>
          <Input className={styles.input} placeholder='备注名' value={remark} onInput={event => setRemark(event.detail.value)} />
          <Input className={styles.input} placeholder='分组' value={groupName} onInput={event => setGroupName(event.detail.value)} />
          <Input className={styles.input} placeholder='标签，用逗号分隔' value={tags} onInput={event => setTags(event.detail.value)} />
          <View className={styles.actions}>
            <Button className={styles.ghostBtn} onClick={() => setEditingTargetId('')}>取消</Button>
            <Button className={styles.primaryBtn} loading={loading} onClick={saveContact}>保存</Button>
          </View>
        </View>
      )}

      <View className={styles.panel}>
        <Text className={styles.panelTitle}>我的好友标签</Text>
        {contacts.length === 0 ? (
          <View className={styles.empty}>还没有管理过好友</View>
        ) : contacts.map(contact => (
          <View key={contact.id} className={styles.card}>
            <View className={styles.avatar}>{(contact.remark || contact.target?.nickname || '?').charAt(0)}</View>
            <View className={styles.info}>
              <Text className={styles.name}>{contact.remark || contact.target?.nickname || '麻友'}</Text>
              <Text className={styles.meta}>{contact.groupName || '未分组'} · {(contact.tags || []).join(' / ') || '无标签'}</Text>
            </View>
            <Button className={styles.smallBtn} onClick={() => startEdit(contact.targetId, contact)}>编辑</Button>
            <Button className={styles.dangerBtn} onClick={() => removeContact(contact.targetId)}>移除</Button>
          </View>
        ))}
      </View>

      <View className={styles.panel}>
        <View className={styles.search}>
          <Input className={styles.searchInput} placeholder='搜索昵称、地区或手机号' value={keyword} onInput={event => setKeyword(event.detail.value)} />
          <Button className={styles.searchBtn} onClick={fetchRecommendations}>搜索</Button>
        </View>
        <Text className={styles.panelTitle}>推荐麻友</Text>
        {users.map(user => {
          const contact = contacts.find(item => item.targetId === user.id)
          return (
            <View key={user.id} className={styles.card}>
              <View className={styles.avatar}>{user.nickname?.charAt(0) || '?'}</View>
              <View className={styles.info}>
                <Text className={styles.name}>{user.nickname || '麻友'}</Text>
                <Text className={styles.meta}>信用 {user.creditScore || 100} · {user.region || '未填地区'}</Text>
              </View>
              <Button className={styles.primarySmallBtn} onClick={() => startEdit(user.id, contact)}>
                {contact ? '编辑' : '加标签'}
              </Button>
            </View>
          )
        })}
      </View>
    </View>
  )
}
