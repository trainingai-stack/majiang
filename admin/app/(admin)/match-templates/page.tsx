'use client'

import {
  Button,
  Card,
  Descriptions,
  Drawer,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  message
} from 'antd'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { apiRequest } from '@/lib/client-api'
import { formatDateTime } from '@/lib/format'
import { QuickMatchTemplateInput, QuickMatchTemplateRow } from '@/types/business'

type PlatformOptionGroup = Record<string, Array<{ value: string; label: string }>>

const gameTypeOptions = [
  { value: 'SICHUAN', label: '四川麻将' },
  { value: 'GUOBIAO', label: '国标麻将' },
  { value: 'GUANGDONG', label: '广东麻将' },
  { value: 'BEIJING', label: '北京麻将' },
  { value: 'SHANGHAI', label: '上海麻将' },
  { value: 'WUHAN', label: '武汉麻将' },
  { value: 'CHANGSHA', label: '长沙麻将' },
  { value: 'OTHER', label: '其他玩法' }
]

const quickModeOptions = [
  { value: 'familiar', label: '熟人局' },
  { value: 'newbie', label: '新手局' },
  { value: 'casual', label: '休闲局' },
  { value: 'competitive', label: '竞技局' },
  { value: 'custom', label: '自定义' }
]

const playModeOptions = [
  { value: 'casual', label: '休闲' },
  { value: 'competitive', label: '竞技' }
]

const genderOptions = [
  { value: 'male', label: '男' },
  { value: 'female', label: '女' }
]

const skillLevelOptions = [
  { value: 'BEGINNER', label: '新手' },
  { value: 'INTERMEDIATE', label: '中等' },
  { value: 'ADVANCED', label: '高手' },
  { value: 'EXPERT', label: '专家' }
]

const personalityTagOptions = [
  { value: 'friendly', label: '友善' },
  { value: 'patient', label: '耐心' },
  { value: 'honest', label: '诚信' },
  { value: 'calm', label: '沉稳' },
  { value: 'humorous', label: '幽默' },
  { value: 'polite', label: '礼貌' },
  { value: 'fair', label: '公正' },
  { value: 'reliable', label: '靠谱' }
]

const playStyleTagOptions = [
  { value: 'fast', label: '节奏快' },
  { value: 'slow', label: '慢节奏' },
  { value: 'defensive', label: '稳健防守' },
  { value: 'aggressive', label: '进攻型' },
  { value: 'casual', label: '娱乐为主' },
  { value: 'competitive', label: '认真竞技' },
  { value: 'talkative', label: '爱聊天' },
  { value: 'quiet', label: '安静打牌' }
]

const activeTimeTagOptions = [
  { value: 'weekday_morning', label: '工作日上午' },
  { value: 'weekday_afternoon', label: '工作日下午' },
  { value: 'weekday_evening', label: '工作日晚间' },
  { value: 'weekend_daytime', label: '周末白天' },
  { value: 'weekend_evening', label: '周末晚上' },
  { value: 'late_night', label: '夜猫子' }
]

const lifestyleTagOptions = [
  { value: 'non_smoking', label: '不抽烟' },
  { value: 'smoking_ok', label: '可接受抽烟' },
  { value: 'no_alcohol', label: '不喝酒' },
  { value: 'alcohol_ok', label: '可小酌' },
  { value: 'clean', label: '爱干净' },
  { value: 'nearby_only', label: '只约附近' }
]

const tagLabelMap = new Map([
  ...gameTypeOptions,
  ...quickModeOptions,
  ...playModeOptions,
  ...genderOptions,
  ...skillLevelOptions,
  ...personalityTagOptions,
  ...playStyleTagOptions,
  ...activeTimeTagOptions,
  ...lifestyleTagOptions
].map(item => [item.value, item.label]))

const defaultOptionSets = {
  gameTypeOptions,
  personalityTagOptions,
  playStyleTagOptions,
  activeTimeTagOptions,
  lifestyleTagOptions
}

