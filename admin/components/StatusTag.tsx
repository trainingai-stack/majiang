import { Tag } from 'antd'
import { getStatusText } from '@/lib/format'

const colorMap: Record<string, string> = {
  PENDING: 'gold',
  APPROVED: 'green',
  REJECTED: 'red',
  PENDING_PAYMENT: 'gold',
  PAID: 'green',
  PENDING_CHECKIN: 'cyan',
  CHECKED_IN: 'green',
  CANCELLED: 'default',
  REFUNDED: 'default',
  pending: 'gold',
  paid: 'green',
  refunded: 'default',
  cancelled: 'default',
  IN_PROGRESS: 'processing',
  FINISHED: 'default',
  ACTIVE: 'green',
  DISABLED: 'default'
}

export default function StatusTag({ value }: { value?: string | null }) {
  return <Tag color={value ? colorMap[value] || 'default' : 'default'}>{getStatusText(value)}</Tag>
}
