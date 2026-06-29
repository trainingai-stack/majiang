import api from './request'
import { GameType } from '../types'

export interface OptionItem {
  value: string
  label: string
}

export interface PlatformOptionGroups {
  gameTypes: OptionItem[]
  personalityTags: OptionItem[]
  playStyleTags: OptionItem[]
  activeTimeTags: OptionItem[]
  lifestyleTags: OptionItem[]
}

export const defaultPlatformOptionGroups: PlatformOptionGroups = {
  gameTypes: [
    { value: GameType.SICHUAN, label: '四川麻将' },
    { value: GameType.GUOBIAO, label: '国标麻将' },
    { value: GameType.GUANGDONG, label: '广东麻将' },
    { value: GameType.OTHER, label: '其他玩法' }
  ],
  personalityTags: [
    { value: 'friendly', label: '友善' },
    { value: 'patient', label: '耐心' },
    { value: 'honest', label: '诚信' },
    { value: 'calm', label: '沉稳' },
    { value: 'humorous', label: '幽默' },
    { value: 'polite', label: '礼貌' },
    { value: 'fair', label: '公正' },
    { value: 'reliable', label: '靠谱' }
  ],
  playStyleTags: [
    { value: 'fast', label: '节奏快' },
    { value: 'slow', label: '慢节奏' },
    { value: 'defensive', label: '稳健防守' },
    { value: 'aggressive', label: '进攻型' },
    { value: 'casual', label: '娱乐为主' },
    { value: 'competitive', label: '认真竞技' },
    { value: 'talkative', label: '爱聊天' },
    { value: 'quiet', label: '安静打牌' }
  ],
  activeTimeTags: [
    { value: 'weekday_morning', label: '工作日上午' },
    { value: 'weekday_afternoon', label: '工作日下午' },
    { value: 'weekday_evening', label: '工作日晚上' },
    { value: 'weekend_daytime', label: '周末白天' },
    { value: 'weekend_evening', label: '周末晚上' },
    { value: 'late_night', label: '夜猫子' }
  ],
  lifestyleTags: [
    { value: 'non_smoking', label: '不抽烟' },
    { value: 'smoking_ok', label: '可接受抽烟' },
    { value: 'no_alcohol', label: '不喝酒' },
    { value: 'alcohol_ok', label: '可小酌' },
    { value: 'clean', label: '爱干净' },
    { value: 'nearby_only', label: '只约附近' }
  ]
}

export async function loadPlatformOptionGroups() {
  try {
    const res = await api.get<{ options?: Record<string, OptionItem[]> }>('/api/platform-options', {}, { showError: false })
    const options = res.options || {}
    return {
      gameTypes: withFallback(options.game_type, defaultPlatformOptionGroups.gameTypes),
      personalityTags: withFallback(options.personality_tag, defaultPlatformOptionGroups.personalityTags),
      playStyleTags: withFallback(options.play_style_tag, defaultPlatformOptionGroups.playStyleTags),
      activeTimeTags: withFallback(options.active_time_tag, defaultPlatformOptionGroups.activeTimeTags),
      lifestyleTags: withFallback(options.lifestyle_tag, defaultPlatformOptionGroups.lifestyleTags)
    }
  } catch {
    return defaultPlatformOptionGroups
  }
}

export function labelFromOptions(options: OptionItem[], value?: string | null) {
  if (!value) return ''
  return options.find(item => item.value === value)?.label || value
}

function withFallback(options: OptionItem[] | undefined, fallback: OptionItem[]) {
  const normalized = (options || [])
    .map(item => ({ value: String(item.value || ''), label: String(item.label || '') }))
    .filter(item => item.value && item.label)
  return normalized.length ? normalized : fallback
}
