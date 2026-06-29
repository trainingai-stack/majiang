import { View, Text, Input, Image, Button } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { AvatarAudit } from '../../types'
import api from '../../utils/request'
import styles from './avatar-audit.module.scss'

export default function AvatarAuditPage() {
  const [avatarUrl, setAvatarUrl] = useState('')
  const [reviewKey, setReviewKey] = useState('')
  const [audits, setAudits] = useState<AvatarAudit[]>([])
  const [loading, setLoading] = useState(false)

  useDidShow(() => {
    fetchAudits()
  })

  const fetchAudits = async () => {
    const res = await api.get<{ audits: AvatarAudit[] }>('/api/users/avatar-verifications/my', undefined, { showError: false })
    setAudits(res.audits || [])
  }

  const submitAudit = async () => {
    if (!avatarUrl.trim()) {
      Taro.showToast({ title: '请输入头像地址', icon: 'none' })
      return
    }
    try {
      setLoading(true)
      await api.post('/api/users/avatar-verifications', { avatarUrl })
      setAvatarUrl('')
      await fetchAudits()
      Taro.showToast({ title: '已提交审核', icon: 'success' })
    } finally {
      setLoading(false)
    }
  }

  const review = async (auditId: string, decision: 'APPROVE' | 'REJECT') => {
    if (!reviewKey.trim()) {
      Taro.showToast({ title: '请输入审核 key', icon: 'none' })
      return
    }
    await api.post(`/api/users/avatar-verifications/${auditId}/review`, {
      decision,
      reviewKey,
      reason: decision === 'REJECT' ? '头像不符合真人规范' : '',
    })
    await fetchAudits()
    Taro.showToast({ title: decision === 'APPROVE' ? '已通过' : '已拒绝', icon: 'success' })
  }

  return (
    <View className={styles.page}>
      <View className={styles.header}>
        <Text className={styles.title}>真人头像审核</Text>
        <Text className={styles.subtitle}>提交清晰头像，审核通过后在资料、推荐、聊天和组局场景展示可信标识。</Text>
      </View>

      <View className={styles.panel}>
        <Text className={styles.panelTitle}>提交头像</Text>
        <Input className={styles.input} placeholder='头像图片 URL' value={avatarUrl} onInput={event => setAvatarUrl(event.detail.value)} />
        {avatarUrl ? <Image className={styles.preview} src={avatarUrl} mode='aspectFill' /> : null}
        <Button className={styles.primaryBtn} loading={loading} onClick={submitAudit}>提交审核</Button>
      </View>

      <View className={styles.panel}>
        <Text className={styles.panelTitle}>审核记录</Text>
        <Input className={styles.input} placeholder='本地审核 key，可由管理员使用' value={reviewKey} onInput={event => setReviewKey(event.detail.value)} />
        {audits.length === 0 ? (
          <View className={styles.empty}>暂无审核记录</View>
        ) : audits.map(audit => (
          <View key={audit.id} className={styles.auditCard}>
            <Image className={styles.thumb} src={audit.avatarUrl} mode='aspectFill' />
            <View className={styles.auditInfo}>
              <Text className={styles.auditStatus}>{statusText(audit.status)}</Text>
              <Text className={styles.auditMeta}>{audit.reason || audit.createdAt}</Text>
            </View>
            {audit.status === 'PENDING' && (
              <View className={styles.auditActions}>
                <Button className={styles.smallBtn} onClick={() => review(audit.id, 'APPROVE')}>通过</Button>
                <Button className={styles.dangerBtn} onClick={() => review(audit.id, 'REJECT')}>拒绝</Button>
              </View>
            )}
          </View>
        ))}
      </View>
    </View>
  )
}

function statusText(status: string) {
  const text: Record<string, string> = {
    PENDING: '待审核',
    APPROVED: '已通过',
    REJECTED: '已拒绝',
  }
  return text[status] || status
}
