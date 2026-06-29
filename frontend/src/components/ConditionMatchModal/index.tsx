import { View, Text, Picker } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect, useRef } from 'react'
import api from '../../utils/request'
import { defaultPlatformOptionGroups, loadPlatformOptionGroups, PlatformOptionGroups } from '../../utils/platformOptions'
import styles from './ConditionMatchModal.module.scss'

interface MatchRegion {
  provinceCode?: string
  cityCode?: string
  districtCode?: string
}

interface ConditionMatchModalProps {
  visible: boolean
  onClose: () => void
  onSuccess: (gameId: string) => void
  onJoined: () => void
  matchRegion?: MatchRegion | null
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
  { value: 'calm', label: '沉稳' },
  { value: 'humorous', label: '幽默' },
  { value: 'polite', label: '礼貌' },
  { value: 'fair', label: '公正' },
  { value: 'reliable', label: '靠谱' }
]

const playStyleTags = [
  { value: 'fast', label: '节奏快' },
  { value: 'slow', label: '慢节奏' },
  { value: 'defensive', label: '稳健防守' },
  { value: 'aggressive', label: '进攻型' },
  { value: 'casual', label: '娱乐为主' },
  { value: 'competitive', label: '认真竞技' },
  { value: 'talkative', label: '爱聊天' },
  { value: 'quiet', label: '安静打牌' }
]

const activeTimeTags = [
  { value: 'weekday_morning', label: '工作日上午' },
  { value: 'weekday_afternoon', label: '工作日下午' },
  { value: 'weekday_evening', label: '工作日晚间' },
  { value: 'weekend_daytime', label: '周末白天' },
  { value: 'weekend_evening', label: '周末晚上' },
  { value: 'late_night', label: '夜猫子' }
]

const preferredGameTypeTags = [
  { value: 'SICHUAN', label: '四川麻将' },
  { value: 'GUOBIAO', label: '国标麻将' },
  { value: 'GUANGDONG', label: '广东麻将' },
  { value: 'OTHER', label: '其他玩法' }
]

const lifestyleTags = [
  { value: 'non_smoking', label: '不抽烟' },
  { value: 'smoking_ok', label: '可接受抽烟' },
  { value: 'no_alcohol', label: '不喝酒' },
  { value: 'alcohol_ok', label: '可小酌' },
  { value: 'clean', label: '爱干净' },
  { value: 'nearby_only', label: '只约附近' }
]

