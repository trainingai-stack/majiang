'use client'

import { Button, Form, Input, Modal, Select, Space, Table, message } from 'antd'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import StatusTag from '@/components/StatusTag'
import { apiRequest, buildQuery } from '@/lib/client-api'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { OrderRow, PageResult } from '@/types/business'

export default function OrdersPage() {
  const [rows, setRows] = useState<OrderRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<string | undefined>()
  const [page, setPage] = useState(1)
  const [refunding, setRefunding] = useState<OrderRow | null>(null)
  const [refundLoading, setRefundLoading] = useState(false)
  const [refundForm] = Form.useForm<{ reason: string }>()

  const load = async (nextPage = page) => {
    setLoading(true)
    try {
      const res = await apiRequest<PageResult<OrderRow>>(`/api/orders${buildQuery({ page: nextPage, pageSize: 20, keyword, status })}`)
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

  const openRefund = (row: OrderRow) => {
    refundForm.setFieldsValue({ reason: '后台订单退款' })
    setRefunding(row)
  }

  const refund = async () => {
    if (!refunding) return
    const values = await refundForm.validateFields()
    setRefundLoading(true)
    try {
      await apiRequest(`/api/orders/${refunding.id}/refund`, {
        method: 'POST',
        body: JSON.stringify({ reason: values.reason })
      })
      message.success('微信退款已发起')
      setRefunding(null)
      await load(page)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '退款失败')
    } finally {
      setRefundLoading(false)
    }
  }

  const canRefund = (row: OrderRow) => {
    return row.paymentStatus === 'paid' && row.status !== 'REFUNDED'
  }

  return (
    <>
      <PageHeader title='订单管理' description='查看预约棋牌室订单、支付和核销状态；已支付订单可在后台发起微信退款。' />
      <div className='toolbar'>
        <Input.Search placeholder='订单号、手机号、商家、房间' value={keyword} onChange={e => setKeyword(e.target.value)} onSearch={() => load(1)} style={{ width: 320 }} allowClear />
        <Select
          allowClear
          placeholder='订单状态'
          value={status}
          onChange={setStatus}
          style={{ width: 160 }}
          options={[
            { value: 'PENDING_PAYMENT', label: '待支付' },
            { value: 'PAID', label: '已支付' },
            { value: 'PENDING_CHECKIN', label: '待核销' },
            { value: 'CHECKED_IN', label: '已核销' },
            { value: 'CANCELLED', label: '已取消' },
            { value: 'REFUNDED', label: '已退款' }
          ]}
        />
      </div>
      <Table
        rowKey='id'
        loading={loading}
        dataSource={rows}
        pagination={{ current: page, total, pageSize: 20, onChange: load }}
        columns={[
          { title: '订单号', dataIndex: 'orderNo', width: 180 },
          { title: '用户', dataIndex: 'userPhone', width: 130 },
          { title: '商家', dataIndex: 'merchantName', ellipsis: true },
          { title: '房间', dataIndex: 'roomName', render: value => value || '-' },
          { title: '预约日期', dataIndex: 'scheduledDate', render: formatDateTime },
          { title: '时间段', render: (_, row) => `${row.startTime} - ${row.endTime}` },
          { title: '金额', dataIndex: 'finalPrice', render: formatCurrency },
          { title: '订单状态', dataIndex: 'status', render: value => <StatusTag value={value} /> },
          { title: '支付', dataIndex: 'paymentStatus', render: value => <StatusTag value={value} /> },
          {
            title: '操作',
            width: 110,
            render: (_, row) => canRefund(row) ? (
              <Button size='small' danger onClick={() => openRefund(row)}>退款</Button>
            ) : '-'
          }
        ]}
      />
      <Modal
        title='发起微信退款'
        open={Boolean(refunding)}
        onCancel={() => setRefunding(null)}
        onOk={refund}
        confirmLoading={refundLoading}
        okText='确认退款'
        okButtonProps={{ danger: true }}
        cancelText='取消'
      >
        <Space direction='vertical' size={12} style={{ width: '100%' }}>
          <div>订单号：{refunding?.orderNo}</div>
          <div>退款金额：{formatCurrency(refunding?.finalPrice)}</div>
          <Form form={refundForm} layout='vertical' requiredMark={false}>
            <Form.Item name='reason' label='退款原因' rules={[{ required: true, message: '请填写退款原因' }]}>
              <Input.TextArea rows={3} maxLength={80} showCount />
            </Form.Item>
          </Form>
        </Space>
      </Modal>
    </>
  )
}
