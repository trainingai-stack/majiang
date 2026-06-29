'use client'

import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import type { ReactNode } from 'react'

export default function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#003030',
          colorInfo: '#60909c',
          colorSuccess: '#0f766e',
          colorWarning: '#9a6700',
          colorBgLayout: '#f5f5f5',
          colorBgContainer: '#fcfcfc',
          colorText: '#181818',
          borderRadius: 8,
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        },
        components: {
          Layout: {
            siderBg: '#003030',
            triggerBg: '#003030'
          },
          Menu: {
            darkItemBg: '#003030',
            darkItemSelectedBg: '#f0f0a8',
            darkItemSelectedColor: '#181818',
            darkItemColor: '#d8e4e4'
          },
          Card: {
            boxShadowTertiary: 'none'
          }
        }
      }}
    >
      {children}
    </ConfigProvider>
  )
}

