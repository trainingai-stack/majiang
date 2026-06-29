'use client'

import { BankOutlined, CalendarOutlined, CheckCircleOutlined, TeamOutlined } from '@ant-design/icons'
import { Card, List, Space, Table, Tag, Typography, message } from 'antd'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import StatusTag from '@/components/StatusTag'
import { apiRequest } from '@/lib/client-api'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { AuditLog } from '@/types/admin'
import { DashboardStats, GameRow, MerchantRow, OrderRow } from '@/types/business'

interface DashboardData {
  stats: DashboardStats
  pendingMerchants: MerchantRow[]
  recentOrders: OrderRow[]
  recentGames: GameRow[]
  auditLogs: AuditLog[]
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest<DashboardData>('/api/dashboard')
      .then(setData)
      .catch(error => message.error(error.message))
      .finally(() => setLoading(false))
  }, [])

  const stats = data?.stats

  return (
    <>
      <PageHeader title='工作台' description='今天要处理的运营事项和核心业务状态。' />
      <div className='metric-grid'>
        <Metric label='用户总数 / 已实名' value={`${stats?.totalUsers || 0} / ${stats?.verifiedUsers || 0}`} icon={<TeamOutlined />} />
        <Metric label='待审核商家' value={stats?.pendingMerchants || 0} icon={<BankOutlined />} />
        <Metric label='今日预约订单' value={stats?.todayOrders || 0} icon={<CalendarOutlined />} />
        <Metric label='今日支付金额' value={formatCurrency(stats?.todayPaidAmount || 0)} icon={<CheckCircleOutlined />} />
      </div>

      <div className='content-grid'>
        <Space direction='vertical' size={18} style={{ width: '100%' }}>
          <Card title='待审核商家' className='panel-card' loading={loading}>
            <Table
              rowKey='id'
              size='middle'
              pagination={false}
              dataSource={data?.pendingMerchants || []}
              columns={[
                { title: '商家', dataIndex: 'name' },
                { title: '联系人', dataIndex: 'phone' },
                { title: '地址', dataIndex: 'address', ellipsis: true },
                { title: '申请时间', dataIndex: 'createdAt', render: formatDateTime }
              ]}
            />
          </Card>
          <Card title='近期订单' className='panel-card' loading={loading}>
            <Table
              rowKey='id'
              size='middle'
              pagination={false}
              dataSource={data?.recentOrders || []}
              columns={[
                { title: '订单号', dataIndex: 'orderNo' },
                { title: '商家', dataIndex: 'merchantName' },
                { title: '金额', dataIndex: 'finalPrice', render: formatCurrency },
                { title: '状态', dataIndex: 'status', render: value => <StatusTag value={value} /> }
              ]}
            />
          </Card>
        </Space>

        <Space direction='vertical' size={18} style={{ width: '100%' }}>
          <Card title='近期组局' className='panel-card' loading={loading}>
            <List
              dataSource={data?.recentGames || []}
              renderItem={item => (
                <List.Item>
                  <List.Item.Meta
                    title={<Space><span>{item.title}</span><StatusTag value={item.status} /></Space>}
                    description={`${item.currentPlayers}/${item.maxPlayers} 人 · ${formatDateTime(item.scheduledTime)}`}
                  />
                </List.Item>
              )}
            />
          </Card>
          <Card title='后台审计' className='panel-card' loading={loading}>
            <List
              dataSource={data?.auditLogs || []}
              renderItem={item => (
                <List.Item>
                  <List.Item.Meta
                    title={<Space><Tag>{item.action}</Tag><Typography.Text>{item.actorEmail}</Typography.Text></Space>}
                    description={`${item.detail || item.targetType} · ${formatDateTime(item.createdAt)}`}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Space>
      </div>
    </>
  )
}

function Metric({ label, value, icon }: { label: string; value: string | number; icon: ReactNode }) {
  return (
    <div className='metric-card'>
      <Space style={{ color: '#60909c' }}>{icon}<span className='metric-label'>{label}</span></Space>
      <div className='metric-value'>{value}</div>
    </div>
  )
}
