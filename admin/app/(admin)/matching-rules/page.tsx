'use client'

import { Alert, Button, Card, Form, InputNumber, Space, Switch, Typography, message } from 'antd'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { apiRequest } from '@/lib/client-api'
import { MatchRules } from '@/types/business'

export default function MatchingRulesPage() {
  const [form] = Form.useForm<MatchRules>()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [expiring, setExpiring] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await apiRequest<{ rules: MatchRules }>('/api/matching-rules')
      form.setFieldsValue(res.rules)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载匹配规则失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = async (values: MatchRules) => {
    setSaving(true)
    try {
      const res = await apiRequest<{ rules: MatchRules }>('/api/matching-rules', {
        method: 'PUT',
        body: JSON.stringify(values)
      })
      form.setFieldsValue(res.rules)
      message.success('匹配规则已保存')
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const expireNow = async () => {
    setExpiring(true)
    try {
      const res = await apiRequest<{ pendingCancelled: number; gamesCancelled: number }>('/api/matching-rules/expire', { method: 'POST' })
      message.success(`已清理等待匹配 ${res.pendingCancelled} 条，取消过期组局 ${res.gamesCancelled} 个`)
    } catch (error) {
      message.error(error instanceof Error ? error.message : '清理失败')
    } finally {
      setExpiring(false)
    }
  }

  return (
    <>
      <PageHeader title='匹配规则' description='控制匹配等待时长、匹配成局后的自动取消时长，以及自动取消开关。' />
      <Card className='panel-card' loading={loading}>
        <Form form={form} layout='vertical' onFinish={submit} requiredMark={false} style={{ maxWidth: 720 }}>
          <Alert
            type='info'
            showIcon
            style={{ marginBottom: 20 }}
            message='时间到了会自动取消'
            description='等待匹配超时会取消匹配池记录；匹配成功生成的组局超时后，如仍处于待开始/等待中，会同步取消组局。'
          />
          <Typography.Title level={5}>过期时间</Typography.Title>
          <Form.Item name='pendingExpireMinutes' label='等待匹配过期时间（分钟）' rules={[{ required: true, message: '请填写等待匹配过期时间' }]}>
            <InputNumber min={5} max={1440} precision={0} style={{ width: 220 }} />
          </Form.Item>
          <Form.Item name='matchedGameExpireMinutes' label='匹配成局后自动取消时间（分钟）' rules={[{ required: true, message: '请填写匹配成局后过期时间' }]}>
            <InputNumber min={10} max={10080} precision={0} style={{ width: 220 }} />
          </Form.Item>
          <Form.Item name='autoCancelEnabled' label='自动取消过期匹配/组局' valuePropName='checked'>
            <Switch checkedChildren='开启' unCheckedChildren='关闭' />
          </Form.Item>
          <Space>
            <Button type='primary' htmlType='submit' loading={saving}>保存规则</Button>
            <Button onClick={load}>重新加载</Button>
            <Button danger loading={expiring} onClick={expireNow}>立即清理过期</Button>
          </Space>
        </Form>
      </Card>
    </>
  )
}
