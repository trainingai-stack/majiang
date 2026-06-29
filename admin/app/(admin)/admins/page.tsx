'use client'

import { Button, Form, Input, Modal, Select, Space, Table, Tag, message } from 'antd'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import StatusTag from '@/components/StatusTag'
import { apiRequest } from '@/lib/client-api'
import { formatDateTime } from '@/lib/format'
import { AdminRole, AdminUser } from '@/types/admin'

export default function AdminsPage() {
  const [rows, setRows] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()

  const load = async () => {
    setLoading(true)
    try {
      const res = await apiRequest<{ admins: AdminUser[] }>('/api/admin-users')
      setRows(res.admins)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const createAdmin = async () => {
    const values = await form.validateFields()
    await apiRequest('/api/admin-users', {
      method: 'POST',
      body: JSON.stringify(values)
    })
    message.success('管理员已创建')
    form.resetFields()
    setOpen(false)
    load()
  }

  const updateStatus = async (admin: AdminUser) => {
    const status = admin.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
    try {
      await apiRequest(`/api/admin-users/${admin.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      })
      message.success(status === 'ACTIVE' ? '已启用账号' : '已停用账号')
      load()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '操作失败')
    }
  }

  return (
    <>
      <PageHeader
        title='管理员'
        description='后台独立账号体系。只有超级管理员可以创建和停用账号。'
        extra={<Button type='primary' onClick={() => setOpen(true)}>新建管理员</Button>}
      />
      <Table
        rowKey='id'
        loading={loading}
        dataSource={rows}
        pagination={false}
        columns={[
          { title: '姓名', dataIndex: 'name' },
          { title: '邮箱', dataIndex: 'email' },
          { title: '角色', dataIndex: 'role', render: value => <RoleTag role={value} /> },
          { title: '状态', dataIndex: 'status', render: value => <StatusTag value={value} /> },
          { title: '创建时间', dataIndex: 'createdAt', render: formatDateTime },
          { title: '最近登录', dataIndex: 'lastLoginAt', render: formatDateTime },
          {
            title: '操作',
            width: 140,
            render: (_, row) => (
              <Button danger={row.status === 'ACTIVE'} onClick={() => updateStatus(row)}>
                {row.status === 'ACTIVE' ? '停用' : '启用'}
              </Button>
            )
          }
        ]}
      />
      <Modal title='新建管理员' open={open} onCancel={() => setOpen(false)} onOk={createAdmin} okText='创建'>
        <Form form={form} layout='vertical' requiredMark={false}>
          <Form.Item name='name' label='姓名' rules={[{ required: true, message: '请输入姓名' }]}>
            <Input />
          </Form.Item>
          <Form.Item name='email' label='邮箱' rules={[{ required: true, message: '请输入邮箱' }, { type: 'email', message: '邮箱格式不正确' }]}>
            <Input />
          </Form.Item>
          <Form.Item name='role' label='角色' initialValue='AUDITOR' rules={[{ required: true }]}>
            <Select options={[
              { value: 'OPS', label: '运营' },
              { value: 'AUDITOR', label: '审计/客服' },
              { value: 'SUPER_ADMIN', label: '超级管理员' }
            ]} />
          </Form.Item>
          <Form.Item name='password' label='初始密码' rules={[{ required: true, message: '请输入初始密码' }, { min: 10, message: '至少 10 位' }]}>
            <Input.Password />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

function RoleTag({ role }: { role: AdminRole }) {
  const text = role === 'SUPER_ADMIN' ? '超级管理员' : role === 'OPS' ? '运营' : '审计/客服'
  const color = role === 'SUPER_ADMIN' ? 'gold' : role === 'OPS' ? 'cyan' : 'default'
  return <Tag color={color}>{text}</Tag>
}