export default function ConditionMatchModal({ visible, onClose, onSuccess, onJoined, matchRegion }: ConditionMatchModalProps) {
  const [gender, setGender] = useState('')
  const [genderIndex, setGenderIndex] = useState(0)
  const [gameType, setGameType] = useState('')
  const [gameTypeIndex, setGameTypeIndex] = useState(0)
  const [skillLevel, setSkillLevel] = useState('')
  const [skillLevelIndex, setSkillLevelIndex] = useState(0)
  const [selectedPersonalityTags, setSelectedPersonalityTags] = useState<string[]>([])
  const [selectedPlayStyleTags, setSelectedPlayStyleTags] = useState<string[]>([])
  const [selectedActiveTimeTags, setSelectedActiveTimeTags] = useState<string[]>([])
  const [selectedPreferredGameTypes, setSelectedPreferredGameTypes] = useState<string[]>([])
  const [selectedLifestyleTags, setSelectedLifestyleTags] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const submittingRef = useRef(false)
  const [optionGroups, setOptionGroups] = useState(defaultPlatformOptionGroups)
  const gameTypeOptions = [{ value: '', label: '不限' }, ...optionGroups.gameTypes]

  useEffect(() => {
    if (visible) {
      loadModalData()
    }
  }, [visible])

  const loadModalData = async () => {
    const groups = await loadPlatformOptionGroups()
    setOptionGroups(groups)
    await loadUserProfile(groups)
  }

  const loadUserProfile = async (groups: PlatformOptionGroups = optionGroups) => {
    try {
      const res = await api.get<{ user: any }>('/api/users/profile')
      const user = res.user
      const nextGameTypeOptions = [{ value: '', label: '不限' }, ...groups.gameTypes]
      
      if (user.gender) {
        const idx = genderOptions.findIndex(g => g.value === user.gender)
        if (idx >= 0) {
          setGenderIndex(idx)
          setGender(genderOptions[idx].value)
        }
      }
      
      if (user.gamePreference) {
        const idx = nextGameTypeOptions.findIndex(t => t.value === user.gamePreference)
        if (idx >= 0) {
          setGameTypeIndex(idx)
          setGameType(nextGameTypeOptions[idx].value)
        }
      }
      
      if (user.skillLevel) {
        const idx = skillLevels.findIndex(s => s.value === user.skillLevel)
        if (idx >= 0) {
          setSkillLevelIndex(idx)
          setSkillLevel(skillLevels[idx].value)
        }
      }
      setSelectedPersonalityTags(user.personalityTags || [])
      setSelectedPlayStyleTags(user.playStyleTags || [])
      setSelectedActiveTimeTags(user.activeTimeTags || [])
      setSelectedPreferredGameTypes(user.preferredGameTypes || [])
      setSelectedLifestyleTags(user.lifestyleTags || [])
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
    setGameType(gameTypeOptions[idx].value)
  }

  const handleSkillLevelChange = (e) => {
    const idx = e.detail.value
    setSkillLevelIndex(idx)
    setSkillLevel(skillLevels[idx].value)
  }

  const toggleTag = (setter: (updater: (prev: string[]) => string[]) => void, tagValue: string) => {
    setter(prev => {
      if (prev.includes(tagValue)) {
        return prev.filter(t => t !== tagValue)
      } else {
        return [...prev, tagValue]
      }
    })
  }

  const handleConfirm = async () => {
    if (submittingRef.current) return

    if (!matchRegion?.districtCode) {
      Taro.showToast({ title: '请先在广场选择区域', icon: 'none' })
      return
    }

    try {
      submittingRef.current = true
      setLoading(true)
      const res = await api.post<{ matchId: string; gameId?: string; matched: boolean }>('/api/matching/condition', {
        provinceCode: matchRegion.provinceCode,
        cityCode: matchRegion.cityCode,
        districtCode: matchRegion.districtCode,
        gender: gender || undefined,
        gameType: gameType || undefined,
        skillLevel: skillLevel || undefined,
        personalityTags: selectedPersonalityTags.length > 0 ? selectedPersonalityTags : undefined,
        playStyleTags: selectedPlayStyleTags.length > 0 ? selectedPlayStyleTags : undefined,
        activeTimeTags: selectedActiveTimeTags.length > 0 ? selectedActiveTimeTags : undefined,
        preferredGameTypes: selectedPreferredGameTypes.length > 0 ? selectedPreferredGameTypes : undefined,
        lifestyleTags: selectedLifestyleTags.length > 0 ? selectedLifestyleTags : undefined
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
      submittingRef.current = false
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
            <Picker mode='selector' range={gameTypeOptions} rangeKey='label' value={gameTypeIndex} onChange={handleGameTypeChange}>
              <View className={styles['picker-value']}>
                <Text>{gameTypeOptions[gameTypeIndex]?.label || '请选择'}</Text>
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
          
          <TagGroup
            title='性格标签'
            options={optionGroups.personalityTags}
            selectedValues={selectedPersonalityTags}
            onToggle={(value) => toggleTag(setSelectedPersonalityTags, value)}
          />

          <TagGroup
            title='打法风格'
            options={optionGroups.playStyleTags}
            selectedValues={selectedPlayStyleTags}
            onToggle={(value) => toggleTag(setSelectedPlayStyleTags, value)}
          />

          <TagGroup
            title='常玩时间'
            options={optionGroups.activeTimeTags}
            selectedValues={selectedActiveTimeTags}
            onToggle={(value) => toggleTag(setSelectedActiveTimeTags, value)}
          />

          <TagGroup
            title='常玩玩法'
            options={optionGroups.gameTypes}
            selectedValues={selectedPreferredGameTypes}
            onToggle={(value) => toggleTag(setSelectedPreferredGameTypes, value)}
          />

          <TagGroup
            title='生活偏好'
            options={optionGroups.lifestyleTags}
            selectedValues={selectedLifestyleTags}
            onToggle={(value) => toggleTag(setSelectedLifestyleTags, value)}
          />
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

function TagGroup({
  title,
  options,
  selectedValues,
  onToggle
}: {
  title: string
  options: Array<{ value: string; label: string }>
  selectedValues: string[]
  onToggle: (value: string) => void
}) {
  return (
    <View className={styles['form-item']}>
      <Text className={styles['form-label']}>{title}</Text>
      <View className={styles['tag-list']}>
        {options.map(tag => (
          <View
            key={tag.value}
            className={`${styles['tag-item']} ${selectedValues.includes(tag.value) ? styles.active : ''}`}
            onClick={() => onToggle(tag.value)}
          >
            <Text>{tag.label}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}
