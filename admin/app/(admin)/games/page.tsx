'use client'

import { Input, Select, Table, message } from 'antd'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import StatusTag from '@/components/StatusTag'
import { apiRequest, buildQuery } from '@/lib/client-api'
import { formatDateTime } from '@/lib/format'
import { GameRow, PageResult } from '@/types/business'

export default function GamesPage() {
  const [rows, setRows] = useState<GameRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<string | undefined>()
  const [page, setPage] = useState(1)

  const load = async (nextPage = page) => {
    setLoading(true)
    try {
      const res = await apiRequest<PageResult<GameRow>>(`/api/games${buildQuery({ page: nextPage, pageSize: 20, keyword, status })}`)
      setRows(res.items)
      setTotal(res.pagination.total)
      setPage(nextPage)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  return (
    <>
      <PageHeader title='组局列表' description='查看平台约局状态、人数、玩法和关联棋牌室。匹配相关配置在同级二级菜单中管理。' />
      <div className='toolbar'>
        <Input.Search placeholder='标题、地点、发起人手机号、商家' value={keyword} onChange={e => setKeyword(e.target.value)} onSearch={() => load(1)} style={{ width: 340 }} allowClear />
        <Select
          allowClear
          placeholder='组局状态'
          value={status}
          onChange={setStatus}
          style={{ width: 150 }}
          options={[
            { value: 'PENDING', label: '待开始' },
            { value: 'WAITING', label: '等待中' },
            { value: 'IN_PROGRESS', label: '进行中' },
            { value: 'FINISHED', label: '已结束' },
            { value: 'CANCELLED', label: '已取消' }
          ]}
        />
      </div>
      <Table
        rowKey='id'
        loading={loading}
        dataSource={rows}
        pagination={{ current: page, total, pageSize: 20, onChange: load }}
        columns={[
          { title: '标题', dataIndex: 'title', ellipsis: true },
          { title: '状态', dataIndex: 'status', render: value => <StatusTag value={value} /> },
          { title: '玩法', dataIndex: 'gameType' },
          { title: '人数', render: (_, row) => `${row.currentPlayers}/${row.maxPlayers}` },
          { title: '发起人', dataIndex: 'creatorPhone', render: value => value || '-' },
          { title: '地点', dataIndex: 'location', ellipsis: true, render: (_, row) => row.merchantName || row.location || '自定义地点' },
          { title: '房间', dataIndex: 'roomName', render: value => value || '-' },
          { title: '开局时间', dataIndex: 'scheduledTime', render: formatDateTime }
        ]}
      />
    </>
  )
}
