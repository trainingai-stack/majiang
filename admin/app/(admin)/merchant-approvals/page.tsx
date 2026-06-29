'use client'

import {
  Button,
  Descriptions,
  Drawer,
  Form,
  Image,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Typography,
  Select,
  message
} from 'antd'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import StatusTag from '@/components/StatusTag'
import { apiRequest, buildQuery } from '@/lib/client-api'
import { formatDateTime } from '@/lib/format'
import { MerchantDetail, MerchantRow, PageResult } from '@/types/business'

const businessAssetBaseUrl = (process.env.NEXT_PUBLIC_BUSINESS_ASSET_BASE_URL || 'http://localhost:3001').replace(/\/$/, '')

export default function MerchantApprovalsPage() {
  const [rows, setRows] = useState<MerchantRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<string | undefined>('PENDING,REJECTED')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<MerchantDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [rejecting, setRejecting] = useState<MerchantRow | null>(null)
  const [approvingId, setApprovingId] = useState<string | null>(null)
  const [rejectForm] = Form.useForm<{ reason: string }>()

  const load = async (nextPage = page) => {
    setLoading(true)
    try {
      const res = await apiRequest<PageResult<MerchantRow>>(`/api/merchants${buildQuery({ page: nextPage, pageSize: 20, keyword, status })}`)
      setRows(res.items)
      setTotal(res.pagination.total)
      setPage(nextPage)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载商家申请失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const openDetail = async (merchant: MerchantRow) => {
    setDetailLoading(true)
    try {
      const nextDetail = await apiRequest<MerchantDetail>(`/api/merchants/${merchant.id}`)
      setDetail(nextDetail)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载申请详情失败')
    } finally {
      setDetailLoading(false)
    }
  }

  const approve = async (merchant: MerchantRow) => {
    setApprovingId(merchant.id)
    try {
      await apiRequest(`/api/merchants/${merchant.id}/approve`, { method: 'POST' })
      message.success('已通过，商家已进入商家管理')
      setDetail(null)
      await load(page)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '通过商家申请失败')
    } finally {
      setApprovingId(null)
    }
  }

  const openReject = (merchant: MerchantRow) => {
    rejectForm.resetFields()
    setRejecting(merchant)
  }

  const reject = async () => {
    if (!rejecting) return
    const values = await rejectForm.validateFields()
    await apiRequest(`/api/merchants/${rejecting.id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason: values.reason })
    })
    message.success('已驳回商家申请')
    setRejecting(null)
    setDetail(null)
    await load(page)
  }

  return (
    <>
      <PageHeader
        title='商家审核'
        description='处理待审核商家申请；驳回记录会保留在这里，状态显示为已驳回。'
      />
      <div className='toolbar'>
        <Input.Search
          placeholder='商家名、手机号、地址'
          value={keyword}
          onChange={event => setKeyword(event.target.value)}
          onSearch={() => load(1)}
          style={{ width: 300 }}
          allowClear
        />
        <Select
          placeholder='审核状态'
          value={status}
          onChange={setStatus}
          style={{ width: 170 }}
          options={[
            { value: 'PENDING,REJECTED', label: '待审核/已驳回' },
            { value: 'PENDING', label: '待审核' },
            { value: 'REJECTED', label: '已驳回' }
          ]}
        />
        <Button onClick={() => load(1)}>刷新</Button>
      </div>
      <Table
        rowKey='id'
        loading={loading}
        dataSource={rows}
        pagination={{ current: page, total, pageSize: 20, onChange: load }}
        columns={[
          { title: '商家', dataIndex: 'name', render: (value, row) => <Button type='link' onClick={() => openDetail(row)}>{value}</Button> },
          { title: '状态', dataIndex: 'status', width: 110, render: value => <StatusTag value={value} /> },
          { title: '账号手机号', dataIndex: 'ownerPhone', render: value => value || '-' },
          { title: '联系电话', dataIndex: 'phone' },
          { title: '地址', dataIndex: 'address', ellipsis: true },
          { title: '法人', dataIndex: 'legalPersonName', render: value => value || '-' },
          { title: '营业执照', dataIndex: 'licenseUrl', width: 110, render: value => value ? <Typography.Text type='success'>已上传</Typography.Text> : '-' },
          { title: '申请时间', dataIndex: 'createdAt', render: formatDateTime },
          {
            title: '操作',
            width: 190,
            render: (_, row) => (
              <Space>
                <Button size='small' onClick={() => openDetail(row)}>查看</Button>
                {row.status === 'PENDING' ? (
                  <>
                    <ApproveButton merchant={row} loading={approvingId === row.id} onApprove={approve} />
                    <Button size='small' danger onClick={() => openReject(row)}>驳回</Button>
                  </>
                ) : null}
              </Space>
            )
          }
        ]}
      />

      <Drawer
        width={720}
        title='申请详情'
        open={Boolean(detail) || detailLoading}
        loading={detailLoading}
        onClose={() => setDetail(null)}
        extra={detail?.merchant.status === 'PENDING' ? (
          <Space>
            <ApproveButton merchant={detail.merchant} loading={approvingId === detail.merchant.id} onApprove={approve} />
            <Button danger onClick={() => openReject(detail.merchant)}>驳回</Button>
          </Space>
        ) : null}
      >
        {detail ? <ApprovalDetail merchant={detail.merchant} /> : null}
      </Drawer>

      <Modal
        title='驳回商家申请'
        open={Boolean(rejecting)}
        onCancel={() => setRejecting(null)}
        onOk={reject}
        okText='确认驳回'
        okButtonProps={{ danger: true }}
        cancelText='取消'
      >
        <Typography.Paragraph type='secondary'>
          请写清楚驳回原因，方便运营或商家后续补充资料。
        </Typography.Paragraph>
        <Form form={rejectForm} layout='vertical' requiredMark={false}>
          <Form.Item name='reason' label='驳回原因' rules={[{ required: true, message: '请填写驳回原因' }]}>
            <Input.TextArea rows={4} maxLength={200} showCount />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

function ApproveButton({
  merchant,
  loading,
  onApprove
}: {
  merchant: MerchantRow
  loading: boolean
  onApprove: (merchant: MerchantRow) => Promise<void>
}) {
  return (
    <Popconfirm
      title='通过商家申请'
      description={`确认通过「${merchant.name}」？通过后该商家会进入商家管理。`}
      okText='通过'
      cancelText='取消'
      onConfirm={() => onApprove(merchant)}
    >
      <Button size='small' type='primary' loading={loading}>
        通过
      </Button>
    </Popconfirm>
  )
}

function ApprovalDetail({ merchant }: { merchant: MerchantRow }) {
  return (
    <Descriptions column={1} bordered>
      <Descriptions.Item label='商家名称'>{merchant.name}</Descriptions.Item>
      <Descriptions.Item label='状态'><StatusTag value={merchant.status} /></Descriptions.Item>
      <Descriptions.Item label='账号手机号'>{merchant.ownerPhone || '-'}</Descriptions.Item>
      <Descriptions.Item label='联系电话'>{merchant.phone}</Descriptions.Item>
      <Descriptions.Item label='地址'>{merchant.address}</Descriptions.Item>
      <Descriptions.Item label='营业时间'>{merchant.businessHours || '-'}</Descriptions.Item>
      <Descriptions.Item label='商家说明'>{merchant.description || '-'}</Descriptions.Item>
      {merchant.status === 'REJECTED' ? <Descriptions.Item label='驳回原因'>{merchant.rejectReason || '-'}</Descriptions.Item> : null}
      <Descriptions.Item label='法人姓名'>{merchant.legalPersonName || '-'}</Descriptions.Item>
      <Descriptions.Item label='法人身份证'>{merchant.legalPersonId || '-'}</Descriptions.Item>
      <Descriptions.Item label='营业执照'>{merchant.licenseUrl ? <LicensePreview url={merchant.licenseUrl} /> : '-'}</Descriptions.Item>
      <Descriptions.Item label='Logo'>{merchant.logo ? <Typography.Text copyable>{merchant.logo}</Typography.Text> : '-'}</Descriptions.Item>
      <Descriptions.Item label='申请时间'>{formatDateTime(merchant.createdAt)}</Descriptions.Item>
      <Descriptions.Item label='更新时间'>{formatDateTime(merchant.updatedAt)}</Descriptions.Item>
    </Descriptions>
  )
}

function LicensePreview({ url }: { url: string }) {
  const previewUrl = getBusinessAssetUrl(url)

  return (
    <Space direction='vertical' size={8}>
      <Image width={220} src={previewUrl} alt='营业执照' />
      <Space>
        <Typography.Text copyable>{url}</Typography.Text>
        <Typography.Link href={previewUrl} target='_blank' rel='noreferrer'>打开</Typography.Link>
      </Space>
    </Space>
  )
}

function getBusinessAssetUrl(url: string) {
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
    return url
  }

  if (!businessAssetBaseUrl) {
    return url
  }

  return `${businessAssetBaseUrl}${url.startsWith('/') ? url : `/${url}`}`
}
