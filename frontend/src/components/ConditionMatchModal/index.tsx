import { View, Text, Picker } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import api from '../../utils/request'
import styles from './ConditionMatchModal.module.scss'

interface ConditionMatchModalProps {
  visible: boolean
  onClose: () => void
  onSuccess: (gameId: string) => void
  onJoined: () => void
}

const genderOptions = [
  { value: '', label: '不限' },
  { value: 'male', label: '男' },
  { value: 'female', label: '女' }
]

const gameTypes = [
  { value: '', label: '不限' },
  { value: 'SICHUAN', label: '四川麻将' },
  { value: 'GUANGDONG', label: '广东麻将' },
  { value: 'BEIJING', label: '北京麻将' },
  { value: 'SHANGHAI', label: '上海麻将' },
  { value: 'WUHAN', label: '武汉麻将' },
  { value: 'CHANGSHA', label: '长沙麻将' },
  { value: 'OTHER', label: '其他' }
]

const skillLevels = [
  { value: '', label: '不限' },
  { value: 'BEGINNER', label: '新手' },
  { value: 'INTERMEDIATE', label: '中等' },
  { value: 'ADVANCED', label: '高手' },
  { value: 'EXPERT', label: '专家' }
]

const personalityTags = [
  { value: 'friendly', label: '友善' },
  { value: 'patient', label: '耐心' },
  { value: 'honest', label: '诚信' },
  { value: 'generous', label: '大方' },
  { value: 'calm', label: '沉稳' },
  { value: 'humorous', label: '幽默' },
  { value: 'polite', label: '礼貌' },
  { value: 'fair', label: '公正' }
]

export default function ConditionMatchModal({ visible, onClose, onSuccess, onJoined }: ConditionMatchModalProps) {
  const [gender, setGender] = useState('')
  const [genderIndex, setGenderIndex] = useState(0)
  const [gameType, setGameType] = useState('')
  const [gameTypeIndex, setGameTypeIndex] = useState(0)
  const [skillLevel, setSkillLevel] = useState('')
  const [skillLevelIndex, setSkillLevelIndex] = useState(0)
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (visible) {
      loadUserProfile()
    }
  }, [visible])

  const loadUserProfile = async () => {
    try {
      const res = await api.get<{ user: any }>('/api/users/profile')
      const user = res.user
      
      if (user.gender) {
        const idx = genderOptions.findIndex(g => g.value === user.gender)
        if (idx >= 0) {
          setGenderIndex(idx)
          setGender(genderOptions[idx].value)
        }
      }
      
      if (user.gamePreference) {
        const idx = gameTypes.findIndex(t => t.value === user.gamePreference)
        if (idx >= 0) {
          setGameTypeIndex(idx)
          setGameType(gameTypes[idx].value)
        }
      }
      
      if (user.skillLevel) {
        const idx = skillLevels.findIndex(s => s.value === user.skillLevel)
        if (idx >= 0) {
          setSkillLevelIndex(idx)
          setSkillLevel(skillLevels[idx].value)
        }
      }
    } catch (error) {
      console.error(error)
    }
  }

  const handleGenderChange = (e) => {
    const idx = e.detail.value
    setGenderIndex(idx)
    setGender(genderOptions[idx].value)
  }

  const handleGameTypeChange = (e) => {
    const idx = e.detail.value
    setGameTypeIndex(idx)
    setGameType(gameTypes[idx].value)
  }

  const handleSkillLevelChange = (e) => {
    const idx = e.detail.value
    setSkillLevelIndex(idx)
    setSkillLevel(skillLevels[idx].value)
  }

  const toggleTag = (tagValue: string) => {
    setSelectedTags(prev => {
      if (prev.includes(tagValue)) {
        return prev.filter(t => t !== tagValue)
      } else {
        return [...prev, tagValue]
      }
    })
  }

  const handleConfirm = async () => {
    try {
      setLoading(true)
      const res = await api.post<{ matchId: string; gameId?: string; matched: boolean }>('/api/matching/condition', {
        gender: gender || undefined,
        gameType: gameType || undefined,
        skillLevel: skillLevel || undefined,
        personalityTags: selectedTags.length > 0 ? selectedTags : undefined
      })
      
      if (res.matched && res.gameId) {
        onSuccess(res.gameId)
      } else {
        Taro.showToast({ title: '已加入匹配池', icon: 'success' })
        setTimeout(() => {
          onJoined()
        }, 500)
      }
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '匹配失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  if (!visible) return null

  return (
    <View className={styles['condition-match-overlay']} onClick={onClose}>
      <View className={styles['condition-match-container']} onClick={(e) => e.stopPropagation()}>
        <View className={styles['modal-header']}>
          <Text className={styles['modal-title']}>条件匹配</Text>
          <Text className={styles['modal-close']} onClick={onClose}>×</Text>
        </View>
        
        <View className={styles['modal-body']}>
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>性别</Text>
            <Picker mode='selector' range={genderOptions} rangeKey='label' value={genderIndex} onChange={handleGenderChange}>
              <View className={styles['picker-value']}>
                <Text>{genderOptions[genderIndex]?.label || '请选择'}</Text>
                <Text className={styles['picker-arrow']}>›</Text>
              </View>
            </Picker>
          </View>
          
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>麻将种类</Text>
            <Picker mode='selector' range={gameTypes} rangeKey='label' value={gameTypeIndex} onChange={handleGameTypeChange}>
              <View className={styles['picker-value']}>
                <Text>{gameTypes[gameTypeIndex]?.label || '请选择'}</Text>
                <Text className={styles['picker-arrow']}>›</Text>
              </View>
            </Picker>
          </View>
          
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>技术水平</Text>
            <Picker mode='selector' range={skillLevels} rangeKey='label' value={skillLevelIndex} onChange={handleSkillLevelChange}>
              <View className={styles['picker-value']}>
                <Text>{skillLevels[skillLevelIndex]?.label || '请选择'}</Text>
                <Text className={styles['picker-arrow']}>›</Text>
              </View>
            </Picker>
          </View>
          
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>性格标签</Text>
            <View className={styles['tag-list']}>
              {personalityTags.map(tag => (
                <View
                  key={tag.value}
                  className={`${styles['tag-item']} ${selectedTags.includes(tag.value) ? styles.active : ''}`}
                  onClick={() => toggleTag(tag.value)}
                >
                  <Text>{tag.label}</Text>
                </View>
              ))}
            </View>
          </View>
          
          <View className={styles['form-tip']}>
            <Text>将根据您设置的条件匹配符合条件的麻友</Text>
          </View>
        </View>
        
        <View className={styles['modal-footer']}>
          <Text className={styles['btn-cancel']} onClick={onClose}>取消</Text>
          <Text className={`${styles['btn-confirm']} ${loading ? styles.disabled : ''}`} onClick={handleConfirm}>
            {loading ? '匹配中...' : '开始匹配'}
          </Text>
        </View>
      </View>
    </View>
  )
}
