'use client'

import { Button, Card, Form, Input, Radio, Space, Switch, Typography, message } from 'antd'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { apiRequest } from '@/lib/client-api'
import { OpsConfig } from '@/types/admin'

export default function OperationsPage() {
  const [form] = Form.useForm<OpsConfig>()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    apiRequest<{ config: OpsConfig }>('/api/operations')
      .then(res => form.setFieldsValue(res.config))
      .catch(error => message.error(error.message))
      .finally(() => setLoading(false))
  }, [form])

  const submit = async (values: OpsConfig) => {
    setSaving(true)
    try {
      const res = await apiRequest<{ config: OpsConfig }>('/api/operations', {
        method: 'PUT',
        body: JSON.stringify(values)
      })
      form.setFieldsValue(res.config)
      message.success('运营配置已保存')
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title='运营配置' description='维护首页公告、区域提示和商家申请说明，后续小程序可读取这批配置。' />
      <Card className='panel-card' loading={loading}>
        <Form form={form} layout='vertical' onFinish={submit} requiredMark={false} style={{ maxWidth: 760 }}>
          <Typography.Title level={5}>首页公告</Typography.Title>
          <Form.Item name='homeNoticeTitle' label='公告标题' rules={[{ required: true, message: '请输入公告标题' }]}>
            <Input placeholder='例如：今晚凑一桌' />
          </Form.Item>
          <Form.Item name='homeNoticeBody' label='公告内容' rules={[{ required: true, message: '请输入公告内容' }]}>
            <Input.TextArea rows={4} placeholder='展示在首页运营提示区的内容' />
          </Form.Item>

          <Typography.Title level={5}>广场区域</Typography.Title>
          <Form.Item name='squareScopeHint' label='区域提示文案'>
            <Input.TextArea rows={3} placeholder='解释区内/附近推荐规则' />
          </Form.Item>
          <Form.Item name='defaultRecommendMode' label='默认推荐模式'>
            <Radio.Group
              options={[
                { value: 'district', label: '区内' },
                { value: 'nearby', label: '附近' }
              ]}
            />
          </Form.Item>

          <Typography.Title level={5}>服务与商家</Typography.Title>
          <Form.Item name='supportPhone' label='客服电话' rules={[{ required: true, message: '请输入客服电话' }]}>
            <Input placeholder='400-000-0000' />
          </Form.Item>
          <Form.Item name='merchantApplyHint' label='商家申请提示'>
            <Input.TextArea rows={3} placeholder='展示给申请入驻商家的说明' />
          </Form.Item>
          <Form.Item name='quickEntryEnabled' label='首页快捷入口' valuePropName='checked'>
            <Switch checkedChildren='开启' unCheckedChildren='关闭' />
          </Form.Item>

          <Space>
            <Button type='primary' htmlType='submit' loading={saving}>保存配置</Button>
            <Button onClick={() => form.resetFields()}>重置表单</Button>
          </Space>
        </Form>
      </Card>
    </>
  )
}

