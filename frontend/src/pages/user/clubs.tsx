import { View, Text, Input, Button } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Club } from '../../types'
import api from '../../utils/request'
import styles from './clubs.module.scss'

export default function ClubsPage() {
  const [clubs, setClubs] = useState<Club[]>([])
  const [keyword, setKeyword] = useState('')
  const [name, setName] = useState('')
  const [city, setCity] = useState('同城')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)

  useDidShow(() => {
    fetchClubs()
  })

  const fetchClubs = async () => {
    const res = await api.get<{ clubs: Club[] }>('/api/clubs', {
      keyword,
      limit: 30,
    }, { showError: false })
    setClubs(res.clubs || [])
  }

  const createClub = async () => {
    if (!name.trim()) {
      Taro.showToast({ title: '请输入俱乐部名称', icon: 'none' })
      return
    }
    try {
      setLoading(true)
      await api.post('/api/clubs', {
        name,
        city,
        description,
        gameTypes: ['SICHUAN'],
        defaultRule: { gameType: 'SICHUAN', maxPlayers: 4, duration: 3 },
        announcement: '欢迎固定搭子加入',
      })
      setName('')
      setDescription('')
      await fetchClubs()
      Taro.showToast({ title: '已创建', icon: 'success' })
    } finally {
      setLoading(false)
    }
  }

  const joinClub = async (clubId: string) => {
    await api.post(`/api/clubs/${clubId}/join`)
    await fetchClubs()
    Taro.showToast({ title: '已加入', icon: 'success' })
  }

  return (
    <View className={styles.page}>
      <View className={styles.header}>
        <Text className={styles.title}>同城俱乐部</Text>
        <Text className={styles.subtitle}>固定玩法、固定搭子、固定约局，把临时组局沉淀成长期圈子。</Text>
      </View>

      <View className={styles.panel}>
        <Text className={styles.panelTitle}>创建俱乐部</Text>
        <Input className={styles.input} placeholder='俱乐部名称' value={name} onInput={event => setName(event.detail.value)} />
        <Input className={styles.input} placeholder='城市/区域' value={city} onInput={event => setCity(event.detail.value)} />
        <Input className={styles.input} placeholder='简介' value={description} onInput={event => setDescription(event.detail.value)} />
        <Button className={styles.primaryBtn} loading={loading} onClick={createClub}>创建</Button>
      </View>

      <View className={styles.panel}>
        <View className={styles.search}>
          <Input className={styles.searchInput} placeholder='搜索俱乐部' value={keyword} onInput={event => setKeyword(event.detail.value)} />
          <Button className={styles.searchBtn} onClick={fetchClubs}>搜索</Button>
        </View>
        {clubs.length === 0 ? (
          <View className={styles.empty}>暂无俱乐部</View>
        ) : clubs.map(club => (
          <View key={club.id} className={styles.clubCard}>
            <View className={styles.clubMain} onClick={() => Taro.navigateTo({ url: `/pages/user/club-detail?id=${club.id}` })}>
              <Text className={styles.clubName}>{club.name}</Text>
              <Text className={styles.clubMeta}>{club.city || '同城'} · {club.memberCount}/{club.memberLimit} 人</Text>
              <Text className={styles.clubDesc}>{club.description || club.announcement || '固定圈子约局'}</Text>
            </View>
            {club.isJoined ? (
              <Button className={styles.ghostBtn} onClick={() => Taro.navigateTo({ url: `/pages/user/club-detail?id=${club.id}` })}>进入</Button>
            ) : (
              <Button className={styles.primarySmallBtn} onClick={() => joinClub(club.id)}>加入</Button>
            )}
          </View>
        ))}
      </View>
    </View>
  )
}
