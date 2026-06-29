import 'antd/dist/reset.css'
import './globals.css'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import AdminProviders from '@/components/AdminProviders'

export const metadata: Metadata = {
  title: '麻友圈后台',
  description: '麻将小程序后台管理系统'
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='zh-CN'>
      <body>
        <AdminProviders>{children}</AdminProviders>
      </body>
    </html>
  )
}

