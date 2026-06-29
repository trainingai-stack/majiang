'use client'

import { Button, Input, Popconfirm, Select, Space, Table, Tag, message } from 'antd'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { apiRequest, buildQuery } from '@/lib/client-api'
import { formatDateTime } from '@/lib/format'
import { MatchingPoolRow, PageResult } from '@/types/business'

const statusMap: Record<string, { text: string; color: string }> = {
  PENDING: { text: '等待匹配', color: 'gold' },
  MATCHED: { text: '已成局', color: 'green' },
  CANCELLED: { text: '已取消', color: 'default' }
}

const gameStatusMap: Record<string, { text: string; color: string }> = {
  PENDING: { text: '待开始', color: 'gold' },
  WAITING: { text: '等待中', color: 'blue' },
  IN_PROGRESS: { text: '进行中', color: 'processing' },
  FINISHED: { text: '已结束', color: 'default' },
  CANCELLED: { text: '已取消', color: 'default' }
}

const typeMap: Record<string, string> = {
  RANDOM: '随机匹配',
  CONDITION: '条件匹配'
}

export default function MatchingListPage() {
  const [rows, setRows] = useState<MatchingPoolRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<string | undefined>()
  const [matchType, setMatchType] = useState<string | undefined>()
  const [page, setPage] = useState(1)
  const [expiring, setExpiring] = useState(false)

  const load = async (nextPage = page) => {
    setLoading(true)
    try {
      const res = await apiRequest<PageResult<MatchingPoolRow>>(`/api/matching-list${buildQuery({ page: nextPage, pageSize: 20, keyword, status, matchType })}`)
      setRows(res.items)
      setTotal(res.pagination.total)
      setPage(nextPage)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载匹配列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, matchType])

  const cancel = async (row: MatchingPoolRow) => {
    try {
      await apiRequest(`/api/matching-list/${row.id}/cancel`, { method: 'POST' })
      message.success('已取消匹配')
      load(page)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '取消失败')
    }
  }

  const expireNow = async () => {
    setExpiring(true)
    try {
      const res = await apiRequest<{ pendingCancelled: number; gamesCancelled: number }>('/api/matching-rules/expire', { method: 'POST' })
      message.success(`已清理等待匹配 ${res.pendingCancelled} 条，取消过期组局 ${res.gamesCancelled} 个`)
      load(1)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '清理失败')
    } finally {
      setExpiring(false)
    }
  }

  const renderStatus = (value?: string | null) => {
    const meta = value ? statusMap[value] : undefined
    return <Tag color={meta?.color || 'default'}>{meta?.text || value || '-'}</Tag>
  }

  const renderGameStatus = (value?: string | null) => {
    const meta = value ? gameStatusMap[value] : undefined
    return <Tag color={meta?.color || 'default'}>{meta?.text || value || '-'}</Tag>
  }

  return (
    <>
      <PageHeader title='匹配列表' description='查看随机匹配、条件匹配的等待、成局与取消状态；可手动取消异常匹配。' />
      <div className='toolbar'>
        <Input.Search placeholder='用户手机号、昵称、对方手机号、组局标题' value={keyword} onChange={e => setKeyword(e.target.value)} onSearch={() => load(1)} style={{ width: 360 }} allowClear />
        <Select
          allowClear
          placeholder='匹配类型'
          value={matchType}
          onChange={setMatchType}
          style={{ width: 150 }}
          options={[
            { value: 'RANDOM', label: '随机匹配' },
            { value: 'CONDITION', label: '条件匹配' }
          ]}
        />
        <Select
          allowClear
          placeholder='匹配状态'
          value={status}
          onChange={setStatus}
          style={{ width: 150 }}
          options={[
            { value: 'PENDING', label: '等待匹配' },
            { value: 'MATCHED', label: '已成局' },
            { value: 'CANCELLED', label: '已取消' }
          ]}
        />
        <Button loading={expiring} onClick={expireNow}>立即清理过期</Button>
      </div>
      <Table
        rowKey='id'
        loading={loading}
        dataSource={rows}
        pagination={{ current: page, total, pageSize: 20, onChange: load }}
        columns={[
          { title: '用户', render: (_, row) => row.userNickname || row.userPhone || row.userId },
          { title: '类型', dataIndex: 'matchType', render: value => typeMap[value] || value },
          { title: '状态', dataIndex: 'status', render: renderStatus },
          { title: '玩法', dataIndex: 'gameType', render: value => value || '-' },
          { title: '匹配对象', dataIndex: 'matchedPhone', render: value => value || '-' },
          { title: '关联组局', render: (_, row) => row.gameTitle || row.gameId || '-' },
          { title: '组局状态', dataIndex: 'gameStatus', render: value => value ? renderGameStatus(value) : '-' },
          { title: '过期时间', dataIndex: 'expiresAt', render: formatDateTime },
          { title: '更新时间', dataIndex: 'updatedAt', render: formatDateTime },
          {
            title: '操作',
            width: 120,
            render: (_, row) => (
              row.status === 'CANCELLED' ? '-' : (
                <Space>
                  <Popconfirm title='确认取消这条匹配？关联待开始组局也会同步取消。' onConfirm={() => cancel(row)}>
                    <Button size='small' danger>取消</Button>
                  </Popconfirm>
                </Space>
              )
            )
          }
        ]}
      />
    </>
  )
}
