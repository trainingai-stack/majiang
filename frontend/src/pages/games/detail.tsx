import { View, Text, Input, Picker, Textarea, Image } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useEffect, useMemo, useState } from 'react'
import { Game, GameInvitation, User } from '../../types'
import api from '../../utils/request'
import { formatTime } from '../../utils/format'
import styles from './detail.module.scss'

const gameTypeText: Record<string, string> = {
  SICHUAN: '四川麻将',
  GUOBIAO: '国标麻将',
  GUANGDONG: '广东麻将',
  OTHER: '其他'
}

const gameStatusText: Record<string, string> = {
  PENDING: '待开始',
  ONGOING: '进行中',
  FINISHED: '已结束',
  CANCELLED: '已取消'
}

const invitationStatusText: Record<string, string> = {
  PENDING: '待响应',
  ACCEPTED: '已接受',
  DECLINED: '已拒绝',
  EXPIRED: '已超时',
  CANCELLED: '已取消'
}

interface CandidateUser extends User {
  matchScore?: number
  matchReasons?: string[]
}

interface InviteFilters {
  gameType: string
  skillLevel: string
  minCreditScore: string
  playStyleTags: string[]
  activeTimeTags: string[]
}

type ReportReason = 'AFK' | 'ABUSE' | 'HARASSMENT' | 'AD' | 'OTHER'

const gameTypeOptions = [
  { value: '', label: '不限玩法' },
  { value: 'SICHUAN', label: '四川麻将' },
  { value: 'GUOBIAO', label: '国标麻将' },
  { value: 'GUANGDONG', label: '广东麻将' },
  { value: 'OTHER', label: '其他' }
]

const skillLevelOptions = [
  { value: '', label: '不限水平' },
  { value: 'BEGINNER', label: '新手' },
  { value: 'INTERMEDIATE', label: '进阶' },
  { value: 'EXPERT', label: '高手' }
]

const creditOptions = [
  { value: '', label: '不限信用' },
  { value: '80', label: '80分以上' },
  { value: '100', label: '100分以上' },
  { value: '120', label: '120分以上' }
]

const playStyleFilterOptions = [
  { value: 'fast', label: '节奏快' },
  { value: 'defensive', label: '稳健' },
  { value: 'aggressive', label: '进攻' },
  { value: 'casual', label: '娱乐' },
  { value: 'competitive', label: '竞技' }
]

const activeTimeFilterOptions = [
  { value: 'weekday_evening', label: '工作日晚' },
  { value: 'weekend_daytime', label: '周末白天' },
  { value: 'weekend_evening', label: '周末晚上' },
  { value: 'late_night', label: '夜间' }
]

const reportReasons: { value: ReportReason; label: string; tip: string }[] = [
  { value: 'AFK', label: '挂机', tip: '长时间不操作或中途离局' },
  { value: 'ABUSE', label: '辱骂', tip: '言语攻击、恶意争吵' },
  { value: 'HARASSMENT', label: '骚扰', tip: '私信骚扰或低俗内容' },
  { value: 'AD', label: '广告', tip: '刷广告、引流或诈骗信息' },
  { value: 'OTHER', label: '其他', tip: '其他影响组局体验的问题' }
]

const userTagLabels: Record<string, string> = {
  fast: '节奏快',
  slow: '慢节奏',
  defensive: '稳健',
  aggressive: '进攻型',
  casual: '娱乐',
  competitive: '竞技',
  talkative: '爱聊天',
  quiet: '安静',
  weekday_morning: '工作日上午',
  weekday_afternoon: '工作日下午',
  weekday_evening: '工作日晚',
  weekend_daytime: '周末白天',
  weekend_evening: '周末晚上',
  late_night: '夜猫子',
  SICHUAN: '四川',
  GUOBIAO: '国标',
  GUANGDONG: '广东',
  OTHER: '其他',
  non_smoking: '不抽烟',
  smoking_ok: '可烟',
  no_alcohol: '不喝酒',
  alcohol_ok: '可小酌',
  clean: '爱干净',
  nearby_only: '只约附近'
}