export default function MatchTemplatesPage() {
  const [rows, setRows] = useState<QuickMatchTemplateRow[]>([])
  const [loading, setLoading] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<QuickMatchTemplateRow | null>(null)
  const [saving, setSaving] = useState(false)
  const [optionSets, setOptionSets] = useState(defaultOptionSets)
  const [form] = Form.useForm<QuickMatchTemplateInput>()
  const optionLabelMap = new Map([
    ...optionSets.gameTypeOptions,
    ...quickModeOptions,
    ...playModeOptions,
    ...genderOptions,
    ...skillLevelOptions,
    ...optionSets.personalityTagOptions,
    ...optionSets.playStyleTagOptions,
    ...optionSets.activeTimeTagOptions,
    ...optionSets.lifestyleTagOptions
  ].map(item => [item.value, item.label]))
  const renderLabel = (value?: string | null) => value ? optionLabelMap.get(value) || tagLabelMap.get(value) || value : ''

  const load = async () => {
    setLoading(true)
    try {
      const res = await apiRequest<{ templates: QuickMatchTemplateRow[] }>('/api/match-templates')
      setRows(res.templates || [])
    } catch (error) {
      message.error(error instanceof Error ? error.message : '加载模板失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPlatformOptions()
    load()
  }, [])

  const loadPlatformOptions = async () => {
    try {
      const res = await apiRequest<{ options: PlatformOptionRecord[] }>('/api/platform-options')
      const options = groupEnabledOptions(res.options || [])
      setOptionSets({
        gameTypeOptions: normalizeOptions(options.game_type, gameTypeOptions),
        personalityTagOptions: normalizeOptions(options.personality_tag, personalityTagOptions),
        playStyleTagOptions: normalizeOptions(options.play_style_tag, playStyleTagOptions),
        activeTimeTagOptions: normalizeOptions(options.active_time_tag, activeTimeTagOptions),
        lifestyleTagOptions: normalizeOptions(options.lifestyle_tag, lifestyleTagOptions)
      })
    } catch {
      setOptionSets(defaultOptionSets)
    }
  }

  const openCreate = () => {
    setEditing(null)
    form.setFieldsValue({
      name: '',
      templateType: 'CUSTOM',
      quickMode: 'custom',
      title: '',
      gameType: 'SICHUAN',
      playMode: 'casual',
      maxPlayers: 4,
      duration: 3,
      isPrivate: false,
      isEnabled: true,
      requireVerified: false,
      minCreditScore: 70,
      personalityTags: [],
      playStyleTags: [],
      activeTimeTags: [],
      preferredGameTypes: [],
      lifestyleTags: [],
      sortOrder: rows.length ? Math.max(...rows.map(row => row.sortOrder || 0)) + 10 : 10
    })
    setDrawerOpen(true)
  }

  const openEdit = (row: QuickMatchTemplateRow) => {
    setEditing(row)
    form.setFieldsValue({
      name: row.name,
      templateType: row.templateType,
      quickMode: row.quickMode || '',
      title: row.title || '',
      gameType: row.gameType,
      playMode: row.playMode || '',
      maxPlayers: row.maxPlayers,
      duration: row.duration,
      deposit: row.deposit,
      fee: row.fee,
      isPrivate: Boolean(row.isPrivate),
      isEnabled: Boolean(row.isEnabled),
      requireVerified: Boolean(row.requireVerified),
      minCreditScore: row.minCreditScore,
      gender: row.gender || '',
      skillLevel: row.skillLevel || '',
      description: row.description || '',
      matchDescription: row.matchDescription || '',
      personalityTags: row.personalityTags || [],
      playStyleTags: row.playStyleTags || [],
      activeTimeTags: row.activeTimeTags || [],
      preferredGameTypes: row.preferredGameTypes || [],
      lifestyleTags: row.lifestyleTags || [],
      sortOrder: row.sortOrder
    })
    setDrawerOpen(true)
  }

  const submit = async () => {
    const values = await form.validateFields()
    const payload = {
      ...values,
      templateType: String(values.templateType || values.quickMode || 'CUSTOM').toUpperCase()
    }
    const url = editing ? `/api/match-templates/${editing.id}` : '/api/match-templates'
    const method = editing ? 'PATCH' : 'POST'
    setSaving(true)
    try {
      await apiRequest(url, { method, body: JSON.stringify(payload) })
      message.success(editing ? '模板已保存' : '模板已创建')
      setDrawerOpen(false)
      await load()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存模板失败')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (row: QuickMatchTemplateRow) => {
    try {
      await apiRequest(`/api/match-templates/${row.id}`, { method: 'DELETE' })
      message.success('模板已删除')
      await load()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除模板失败')
    }
  }

  return (
    <>
      <PageHeader
        title='快速组局模板'
        description='维护广场快速组局模板。这里编辑的是用户看不到的隐藏匹配条件，以及快速入口展示文案。'
        extra={<Button type='primary' onClick={openCreate}>新建模板</Button>}
      />

      <Card className='panel-card'>
        <Table
          rowKey='id'
          loading={loading}
          dataSource={rows}
          pagination={false}
          columns={[
            {
              title: '模板',
              render: (_, row) => (
                <Space direction='vertical' size={2}>
                  <Space>
                    <Typography.Text strong>{row.name}</Typography.Text>
                    <Tag color={row.isEnabled ? 'green' : 'default'}>{row.isEnabled ? '启用' : '停用'}</Tag>
                  </Space>
                  <Typography.Text type='secondary'>{row.title || row.description || '-'}</Typography.Text>
                </Space>
              )
            },
            { title: '类型', dataIndex: 'quickMode', width: 110, render: value => renderLabel(value) },
            { title: '麻将', dataIndex: 'gameType', width: 120, render: value => renderLabel(value) },
            { title: '局类型', dataIndex: 'playMode', width: 90, render: value => renderLabel(value) || '-' },
            {
              title: '基础',
              width: 150,
              render: (_, row) => `${row.maxPlayers}人 · ${row.duration || '-'}小时`
            },
            {
              title: '隐藏条件',
              render: (_, row) => <ConditionSummary row={row} label={renderLabel} />
            },
            { title: '排序', dataIndex: 'sortOrder', width: 80 },
            { title: '更新时间', dataIndex: 'updatedAt', width: 180, render: formatDateTime },
            {
              title: '操作',
              width: 130,
              render: (_, row) => (
                <Space>
                  <Button size='small' onClick={() => openEdit(row)}>编辑</Button>
                  <Popconfirm title='删除这个模板？' onConfirm={() => remove(row)}>
                    <Button size='small' danger>删除</Button>
                  </Popconfirm>
                </Space>
              )
            }
          ]}
        />
      </Card>

      <Drawer
        width={760}
        title={editing ? '编辑组局模板' : '新建组局模板'}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={<Button type='primary' loading={saving} onClick={submit}>保存</Button>}
      >
        <Form form={form} layout='vertical' requiredMark={false}>
          <Typography.Title level={5}>展示信息</Typography.Title>
          <Space align='start' style={{ width: '100%' }} size={16}>
            <Form.Item name='name' label='模板名称' rules={[{ required: true, message: '请填写模板名称' }]} style={{ flex: 1 }}>
              <Input placeholder='熟人局' />
            </Form.Item>
            <Form.Item name='quickMode' label='快速模式' rules={[{ required: true, message: '请选择快速模式' }]} style={{ width: 180 }}>
              <Select options={quickModeOptions} />
            </Form.Item>
          </Space>
          <Form.Item name='title' label='默认组局标题'>
            <Input placeholder='今晚凑一桌' />
          </Form.Item>
          <Form.Item name='description' label='展示说明'>
            <Input.TextArea rows={2} placeholder='显示给用户看的模板说明' />
          </Form.Item>
          <Form.Item name='matchDescription' label='隐藏条件说明'>
            <Input.TextArea rows={2} placeholder='运营内部说明，解释这个模板隐藏了哪些条件' />
          </Form.Item>

          <Typography.Title level={5}>基础组局参数</Typography.Title>
          <Space align='start' style={{ width: '100%' }} size={16}>
            <Form.Item name='gameType' label='麻将类型' rules={[{ required: true, message: '请选择麻将类型' }]} style={{ flex: 1 }}>
              <Select options={optionSets.gameTypeOptions} />
            </Form.Item>
            <Form.Item name='playMode' label='休闲/竞技' style={{ flex: 1 }}>
              <Select allowClear options={playModeOptions} />
            </Form.Item>
          </Space>
          <Space align='start' style={{ width: '100%' }} size={16}>
            <Form.Item name='maxPlayers' label='人数' style={{ flex: 1 }}>
              <InputNumber min={2} max={8} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name='duration' label='时长/小时' style={{ flex: 1 }}>
              <InputNumber min={1} max={24} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name='sortOrder' label='排序' style={{ flex: 1 }}>
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Space align='start' style={{ width: '100%' }} size={16}>
            <Form.Item name='deposit' label='默认押金' style={{ flex: 1 }}>
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name='fee' label='默认费用' style={{ flex: 1 }}>
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Space size={28} wrap>
            <Form.Item name='isEnabled' label='启用模板' valuePropName='checked'>
              <Switch />
            </Form.Item>
            <Form.Item name='isPrivate' label='默认私密' valuePropName='checked'>
              <Switch />
            </Form.Item>
            <Form.Item name='requireVerified' label='要求实名' valuePropName='checked'>
              <Switch />
            </Form.Item>
          </Space>

          <Typography.Title level={5}>隐藏匹配条件</Typography.Title>
          <Descriptions size='small' column={1} style={{ marginBottom: 16 }}>
            <Descriptions.Item label='说明'>这些条件不需要用户理解，快速组局时由模板自动带入匹配池。</Descriptions.Item>
          </Descriptions>
          <Space align='start' style={{ width: '100%' }} size={16}>
            <Form.Item name='gender' label='性别' style={{ flex: 1 }}>
              <Select allowClear options={genderOptions} />
            </Form.Item>
            <Form.Item name='skillLevel' label='水平' style={{ flex: 1 }}>
              <Select allowClear options={skillLevelOptions} />
            </Form.Item>
            <Form.Item name='minCreditScore' label='最低信用分' style={{ flex: 1 }}>
              <InputNumber min={0} max={100} style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Form.Item name='personalityTags' label='性格标签'>
            <Select mode='multiple' allowClear options={optionSets.personalityTagOptions} />
          </Form.Item>
          <Form.Item name='playStyleTags' label='打法风格'>
            <Select mode='multiple' allowClear options={optionSets.playStyleTagOptions} />
          </Form.Item>
          <Form.Item name='activeTimeTags' label='常玩时间'>
            <Select mode='multiple' allowClear options={optionSets.activeTimeTagOptions} />
          </Form.Item>
          <Form.Item name='preferredGameTypes' label='常玩玩法'>
            <Select mode='multiple' allowClear options={optionSets.gameTypeOptions} />
          </Form.Item>
          <Form.Item name='lifestyleTags' label='生活偏好'>
            <Select mode='multiple' allowClear options={optionSets.lifestyleTagOptions} />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  )
}

function ConditionSummary({ row, label }: { row: QuickMatchTemplateRow; label: (value?: string | null) => string }) {
  const tags = [
    row.requireVerified ? '实名' : '',
    row.minCreditScore ? `信用${row.minCreditScore}+` : '',
    row.gender ? label(row.gender) : '',
    row.skillLevel ? label(row.skillLevel) : '',
    ...row.personalityTags.map(label),
    ...row.playStyleTags.map(label),
    ...row.activeTimeTags.map(label),
    ...row.preferredGameTypes.map(label),
    ...row.lifestyleTags.map(label)
  ].filter(Boolean)

  if (!tags.length) return <Typography.Text type='secondary'>无隐藏条件</Typography.Text>
  return (
    <Space size={[4, 4]} wrap>
      {tags.slice(0, 8).map(tag => <Tag key={tag}>{tag}</Tag>)}
      {tags.length > 8 ? <Tag>+{tags.length - 8}</Tag> : null}
    </Space>
  )
}

function label(value?: string | null) {
  if (!value) return ''
  return tagLabelMap.get(value) || value
}

function normalizeOptions(options: Array<{ value: string; label: string }> | undefined, fallback: Array<{ value: string; label: string }>) {
  const normalized = (options || [])
    .map(item => ({ value: String(item.value || ''), label: String(item.label || '') }))
    .filter(item => item.value && item.label)
  return normalized.length ? normalized : fallback
}

interface PlatformOptionRecord {
  category: string
  value: string
  label: string
  isEnabled: boolean | number
}

function groupEnabledOptions(options: PlatformOptionRecord[]) {
  return options.reduce<PlatformOptionGroup>((result, option) => {
    if (!option.isEnabled) return result
    result[option.category] ||= []
    result[option.category].push({ value: option.value, label: option.label })
    return result
  }, {})
}
