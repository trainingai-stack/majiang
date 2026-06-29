'use client'

import {
  AppstoreOutlined,
  AuditOutlined,
  BankOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  DashboardOutlined,
  FieldTimeOutlined,
  LogoutOutlined,
  MessageOutlined,
  SettingOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  UserOutlined
} from '@ant-design/icons'
import { Avatar, Button, Layout, Menu, Space, Typography, message } from 'antd'
import type { MenuProps } from 'antd'
import { usePathname, useRouter } from 'next/navigation'
import { ReactNode, useEffect, useMemo, useState } from 'react'
import { apiRequest } from '@/lib/client-api'
import { AdminUser } from '@/types/admin'

const { Header, Sider, Content } = Layout

const menuItems: MenuProps['items'] = [
  { key: '/', icon: <DashboardOutlined />, label: '工作台' },
  { key: '/merchant-approvals', icon: <CheckSquareOutlined />, label: '商家审核' },
  { key: '/merchants', icon: <BankOutlined />, label: '商家管理' },
  { key: '/users', icon: <TeamOutlined />, label: '用户管理' },
  { key: '/orders', icon: <CalendarOutlined />, label: '订单管理' },
  {
    key: 'game-management',
    icon: <MessageOutlined />,
    label: '组局管理',
    children: [
      { key: '/games', icon: <MessageOutlined />, label: '组局列表' },
      { key: '/match-templates', icon: <ThunderboltOutlined />, label: '快速组局模板' },
      { key: '/matching-rules', icon: <SettingOutlined />, label: '匹配规则' },
      { key: '/matching-list', icon: <FieldTimeOutlined />, label: '匹配列表' },
      { key: '/platform-options', icon: <SettingOutlined />, label: '麻将类型/标签配置' }
    ]
  },
  { key: '/operations', icon: <SettingOutlined />, label: '运营配置' },
  { key: '/admins', icon: <AuditOutlined />, label: '管理员' }
]

const menuKeys = ['/', '/merchant-approvals', '/merchants', '/users', '/orders', '/games', '/match-templates', '/matching-rules', '/matching-list', '/platform-options', '/operations', '/admins']

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [admin, setAdmin] = useState<AdminUser | null>(null)

  useEffect(() => {
    apiRequest<{ admin: AdminUser }>('/api/auth/me')
      .then(res => setAdmin(res.admin))
      .catch(() => undefined)
  }, [])

  const selectedKey = useMemo(() => {
    const match = menuKeys.find(key => key !== '/' && pathname.startsWith(key))
    return match || '/'
  }, [pathname])

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
      router.replace('/login')
    } catch (error) {
      message.error(error instanceof Error ? error.message : '退出失败')
    }
  }

  return (
    <Layout className='admin-root'>
      <Sider width={236} className='admin-sider'>
        <div className='brand'>
          <div className='brand-mark'><AppstoreOutlined /></div>
          <div>
            <div className='brand-title'>麻友圈后台</div>
            <div className='brand-subtitle'>Operations Console</div>
          </div>
        </div>
        <Menu
          theme='dark'
          mode='inline'
          selectedKeys={[selectedKey]}
          defaultOpenKeys={['game-management']}
          items={menuItems}
          onClick={({ key }) => {
            if (String(key).startsWith('/')) router.push(String(key))
          }}
        />
      </Sider>
      <Layout>
        <Header className='admin-header'>
          <Typography.Text className='header-title'>平台运营管理</Typography.Text>
          <Space size={12}>
            <Avatar size={32} icon={<UserOutlined />} />
            <div className='admin-profile'>
              <div>{admin?.name || '管理员'}</div>
              <span>{admin?.role || '-'}</span>
            </div>
            <Button icon={<LogoutOutlined />} onClick={logout}>退出</Button>
          </Space>
        </Header>
        <Content className='admin-content'>{children}</Content>
      </Layout>
    </Layout>
  )
}
