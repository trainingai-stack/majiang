'use client'

import {
  Button,
  Card,
  Descriptions,
  Drawer,
  Form,
  Input,
  Modal,
  Popconfirm,
  Rate,
  Space,
  Statistic,
  Table,
  Tabs,
  Typography,
  message
} from 'antd'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import StatusTag from '@/components/StatusTag'
import { apiRequest, buildQuery } from '@/lib/client-api'
import { formatCurrency, formatDateTime } from '@/lib/format'
import {
  MerchantDetail,
  MerchantInput,
  MerchantReviewRow,
  MerchantRoomRow,
  MerchantRow,
  PageResult
} from '@/types/business'

export default function MerchantsPage() {
  const [rows, setRows] = useState<MerchantRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<MerchantDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<MerchantRow | null>(null)
  const [form] = Form.useForm<MerchantInput>()

  const load = async (nextPage = page) => {
    setLoading(true)
    try {
      const res = await apiRequest<PageResult<MerchantRow>>(`/api/merchants${buildQuery({ page: nextPage, pageSize: 20, keyword, status: 'APPROVED' })}`)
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
  }, [])

  const openDetail = async (merchant: MerchantRow) => {
    setDetailLoading(true)
    try {
      const nextDetail = await apiRequest<MerchantDetail>(`/api/merchants/${merchant.id}`)
      setDetail(nextDetail)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载详情失败')
    } finally {
      setDetailLoading(false)
    }
  }

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    setFormOpen(true)
  }

  const openEdit = (merchant: MerchantRow) => {
    setEditing(merchant)
    form.setFieldsValue({
      ownerPhone: merchant.ownerPhone || '',
      name: merchant.name,
      phone: merchant.phone,
      address: merchant.address,
      status: 'APPROVED',
      description: merchant.description || '',
      businessHours: merchant.businessHours || '',
      legalPersonName: merchant.legalPersonName || '',
      legalPersonId: merchant.legalPersonId || '',
      licenseUrl: merchant.licenseUrl || '',
      logo: merchant.logo || ''
    })
    setFormOpen(true)
  }

  const submitMerchant = async () => {
    const values = await form.validateFields()
    const payload = { ...values, status: 'APPROVED' }
    const editingMerchant = editing
    const method = editingMerchant ? 'PATCH' : 'POST'
    const url = editingMerchant ? `/api/merchants/${editingMerchant.id}` : '/api/merchants'
    await apiRequest(url, { method, body: JSON.stringify(payload) })
    message.success(editingMerchant ? '商家已更新' : '商家已创建')
    setFormOpen(false)
    await load(editingMerchant ? page : 1)
    if (editingMerchant && detail?.merchant.id === editingMerchant.id) await openDetail(editingMerchant)
  }

  const remove = async (merchant: MerchantRow) => {
    try {
      await apiRequest(`/api/merchants/${merchant.id}`, { method: 'DELETE' })
      message.success('商家已删除')
      setDetail(null)
      await load(page)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  return (
    <>
      <PageHeader
        title='商家管理'
        description='只管理已通过入驻审核的商家。这里处理商家资料、房间、经营数据和用户评价。'
        extra={<Button type='primary' onClick={openCreate}>新建已入驻商家</Button>}
      />
      <div className='toolbar'>
        <Input.Search placeholder='商家名、手机号、地址' value={keyword} onChange={event => setKeyword(event.target.value)} onSearch={() => load(1)} style={{ width: 300 }} allowClear />
        <Button onClick={() => load(1)}>刷新</Button>
      </div>
      <Table
        rowKey='id'
        loading={loading}
        dataSource={rows}
        pagination={{ current: page, total, pageSize: 20, onChange: load }}
        columns={[
          { title: '商家', dataIndex: 'name', render: (value, row) => <Button type='link' onClick={() => openDetail(row)}>{value}</Button> },
          { title: '状态', dataIndex: 'status', render: value => <StatusTag value={value} /> },
          { title: '联系电话', dataIndex: 'phone' },
          { title: '账号手机号', dataIndex: 'ownerPhone', render: value => value || '-' },
          { title: '地址', dataIndex: 'address', ellipsis: true },
          { title: '评分', dataIndex: 'rating', render: value => Number(value || 0).toFixed(1) },
          { title: '房间', dataIndex: 'roomCount', width: 80 },
          { title: '创建时间', dataIndex: 'createdAt', render: formatDateTime },
          {
            title: '操作',
            width: 170,
            render: (_, row) => (
              <Space>
                <Button size='small' onClick={() => openDetail(row)}>查看</Button>
                <Button size='small' onClick={() => openEdit(row)}>编辑</Button>
                <Popconfirm title='确认删除这个商家？' description='已有房间、订单或评价的商家不能直接删除。' onConfirm={() => remove(row)}>
                  <Button size='small' danger>删除</Button>
                </Popconfirm>
              </Space>
            )
          }
        ]}
      />

      <Drawer width={860} title='商家详情' open={Boolean(detail) || detailLoading} loading={detailLoading} onClose={() => setDetail(null)} extra={detail ? (
        <Button onClick={() => openEdit(detail.merchant)}>编辑</Button>
      ) : null}>
        {detail ? <MerchantDetailTabs detail={detail} /> : null}
      </Drawer>

      <Modal title={editing ? '编辑商家' : '新建已入驻商家'} open={formOpen} onCancel={() => setFormOpen(false)} onOk={submitMerchant} okText='保存' width={720}>
        <Form form={form} layout='vertical' requiredMark={false}>
          <Form.Item name='ownerPhone' label='商家账号手机号' rules={[{ required: !editing, message: '请输入商家账号手机号' }]}>
            <Input disabled={Boolean(editing)} placeholder='用于绑定或创建商家账号' />
          </Form.Item>
          <Form.Item name='name' label='商家名称' rules={[{ required: true, message: '请输入商家名称' }]}>
            <Input />
          </Form.Item>
          <Space align='start' style={{ width: '100%' }} size={16}>
            <Form.Item name='phone' label='联系电话' rules={[{ required: true, message: '请输入联系电话' }]} style={{ flex: 1 }}>
              <Input />
            </Form.Item>
            <Form.Item name='businessHours' label='营业时间' style={{ flex: 1 }}>
              <Input placeholder='例如 10:00-02:00' />
            </Form.Item>
          </Space>
          <Form.Item name='address' label='地址' rules={[{ required: true, message: '请输入地址' }]}>
            <Input />
          </Form.Item>
          <Form.Item name='description' label='商家说明'>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Space align='start' style={{ width: '100%' }} size={16}>
            <Form.Item name='legalPersonName' label='法人姓名' style={{ flex: 1 }}>
              <Input />
            </Form.Item>
            <Form.Item name='legalPersonId' label='法人身份证' style={{ flex: 1 }}>
              <Input />
            </Form.Item>
          </Space>
          <Form.Item name='licenseUrl' label='营业执照地址'>
            <Input placeholder='图片或文件 URL' />
          </Form.Item>
          <Form.Item name='logo' label='Logo 地址'>
            <Input placeholder='图片 URL' />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

function MerchantDetailTabs({ detail }: { detail: MerchantDetail }) {
  return (
    <Tabs
      items={[
        { key: 'profile', label: '资料', children: <MerchantProfile merchant={detail.merchant} /> },
        { key: 'rooms', label: `房间 ${detail.rooms.length}`, children: <RoomsTable rooms={detail.rooms} /> },
        { key: 'stats', label: '数据', children: <MerchantStatsView detail={detail} /> },
        { key: 'reviews', label: `评价 ${detail.reviews.length}`, children: <ReviewsTable reviews={detail.reviews} /> }
      ]}
    />
  )
}

function MerchantProfile({ merchant }: { merchant: MerchantRow }) {
  return (
    <Descriptions column={1} bordered>
      <Descriptions.Item label='商家名称'>{merchant.name}</Descriptions.Item>
      <Descriptions.Item label='状态'><StatusTag value={merchant.status} /></Descriptions.Item>
      <Descriptions.Item label='地址'>{merchant.address}</Descriptions.Item>
      <Descriptions.Item label='联系电话'>{merchant.phone}</Descriptions.Item>
      <Descriptions.Item label='账号手机号'>{merchant.ownerPhone || '-'}</Descriptions.Item>
      <Descriptions.Item label='营业时间'>{merchant.businessHours || '-'}</Descriptions.Item>
      <Descriptions.Item label='说明'>{merchant.description || '-'}</Descriptions.Item>
      <Descriptions.Item label='法人'>{merchant.legalPersonName || '-'}</Descriptions.Item>
      <Descriptions.Item label='法人身份证'>{merchant.legalPersonId || '-'}</Descriptions.Item>
      <Descriptions.Item label='营业执照'>{merchant.licenseUrl ? <Typography.Text copyable>{merchant.licenseUrl}</Typography.Text> : '-'}</Descriptions.Item>
      <Descriptions.Item label='Logo'>{merchant.logo ? <Typography.Text copyable>{merchant.logo}</Typography.Text> : '-'}</Descriptions.Item>
      <Descriptions.Item label='创建时间'>{formatDateTime(merchant.createdAt)}</Descriptions.Item>
      <Descriptions.Item label='更新时间'>{formatDateTime(merchant.updatedAt)}</Descriptions.Item>
    </Descriptions>
  )
}

function RoomsTable({ rooms }: { rooms: MerchantRoomRow[] }) {
  return (
    <Table
      rowKey='id'
      dataSource={rooms}
      pagination={false}
      columns={[
        { title: '房间', dataIndex: 'name' },
        { title: '状态', dataIndex: 'status', render: value => <StatusTag value={value} /> },
        { title: '容量', dataIndex: 'capacity', render: value => `${value} 人` },
        { title: '小时价', dataIndex: 'hourlyPrice', render: formatCurrency },
        { title: '场次价', dataIndex: 'sessionPrice', render: value => value ? formatCurrency(value) : '-' },
        { title: '设施', dataIndex: 'facilities', ellipsis: true, render: value => value || '-' },
        { title: '创建时间', dataIndex: 'createdAt', render: formatDateTime }
      ]}
    />
  )
}

function MerchantStatsView({ detail }: { detail: MerchantDetail }) {
  const stats = detail.stats
  return (
    <Space direction='vertical' size={16} style={{ width: '100%' }}>
      <div className='metric-grid'>
        <Card><Statistic title='房间数' value={stats.roomCount} /></Card>
        <Card><Statistic title='订单数' value={stats.orderCount} /></Card>
        <Card><Statistic title='已支付订单' value={stats.paidOrderCount} /></Card>
        <Card><Statistic title='成交金额' value={stats.totalAmount} precision={2} prefix='¥' /></Card>
      </div>
      <Descriptions column={2} bordered>
        <Descriptions.Item label='待支付订单'>{stats.pendingOrderCount}</Descriptions.Item>
        <Descriptions.Item label='评价数'>{stats.reviewCount}</Descriptions.Item>
        <Descriptions.Item label='平均评分'>{Number(stats.avgRating || 0).toFixed(1)}</Descriptions.Item>
        <Descriptions.Item label='商家表评分'>{Number(detail.merchant.rating || 0).toFixed(1)}</Descriptions.Item>
      </Descriptions>
    </Space>
  )
}

function ReviewsTable({ reviews }: { reviews: MerchantReviewRow[] }) {
  return (
    <Table
      rowKey='id'
      dataSource={reviews}
      pagination={{ pageSize: 10 }}
      columns={[
        { title: '用户', render: (_, row) => row.userNickname || row.userPhone || '-' },
        { title: '评分', dataIndex: 'rating', render: value => <Rate disabled value={Number(value || 0)} /> },
        { title: '环境', dataIndex: 'environmentRating', width: 80, render: value => value || '-' },
        { title: '服务', dataIndex: 'serviceRating', width: 80, render: value => value || '-' },
        { title: '设施', dataIndex: 'facilityRating', width: 80, render: value => value || '-' },
        { title: '内容', dataIndex: 'comment', ellipsis: true, render: value => value || '-' },
        { title: '回复', dataIndex: 'reply', ellipsis: true, render: value => value || '-' },
        { title: '时间', dataIndex: 'createdAt', render: formatDateTime }
      ]}
    />
  )
}
