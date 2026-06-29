'use client'

import { Input, Select, Table, Tag, message } from 'antd'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { apiRequest, buildQuery } from '@/lib/client-api'
import { formatDateTime } from '@/lib/format'
import { PageResult, UserRow } from '@/types/business'

export default function UsersPage() {
  const [rows, setRows] = useState<UserRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [verified, setVerified] = useState<string | undefined>()
  const [page, setPage] = useState(1)

  const load = async (nextPage = page) => {
    setLoading(true)
    try {
      const res = await apiRequest<PageResult<UserRow>>(`/api/users${buildQuery({ page: nextPage, pageSize: 20, keyword, verified })}`)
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
  }, [verified])

  return (
    <>
      <PageHeader title='用户管理' description='查看小程序用户实名、信用、地区和玩法偏好。第一版保持只读。' />
      <div className='toolbar'>
        <Input.Search placeholder='手机号、昵称、地区' value={keyword} onChange={e => setKeyword(e.target.value)} onSearch={() => load(1)} style={{ width: 280 }} allowClear />
        <Select
          allowClear
          placeholder='实名状态'
          value={verified}
          onChange={setVerified}
          style={{ width: 140 }}
          options={[
            { value: 'true', label: '已实名' },
            { value: 'false', label: '未实名' }
          ]}
        />
      </div>
      <Table
        rowKey='id'
        loading={loading}
        dataSource={rows}
        pagination={{ current: page, total, pageSize: 20, onChange: load }}
        columns={[
          { title: '手机号', dataIndex: 'phone' },
          { title: '昵称', dataIndex: 'nickname', render: value => value || '-' },
          { title: '实名', dataIndex: 'isVerified', render: value => value ? <Tag color='gold'>已实名</Tag> : <Tag>未实名</Tag> },
          { title: '信用分', dataIndex: 'creditScore', sorter: (a, b) => a.creditScore - b.creditScore },
          { title: '地区', dataIndex: 'region', ellipsis: true, render: value => value || '-' },
          { title: '玩法偏好', dataIndex: 'gamePreference', render: value => value || '-' },
          { title: '水平', dataIndex: 'skillLevel', render: value => value || '-' },
          { title: '总局数', dataIndex: 'totalGames' },
          { title: '注册时间', dataIndex: 'createdAt', render: formatDateTime }
        ]}
      />
    </>
  )
}

