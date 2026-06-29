import { View, Text, Picker } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useRef, useState } from 'react'
import api from '../../utils/request'
import { defaultPlatformOptionGroups, loadPlatformOptionGroups, PlatformOptionGroups } from '../../utils/platformOptions'
import styles from './RandomMatchModal.module.scss'

interface MatchRegion {
  provinceCode?: string
  cityCode?: string
  districtCode?: string
}

interface RandomMatchModalProps {
  visible: boolean
  onClose: () => void
  onSuccess: (gameId: string) => void
  onJoined: () => void
  matchRegion?: MatchRegion | null
}

type QuickMode = string

interface HiddenCriteria {
  gender?: string | null
  skillLevel?: string | null
  personalityTags?: string[]
  playStyleTags?: string[]
  activeTimeTags?: string[]
  preferredGameTypes?: string[]
  lifestyleTags?: string[]
}

interface QuickModeOption {
  value: QuickMode
  title: string
  desc: string
  gameType?: string
  hidden: HiddenCriteria
}

interface QuickTemplateResponse {
  id: string
  name: string
  quickMode?: string | null
  title?: string | null
  gameType?: string | null
  gender?: string | null
  skillLevel?: string | null
  description?: string | null
  matchDescription?: string | null
  personalityTags?: string[]
  playStyleTags?: string[]
  activeTimeTags?: string[]
  preferredGameTypes?: string[]
  lifestyleTags?: string[]
}

const gameTypes = [
  { value: 'SICHUAN', label: '四川麻将' },
  { value: 'GUOBIAO', label: '国标麻将' },
  { value: 'GUANGDONG', label: '广东麻将' },
  { value: 'OTHER', label: '其他玩法' }
]

const defaultQuickModes: QuickModeOption[] = [
  {
    value: 'familiar',
    title: '熟人局',
    desc: '优先匹配好友、靠谱、同区麻友',
    gameType: 'SICHUAN',
    hidden: {
      personalityTags: ['reliable', 'friendly'],
      preferredGameTypes: ['SICHUAN'],
      lifestyleTags: ['nearby_only']
    }
  },
  {
    value: 'newbie',
    title: '新手局',
    desc: '节奏慢一点，适合新手和轻松局',
    gameType: 'SICHUAN',
    hidden: {
      skillLevel: 'BEGINNER',
      personalityTags: ['patient', 'friendly'],
      playStyleTags: ['slow', 'casual'],
      preferredGameTypes: ['SICHUAN']
    }
  },
  {
    value: 'casual',
    title: '休闲局',
    desc: '轻松好聊，娱乐为主，不赶节奏',
    gameType: 'GUOBIAO',
    hidden: {
      personalityTags: ['friendly', 'humorous'],
      playStyleTags: ['casual', 'talkative'],
      preferredGameTypes: ['GUOBIAO'],
      lifestyleTags: ['alcohol_ok']
    }
  },
  {
    value: 'competitive',
    title: '竞技局',
    desc: '认真打牌，节奏更快，胜负更明确',
    gameType: 'GUANGDONG',
    hidden: {
      skillLevel: 'EXPERT',
      playStyleTags: ['competitive', 'fast', 'aggressive'],
      personalityTags: ['fair'],
      preferredGameTypes: ['GUANGDONG']
    }
  }
]

