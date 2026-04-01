import { View, Text, Input, Picker } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { User, GameType, SkillLevel } from '../../types'
import api from '../../utils/request'
import { getGameTypeText, getSkillLevelText } from '../../utils/format'
import styles from './profile.module.scss'

const personalityTags = [
  { value: 'friendly', label: '友善' },
  { value: 'patient', label: '耐心' },
  { value: 'honest', label: '诚信' },
  { value: 'generous', label: '大方' },
  { value: 'calm', label: '沉稳' },
  { value: 'humorous', label: '幽默' },
  { value: 'polite', label: '礼貌' },
  { value: 'fair', label: '公正' },
  { value: 'enthusiastic', label: '热情' },
  { value: 'careful', label: '细心' },
  { value: 'decisive', label: '果断' },
  { value: 'optimistic', label: '乐观' },
  { value: 'modest', label: '谦虚' },
  { value: 'reliable', label: '靠谱' },
  { value: 'easygoing', label: '随和' },
  { value: 'quickthinking', label: '思维敏捷' }
]

export default function ProfilePage() {
  const [user, setUser] = useState<User & { personalityTags?: string[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    nickname: '',
    gender: '',
    age: '',
    region: '',
    bio: '',
    gamePreference: '',
    skillLevel: '',
    personalityTags: [] as string[]
  })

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

  useDidShow(() => {
    fetchUser()
  })

  const fetchUser = async () => {
    try {
      setLoading(true)
      const res = await api.get<User & { personalityTags?: string[] }>('/api/auth/me')
      setUser(res)
      setForm({
        nickname: res.nickname || '',
        gender: res.gender || '',
        age: res.age?.toString() || '',
        region: res.region || '',
        bio: res.bio || '',
        gamePreference: res.gamePreference || '',
        skillLevel: res.skillLevel || SkillLevel.BEGINNER,
        personalityTags: res.personalityTags || []
      })
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const togglePersonalityTag = (tag: string) => {
    setForm(prev => {
      const tags = prev.personalityTags || []
      const newTags = tags.includes(tag)
        ? tags.filter(t => t !== tag)
        : [...tags, tag]
      return { ...prev, personalityTags: newTags }
    })
  }

  const handleSave = async () => {
    try {
      const data = {
        ...form,
        age: form.age ? parseInt(form.age) : null
      }
      
      await api.put('/api/users/profile', data)
      Taro.showToast({ title: '保存成功', icon: 'success' })
      setEditing(false)
      fetchUser()
    } catch (error) {
      console.error(error)
    }
  }

  const handleVerify = () => {
    Taro.navigateTo({ url: '/pages/user/verify' })
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  return (
    <View className={styles['profile-page']}>
      <View className={styles['avatar-section']}>
        <View className={styles.avatar}>
          <Text>{user?.nickname?.charAt(0) || '?'}</Text>
        </View>
        <View className={styles['verify-status']}>
          {user?.isVerified ? (
            <View className={styles.verified}>
              <Text className={styles['verified-icon']}>✓</Text>
              <Text className={styles['verified-text']}>已实名认证</Text>
            </View>
          ) : (
            <View className={styles['not-verified']} onClick={handleVerify}>
              <Text className={styles['verify-text']}>去实名认证</Text>
            </View>
          )}
        </View>
      </View>

      <View className={styles['form-section']}>
        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>昵称</Text>
          {editing ? (
            <Input
              className={styles['form-input']}
              value={form.nickname}
              onInput={(e) => handleInputChange('nickname', e.detail.value)}
            />
          ) : (
            <Text className={styles['form-value']}>{user?.nickname || '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>性别</Text>
          {editing ? (
            <View className={styles['gender-options']}>
              <View 
                className={`${styles['gender-option']} ${form.gender === '男' ? styles.active : ''}`}
                onClick={() => handleInputChange('gender', '男')}
              >
                男
              </View>
              <View 
                className={`${styles['gender-option']} ${form.gender === '女' ? styles.active : ''}`}
                onClick={() => handleInputChange('gender', '女')}
              >
                女
              </View>
            </View>
          ) : (
            <Text className={styles['form-value']}>{user?.gender || '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>年龄</Text>
          {editing ? (
            <Input
              className={styles['form-input']}
              type='number'
              value={form.age}
              onInput={(e) => handleInputChange('age', e.detail.value)}
            />
          ) : (
            <Text className={styles['form-value']}>{user?.age || '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>地区</Text>
          {editing ? (
            <Input
              className={styles['form-input']}
              value={form.region}
              onInput={(e) => handleInputChange('region', e.detail.value)}
            />
          ) : (
            <Text className={styles['form-value']}>{user?.region || '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>麻将偏好</Text>
          {editing ? (
            <Picker 
              mode='selector' 
              range={gameTypes} 
              rangeKey='label'
              value={gameTypes.findIndex(t => t.value === form.gamePreference)}
              onChange={(e) => handleInputChange('gamePreference', gameTypes[e.detail.value].value)}
            >
              <View className={styles['form-picker']}>
                <Text>{gameTypes.find(t => t.value === form.gamePreference)?.label || '请选择'}</Text>
                <Text className={styles['picker-arrow']}>&gt;</Text>
              </View>
            </Picker>
          ) : (
            <Text className={styles['form-value']}>{user?.gamePreference ? getGameTypeText(user.gamePreference) : '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>技术水平</Text>
          {editing ? (
            <Picker 
              mode='selector' 
              range={skillLevels} 
              rangeKey='label'
              value={skillLevels.findIndex(l => l.value === form.skillLevel)}
              onChange={(e) => handleInputChange('skillLevel', skillLevels[e.detail.value].value)}
            >
              <View className={styles['form-picker']}>
                <Text>{skillLevels.find(l => l.value === form.skillLevel)?.label || '请选择'}</Text>
                <Text className={styles['picker-arrow']}>&gt;</Text>
              </View>
            </Picker>
          ) : (
            <Text className={styles['form-value']}>{user?.skillLevel ? getSkillLevelText(user.skillLevel) : '未设置'}</Text>
          )}
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>个人简介</Text>
          {editing ? (
            <Input
              className={styles['form-input']}
              value={form.bio}
              onInput={(e) => handleInputChange('bio', e.detail.value)}
              placeholder='介绍一下自己吧'
            />
          ) : (
            <Text className={styles['form-value']}>{user?.bio || '未设置'}</Text>
          )}
        </View>

        <View className={`${styles['form-item']} ${styles['form-item-tags']}`}>
          <Text className={styles['form-label']}>性格标签</Text>
          {editing ? (
            <View className={styles['tags-grid']}>
              {personalityTags.map(tag => (
                <View
                  key={tag.value}
                  className={`${styles['tag-item']} ${form.personalityTags?.includes(tag.value) ? styles.active : ''}`}
                  onClick={() => togglePersonalityTag(tag.value)}
                >
                  {tag.label}
                </View>
              ))}
            </View>
          ) : (
            <View className={styles['tags-display']}>
              {user?.personalityTags && user.personalityTags.length > 0 ? (
                user.personalityTags.map(tagValue => {
                  const tag = personalityTags.find(t => t.value === tagValue)
                  return tag ? (
                    <View key={tagValue} className={styles['display-tag']}>{tag.label}</View>
                  ) : null
                })
              ) : (
                <Text className={styles['form-value']}>未设置</Text>
              )}
            </View>
          )}
        </View>
      </View>

      <View className={styles['action-section']}>
        {editing ? (
          <>
            <View className={styles['cancel-btn']} onClick={() => setEditing(false)}>取消</View>
            <View className={styles['save-btn']} onClick={handleSave}>保存</View>
          </>
        ) : (
          <View className={styles['edit-btn']} onClick={() => setEditing(true)}>编辑资料</View>
        )}
      </View>
    </View>
  )
}
