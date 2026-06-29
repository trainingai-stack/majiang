import { View, Text } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { CreditRecord } from '../../types'
import api from '../../utils/request'
import { formatTime, getCreditLevel } from '../../utils/format'
import styles from './credit.module.scss'

interface CreditResponse {
  creditScore: number
  records: CreditRecord[]
}

export default function UserCreditPage() {
  const [creditScore, setCreditScore] = useState(100)
  const [records, setRecords] = useState<CreditRecord[]>([])
  const [loading, setLoading] = useState(true)

  useDidShow(() => {
    fetchCreditRecords()
  })

  const fetchCreditRecords = async () => {
    try {
      setLoading(true)
      const res = await api.get<CreditResponse>('/api/reports/credit-records')
      setCreditScore(res.creditScore)
      setRecords(res.records || [])
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const creditInfo = getCreditLevel(creditScore)

  return (
    <View className={styles['credit-page']}>
      <View className={styles.header}>
        <Text className={styles.title}>信用记录</Text>
        <Text className={styles.subtitle}>组局、邀请和私聊会参考信用分限制</Text>
      </View>

      <View className={styles['score-card']}>
        <View>
          <Text className={styles['score-label']}>当前信用分</Text>
          <Text className={styles['score-value']}>{creditScore}</Text>
        </View>
        <View className={styles.level} style={{ background: creditInfo.color + '18', color: creditInfo.color }}>
          {creditInfo.level}
        </View>
      </View>

      {loading ? (
        <View className={styles.loading}>加载中...</View>
      ) : records.length === 0 ? (
        <View className={styles['empty-state']}>
          <Text className={styles['empty-title']}>暂无信用变动</Text>
          <Text className={styles['empty-text']}>保持良好牌品，信用分会持续作为组局信任依据。</Text>
        </View>
      ) : (
        <View className={styles['record-list']}>
          {records.map(record => (
            <View key={record.id} className={styles['record-card']}>
              <View className={styles['record-main']}>
                <Text className={styles['record-reason']}>{record.reason}</Text>
                <Text className={styles['record-time']}>{formatTime(record.createdAt)}</Text>
              </View>
              <View className={styles['record-side']}>
                <Text className={`${styles.delta} ${record.delta >= 0 ? styles.positive : styles.negative}`}>
                  {record.delta >= 0 ? '+' : ''}{record.delta}
                </Text>
                <Text className={styles['score-after']}>剩余 {record.scoreAfter}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
