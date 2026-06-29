import { View, Text, Input, Button } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useState } from 'react'
import { Club } from '../../types'
import api from '../../utils/request'
import styles from './clubs.module.scss'

export default function ClubDetailPage() {
  const router = useRouter()
  const clubId = router.params.id || ''
  const [club, setClub] = useState<Club | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [gameTitle, setGameTitle] = useState('')

  useDidShow(() => {
    if (clubId) fetchClub()
  })

  const fetchClub = async () => {
    const res = await api.get<Club>(`/api/clubs/${clubId}`)
    setClub(res)
    setAnnouncement(res.announcement || '')
    setGameTitle(`${res.name} 固定局`)
  }

  const joinClub = async () => {
    await api.post(`/api/clubs/${clubId}/join`)
    await fetchClub()
  }

  const publishAnnouncement = async () => {
    if (!announcement.trim()) return
    await api.post(`/api/clubs/${clubId}/announcements`, {
      title: '群公告',
      content: announcement,
    })
    await fetchClub()
    Taro.showToast({ title: '公告已发布', icon: 'success' })
  }

  const createClubGame = async () => {
    const game = await api.post<{ id: string }>(`/api/clubs/${clubId}/games`, {
      title: gameTitle || `${club?.name} 固定局`,
      scheduledTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    })
    Taro.navigateTo({ url: `/pages/games/detail?id=${game.id}` })
  }

  if (!club) {
    return <View className={styles.loading}>加载中...</View>
  }

  const canManage = club.myRole === 'OWNER' || club.myRole === 'ADMIN'

  return (
    <View className={styles.page}>
      <View className={styles.header}>
        <Text className={styles.title}>{club.name}</Text>
        <Text className={styles.subtitle}>{club.city || '同城'} · {club.memberCount}/{club.memberLimit} 人 · {club.isJoined ? '已加入' : '未加入'}</Text>
      </View>

      {!club.isJoined && (
        <View className={styles.panel}>
          <Button className={styles.primaryBtn} onClick={joinClub}>加入俱乐部</Button>
        </View>
      )}

      <View className={styles.panel}>
        <Text className={styles.panelTitle}>公告</Text>
        <Text className={styles.clubDesc}>{club.announcement || '暂无公告'}</Text>
        {canManage && (
          <>
            <Input className={styles.input} value={announcement} placeholder='发布群公告' onInput={event => setAnnouncement(event.detail.value)} />
            <Button className={styles.primaryBtn} onClick={publishAnnouncement}>发布公告</Button>
          </>
        )}
      </View>

      {club.isJoined && (
        <View className={styles.panel}>
          <Text className={styles.panelTitle}>固定玩法快速约局</Text>
          <Input className={styles.input} value={gameTitle} placeholder='组局标题' onInput={event => setGameTitle(event.detail.value)} />
          <Button className={styles.primaryBtn} onClick={createClubGame}>发起群内组局</Button>
        </View>
      )}

      <View className={styles.panel}>
        <Text className={styles.panelTitle}>成员</Text>
        {(club.members || []).map(member => (
          <View key={member.id} className={styles.memberRow}>
            <View className={styles.avatar}>{member.displayName?.charAt(0) || '?'}</View>
            <View className={styles.memberInfo}>
              <Text className={styles.memberName}>{member.displayName || member.user?.nickname || '麻友'}</Text>
              <Text className={styles.clubMeta}>{member.role}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}
