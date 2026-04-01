import { View, Text } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Blacklist } from '../../types'
import api from '../../utils/request'
import styles from './blacklist.module.scss'

export default function BlacklistPage() {
  const [blacklist, setBlacklist] = useState<Blacklist[]>([])
  const [loading, setLoading] = useState(true)

  useDidShow(() => {
    fetchBlacklist()
  })

  const fetchBlacklist = async () => {
    try {
      setLoading(true)
      const res = await api.get<Blacklist[]>('/api/users/blacklist')
      setBlacklist(res || [])
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleRemove = async (targetId: string) => {
    const { confirm } = await Taro.showModal({
      title: '确认移出',
      content: '确定要将该用户移出黑名单吗？'
    })
    
    if (confirm) {
      try {
        await api.delete(`/api/users/blacklist/${targetId}`)
        Taro.showToast({ title: '已移出', icon: 'success' })
        fetchBlacklist()
      } catch (error) {
        console.error(error)
      }
    }
  }

  return (
    <View className={styles['blacklist-page']}>
      {loading ? (
        <View className={styles.loading}>加载中...</View>
      ) : blacklist.length === 0 ? (
        <View className={styles['empty-state']}>
          <Text className={styles['empty-icon']}>🚫</Text>
          <Text className={styles['empty-text']}>黑名单为空</Text>
        </View>
      ) : (
        <View className={styles.blacklist}>
          {blacklist.map(item => (
            <View key={item.id} className={styles['blacklist-item']}>
              <View className={styles['user-info']}>
                <View className={styles.avatar}>
                  <Text>{item.target?.nickname?.charAt(0) || '?'}</Text>
                </View>
                <View className={styles.info}>
                  <Text className={styles.nickname}>{item.target?.nickname || '未知用户'}</Text>
                  {item.reason && <Text className={styles.reason}>原因：{item.reason}</Text>}
                </View>
              </View>
              <View className={styles['remove-btn']} onClick={() => handleRemove(item.targetId)}>
                移出
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
