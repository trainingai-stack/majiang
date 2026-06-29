'use client'

import { Button, Card, Drawer, Form, Input, InputNumber, Popconfirm, Select, Space, Switch, Table, Tabs, Tag, message } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { apiRequest } from '@/lib/client-api'
import { formatDateTime } from '@/lib/format'
import { PlatformOptionInput, PlatformOptionRow } from '@/types/business'

interface CategoryOption {
  value: string
  label: string
}

const defaultCategories: CategoryOption[] = [
  { value: 'game_type', label: '麻将类型' },
  { value: 'personality_tag', label: '性格标签' },
  { value: 'play_style_tag', label: '打法风格' },
  { value: 'active_time_tag', label: '常玩时间' },
  { value: 'lifestyle_tag', label: '生活偏好' }
]

export default function PlatformOptionsPage() {
  const [rows, setRows] = useState<PlatformOptionRow[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>(defaultCategories)
  const [activeCategory, setActiveCategory] = useState(defaultCategories[0].value)
  const [loading, setLoading] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<PlatformOptionRow | null>(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm<PlatformOptionInput>()

  const categoryLabelMap = new Map(categories.map(item => [item.value, item.label]))
  const groupedRows = useMemo(() => {
    return rows.reduce<Record<string, PlatformOptionRow[]>>((result, row) => {
      result[row.category] ||= []
      result[row.category].push(row)
      return result
    }, {})
  }, [rows])
  const currentRows = groupedRows[activeCategory] || []
  const activeCategoryLabel = categoryLabelMap.get(activeCategory) || activeCategory

  const load = async () => {
    setLoading(true)
    try {
      const res = await apiRequest<{ categories: CategoryOption[]; options: PlatformOptionRow[] }>('/api/platform-options')
      setCategories(res.categories || defaultCategories)
      setRows(res.options || [])
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载配置失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openCreate = () => {
    setEditing(null)
    form.setFieldsValue({
      category: activeCategory,
      value: '',
      label: '',
      sortOrder: currentRows.length ? Math.max(...currentRows.map(row => row.sortOrder || 0)) + 10 : 10,
      isEnabled: true
    })
    setDrawerOpen(true)
  }

  const openEdit = (row: PlatformOptionRow) => {
    setEditing(row)
    form.setFieldsValue({
      category: row.category,
      value: row.value,
      label: row.label,
      sortOrder: row.sortOrder,
      isEnabled: Boolean(row.isEnabled)
    })
    setDrawerOpen(true)
  }

  const submit = async () => {
    const values = await form.validateFields()
    const url = editing ? `/api/platform-options/${editing.id}` : '/api/platform-options'
    const method = editing ? 'PATCH' : 'POST'
    setSaving(true)
    try {
      await apiRequest(url, { method, body: JSON.stringify(values) })
      message.success(editing ? '配置已保存' : '配置已创建')
      setDrawerOpen(false)
      setActiveCategory(values.category)
      await load()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存配置失败')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (row: PlatformOptionRow) => {
    try {
      await apiRequest(`/api/platform-options/${row.id}`, { method: 'DELETE' })
      message.success('配置已删除')
      await load()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除配置失败')
    }
  }

  return (
    <>
      <PageHeader
        title='麻将类型/标签配置'
        description='维护小程序里的麻将类型、性格标签、打法风格、常玩时间和生活偏好。麻将类型用于创建组局、个人资料、条件匹配和快速凑局。'
        extra={<Button type='primary' onClick={openCreate}>新建{activeCategoryLabel}</Button>}
      />

      <Card className='panel-card'>
        <Tabs
          activeKey={activeCategory}
          onChange={setActiveCategory}
          items={categories.map(item => ({
            key: item.value,
            label: `${item.label} ${groupedRows[item.value]?.length || 0}`
          }))}
        />
        <Table
          rowKey='id'
          loading={loading}
          dataSource={currentRows}
          pagination={false}
          columns={[
            { title: '展示名称', dataIndex: 'label', width: 160 },
            { title: '配置值', dataIndex: 'value', width: 180 },
            { title: '状态', dataIndex: 'isEnabled', width: 90, render: value => <Tag color={value ? 'green' : 'default'}>{value ? '启用' : '停用'}</Tag> },
            { title: '排序', dataIndex: 'sortOrder', width: 90 },
            { title: '更新时间', dataIndex: 'updatedAt', width: 180, render: formatDateTime },
            {
              title: '操作',
              width: 150,
              render: (_, row) => (
                <Space>
                  <Button size='small' onClick={() => openEdit(row)}>编辑</Button>
                  <Popconfirm title='删除这个配置？已有用户保存的值不会被清理。' onConfirm={() => remove(row)}>
                    <Button size='small' danger>删除</Button>
                  </Popconfirm>
                </Space>
              )
            }
          ]}
        />
      </Card>

      <Drawer
        width={520}
        title={editing ? `编辑${categoryLabelMap.get(editing.category) || '配置'}` : `新建${activeCategoryLabel}`}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={<Button type='primary' loading={saving} onClick={submit}>保存</Button>}
      >
        <Form form={form} layout='vertical' requiredMark={false}>
          <Form.Item name='category' label='分类' rules={[{ required: true, message: '请选择分类' }]}>
            <Select disabled options={categories} />
          </Form.Item>
          <Form.Item name='value' label='配置值' rules={[{ required: true, message: '请填写配置值' }]}>
            <Input placeholder='例如 SICHUAN / friendly' />
          </Form.Item>
          <Form.Item name='label' label='展示名称' rules={[{ required: true, message: '请填写展示名称' }]}>
            <Input placeholder='例如 四川麻将 / 友善' />
          </Form.Item>
          <Form.Item name='sortOrder' label='排序'>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name='isEnabled' label='启用' valuePropName='checked'>
            <Switch />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  )
}