export default function GameDetail() {
  const router = useRouter()
  const [game, setGame] = useState<Game | null>(null)
  const [invitations, setInvitations] = useState<GameInvitation[]>([])
  const [candidates, setCandidates] = useState<CandidateUser[]>([])
  const [selectedInviteeIds, setSelectedInviteeIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [isParticipant, setIsParticipant] = useState(false)
  const [isCreator, setIsCreator] = useState(false)
  const [isMatchedGame, setIsMatchedGame] = useState(false)
  const [showPasswordInput, setShowPasswordInput] = useState(false)
  const [showInvitePanel, setShowInvitePanel] = useState(false)
  const [password, setPassword] = useState('')
  const [inviteKeyword, setInviteKeyword] = useState('')
  const [inviteFilters, setInviteFilters] = useState<InviteFilters>({
    gameType: '',
    skillLevel: '',
    minCreditScore: '',
    playStyleTags: [],
    activeTimeTags: []
  })
  const [inviteLoading, setInviteLoading] = useState(false)
  const [reportTarget, setReportTarget] = useState<User | null>(null)
  const [reportReason, setReportReason] = useState<ReportReason>('AFK')
  const [reportDescription, setReportDescription] = useState('')
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [tick, setTick] = useState(0)

  const currentUser = useMemo(() => Taro.getStorageSync('userInfo') as User | null, [tick])
  const myPendingInvitation = invitations.find(invitation =>
    invitation.inviteeId === currentUser?.id && invitation.status === 'PENDING'
  )

  useDidShow(() => {
    if (router.params.id) {
      fetchGame(router.params.id)
      fetchInvitations(router.params.id)
    }
  })

  useEffect(() => {
    const timer = setInterval(() => {
      setTick(value => value + 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const fetchGame = async (id: string) => {
    try {
      setLoading(true)
      const res = await api.get<Game & { isMatchedGame?: boolean }>(`/api/games/${id}`)
      setGame(res)
      setIsMatchedGame(!!res.isMatchedGame)

      const userInfo = Taro.getStorageSync('userInfo') as User | null
      if (userInfo && res.participants) {
        const participant = res.participants.find(item => item.userId === userInfo.id)
        setIsParticipant(!!participant)
        setIsCreator(!!participant?.isCreator || res.creatorId === userInfo.id)
      }
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const fetchInvitations = async (gameId: string) => {
    try {
      const res = await api.get<{ invitations: GameInvitation[] }>(`/api/game-invitations/games/${gameId}`, undefined, {
        showError: false
      })
      setInvitations(res.invitations || [])
    } catch (error) {
      console.error(error)
      setInvitations([])
    }
  }

  const fetchCandidates = async () => {
    if (!game) return

    try {
      setInviteLoading(true)
      const res = await api.get<{ users: User[] }>(`/api/game-invitations/games/${game.id}/candidates`, {
        keyword: inviteKeyword,
        limit: 30,
        gameType: inviteFilters.gameType,
        skillLevel: inviteFilters.skillLevel,
        minCreditScore: inviteFilters.minCreditScore,
        playStyleTags: inviteFilters.playStyleTags.join(','),
        activeTimeTags: inviteFilters.activeTimeTags.join(',')
      })
      setCandidates(res.users || [])
    } catch (error) {
      console.error(error)
    } finally {
      setInviteLoading(false)
    }
  }

  const handleJoin = async () => {
    if (!game) return

    const token = Taro.getStorageSync('token')
    if (!token) {
      Taro.navigateTo({ url: '/pages/auth/login' })
      return
    }

    if (game.isPrivate && !showPasswordInput) {
      setShowPasswordInput(true)
      return
    }

    try {
      if (game.isPrivate) {
        if (!password) {
          Taro.showToast({ title: '请输入口令', icon: 'none' })
          return
        }
        await api.post(`/api/games/${game.id}/join`, { password })
      } else {
        await api.post(`/api/games/${game.id}/join`)
      }

      Taro.showToast({ title: '加入成功', icon: 'success' })
      setShowPasswordInput(false)
      setPassword('')
      fetchGame(game.id)
      fetchInvitations(game.id)
    } catch (error) {
      console.error(error)
    }
  }

  const handleLeave = async () => {
    if (!game) return

    try {
      const res = await api.post<{ gameDeleted?: boolean; gameCancelled?: boolean }>(`/api/games/${game.id}/leave`)
      Taro.showToast({ title: '已退出', icon: 'success' })
      if (res.gameDeleted || res.gameCancelled) {
        setTimeout(() => Taro.navigateBack(), 1500)
      } else {
        fetchGame(game.id)
        fetchInvitations(game.id)
      }
    } catch (error) {
      console.error(error)
    }
  }

  const handleReady = async () => {
    if (!game) return

    try {
      await api.post(`/api/games/${game.id}/ready`)
      fetchGame(game.id)
    } catch (error) {
      console.error(error)
    }
  }

  const handleStart = async () => {
    if (!game) return

    try {
      await api.post(`/api/games/${game.id}/start`)
      Taro.showToast({ title: '对局已开始', icon: 'success' })
      fetchGame(game.id)
    } catch (error) {
      console.error(error)
    }
  }

  const handleCancel = async () => {
    if (!game) return

    const { confirm } = await Taro.showModal({
      title: '确认取消',
      content: '确定要取消这个对局吗？'
    })

    if (!confirm) return

    try {
      await api.delete(`/api/games/${game.id}`)
      Taro.showToast({ title: '已取消', icon: 'success' })
      setTimeout(() => Taro.navigateBack(), 1500)
    } catch (error) {
      console.error(error)
    }
  }

  const handleOpenInvitePanel = async () => {
    setShowInvitePanel(value => !value)
    if (!showInvitePanel) {
      await fetchCandidates()
    }
  }

  const openUserProfile = (userId?: string, event?: any) => {
    event?.stopPropagation?.()
    if (!userId) return
    Taro.navigateTo({ url: `/pages/user/detail?id=${userId}` })
  }

  const toggleInvitee = (userId: string) => {
    setSelectedInviteeIds(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    )
  }

  const updateInviteFilter = (field: keyof InviteFilters, value: string) => {
    setInviteFilters(prev => ({ ...prev, [field]: value }))
  }

  const toggleInviteFilterTag = (field: 'playStyleTags' | 'activeTimeTags', value: string) => {
    setInviteFilters(prev => {
      const values = prev[field]
      return {
        ...prev,
        [field]: values.includes(value) ? values.filter(item => item !== value) : [...values, value]
      }
    })
  }

  const resetInviteFilters = () => {
    setInviteKeyword('')
    setInviteFilters({
      gameType: '',
      skillLevel: '',
      minCreditScore: '',
      playStyleTags: [],
      activeTimeTags: []
    })
  }

  const handleSendInvitations = async () => {
    if (!game) return
    if (selectedInviteeIds.length === 0) {
      Taro.showToast({ title: '请选择麻友', icon: 'none' })
      return
    }

    try {
      setInviteLoading(true)
      await api.post(`/api/game-invitations/games/${game.id}`, {
        inviteeIds: selectedInviteeIds,
        expiresInMinutes: 10,
        message: `${game.title} 邀请你加入`
      })
      Taro.showToast({ title: '邀请已发送', icon: 'success' })
      setSelectedInviteeIds([])
      await fetchInvitations(game.id)
      await fetchCandidates()
    } catch (error) {
      console.error(error)
    } finally {
      setInviteLoading(false)
    }
  }

  const handleCancelInvitation = async (invitationId: string) => {
    if (!game) return

    try {
      await api.post(`/api/game-invitations/${invitationId}/cancel`)
      Taro.showToast({ title: '邀请已取消', icon: 'success' })
      fetchInvitations(game.id)
      fetchCandidates()
    } catch (error) {
      console.error(error)
    }
  }

  const handleRespondInvitation = async (invitationId: string, action: 'ACCEPT' | 'DECLINE') => {
    if (!game) return

    try {
      await api.post(`/api/game-invitations/${invitationId}/respond`, { action })
      Taro.showToast({ title: action === 'ACCEPT' ? '已接受邀请' : '已拒绝邀请', icon: 'success' })
      fetchGame(game.id)
      fetchInvitations(game.id)
    } catch (error) {
      console.error(error)
    }
  }

  const openReportModal = (user?: User) => {
    if (!user) {
      Taro.showToast({ title: '用户信息缺失', icon: 'none' })
      return
    }

    setReportTarget(user)
    setReportReason('AFK')
    setReportDescription('')
  }

  const closeReportModal = () => {
    if (reportSubmitting) return
    setReportTarget(null)
    setReportDescription('')
  }

  const handleSubmitReport = async () => {
    if (!game || !reportTarget || reportSubmitting) return

    try {
      setReportSubmitting(true)
      await api.post('/api/reports', {
        targetId: reportTarget.id,
        gameId: game.id,
        reason: reportReason,
        description: reportDescription.trim()
      })
      Taro.showToast({ title: '举报已提交', icon: 'success' })
      setReportTarget(null)
      setReportDescription('')
      fetchGame(game.id)
    } catch (error) {
      console.error(error)
    } finally {
      setReportSubmitting(false)
    }
  }

  const openGameChat = () => {
    if (!game) return
    if (!isParticipant) {
      Taro.showToast({ title: '加入对局后才能聊天', icon: 'none' })
      return
    }

    Taro.navigateTo({ url: `/pages/games/chat?id=${game.id}` })
  }

  const handleBookVenueForGame = () => {
    if (!game) return
    Taro.setStorageSync('bookingForGameId', game.id)
    Taro.setStorageSync('bookingForGameTitle', game.title)
    Taro.switchTab({ url: '/pages/merchants/index' })
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  if (!game) {
    return <View className={styles['empty-state']}>对局不存在</View>
  }

  const pendingInvitations = invitations.filter(invitation => invitation.status === 'PENDING')

  return (
    <View className={styles['detail-page']}>
      <View className={styles.header}>
        <View className={styles['header-top']}>
          <Text className={styles.title}>{game.title}</Text>
          <View className={`${styles.status} ${styles[`status-${game.status.toLowerCase()}`]}`}>
            {gameStatusText[game.status] || game.status}
          </View>
        </View>
        <View className={styles.tags}>
          <View className={styles.tag}>{gameTypeText[game.gameType] || game.gameType}</View>
          <View className={styles.tag}>{game.currentPlayers}/{game.maxPlayers}人</View>
          {game.isPrivate && <View className={`${styles.tag} ${styles['tag-private']}`}>私密</View>}
        </View>
      </View>

      {myPendingInvitation && !isParticipant && (
        <View className={`${styles.section} ${styles['invite-response-section']}`}>
          <View className={styles['section-title']}>你收到一个组局邀请</View>
          <Text className={styles['invite-tip']}>
            剩余 {formatRemaining(myPendingInvitation.expiresAt)}
          </Text>
          <View className={styles['invite-actions']}>
            <View className={`${styles['small-btn']} ${styles['btn-secondary']}`} onClick={() => handleRespondInvitation(myPendingInvitation.id, 'DECLINE')}>
              拒绝
            </View>
            <View className={`${styles['small-btn']} ${styles['btn-primary']}`} onClick={() => handleRespondInvitation(myPendingInvitation.id, 'ACCEPT')}>
              接受并加入
            </View>
          </View>
        </View>
      )}

      <View className={styles.section}>
        <View className={styles['section-title']}>对局信息</View>
        <View className={styles['info-list']}>
          <View className={styles['info-item']}>
            <Text className={styles['info-icon']}>时间</Text>
            <Text className={styles['info-text']}>{formatTime(game.scheduledTime)}</Text>
          </View>
          {game.duration && (
            <View className={styles['info-item']}>
              <Text className={styles['info-icon']}>时长</Text>
              <Text className={styles['info-text']}>{game.duration}小时</Text>
            </View>
          )}
          {game.location && (
            <View className={styles['info-item']}>
              <Text className={styles['info-icon']}>地点</Text>
              <Text className={styles['info-text']}>{game.location}</Text>
            </View>
          )}
        </View>
        {game.description && (
          <View className={styles.description}>
            <Text className={styles['desc-label']}>备注：</Text>
            <Text className={styles['desc-text']}>{game.description}</Text>
          </View>
        )}
      </View>

      <View className={`${styles.section} ${styles['venue-section']}`}>
        <View className={styles['venue-status-head']}>
          <View>
            <Text className={styles['section-title']}>场地安排</Text>
            <Text className={styles['venue-subtitle']}>
              {game.roomId || game.merchantId ? '已订房，麻友可以按这个地址集合' : game.location ? '自定义地点，不走平台订房' : '先组局，人数差不多后再订房'}
            </Text>
          </View>
          <View className={`${styles['venue-badge']} ${game.roomId || game.merchantId ? styles.booked : game.location ? styles.custom : styles.pending}`}>
            {game.roomId || game.merchantId ? '已订房' : game.location ? '自定义' : '待订房'}
          </View>
        </View>

        {(game.roomId || game.merchantId) ? (
          <View className={styles['venue-card']}>
            <Text className={styles['venue-name']}>{game.merchant?.name || '已订棋牌室'} · {game.room?.name || '已订房间'}</Text>
            <Text className={styles['venue-meta']}>{game.location || game.merchant?.address || '到店后按订单核销'}</Text>
          </View>
        ) : game.location ? (
          <View className={styles['venue-card']}>
            <Text className={styles['venue-name']}>自定义地点</Text>
            <Text className={styles['venue-meta']}>{game.location}</Text>
          </View>
        ) : (
          <View className={styles['venue-card']}>
            <Text className={styles['venue-name']}>还没有订房</Text>
            <Text className={styles['venue-meta']}>房主可以先凑人，确定人数后再预约棋牌室。</Text>
          </View>
        )}

        {isCreator && game.status === 'PENDING' && !(game.roomId || game.merchantId) && (
          <View className={`${styles['small-btn']} ${styles['btn-primary']} ${styles['venue-book-btn']}`} onClick={handleBookVenueForGame}>
            去订房并通知群聊
          </View>
        )}
      </View>

      <View className={styles.section}>
        <View className={styles['section-header']}>
          <View className={styles['section-title']}>参与者 ({game.currentPlayers}/{game.maxPlayers})</View>
          {isCreator && game.status === 'PENDING' && game.currentPlayers < game.maxPlayers && (
            <View className={styles['link-btn']} onClick={handleOpenInvitePanel}>
              {showInvitePanel ? '收起邀请' : '邀请麻友'}
            </View>
          )}
        </View>
        <View className={styles['participant-list']}>
          {game.participants?.map(participant => (
            <View key={participant.id} className={styles['participant-item']}>
              <View className={styles['participant-avatar']} onClick={(event) => openUserProfile(participant.userId, event)}>
                {participant.user?.avatar ? (
                  <Image className={styles['avatar-image']} src={getAssetUrl(participant.user.avatar)} mode='aspectFill' />
                ) : (
                  <Text>{participant.user?.nickname?.charAt(0) || '?'}</Text>
                )}
              </View>
              <View className={styles['participant-info']}>
                <View className={styles['participant-header']}>
                  <Text className={styles['participant-name']}>{participant.user?.nickname || '未知用户'}</Text>
                  {participant.userId !== currentUser?.id && (
                    <View
                      className={styles['report-link']}
                      onClick={(event) => {
                        event.stopPropagation()
                        openReportModal(participant.user)
                      }}
                    >
                      举报
                    </View>
                  )}
                </View>
                <View className={styles['participant-badges']}>
                  <View className={`${styles.badge} ${participant.user?.isVerified ? styles['badge-verified'] : styles['badge-unverified']}`}>
                    {participant.user?.isVerified ? '已实名' : '未实名'}
                  </View>
                  {participant.isCreator && <View className={`${styles.badge} ${styles['badge-creator']}`}>创建者</View>}
                  {participant.isReady && <View className={`${styles.badge} ${styles['badge-ready']}`}>已准备</View>}
                </View>
                <UserTagStrip user={participant.user} />
              </View>
            </View>
          ))}
        </View>

        {showInvitePanel && (
          <View className={styles['invite-panel']}>
            <View className={styles['invite-search']}>
              <Input
                className={styles['invite-input']}
                placeholder='搜索昵称、手机号或地区'
                value={inviteKeyword}
                onInput={(event) => setInviteKeyword(event.detail.value)}
              />
              <View className={styles['search-btn']} onClick={fetchCandidates}>搜索</View>
            </View>
            <View className={styles['invite-filter-grid']}>
              <Picker
                mode='selector'
                range={gameTypeOptions}
                rangeKey='label'
                value={Math.max(0, gameTypeOptions.findIndex(item => item.value === inviteFilters.gameType))}
                onChange={(event) => updateInviteFilter('gameType', gameTypeOptions[Number(event.detail.value)].value)}
              >
                <View className={styles['filter-select']}>
                  {gameTypeOptions.find(item => item.value === inviteFilters.gameType)?.label || '不限玩法'}
                </View>
              </Picker>
              <Picker
                mode='selector'
                range={skillLevelOptions}
                rangeKey='label'
                value={Math.max(0, skillLevelOptions.findIndex(item => item.value === inviteFilters.skillLevel))}
                onChange={(event) => updateInviteFilter('skillLevel', skillLevelOptions[Number(event.detail.value)].value)}
              >
                <View className={styles['filter-select']}>
                  {skillLevelOptions.find(item => item.value === inviteFilters.skillLevel)?.label || '不限水平'}
                </View>
              </Picker>
              <Picker
                mode='selector'
                range={creditOptions}
                rangeKey='label'
                value={Math.max(0, creditOptions.findIndex(item => item.value === inviteFilters.minCreditScore))}
                onChange={(event) => updateInviteFilter('minCreditScore', creditOptions[Number(event.detail.value)].value)}
              >
                <View className={styles['filter-select']}>
                  {creditOptions.find(item => item.value === inviteFilters.minCreditScore)?.label || '不限信用'}
                </View>
              </Picker>
            </View>
            <View className={styles['filter-tag-section']}>
              <Text className={styles['filter-tag-title']}>打法</Text>
              <View className={styles['filter-tag-row']}>
                {playStyleFilterOptions.map(option => (
                  <View
                    key={option.value}
                    className={`${styles['filter-tag']} ${inviteFilters.playStyleTags.includes(option.value) ? styles.active : ''}`}
                    onClick={() => toggleInviteFilterTag('playStyleTags', option.value)}
                  >
                    {option.label}
                  </View>
                ))}
              </View>
            </View>
            <View className={styles['filter-tag-section']}>
              <Text className={styles['filter-tag-title']}>时间</Text>
              <View className={styles['filter-tag-row']}>
                {activeTimeFilterOptions.map(option => (
                  <View
                    key={option.value}
                    className={`${styles['filter-tag']} ${inviteFilters.activeTimeTags.includes(option.value) ? styles.active : ''}`}
                    onClick={() => toggleInviteFilterTag('activeTimeTags', option.value)}
                  >
                    {option.label}
                  </View>
                ))}
              </View>
            </View>
            <View className={styles['filter-actions']}>
              <View className={styles['filter-action']} onClick={resetInviteFilters}>重置</View>
              <View className={`${styles['filter-action']} ${styles.primary}`} onClick={fetchCandidates}>应用筛选</View>
            </View>
            <View className={styles['candidate-list']}>
              {candidates.length === 0 ? (
                <Text className={styles['empty-inline']}>{inviteLoading ? '加载中...' : '暂无可邀请麻友'}</Text>
              ) : candidates.map(candidate => (
                <View
                  key={candidate.id}
                  className={`${styles['candidate-item']} ${selectedInviteeIds.includes(candidate.id) ? styles.selected : ''}`}
                  onClick={() => toggleInvitee(candidate.id)}
                >
                  <View className={styles['candidate-avatar']} onClick={(event) => openUserProfile(candidate.id, event)}>
                    {candidate.avatar ? (
                      <Image className={styles['avatar-image']} src={getAssetUrl(candidate.avatar)} mode='aspectFill' />
                    ) : (
                      <Text>{candidate.nickname?.charAt(0) || '?'}</Text>
                    )}
                  </View>
                  <View className={styles['candidate-info']}>
                    <Text className={styles['candidate-name']}>{candidate.nickname || '未命名用户'}</Text>
                    <Text className={styles['candidate-meta']}>信用 {candidate.creditScore || 100} · {candidate.region || '地区未知'}</Text>
                    {candidate.matchReasons && candidate.matchReasons.length > 0 && (
                      <Text className={styles['match-reasons']}>{candidate.matchReasons.slice(0, 2).join(' · ')}</Text>
                    )}
                    <UserTagStrip user={candidate} />
                  </View>
                  <Text className={styles['candidate-check']}>{selectedInviteeIds.includes(candidate.id) ? '已选' : '选择'}</Text>
                </View>
              ))}
            </View>
            <View className={`${styles['small-btn']} ${styles['btn-primary']}`} onClick={handleSendInvitations}>
              发送邀请
            </View>
          </View>
        )}
      </View>

      {(isCreator || invitations.length > 0) && (
        <View className={styles.section}>
          <View className={styles['section-title']}>邀请状态</View>
          {invitations.length === 0 ? (
            <Text className={styles['empty-inline']}>还没有邀请记录</Text>
          ) : invitations.map(invitation => (
            <View key={invitation.id} className={styles['invitation-item']}>
              <View>
                <Text className={styles['invitation-name']}>{invitation.invitee?.nickname || '未知用户'}</Text>
                <Text className={styles['invitation-meta']}>
                  {invitationStatusText[invitation.status] || invitation.status}
                  {invitation.status === 'PENDING' ? ` · 剩余 ${formatRemaining(invitation.expiresAt)}` : ''}
                </Text>
                <UserTagStrip user={invitation.invitee} />
              </View>
              {isCreator && invitation.status === 'PENDING' && (
                <View className={`${styles['mini-btn']} ${styles['btn-secondary']}`} onClick={() => handleCancelInvitation(invitation.id)}>
                  取消
                </View>
              )}
            </View>
          ))}
          {pendingInvitations.length > 0 && (
            <Text className={styles['invite-tip']}>超时后邀请会自动失效，不再占用等待名额。</Text>
          )}
        </View>
      )}

      {reportTarget && (
        <View className={styles['report-modal']}>
          <View className={styles['report-content']}>
            <Text className={styles['report-title']}>举报 {reportTarget.nickname || '用户'}</Text>
            <Text className={styles['report-subtitle']}>请选择最符合的问题类型，提交后会影响对方信用分。</Text>
            <View className={styles['reason-grid']}>
              {reportReasons.map(reason => (
                <View
                  key={reason.value}
                  className={`${styles['reason-item']} ${reportReason === reason.value ? styles.active : ''}`}
                  onClick={() => setReportReason(reason.value)}
                >
                  <Text className={styles['reason-label']}>{reason.label}</Text>
                  <Text className={styles['reason-tip']}>{reason.tip}</Text>
                </View>
              ))}
            </View>
            <Textarea
              className={styles['report-input']}
              maxlength={500}
              placeholder='补充说明，可填写时间点、行为描述或证据线索'
              value={reportDescription}
              onInput={(event) => setReportDescription(event.detail.value)}
            />
            <View className={styles['report-actions']}>
              <View className={styles['report-cancel']} onClick={closeReportModal}>取消</View>
              <View className={styles['report-submit']} onClick={handleSubmitReport}>
                {reportSubmitting ? '提交中...' : '提交举报'}
              </View>
            </View>
          </View>
        </View>
      )}

      {showPasswordInput && (
        <View className={styles['password-modal']}>
          <View className={styles['password-content']}>
            <Text className={styles['password-title']}>请输入口令</Text>
            <Input
              className={styles['password-input']}
              type='text'
              placeholder='请输入私密局口令'
              value={password}
              onInput={(e) => setPassword(e.detail.value)}
            />
            <View className={styles['password-actions']}>
              <View className={styles['cancel-btn']} onClick={() => { setShowPasswordInput(false); setPassword('') }}>取消</View>
              <View className={styles['confirm-btn']} onClick={handleJoin}>确认</View>
            </View>
          </View>
        </View>
      )}

      <View className={styles['action-bar']}>
        {isParticipant && (
          <View className={`${styles['action-btn']} ${styles['btn-chat']}`} onClick={openGameChat}>
            聊天
          </View>
        )}

        {game.status === 'PENDING' && !isParticipant && (
          <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={handleJoin}>
            加入对局
          </View>
        )}

        {game.status === 'PENDING' && isParticipant && !isCreator && (
          <>
            <View className={`${styles['action-btn']} ${styles['btn-secondary']}`} onClick={handleLeave}>
              退出
            </View>
            <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={handleReady}>
              准备
            </View>
          </>
        )}

        {game.status === 'PENDING' && isCreator && isMatchedGame && (
          <>
            <View className={`${styles['action-btn']} ${styles['btn-secondary']}`} onClick={handleLeave}>
              退出
            </View>
            <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={handleStart}>
              开始对局
            </View>
          </>
        )}

        {game.status === 'PENDING' && isCreator && !isMatchedGame && (
          <>
            <View className={`${styles['action-btn']} ${styles['btn-danger']}`} onClick={handleCancel}>
              取消对局
            </View>
            <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={handleStart}>
              开始对局
            </View>
          </>
        )}

        {game.status === 'ONGOING' && isCreator && (
          <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={() => Taro.navigateTo({ url: `/pages/games/finish?id=${game.id}` })}>
            结束对局
          </View>
        )}

        {game.status === 'FINISHED' && isParticipant && (
          <>
            <View className={`${styles['action-btn']} ${styles['btn-secondary']}`} onClick={() => Taro.navigateTo({ url: `/pages/games/settlement?id=${game.id}` })}>
              结算明细
            </View>
            <View className={`${styles['action-btn']} ${styles['btn-secondary']}`} onClick={() => Taro.navigateTo({ url: `/pages/games/replay?id=${game.id}` })}>
              回放追溯
            </View>
          </>
        )}

        {game.status === 'FINISHED' && isParticipant && (
          <View className={`${styles['action-btn']} ${styles['btn-primary']}`} onClick={() => Taro.navigateTo({ url: `/pages/games/review?id=${game.id}` })}>
            评价麻友
          </View>
        )}
      </View>
    </View>
  )
}

function formatRemaining(expiresAt: string): string {
  const remaining = Math.max(0, new Date(expiresAt).getTime() - Date.now())
  const totalSeconds = Math.floor(remaining / 1000)
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0')
  const seconds = (totalSeconds % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

function UserTagStrip({ user }: { user?: User }) {
  const tags = [
    ...(user?.playStyleTags || []),
    ...(user?.activeTimeTags || []),
    ...(user?.preferredGameTypes || []),
    ...(user?.lifestyleTags || [])
  ]
    .map(tag => userTagLabels[tag] || tag)
    .slice(0, 4)

  if (tags.length === 0) {
    return null
  }

  return (
    <View className={styles['user-tag-strip']}>
      {tags.map(tag => (
        <Text key={tag} className={styles['user-tag-chip']}>{tag}</Text>
      ))}
    </View>
  )
}

function getAssetUrl(url: string) {
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
    return url
  }

  return `${api.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`
}
