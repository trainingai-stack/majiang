export function formatCurrency(value: number | null | undefined) {
  return `¥${Number(value || 0).toFixed(2)}`
}

export function formatDateTime(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('zh-CN', { hour12: false })
}

export function compactId(value: string) {
  if (value.length <= 10) return value
  return `${value.slice(0, 6)}...${value.slice(-4)}`
}

export const statusText: Record<string, string> = {
  PENDING: '待审核',
  APPROVED: '已通过',
  REJECTED: '已驳回',
  PENDING_PAYMENT: '待支付',
  PAID: '已支付',
  CANCELLED: '已取消',
  COMPLETED: '已完成',
  PENDING_CHECKIN: '待核销',
  CHECKED_IN: '已核销',
  REFUNDED: '已退款',
  pending: '待支付',
  paid: '已支付',
  refunded: '已退款',
  cancelled: '已取消',
  WAITING: '待开始',
  IN_PROGRESS: '进行中',
  FINISHED: '已结束'
}

export function getStatusText(value?: string | null) {
  if (!value) return '-'
  return statusText[value] || value
}
