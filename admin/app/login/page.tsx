'use client'

import { LockOutlined, MailOutlined } from '@ant-design/icons'
import { Button, Card, Form, Input, Typography, message } from 'antd'
import { useRouter } from 'next/navigation'
import { apiRequest } from '@/lib/client-api'
import { AdminUser } from '@/types/admin'

export default function LoginPage() {
  const router = useRouter()
  const [form] = Form.useForm()

  const submit = async (values: { email: string; password: string }) => {
    try {
      await apiRequest<{ admin: AdminUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(values)
      })
      const next = new URLSearchParams(window.location.search).get('next') || '/'
      router.replace(next)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '登录失败')
    }
  }

  return (
    <main className='login-page'>
      <section className='login-aside'>
        <div>
          <span className='login-badge'>麻友圈运营后台</span>
          <h1>商家、订单、组局，都在这里处理</h1>
          <p>处理入驻审核，查看预约订单和组局情况，维护首页公告与区域推荐。后台账号单独管理，审核和配置变更会自动留痕。</p>
        </div>
        <Typography.Text style={{ color: '#cce4e4' }}>麻友圈后台管理系统</Typography.Text>
      </section>
      <section className='login-form-wrap'>
        <Card className='login-card'>
          <Typography.Title level={3} style={{ marginTop: 0 }}>管理员登录</Typography.Title>
          <Typography.Paragraph type='secondary'>
            首次登录请先在 `.env.local` 配置 bootstrap 管理员账号。
          </Typography.Paragraph>
          <Form form={form} layout='vertical' onFinish={submit} requiredMark={false}>
            <Form.Item name='email' label='邮箱' rules={[{ required: true, message: '请输入邮箱' }]}>
              <Input size='large' prefix={<MailOutlined />} placeholder='admin@example.com' />
            </Form.Item>
            <Form.Item name='password' label='密码' rules={[{ required: true, message: '请输入密码' }]}>
              <Input.Password size='large' prefix={<LockOutlined />} placeholder='请输入管理员密码' />
            </Form.Item>
            <Button type='primary' htmlType='submit' size='large' block>
              登录后台
            </Button>
          </Form>
        </Card>
      </section>
    </main>
  )
}