export default function RandomMatchModal({ visible, onClose, onSuccess, onJoined, matchRegion }: RandomMatchModalProps) {
  const [quickMode, setQuickMode] = useState<QuickMode>('familiar')
  const [quickModes, setQuickModes] = useState<QuickModeOption[]>(defaultQuickModes)
  const [gameType, setGameType] = useState(gameTypes[0].value)
  const [gameTypeIndex, setGameTypeIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const submittingRef = useRef(false)
  const [optionGroups, setOptionGroups] = useState(defaultPlatformOptionGroups)

  useEffect(() => {
    if (visible) {
      loadModalData()
    }
  }, [visible])

  const selectedMode = quickModes.find(item => item.value === quickMode) || quickModes[0]
  const gameTypeOptions = optionGroups.gameTypes.length ? optionGroups.gameTypes : gameTypes

  const loadModalData = async () => {
    const groups = await loadPlatformOptionGroups()
    setOptionGroups(groups)
    loadQuickTemplates()
    loadUserProfile(groups)
  }

  const loadQuickTemplates = async () => {
    try {
      const res = await api.get<{ templates: QuickTemplateResponse[] }>('/api/game-templates/quick', {}, { showError: false })
      const nextModes = (res.templates || [])
        .map(mapQuickTemplate)
        .filter((item): item is QuickModeOption => Boolean(item))

      if (nextModes.length) {
        setQuickModes(nextModes)
        if (!nextModes.some(item => item.value === quickMode)) {
          setQuickMode(nextModes[0].value)
        }
      }
    } catch (error) {
      setQuickModes(defaultQuickModes)
      if (!defaultQuickModes.some(item => item.value === quickMode)) {
        setQuickMode(defaultQuickModes[0].value)
      }
    }
  }

  const loadUserProfile = async (groups: PlatformOptionGroups = optionGroups) => {
    const nextGameTypeOptions = groups.gameTypes.length ? groups.gameTypes : gameTypes
    try {
      const res = await api.get<{ user: { gamePreference?: string } }>('/api/users/profile', {}, { showError: false })
      const preferredGameType = res.user?.gamePreference
      const nextIndex = nextGameTypeOptions.findIndex(item => item.value === preferredGameType)
      if (nextIndex >= 0) {
        setGameTypeIndex(nextIndex)
        setGameType(nextGameTypeOptions[nextIndex].value)
      }
    } catch (error) {
      const userInfo = Taro.getStorageSync('userInfo') as { gamePreference?: string } | null
      const nextIndex = nextGameTypeOptions.findIndex(item => item.value === userInfo?.gamePreference)
      if (nextIndex >= 0) {
        setGameTypeIndex(nextIndex)
        setGameType(nextGameTypeOptions[nextIndex].value)
      }
    }
  }

  const handleGameTypeChange = (e) => {
    const nextIndex = Number(e.detail.value)
    setGameTypeIndex(nextIndex)
    setGameType(gameTypeOptions[nextIndex].value)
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
      const hidden = selectedMode.hidden || {}
      const preferredGameTypes = Array.from(new Set([
        gameType,
        ...(hidden.preferredGameTypes || [])
      ].filter(Boolean)))

      const res = await api.post<{ matchId: string; gameId?: string; matched: boolean }>('/api/matching/condition', {
        quickMode,
        ...hidden,
        provinceCode: matchRegion.provinceCode,
        cityCode: matchRegion.cityCode,
        districtCode: matchRegion.districtCode,
        gameType,
        preferredGameTypes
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
    <View className={styles['random-match-overlay']} onClick={onClose}>
      <View className={styles['random-match-container']} onClick={(e) => e.stopPropagation()}>
        <View className={styles['modal-header']}>
          <Text className={styles['modal-title']}>快速凑局</Text>
          <Text className={styles['modal-close']} onClick={onClose}>×</Text>
        </View>

        <View className={styles['modal-body']}>
          <View className={styles['form-item']}>
            <Text className={styles['form-label']}>麻将类型</Text>
            <Picker mode='selector' range={gameTypeOptions} rangeKey='label' value={gameTypeIndex} onChange={handleGameTypeChange}>
              <View className={styles['picker-value']}>
                <Text>{gameTypeOptions[gameTypeIndex]?.label || '请选择'}</Text>
                <Text className={styles['picker-arrow']}>›</Text>
              </View>
            </Picker>
          </View>

          <View className={styles['quick-mode-list']}>
            {quickModes.map(mode => (
              <View
                key={mode.value}
                className={`${styles['quick-mode']} ${quickMode === mode.value ? styles.active : ''}`}
                onClick={() => setQuickMode(mode.value)}
              >
                <View className={styles['quick-dot']} />
                <View className={styles['quick-main']}>
                  <Text className={styles['quick-title']}>{mode.title}</Text>
                  <Text className={styles['quick-desc']}>{mode.desc}</Text>
                </View>
              </View>
            ))}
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

function mapQuickTemplate(template: QuickTemplateResponse): QuickModeOption | null {
  const value = template.quickMode || template.id
  if (!value) return null

  return {
    value,
    title: template.name || template.title || '快速局',
    desc: template.description || template.matchDescription || '按平台模板自动匹配合适麻友',
    gameType: template.gameType || undefined,
    hidden: {
      gender: template.gender || undefined,
      skillLevel: template.skillLevel || undefined,
      personalityTags: template.personalityTags || [],
      playStyleTags: template.playStyleTags || [],
      activeTimeTags: template.activeTimeTags || [],
      preferredGameTypes: template.preferredGameTypes?.length
        ? template.preferredGameTypes
        : template.gameType
          ? [template.gameType]
          : [],
      lifestyleTags: template.lifestyleTags || []
    }
  }
}
