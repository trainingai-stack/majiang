import { View, Text, Input, Picker, Image } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { User, GameType, SkillLevel } from '../../types'
import api from '../../utils/request'
import { getSkillLevelText } from '../../utils/format'
import { defaultPlatformOptionGroups, labelFromOptions, loadPlatformOptionGroups } from '../../utils/platformOptions'
import styles from './profile.module.scss'

interface ProfileUser extends User {
  personalityTags?: string[]
  playStyleTags?: string[]
  activeTimeTags?: string[]
  preferredGameTypes?: string[]
  lifestyleTags?: string[]
}

interface ProfileForm {
  nickname: string
  gender: string
  age: string
  region: string
  bio: string
  gamePreference: string
  skillLevel: string
  personalityTags: string[]
  playStyleTags: string[]
  activeTimeTags: string[]
  preferredGameTypes: string[]
  lifestyleTags: string[]
}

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
  { value: 'weekday_evening', label: '工作日晚上' },
  { value: 'weekend_daytime', label: '周末白天' },
  { value: 'weekend_evening', label: '周末晚上' },
  { value: 'late_night', label: '夜猫子' }
]

const preferredGameTypeTags = [
  { value: GameType.SICHUAN, label: '四川麻将' },
  { value: GameType.GUOBIAO, label: '国标麻将' },
  { value: GameType.GUANGDONG, label: '广东麻将' },
  { value: GameType.OTHER, label: '其他玩法' }
]

const lifestyleTags = [
  { value: 'non_smoking', label: '不抽烟' },
  { value: 'smoking_ok', label: '可接受抽烟' },
  { value: 'no_alcohol', label: '不喝酒' },
  { value: 'alcohol_ok', label: '可小酌' },
  { value: 'clean', label: '爱干净' },
  { value: 'nearby_only', label: '只约附近' }
]

const gameTypes = [
  { value: '', label: '请选择' },
  { value: GameType.SICHUAN, label: '四川麻将' },
  { value: GameType.GUOBIAO, label: '国标麻将' },
  { value: GameType.GUANGDONG, label: '广东麻将' },
  { value: GameType.OTHER, label: '其他' }
]

const skillLevels = [
  { value: SkillLevel.BEGINNER, label: '新手' },
  { value: SkillLevel.INTERMEDIATE, label: '进阶' },
  { value: SkillLevel.EXPERT, label: '高手' }
]

const initialForm: ProfileForm = {
  nickname: '',
  gender: '',
  age: '',
  region: '',
  bio: '',
  gamePreference: '',
  skillLevel: SkillLevel.BEGINNER,
  personalityTags: [],
  playStyleTags: [],
  activeTimeTags: [],
  preferredGameTypes: [],
  lifestyleTags: []
}

