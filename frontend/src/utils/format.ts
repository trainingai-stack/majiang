export const formatTime = (date: Date | string | number): string => {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = (d.getMonth() + 1).toString().padStart(2, '0')
  const day = d.getDate().toString().padStart(2, '0')
  const hour = d.getHours().toString().padStart(2, '0')
  const minute = d.getMinutes().toString().padStart(2, '0')
  const second = d.getSeconds().toString().padStart(2, '0')
  
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

export const formatDate = (date: Date | string | number): string => {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = (d.getMonth() + 1).toString().padStart(2, '0')
  const day = d.getDate().toString().padStart(2, '0')
  
  return `${year}-${month}-${day}`
}

export const formatTimeOnly = (date: Date | string | number): string => {
  const d = new Date(date)
  const hour = d.getHours().toString().padStart(2, '0')
  const minute = d.getMinutes().toString().padStart(2, '0')
  
  return `${hour}:${minute}`
}

export const formatRelativeTime = (date: Date | string | number): string => {
  const d = new Date(date)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  const week = 7 * day
  const month = 30 * day
  
  if (diff < minute) {
    return '刚刚'
  } else if (diff < hour) {
    return `${Math.floor(diff / minute)}分钟前`
  } else if (diff < day) {
    return `${Math.floor(diff / hour)}小时前`
  } else if (diff < week) {
    return `${Math.floor(diff / day)}天前`
  } else if (diff < month) {
    return `${Math.floor(diff / week)}周前`
  } else {
    return formatDate(d)
  }
}

export const formatPrice = (price: number): string => {
  return `¥${price.toFixed(2)}`
}

export const formatDistance = (distance: number): string => {
  if (distance < 1000) {
    return `${Math.round(distance)}m`
  } else {
    return `${(distance / 1000).toFixed(1)}km`
  }
}

export const formatDuration = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes}分钟`
  } else {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return mins > 0 ? `${hours}小时${mins}分钟` : `${hours}小时`
  }
}

export const getGameTypeText = (type: string): string => {
  const typeMap: Record<string, string> = {
    SICHUAN: '四川麻将',
    GUOBIAO: '国标麻将',
    GUANGDONG: '广东麻将',
    OTHER: '其他'
  }
  return typeMap[type] || type
}

export const getSkillLevelText = (level: string): string => {
  const levelMap: Record<string, string> = {
    BEGINNER: '新手',
    INTERMEDIATE: '进阶',
    EXPERT: '高手'
  }
  return levelMap[level] || level
}

export const getGameStatusText = (status: string): string => {
  const statusMap: Record<string, string> = {
    PENDING: '待开始',
    ONGOING: '进行中',
    FINISHED: '已结束',
    CANCELLED: '已取消'
  }
  return statusMap[status] || status
}

export const getOrderStatusText = (status: string): string => {
  const statusMap: Record<string, string> = {
    PENDING_PAYMENT: '待支付',
    PENDING_CHECKIN: '待核销',
    ONGOING: '使用中',
    COMPLETED: '已完成',
    CANCELLED: '已取消',
    REFUNDED: '已退款'
  }
  return statusMap[status] || status
}

export const getRoomStatusText = (status: string): string => {
  const statusMap: Record<string, string> = {
    AVAILABLE: '空闲',
    RESERVED: '已预约',
    IN_USE: '使用中',
    MAINTENANCE: '维护中'
  }
  return statusMap[status] || status
}

export const getMerchantStatusText = (status: string): string => {
  const statusMap: Record<string, string> = {
    PENDING: '待审核',
    APPROVED: '已通过',
    REJECTED: '已拒绝',
    SUSPENDED: '已暂停'
  }
  return statusMap[status] || status
}

export const getCreditLevel = (score: number): { level: string; color: string } => {
  if (score >= 120) {
    return { level: '优秀', color: '#52c41a' }
  } else if (score >= 100) {
    return { level: '良好', color: '#1890ff' }
  } else if (score >= 80) {
    return { level: '一般', color: '#faad14' }
  } else {
    return { level: '较差', color: '#ff4d4f' }
  }
}

export const maskPhone = (phone: string): string => {
  if (!phone || phone.length !== 11) return phone
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`
}

export const maskIdCard = (idCard: string): string => {
  if (!idCard || idCard.length < 15) return idCard
  return `${idCard.slice(0, 6)}********${idCard.slice(-4)}`
}
