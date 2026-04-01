import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import api from '../../utils/request'
import styles from './MatchingStatusModal.module.scss'

interface MatchingStatus {
  id: string
  type: 'random' | 'condition'
  gameType?: string
  provinceCode?: string
  cityCode?: string
  districtCode?: string
  gender?: string
  skillLevel?: string
  personalityTags?: string[]
  createdAt: string
}

interface MatchingStatusModalProps {
  visible: boolean
  matchingStatus: MatchingStatus | null
  onClose: () => void
  onCancelled: () => void
}

const gameTypeMap: Record<string, string> = {
  SICHUAN: '四川麻将',
  GUANGDONG: '广东麻将',
  BEIJING: '北京麻将',
  SHANGHAI: '上海麻将',
  WUHAN: '武汉麻将',
  CHANGSHA: '长沙麻将',
  OTHER: '其他'
}

const genderMap: Record<string, string> = {
  male: '男',
  female: '女'
}

const skillLevelMap: Record<string, string> = {
  BEGINNER: '新手',
  INTERMEDIATE: '中等',
  ADVANCED: '高手',
  EXPERT: '专家'
}

const personalityTagMap: Record<string, string> = {
  friendly: '友善',
  patient: '耐心',
  honest: '诚信',
  generous: '大方',
  calm: '沉稳',
  humorous: '幽默',
  polite: '礼貌',
  fair: '公正'
}

export default function MatchingStatusModal({ visible, matchingStatus, onClose, onCancelled }: MatchingStatusModalProps) {
  const [cancelling, setCancelling] = useState(false)

  const handleCancel = async () => {
    if (!matchingStatus) return
    
    try {
      setCancelling(true)
      await api.post('/api/matching/cancel')
      Taro.showToast({ title: '已取消匹配', icon: 'success' })
      onCancelled()
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '取消失败', icon: 'none' })
    } finally {
      setCancelling(false)
    }
  }

  if (!visible || !matchingStatus) return null

  const getGameTypeName = (code?: string) => {
    if (!code) return '不限'
    return gameTypeMap[code] || code
  }

  return (
    <View className={styles['matching-overlay']} onClick={onClose}>
      <View className={styles['matching-container']} onClick={(e) => e.stopPropagation()}>
        <View className={styles['modal-header']}>
          <Text className={styles['modal-title']}>正在匹配中...</Text>
          <Text className={styles['modal-close']} onClick={onClose}>×</Text>
        </View>
        
        <View className={styles['modal-body']}>
          <View className={styles['matching-animation']}>
            <View className={styles['matching-spinner']} />
            <Text className={styles['matching-text']}>正在为您寻找合适的麻友</Text>
          </View>

          <View className={styles['condition-section']}>
            <Text className={styles['condition-title']}>匹配条件</Text>
            
            <View className={styles['condition-list']}>
              <View className={styles['condition-item']}>
                <Text className={styles['condition-label']}>匹配类型</Text>
                <Text className={styles['condition-value']}>
                  {matchingStatus.type === 'random' ? '随机匹配' : '条件匹配'}
                </Text>
              </View>

              {matchingStatus.gameType && (
                <View className={styles['condition-item']}>
                  <Text className={styles['condition-label']}>麻将种类</Text>
                  <Text className={styles['condition-value']}>{getGameTypeName(matchingStatus.gameType)}</Text>
                </View>
              )}

              {matchingStatus.type === 'random' && matchingStatus.districtCode && (
                <View className={styles['condition-item']}>
                  <Text className={styles['condition-label']}>地区</Text>
                  <Text className={styles['condition-value']}>已选择地区</Text>
                </View>
              )}

              {matchingStatus.type === 'condition' && (
                <>
                  {matchingStatus.gender && (
                    <View className={styles['condition-item']}>
                      <Text className={styles['condition-label']}>性别</Text>
                      <Text className={styles['condition-value']}>{genderMap[matchingStatus.gender] || '不限'}</Text>
                    </View>
                  )}

                  {matchingStatus.skillLevel && (
                    <View className={styles['condition-item']}>
                      <Text className={styles['condition-label']}>技术水平</Text>
                      <Text className={styles['condition-value']}>{skillLevelMap[matchingStatus.skillLevel] || '不限'}</Text>
                    </View>
                  )}

                  {matchingStatus.personalityTags && matchingStatus.personalityTags.length > 0 && (
                    <View className={styles['condition-item']}>
                      <Text className={styles['condition-label']}>性格标签</Text>
                      <Text className={styles['condition-value']}>
                        {matchingStatus.personalityTags.map(t => personalityTagMap[t] || t).join('、')}
                      </Text>
                    </View>
                  )}
                </>
              )}
            </View>
          </View>
        </View>
        
        <View className={styles['modal-footer']}>
          <View 
            className={`${styles['cancel-btn']} ${cancelling ? styles.disabled : ''}`}
            onClick={() => !cancelling && handleCancel()}
          >
            {cancelling ? '取消中...' : '取消匹配'}
          </View>
        </View>
      </View>
    </View>
  )
}