export default function ProfilePage() {
  const [user, setUser] = useState<ProfileUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [form, setForm] = useState<ProfileForm>(initialForm)
  const [optionGroups, setOptionGroups] = useState(defaultPlatformOptionGroups)

  useDidShow(() => {
    fetchPlatformOptions()
    fetchUser()
  })

  const fetchPlatformOptions = async () => {
    setOptionGroups(await loadPlatformOptionGroups())
  }

  const fetchUser = async () => {
    try {
      setLoading(true)
      const res = await api.get<ProfileUser>('/api/auth/me')
      setUser(res)
      setForm({
        nickname: res.nickname || '',
        gender: res.gender || '',
        age: res.age?.toString() || '',
        region: res.region || '',
        bio: res.bio || '',
        gamePreference: res.gamePreference || '',
        skillLevel: res.skillLevel || SkillLevel.BEGINNER,
        personalityTags: res.personalityTags || [],
        playStyleTags: res.playStyleTags || [],
        activeTimeTags: res.activeTimeTags || [],
        preferredGameTypes: res.preferredGameTypes || [],
        lifestyleTags: res.lifestyleTags || []
      })
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: keyof ProfileForm, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const toggleTag = (field: TagArrayField, value: string) => {
    setForm(prev => {
      const values = prev[field]
      const nextValues = values.includes(value)
        ? values.filter(item => item !== value)
        : [...values, value]
      return { ...prev, [field]: nextValues }
    })
  }

  const handleSave = async () => {
    try {
      const data = {
        ...form,
        age: form.age ? Number(form.age) : null
      }

      await api.put('/api/users/profile', data)
      Taro.showToast({ title: '保存成功', icon: 'success' })
      setEditing(false)
      fetchUser()
    } catch (error) {
      console.error(error)
    }
  }

  const handleChooseAvatar = () => {
    Taro.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const filePath = res.tempFilePaths[0]
        if (filePath) {
          await uploadAvatar(filePath)
        }
      }
    })
  }

  const uploadAvatar = async (filePath: string) => {
    try {
      setAvatarUploading(true)
      Taro.showLoading({ title: '上传中...' })

      const token = Taro.getStorageSync('token')
      const res = await Taro.uploadFile({
        url: `${api.getBaseUrl()}/api/upload?type=avatar`,
        filePath,
        name: 'file',
        header: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = JSON.parse(res.data)
      if (!data.url) {
        throw new Error(data.error || '上传失败')
      }

      await api.put('/api/users/profile', {
        ...form,
        age: form.age ? Number(form.age) : null,
        avatar: data.url
      })

      Taro.setStorageSync('userInfo', {
        ...(Taro.getStorageSync('userInfo') || {}),
        avatar: data.url
      })
      setUser(prev => prev ? { ...prev, avatar: data.url } : prev)
      Taro.showToast({ title: '头像已更新', icon: 'success' })
    } catch (error: any) {
      Taro.showToast({ title: error.message || '上传失败', icon: 'none' })
    } finally {
      Taro.hideLoading()
      setAvatarUploading(false)
    }
  }

  const handleCancel = () => {
    if (user) {
      setForm({
        nickname: user.nickname || '',
        gender: user.gender || '',
        age: user.age?.toString() || '',
        region: user.region || '',
        bio: user.bio || '',
        gamePreference: user.gamePreference || '',
        skillLevel: user.skillLevel || SkillLevel.BEGINNER,
        personalityTags: user.personalityTags || [],
        playStyleTags: user.playStyleTags || [],
        activeTimeTags: user.activeTimeTags || [],
        preferredGameTypes: user.preferredGameTypes || [],
        lifestyleTags: user.lifestyleTags || []
      })
    }
    setEditing(false)
  }

  const handleVerify = () => {
    Taro.navigateTo({ url: '/pages/user/verify' })
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  const gameTypeOptions = [{ value: '', label: '请选择' }, ...optionGroups.gameTypes]

  return (
    <View className={styles['profile-page']}>
      <View className={styles['avatar-section']}>
        <View className={styles.avatar} onClick={handleChooseAvatar}>
          {user?.avatar ? (
            <Image className={styles['avatar-image']} src={getAssetUrl(user.avatar)} mode='aspectFill' />
          ) : (
            <Text>{user?.nickname?.charAt(0) || '麻'}</Text>
          )}
          <View className={styles['avatar-mask']}>
            <Text>{avatarUploading ? '上传中' : '换头像'}</Text>
          </View>
        </View>
        <Text className={styles['avatar-tip']}>点击头像上传</Text>
        <View className={styles['verify-status']}>
          <View
            className={`${styles['verify-badge']} ${user?.isVerified ? styles.verified : styles.unverified}`}
            onClick={() => !user?.isVerified && handleVerify()}
          >
            <Text>{user?.isVerified ? '已实名' : '未实名'}</Text>
          </View>
        </View>
      </View>

      <View className={styles['form-section']}>
        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>昵称</Text>
          {editing ? (
            <Input className={styles['form-input']} value={form.nickname} onInput={(e) => handleInputChange('nickname', e.detail.value)} />
          ) : (
            <Text className={styles['form-value']}>{user?.nickname || '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>性别</Text>
          {editing ? (
            <View className={styles['gender-options']}>
              <View className={`${styles['gender-option']} ${form.gender === '男' ? styles.active : ''}`} onClick={() => handleInputChange('gender', '男')}>男</View>
              <View className={`${styles['gender-option']} ${form.gender === '女' ? styles.active : ''}`} onClick={() => handleInputChange('gender', '女')}>女</View>
            </View>
          ) : (
            <Text className={styles['form-value']}>{user?.gender || '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>年龄</Text>
          {editing ? (
            <Input className={styles['form-input']} type='number' value={form.age} onInput={(e) => handleInputChange('age', e.detail.value)} />
          ) : (
            <Text className={styles['form-value']}>{user?.age || '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>地区</Text>
          {editing ? (
            <Input className={styles['form-input']} value={form.region} onInput={(e) => handleInputChange('region', e.detail.value)} />
          ) : (
            <Text className={styles['form-value']}>{user?.region || '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>默认玩法</Text>
          {editing ? (
            <Picker
              mode='selector'
              range={gameTypeOptions}
              rangeKey='label'
              value={Math.max(0, gameTypeOptions.findIndex(item => item.value === form.gamePreference))}
              onChange={(e) => handleInputChange('gamePreference', gameTypeOptions[Number(e.detail.value)].value)}
            >
              <View className={styles['form-picker']}>
                <Text>{gameTypeOptions.find(item => item.value === form.gamePreference)?.label || '请选择'}</Text>
                <Text className={styles['picker-arrow']}>&gt;</Text>
              </View>
            </Picker>
          ) : (
            <Text className={styles['form-value']}>{user?.gamePreference ? labelFromOptions(optionGroups.gameTypes, user.gamePreference) : '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>技术水平</Text>
          {editing ? (
            <Picker
              mode='selector'
              range={skillLevels}
              rangeKey='label'
              value={Math.max(0, skillLevels.findIndex(item => item.value === form.skillLevel))}
              onChange={(e) => handleInputChange('skillLevel', skillLevels[Number(e.detail.value)].value)}
            >
              <View className={styles['form-picker']}>
                <Text>{skillLevels.find(item => item.value === form.skillLevel)?.label || '请选择'}</Text>
                <Text className={styles['picker-arrow']}>&gt;</Text>
              </View>
            </Picker>
          ) : (
            <Text className={styles['form-value']}>{user?.skillLevel ? getSkillLevelText(user.skillLevel) : '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>简介</Text>
          {editing ? (
            <Input
              className={styles['form-input']}
              value={form.bio}
              onInput={(e) => handleInputChange('bio', e.detail.value)}
              placeholder='介绍一下自己'
            />
          ) : (
            <Text className={styles['form-value']}>{user?.bio || '未设置'}</Text>
          )}
        </View>

        <TagSection
          title='性格标签'
          editing={editing}
          options={optionGroups.personalityTags}
          values={form.personalityTags}
          displayValues={user?.personalityTags || []}
          onToggle={(value) => toggleTag('personalityTags', value)}
        />

        <TagSection
          title='打法风格'
          editing={editing}
          options={optionGroups.playStyleTags}
          values={form.playStyleTags}
          displayValues={user?.playStyleTags || []}
          onToggle={(value) => toggleTag('playStyleTags', value)}
        />

        <TagSection
          title='常玩时间'
          editing={editing}
          options={optionGroups.activeTimeTags}
          values={form.activeTimeTags}
          displayValues={user?.activeTimeTags || []}
          onToggle={(value) => toggleTag('activeTimeTags', value)}
        />

        <TagSection
          title='常玩玩法'
          editing={editing}
          options={optionGroups.gameTypes}
          values={form.preferredGameTypes}
          displayValues={user?.preferredGameTypes || []}
          onToggle={(value) => toggleTag('preferredGameTypes', value)}
        />

        <TagSection
          title='生活偏好'
          editing={editing}
          options={optionGroups.lifestyleTags}
          values={form.lifestyleTags}
          displayValues={user?.lifestyleTags || []}
          onToggle={(value) => toggleTag('lifestyleTags', value)}
        />
      </View>

      <View className={styles['action-section']}>
        {editing ? (
          <>
            <View className={styles['cancel-btn']} onClick={handleCancel}>取消</View>
            <View className={styles['save-btn']} onClick={handleSave}>保存</View>
          </>
        ) : (
          <View className={styles['edit-btn']} onClick={() => setEditing(true)}>编辑资料</View>
        )}
      </View>
    </View>
  )
}

function getAssetUrl(url: string) {
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
    return url
  }

  return `${api.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`
}

type TagArrayField = 'personalityTags' | 'playStyleTags' | 'activeTimeTags' | 'preferredGameTypes' | 'lifestyleTags'

function TagSection({
  title,
  editing,
  options,
  values,
  displayValues,
  onToggle
}: {
  title: string
  editing: boolean
  options: Array<{ value: string; label: string }>
  values: string[]
  displayValues: string[]
  onToggle: (value: string) => void
}) {
  return (
    <View className={`${styles['form-item']} ${styles['form-item-tags']}`}>
      <Text className={styles['form-label']}>{title}</Text>
      {editing ? (
        <View className={styles['tags-grid']}>
          {options.map(tag => (
            <View
              key={tag.value}
              className={`${styles['tag-item']} ${values.includes(tag.value) ? styles.active : ''}`}
              onClick={() => onToggle(tag.value)}
            >
              {tag.label}
            </View>
          ))}
        </View>
      ) : (
        <View className={styles['tags-display']}>
          {displayValues.length > 0 ? (
            displayValues.map(tagValue => {
              const tag = options.find(item => item.value === tagValue)
              return tag ? <View key={tagValue} className={styles['display-tag']}>{tag.label}</View> : null
            })
          ) : (
            <Text className={styles['form-value']}>未设置</Text>
          )}
        </View>
      )}
    </View>
  )
}
