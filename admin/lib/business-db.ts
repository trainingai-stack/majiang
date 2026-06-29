import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { createWechatRefund, moneyToCents } from '../../backend/src/services/wechatPay'
import {
  DashboardStats,
  GameRow,
  MatchRules,
  MatchingPoolRow,
  MerchantDetail,
  MerchantInput,
  MerchantReviewRow,
  MerchantRoomRow,
  MerchantRow,
  MerchantStats,
  OrderRow,
  PageResult,
  PlatformOptionInput,
  PlatformOptionRow,
  QuickMatchTemplateInput,
  QuickMatchTemplateRow,
  UserRow
} from '@/types/business'
import { HttpError } from './api'

type PrismaClientLike = {
  $queryRawUnsafe<T = unknown>(query: string, ...values: unknown[]): Promise<T>
  $executeRawUnsafe(query: string, ...values: unknown[]): Promise<number>
}

type PrismaClientCtor = new (options?: Record<string, unknown>) => PrismaClientLike

let prisma: PrismaClientLike | null = null
let gameTemplateSchemaReady = false
let systemConfigSchemaReady = false
let platformOptionSchemaReady = false

const defaultMatchRules: MatchRules = {
  pendingExpireMinutes: 30,
  matchedGameExpireMinutes: 120,
  autoCancelEnabled: true
}

const matchRulesKey = 'matching.rules'

const platformOptionCategories = ['game_type', 'personality_tag', 'play_style_tag', 'active_time_tag', 'lifestyle_tag']

const platformOptionCategoryLabels: Record<string, string> = {
  game_type: '麻将类型',
  personality_tag: '性格标签',
  play_style_tag: '打法风格',
  active_time_tag: '常玩时间',
  lifestyle_tag: '生活偏好'
}

const platformOptionDefaults: PlatformOptionInput[] = [
  { category: 'game_type', value: 'SICHUAN', label: '四川麻将', sortOrder: 10, isEnabled: true },
  { category: 'game_type', value: 'GUOBIAO', label: '国标麻将', sortOrder: 20, isEnabled: true },
  { category: 'game_type', value: 'GUANGDONG', label: '广东麻将', sortOrder: 30, isEnabled: true },
  { category: 'game_type', value: 'OTHER', label: '其他玩法', sortOrder: 90, isEnabled: true },
  { category: 'personality_tag', value: 'friendly', label: '友善', sortOrder: 10, isEnabled: true },
  { category: 'personality_tag', value: 'patient', label: '耐心', sortOrder: 20, isEnabled: true },
  { category: 'personality_tag', value: 'honest', label: '诚信', sortOrder: 30, isEnabled: true },
  { category: 'personality_tag', value: 'calm', label: '沉稳', sortOrder: 40, isEnabled: true },
  { category: 'personality_tag', value: 'humorous', label: '幽默', sortOrder: 50, isEnabled: true },
  { category: 'personality_tag', value: 'polite', label: '礼貌', sortOrder: 60, isEnabled: true },
  { category: 'personality_tag', value: 'fair', label: '公正', sortOrder: 70, isEnabled: true },
  { category: 'personality_tag', value: 'reliable', label: '靠谱', sortOrder: 80, isEnabled: true },
  { category: 'play_style_tag', value: 'fast', label: '节奏快', sortOrder: 10, isEnabled: true },
  { category: 'play_style_tag', value: 'slow', label: '慢节奏', sortOrder: 20, isEnabled: true },
  { category: 'play_style_tag', value: 'defensive', label: '稳健防守', sortOrder: 30, isEnabled: true },
  { category: 'play_style_tag', value: 'aggressive', label: '进攻型', sortOrder: 40, isEnabled: true },
  { category: 'play_style_tag', value: 'casual', label: '娱乐为主', sortOrder: 50, isEnabled: true },
  { category: 'play_style_tag', value: 'competitive', label: '认真竞技', sortOrder: 60, isEnabled: true },
  { category: 'play_style_tag', value: 'talkative', label: '爱聊天', sortOrder: 70, isEnabled: true },
  { category: 'play_style_tag', value: 'quiet', label: '安静打牌', sortOrder: 80, isEnabled: true },
  { category: 'active_time_tag', value: 'weekday_morning', label: '工作日上午', sortOrder: 10, isEnabled: true },
  { category: 'active_time_tag', value: 'weekday_afternoon', label: '工作日下午', sortOrder: 20, isEnabled: true },
  { category: 'active_time_tag', value: 'weekday_evening', label: '工作日晚上', sortOrder: 30, isEnabled: true },
  { category: 'active_time_tag', value: 'weekend_daytime', label: '周末白天', sortOrder: 40, isEnabled: true },
  { category: 'active_time_tag', value: 'weekend_evening', label: '周末晚上', sortOrder: 50, isEnabled: true },
  { category: 'active_time_tag', value: 'late_night', label: '夜猫子', sortOrder: 60, isEnabled: true },
  { category: 'lifestyle_tag', value: 'non_smoking', label: '不抽烟', sortOrder: 10, isEnabled: true },
  { category: 'lifestyle_tag', value: 'smoking_ok', label: '可接受抽烟', sortOrder: 20, isEnabled: true },
  { category: 'lifestyle_tag', value: 'no_alcohol', label: '不喝酒', sortOrder: 30, isEnabled: true },
  { category: 'lifestyle_tag', value: 'alcohol_ok', label: '可小酌', sortOrder: 40, isEnabled: true },
  { category: 'lifestyle_tag', value: 'clean', label: '爱干净', sortOrder: 50, isEnabled: true },
  { category: 'lifestyle_tag', value: 'nearby_only', label: '只约附近', sortOrder: 60, isEnabled: true }
]

function resolveDatabaseUrl() {
  const url = process.env.ADMIN_BUSINESS_DATABASE_URL || 'file:../backend/prisma/dev.db'
  if (!url.startsWith('file:')) return url
  const filePath = url.slice('file:'.length)
  const absolutePath = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath)
  return `file:${absolutePath.replace(/\\/g, '/')}`
}

export function getBusinessDb() {
  if (!prisma) {
    process.env.DATABASE_URL = resolveDatabaseUrl()
    const nativeRequire = eval('require') as NodeRequire
    const clientPath = path.resolve(process.cwd(), '../backend/node_modules/@prisma/client')
    const { PrismaClient } = nativeRequire(clientPath) as { PrismaClient: PrismaClientCtor }
    prisma = new PrismaClient()
  }
  return prisma
}

async function scalar(sql: string, values: unknown[] = []) {
  const rows = await getBusinessDb().$queryRawUnsafe<Array<{ value?: number | bigint | null }>>(sql, ...values)
  return Number(rows[0]?.value || 0)
}

function todayStartIso() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date.toISOString()
}

function pageResult<T>(items: T[], total: number, page: number, pageSize: number): PageResult<T> {
  return { items, pagination: { page, pageSize, total } }
}

function like(value?: string | null) {
  return `%${(value || '').trim()}%`
}

function cleanText(value: unknown, max = 200) {
  return String(value || '').trim().slice(0, max)
}

function cleanOptionalText(value: unknown, max = 500) {
  const text = cleanText(value, max)
  return text || null
}

function cleanList(value: unknown, maxItems = 12) {
  const source = Array.isArray(value) ? value : String(value || '').split(',')
  return [...new Set(source.map(item => cleanText(item, 80)).filter(Boolean))].slice(0, maxItems)
}

function stringifyList(value: unknown) {
  const list = cleanList(value)
  return list.length ? JSON.stringify(list) : null
}

function parseJsonList(value: unknown): string[] {
  if (!value) return []
  if (Array.isArray(value)) return value.map(item => String(item)).filter(Boolean)
  try {
    const parsed = JSON.parse(String(value))
    return Array.isArray(parsed) ? parsed.map(item => String(item)).filter(Boolean) : []
  } catch {
    return String(value).split(',').map(item => item.trim()).filter(Boolean)
  }
}

function optionalNumber(value: unknown) {
  if (value === undefined || value === null || value === '') return null
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? numberValue : null
}

function normalizeMatchRules(input: Partial<MatchRules> | null | undefined): MatchRules {
  return {
    pendingExpireMinutes: clampNumber(input?.pendingExpireMinutes, defaultMatchRules.pendingExpireMinutes, 5, 24 * 60),
    matchedGameExpireMinutes: clampNumber(input?.matchedGameExpireMinutes, defaultMatchRules.matchedGameExpireMinutes, 10, 7 * 24 * 60),
    autoCancelEnabled: input?.autoCancelEnabled ?? defaultMatchRules.autoCancelEnabled
  }
}

function clampNumber(value: unknown, fallback: number, min: number, max: number) {
  const numberValue = Number(value)
  if (!Number.isFinite(numberValue)) return fallback
  return Math.min(max, Math.max(min, Math.round(numberValue)))
}

async function ensureSystemConfigSchema() {
  if (systemConfigSchemaReady) return
  await getBusinessDb().$executeRawUnsafe(`
    create table if not exists \`SystemConfig\` (
      \`configKey\` varchar(120) primary key,
      \`value\` text not null,
      \`updatedAt\` varchar(40) not null
    )
  `)
  systemConfigSchemaReady = true
}

function assertMerchantInput(input: MerchantInput, mode: 'create' | 'update') {
  const ownerPhone = cleanText(input.ownerPhone, 32)
  const name = cleanText(input.name, 80)
  const phone = cleanText(input.phone, 32)
  const address = cleanText(input.address, 200)
  const status = ['PENDING', 'APPROVED', 'REJECTED'].includes(input.status) ? input.status : 'PENDING'

  if (mode === 'create' && !ownerPhone) throw new HttpError(422, 'OWNER_PHONE_REQUIRED', '请填写商家账号手机号')
  if (!name) throw new HttpError(422, 'MERCHANT_NAME_REQUIRED', '请填写商家名称')
  if (!phone) throw new HttpError(422, 'MERCHANT_PHONE_REQUIRED', '请填写联系电话')
  if (!address) throw new HttpError(422, 'MERCHANT_ADDRESS_REQUIRED', '请填写商家地址')

  return {
    ownerPhone,
    name,
    phone,
    address,
    status,
    description: cleanOptionalText(input.description, 1000),
    businessHours: cleanOptionalText(input.businessHours, 120),
    legalPersonName: cleanOptionalText(input.legalPersonName, 40),
    legalPersonId: cleanOptionalText(input.legalPersonId, 40),
    licenseUrl: cleanOptionalText(input.licenseUrl, 500),
    logo: cleanOptionalText(input.logo, 500)
  }
}

function normalizeRow<T>(row: Record<string, unknown>): T {
  const next: Record<string, unknown> = {}
  Object.entries(row).forEach(([key, value]) => {
    if (value instanceof Date) {
      next[key] = value.toISOString()
    } else if (typeof value === 'bigint') {
      next[key] = Number(value)
    } else {
      next[key] = value
    }
  })
  return next as T
}

function normalizeRows<T>(rows: Array<Record<string, unknown>>) {
  return rows.map(row => normalizeRow<T>(row))
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const today = todayStartIso()
  const [
    totalUsers,
    verifiedUsers,
    todayUsers,
    totalMerchants,
    pendingMerchants,
    todayOrders,
    todayPaidAmount,
    activeGames
  ] = await Promise.all([
    scalar('select count(*) as value from "User"'),
    scalar('select count(*) as value from "User" where isVerified = 1'),
    scalar('select count(*) as value from "User" where createdAt >= ?', [today]),
    scalar('select count(*) as value from "Merchant"'),
    scalar('select count(*) as value from "Merchant" where status = ?', ['PENDING']),
    scalar('select count(*) as value from "Order" where createdAt >= ?', [today]),
    scalar('select coalesce(sum(finalPrice), 0) as value from "Order" where createdAt >= ? and status in (?, ?, ?)', [today, 'PAID', 'PENDING_CHECKIN', 'CHECKED_IN']),
    scalar('select count(*) as value from "Game" where status in (?, ?, ?)', ['PENDING', 'WAITING', 'IN_PROGRESS'])
  ])

  return {
    totalUsers,
    verifiedUsers,
    todayUsers,
    totalMerchants,
    pendingMerchants,
    todayOrders,
    todayPaidAmount,
    activeGames
  }
}

export async function listMerchants(params: { page: number; pageSize: number; offset: number; status?: string | null; keyword?: string | null }) {
  const where: string[] = []
  const values: unknown[] = []
  if (params.status) {
    const statuses = params.status.split(',').map(status => status.trim()).filter(Boolean)
    if (statuses.length > 1) {
      where.push(`m.status in (${statuses.map(() => '?').join(',')})`)
      values.push(...statuses)
    } else if (statuses.length === 1) {
      where.push('m.status = ?')
      values.push(statuses[0])
    }
  }
  if (params.keyword) {
    where.push('(m.name like ? or m.phone like ? or m.address like ? or u.phone like ?)')
    values.push(like(params.keyword), like(params.keyword), like(params.keyword), like(params.keyword))
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''
  const total = await scalar(`select count(*) as value from "Merchant" m left join "User" u on u.id = m.userId ${whereSql}`, values)
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select m.*, u.phone as ownerPhone, count(r.id) as roomCount
    from "Merchant" m
    left join "User" u on u.id = m.userId
    left join "Room" r on r.merchantId = m.id
    ${whereSql}
    group by m.id
    order by case m.status when 'PENDING' then 0 else 1 end, m.createdAt desc
    limit ? offset ?
  `, ...values, params.pageSize, params.offset)
  return pageResult(normalizeRows<MerchantRow>(rows), total, params.page, params.pageSize)
}

export async function refundOrder(id: string, reason?: string | null) {
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select o.*, p.id as paymentId, p.paymentNo, p.amount as paymentAmount, p.method as paymentMethod, p.status as paymentStatus, p.transactionId
    from "Order" o
    left join "Payment" p on p.orderId = o.id
    where o.id = ?
    limit 1
  `, id)
  const order = normalizeRow<Record<string, unknown>>(rows[0] || {})
  if (!order.id) throw new HttpError(404, 'ORDER_NOT_FOUND', '订单不存在')
  if (!order.paymentId || !order.paymentNo) throw new HttpError(422, 'PAYMENT_NOT_FOUND', '订单没有支付记录')
  if (order.paymentStatus !== 'paid') throw new HttpError(422, 'PAYMENT_NOT_PAID', '只有已支付订单可以退款')
  if (order.paymentMethod !== 'wechat') throw new HttpError(422, 'PAYMENT_METHOD_UNSUPPORTED', '仅支持微信支付订单退款')

  const paymentAmount = Number(order.paymentAmount || order.finalPrice || 0)
  const refundNo = `RF${Date.now()}${randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`
  await createWechatRefund({
    outTradeNo: String(order.paymentNo),
    outRefundNo: refundNo,
    reason: cleanOptionalText(reason, 80) || '后台订单退款',
    totalCents: moneyToCents(paymentAmount),
    refundCents: moneyToCents(paymentAmount)
  })

  const now = new Date().toISOString()
  await getBusinessDb().$executeRawUnsafe(
    'update "Payment" set status = ?, updatedAt = ? where id = ?',
    'refunded',
    now,
    order.paymentId
  )
  await getBusinessDb().$executeRawUnsafe(
    'update "Order" set status = ?, updatedAt = ? where id = ?',
    'REFUNDED',
    now,
    id
  )

  return { orderId: id, refundNo, amount: paymentAmount }
}

export async function getMerchant(id: string) {
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select m.*, u.phone as ownerPhone, count(r.id) as roomCount
    from "Merchant" m
    left join "User" u on u.id = m.userId
    left join "Room" r on r.merchantId = m.id
    where m.id = ?
    group by m.id
  `, id)
  return rows[0] ? normalizeRow<MerchantRow>(rows[0]) : undefined
}

async function findOrCreateMerchantOwner(ownerPhone: string, merchantName: string) {
  const existing = await getBusinessDb().$queryRawUnsafe<Array<{ id: string }>>(
    'select id from "User" where phone = ? limit 1',
    ownerPhone
  )
  if (existing[0]?.id) return existing[0].id

  const now = new Date().toISOString()
  const userId = randomUUID()
  await getBusinessDb().$executeRawUnsafe(`
    insert into "User" (id, phone, nickname, role, platform, creditScore, skillLevel, totalGames, winCount, totalScore, createdAt, updatedAt)
    values (?, ?, ?, 'MERCHANT', 'ADMIN_CREATED', 100, 'BEGINNER', 0, 0, 0, ?, ?)
  `, userId, ownerPhone, merchantName, now, now)
  return userId
}

export async function createMerchant(input: MerchantInput) {
  const data = assertMerchantInput(input, 'create')
  const userId = await findOrCreateMerchantOwner(data.ownerPhone, data.name)
  const existing = await getBusinessDb().$queryRawUnsafe<Array<{ id: string }>>(
    'select id from "Merchant" where userId = ? limit 1',
    userId
  )
  if (existing[0]?.id) throw new HttpError(409, 'MERCHANT_OWNER_EXISTS', '这个手机号已经绑定了商家')

  const id = randomUUID()
  const now = new Date().toISOString()
  await getBusinessDb().$executeRawUnsafe(`
    insert into "Merchant" (
      id, userId, name, logo, description, address, phone, businessHours, licenseUrl,
      legalPersonName, legalPersonId, status, rating, reviewCount, createdAt, updatedAt
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)
  `,
    id,
    userId,
    data.name,
    data.logo,
    data.description,
    data.address,
    data.phone,
    data.businessHours,
    data.licenseUrl,
    data.legalPersonName,
    data.legalPersonId,
    data.status,
    now,
    now
  )
  return getMerchant(id)
}

export async function updateMerchant(id: string, input: MerchantInput) {
  const data = assertMerchantInput(input, 'update')
  const changes = await getBusinessDb().$executeRawUnsafe(`
    update "Merchant"
    set name = ?, logo = ?, description = ?, address = ?, phone = ?, businessHours = ?,
        licenseUrl = ?, legalPersonName = ?, legalPersonId = ?, status = ?, updatedAt = ?
    where id = ?
  `,
    data.name,
    data.logo,
    data.description,
    data.address,
    data.phone,
    data.businessHours,
    data.licenseUrl,
    data.legalPersonName,
    data.legalPersonId,
    data.status,
    new Date().toISOString(),
    id
  )
  if (!changes) throw new HttpError(404, 'MERCHANT_NOT_FOUND', '商家不存在')
  return getMerchant(id)
}

export async function updateMerchantStatus(id: string, status: 'APPROVED' | 'REJECTED', rejectReason?: string | null) {
  const reason = status === 'REJECTED' ? cleanOptionalText(rejectReason, 500) : null
  return getBusinessDb().$executeRawUnsafe(
    'update "Merchant" set status = ?, rejectReason = ?, updatedAt = ? where id = ?',
    status,
    reason,
    new Date().toISOString(),
    id
  )
}

export async function getMerchantDetail(id: string): Promise<MerchantDetail | undefined> {
  const merchant = await getMerchant(id)
  if (!merchant) return undefined

  const [rooms, reviewRows, statRows] = await Promise.all([
    getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
      select id, name, capacity, facilities, hourlyPrice, sessionPrice, status, description, createdAt
      from "Room"
      where merchantId = ?
      order by createdAt desc
    `, id),
    getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
      select mr.*, u.phone as userPhone, u.nickname as userNickname
      from "MerchantReview" mr
      left join "User" u on u.id = mr.userId
      where mr.merchantId = ?
      order by mr.createdAt desc
      limit 50
    `, id),
    getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
      select
        (select count(*) from "Room" where merchantId = ?) as roomCount,
        (select count(*) from "Order" where merchantId = ?) as orderCount,
        (select count(*) from "Order" where merchantId = ? and status in ('PAID', 'PENDING_CHECKIN', 'CHECKED_IN', 'COMPLETED')) as paidOrderCount,
        (select count(*) from "Order" where merchantId = ? and status = 'PENDING_PAYMENT') as pendingOrderCount,
        (select coalesce(sum(finalPrice), 0) from "Order" where merchantId = ? and status in ('PAID', 'PENDING_CHECKIN', 'CHECKED_IN', 'COMPLETED')) as totalAmount,
        (select count(*) from "MerchantReview" where merchantId = ?) as reviewCount,
        (select coalesce(avg(rating), 0) from "MerchantReview" where merchantId = ?) as avgRating
    `, id, id, id, id, id, id, id)
  ])

  return {
    merchant,
    rooms: normalizeRows<MerchantRoomRow>(rooms),
    reviews: normalizeRows<MerchantReviewRow>(reviewRows),
    stats: normalizeRow<MerchantStats>(statRows[0] || {})
  }
}

export async function getMerchantDeleteImpact(id: string) {
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select
      (select count(*) from "Room" where merchantId = ?) as roomCount,
      (select count(*) from "Order" where merchantId = ?) as orderCount,
      (select count(*) from "MerchantReview" where merchantId = ?) as reviewCount,
      (select count(*) from "Coupon" where merchantId = ?) as couponCount
  `, id, id, id, id)
  return normalizeRow<{ roomCount: number; orderCount: number; reviewCount: number; couponCount: number }>(rows[0] || {})
}

export async function deleteMerchant(id: string) {
  const impact = await getMerchantDeleteImpact(id)
  const hasRelations = impact.roomCount > 0 || impact.orderCount > 0 || impact.reviewCount > 0 || impact.couponCount > 0
  if (hasRelations) {
    throw new HttpError(409, 'MERCHANT_HAS_RELATIONS', '商家已有房间、订单、评价或优惠券，不能直接删除；可以改为驳回或停用')
  }
  return getBusinessDb().$executeRawUnsafe('delete from "Merchant" where id = ?', id)
}

async function ensurePlatformOptionSchema() {
  if (platformOptionSchemaReady) return
  await getBusinessDb().$executeRawUnsafe(`
    create table if not exists "PlatformOption" (
      id text primary key,
      category text not null,
      value text not null,
      label text not null,
      sortOrder integer not null default 0,
      isEnabled boolean not null default 1,
      createdAt text not null,
      updatedAt text not null,
      unique(category, value)
    )
  `)
  await getBusinessDb().$executeRawUnsafe('create index if not exists "PlatformOption_category_sort_idx" on "PlatformOption"("category", "isEnabled", "sortOrder")')
  const existingRows = await getBusinessDb().$queryRawUnsafe<Array<{ count?: number | bigint }>>('select count(*) as count from "PlatformOption"')
  if (Number(existingRows[0]?.count || 0) > 0) {
    platformOptionSchemaReady = true
    return
  }

  const now = new Date().toISOString()
  for (const option of platformOptionDefaults) {
    await getBusinessDb().$executeRawUnsafe(`
      insert or ignore into "PlatformOption" (id, category, value, label, sortOrder, isEnabled, createdAt, updatedAt)
      values (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      `${option.category}-${option.value}`,
      option.category,
      option.value,
      option.label,
      option.sortOrder || 0,
      option.isEnabled === false ? 0 : 1,
      now,
      now
    )
  }
  platformOptionSchemaReady = true
}

function normalizePlatformOptionInput(input: PlatformOptionInput) {
  const category = cleanText(input.category, 40)
  const value = cleanText(input.value, 80)
  const label = cleanText(input.label, 80)
  if (!platformOptionCategories.includes(category)) throw new HttpError(422, 'OPTION_CATEGORY_INVALID', '请选择配置分类')
  if (!value) throw new HttpError(422, 'OPTION_VALUE_REQUIRED', '请填写配置值')
  if (!label) throw new HttpError(422, 'OPTION_LABEL_REQUIRED', '请填写展示名称')
  return {
    category,
    value,
    label,
    sortOrder: Number(input.sortOrder || 0),
    isEnabled: input.isEnabled !== false
  }
}

export function getPlatformOptionCategories() {
  return platformOptionCategories.map(value => ({
    value,
    label: platformOptionCategoryLabels[value] || value
  }))
}

export async function listPlatformOptions(category?: string | null) {
  await ensurePlatformOptionSchema()
  const values: unknown[] = []
  const where = category ? 'where category = ?' : ''
  if (category) values.push(category)
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select * from "PlatformOption"
    ${where}
    order by category asc, sortOrder asc, updatedAt desc
  `, ...values)
  return normalizeRows<PlatformOptionRow>(rows).map(row => ({
    ...row,
    sortOrder: Number(row.sortOrder || 0),
    isEnabled: Boolean(row.isEnabled)
  }))
}

export async function createPlatformOption(input: PlatformOptionInput) {
  await ensurePlatformOptionSchema()
  const data = normalizePlatformOptionInput(input)
  const existing = await getBusinessDb().$queryRawUnsafe<Array<{ id: string }>>(
    'select id from "PlatformOption" where category = ? and value = ? limit 1',
    data.category,
    data.value
  )
  if (existing[0]?.id) throw new HttpError(409, 'OPTION_VALUE_EXISTS', '同分类下配置值已存在')
  const id = randomUUID()
  const now = new Date().toISOString()
  await getBusinessDb().$executeRawUnsafe(`
    insert into "PlatformOption" (id, category, value, label, sortOrder, isEnabled, createdAt, updatedAt)
    values (?, ?, ?, ?, ?, ?, ?, ?)
  `, id, data.category, data.value, data.label, data.sortOrder, data.isEnabled ? 1 : 0, now, now)
  return getPlatformOption(id)
}

export async function getPlatformOption(id: string) {
  await ensurePlatformOptionSchema()
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(
    'select * from "PlatformOption" where id = ? limit 1',
    id
  )
  return rows[0] ? normalizeRows<PlatformOptionRow>(rows)[0] : undefined
}

export async function updatePlatformOption(id: string, input: PlatformOptionInput) {
  await ensurePlatformOptionSchema()
  const existing = await getPlatformOption(id)
  if (!existing) throw new HttpError(404, 'OPTION_NOT_FOUND', '配置项不存在')
  const data = normalizePlatformOptionInput(input)
  const duplicate = await getBusinessDb().$queryRawUnsafe<Array<{ id: string }>>(
    'select id from "PlatformOption" where category = ? and value = ? and id <> ? limit 1',
    data.category,
    data.value,
    id
  )
  if (duplicate[0]?.id) throw new HttpError(409, 'OPTION_VALUE_EXISTS', '同分类下配置值已存在')
  await getBusinessDb().$executeRawUnsafe(`
    update "PlatformOption"
    set category = ?, value = ?, label = ?, sortOrder = ?, isEnabled = ?, updatedAt = ?
    where id = ?
  `, data.category, data.value, data.label, data.sortOrder, data.isEnabled ? 1 : 0, new Date().toISOString(), id)
  return getPlatformOption(id)
}

export async function deletePlatformOption(id: string) {
  await ensurePlatformOptionSchema()
  const existing = await getPlatformOption(id)
  if (!existing) throw new HttpError(404, 'OPTION_NOT_FOUND', '配置项不存在')
  await getBusinessDb().$executeRawUnsafe('delete from "PlatformOption" where id = ?', id)
  return existing
}

const quickTemplateDefaults: QuickMatchTemplateInput[] = [
  {
    name: '熟人局',
    templateType: 'FAMILIAR',
    quickMode: 'familiar',
    title: '熟人麻将局',
    gameType: 'SICHUAN',
    playMode: 'casual',
    maxPlayers: 4,
    duration: 3,
    isPrivate: true,
    isEnabled: true,
    requireVerified: true,
    minCreditScore: 80,
    description: '优先匹配好友、靠谱、同区麻友。',
    matchDescription: '好友优先、同区、信用较好。',
    personalityTags: ['reliable', 'friendly'],
    lifestyleTags: ['nearby_only'],
    sortOrder: 10
  },
  {
    name: '新手局',
    templateType: 'BEGINNER',
    quickMode: 'newbie',
    title: '新手友好局',
    gameType: 'SICHUAN',
    playMode: 'casual',
    maxPlayers: 4,
    duration: 2,
    isPrivate: false,
    isEnabled: true,
    requireVerified: false,
    minCreditScore: 70,
    skillLevel: 'BEGINNER',
    description: '节奏慢一点，适合新手练习和认识麻友。',
    matchDescription: '新手、耐心、轻松节奏。',
    personalityTags: ['patient', 'friendly'],
    playStyleTags: ['slow', 'casual'],
    sortOrder: 20
  },
  {
    name: '休闲局',
    templateType: 'CASUAL',
    quickMode: 'casual',
    title: '休闲娱乐局',
    gameType: 'GUOBIAO',
    playMode: 'casual',
    maxPlayers: 4,
    duration: 3,
    isPrivate: false,
    isEnabled: true,
    requireVerified: false,
    minCreditScore: 70,
    description: '娱乐为主，边玩边聊。',
    matchDescription: '友善、爱聊天、娱乐为主。',
    personalityTags: ['friendly', 'humorous'],
    playStyleTags: ['casual', 'talkative'],
    lifestyleTags: ['alcohol_ok'],
    sortOrder: 30
  },
  {
    name: '竞技局',
    templateType: 'COMPETITIVE',
    quickMode: 'competitive',
    title: '竞技麻将局',
    gameType: 'GUANGDONG',
    playMode: 'competitive',
    maxPlayers: 4,
    duration: 4,
    deposit: 20,
    isPrivate: false,
    isEnabled: true,
    requireVerified: true,
    minCreditScore: 90,
    skillLevel: 'EXPERT',
    description: '规则明确，适合认真打牌的玩家。',
    matchDescription: '高信用、竞技、节奏更快。',
    personalityTags: ['fair'],
    playStyleTags: ['competitive', 'fast', 'aggressive'],
    sortOrder: 40
  }
]

async function ensureGameTemplateSchema() {
  if (gameTemplateSchemaReady) return
  await getBusinessDb().$executeRawUnsafe(`
    create table if not exists "GameTemplate" (
      id text primary key,
      userId text not null,
      name text not null,
      templateType text not null default 'CUSTOM',
      title text,
      gameType text not null,
      maxPlayers integer not null default 4,
      duration integer,
      deposit real,
      fee real,
      isPrivate boolean not null default 0,
      description text,
      sortOrder integer not null default 0,
      createdAt datetime not null default current_timestamp,
      updatedAt datetime not null
    )
  `)

  const columns = await getBusinessDb().$queryRawUnsafe<Array<{ name: string }>>('pragma table_info("GameTemplate")')
  const existing = new Set(columns.map(column => column.name))
  const columnsToAdd: Array<[string, string]> = [
    ['quickMode', 'text'],
    ['playMode', 'text'],
    ['isEnabled', 'boolean not null default 1'],
    ['requireVerified', 'boolean not null default 0'],
    ['minCreditScore', 'integer'],
    ['gender', 'text'],
    ['skillLevel', 'text'],
    ['matchDescription', 'text'],
    ['personalityTags', 'text'],
    ['playStyleTags', 'text'],
    ['activeTimeTags', 'text'],
    ['preferredGameTypes', 'text'],
    ['lifestyleTags', 'text']
  ]
  for (const [name, definition] of columnsToAdd) {
    if (!existing.has(name)) {
      await getBusinessDb().$executeRawUnsafe(`alter table "GameTemplate" add column ${name} ${definition}`)
    }
  }
  await getBusinessDb().$executeRawUnsafe('create index if not exists "GameTemplate_userId_templateType_idx" on "GameTemplate"("userId", "templateType")')
  await getBusinessDb().$executeRawUnsafe('create index if not exists "GameTemplate_quickMode_idx" on "GameTemplate"("quickMode", "isEnabled", "sortOrder")')
  gameTemplateSchemaReady = true
}

async function getQuickTemplateOwnerId() {
  const phone = '__quick_template_owner__'
  const existing = await getBusinessDb().$queryRawUnsafe<Array<{ id: string }>>(
    'select id from "User" where phone = ? limit 1',
    phone
  )
  if (existing[0]?.id) return existing[0].id

  const userId = randomUUID()
  const nowTime = new Date().toISOString()
  await getBusinessDb().$executeRawUnsafe(`
    insert into "User" (id, phone, nickname, role, platform, creditScore, skillLevel, totalGames, winCount, totalScore, createdAt, updatedAt)
    values (?, ?, '快速组局模板', 'SYSTEM', 'ADMIN_TEMPLATE', 100, 'BEGINNER', 0, 0, 0, ?, ?)
  `, userId, phone, nowTime, nowTime)
  return userId
}

function normalizeQuickTemplateInput(input: QuickMatchTemplateInput) {
  const name = cleanText(input.name, 60)
  const templateType = cleanText(input.templateType || input.quickMode || 'CUSTOM', 40).toUpperCase()
  const gameType = cleanText(input.gameType, 40)
  const maxPlayers = Math.min(8, Math.max(2, Number(input.maxPlayers || 4)))
  const rawMinCreditScore = optionalNumber(input.minCreditScore)
  const minCreditScore = rawMinCreditScore === null
    ? null
    : Math.min(100, Math.max(0, rawMinCreditScore))
  if (!name) throw new HttpError(422, 'TEMPLATE_NAME_REQUIRED', '请填写模板名称')
  if (!gameType) throw new HttpError(422, 'GAME_TYPE_REQUIRED', '请选择麻将类型')

  return {
    name,
    templateType,
    quickMode: cleanOptionalText(input.quickMode || templateType.toLowerCase(), 40),
    title: cleanOptionalText(input.title, 80),
    gameType,
    playMode: cleanOptionalText(input.playMode, 40),
    maxPlayers,
    duration: optionalNumber(input.duration),
    deposit: optionalNumber(input.deposit),
    fee: optionalNumber(input.fee),
    isPrivate: Boolean(input.isPrivate),
    isEnabled: input.isEnabled !== false,
    requireVerified: Boolean(input.requireVerified),
    minCreditScore,
    gender: cleanOptionalText(input.gender, 20),
    skillLevel: cleanOptionalText(input.skillLevel, 40),
    description: cleanOptionalText(input.description, 500),
    matchDescription: cleanOptionalText(input.matchDescription, 500),
    personalityTags: stringifyList(input.personalityTags),
    playStyleTags: stringifyList(input.playStyleTags),
    activeTimeTags: stringifyList(input.activeTimeTags),
    preferredGameTypes: stringifyList(input.preferredGameTypes),
    lifestyleTags: stringifyList(input.lifestyleTags),
    sortOrder: Number(input.sortOrder || 0)
  }
}

function rowToQuickTemplate(row: Record<string, unknown>): QuickMatchTemplateRow {
  const normalized = normalizeRow<Record<string, unknown>>(row)
  return {
    ...normalized,
    maxPlayers: Number(normalized.maxPlayers || 4),
    duration: normalized.duration === null || normalized.duration === undefined ? null : Number(normalized.duration),
    deposit: normalized.deposit === null || normalized.deposit === undefined ? null : Number(normalized.deposit),
    fee: normalized.fee === null || normalized.fee === undefined ? null : Number(normalized.fee),
    minCreditScore: normalized.minCreditScore === null || normalized.minCreditScore === undefined ? null : Number(normalized.minCreditScore),
    sortOrder: Number(normalized.sortOrder || 0),
    personalityTags: parseJsonList(normalized.personalityTags),
    playStyleTags: parseJsonList(normalized.playStyleTags),
    activeTimeTags: parseJsonList(normalized.activeTimeTags),
    preferredGameTypes: parseJsonList(normalized.preferredGameTypes),
    lifestyleTags: parseJsonList(normalized.lifestyleTags)
  } as QuickMatchTemplateRow
}

async function seedQuickMatchTemplates() {
  const ownerId = await getQuickTemplateOwnerId()
  for (const template of quickTemplateDefaults) {
    const existing = await getBusinessDb().$queryRawUnsafe<Array<{ id: string }>>(
      'select id from "GameTemplate" where userId = ? and quickMode = ? limit 1',
      ownerId,
      template.quickMode
    )
    if (!existing[0]?.id) {
      await createQuickMatchTemplate(template, ownerId)
    }
  }
}

export async function listQuickMatchTemplates() {
  await ensureGameTemplateSchema()
  await seedQuickMatchTemplates()
  const ownerId = await getQuickTemplateOwnerId()
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(
    'select * from "GameTemplate" where userId = ? order by sortOrder asc, updatedAt desc',
    ownerId
  )
  return normalizeRows<Record<string, unknown>>(rows).map(rowToQuickTemplate)
}

export async function getQuickMatchTemplate(id: string) {
  await ensureGameTemplateSchema()
  const ownerId = await getQuickTemplateOwnerId()
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(
    'select * from "GameTemplate" where id = ? and userId = ? limit 1',
    id,
    ownerId
  )
  return rows[0] ? rowToQuickTemplate(rows[0]) : undefined
}

export async function createQuickMatchTemplate(input: QuickMatchTemplateInput, ownerId?: string) {
  await ensureGameTemplateSchema()
  const userId = ownerId || await getQuickTemplateOwnerId()
  const data = normalizeQuickTemplateInput(input)
  const id = randomUUID()
  const nowTime = new Date().toISOString()
  await getBusinessDb().$executeRawUnsafe(`
    insert into "GameTemplate" (
      id, userId, name, templateType, quickMode, title, gameType, playMode, maxPlayers, duration,
      deposit, fee, isPrivate, isEnabled, requireVerified, minCreditScore, gender, skillLevel,
      description, matchDescription, personalityTags, playStyleTags, activeTimeTags,
      preferredGameTypes, lifestyleTags, sortOrder, createdAt, updatedAt
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
    id,
    userId,
    data.name,
    data.templateType,
    data.quickMode,
    data.title,
    data.gameType,
    data.playMode,
    data.maxPlayers,
    data.duration,
    data.deposit,
    data.fee,
    data.isPrivate,
    data.isEnabled,
    data.requireVerified,
    data.minCreditScore,
    data.gender,
    data.skillLevel,
    data.description,
    data.matchDescription,
    data.personalityTags,
    data.playStyleTags,
    data.activeTimeTags,
    data.preferredGameTypes,
    data.lifestyleTags,
    data.sortOrder,
    nowTime,
    nowTime
  )
  return getQuickMatchTemplate(id)
}

export async function updateQuickMatchTemplate(id: string, input: QuickMatchTemplateInput) {
  await ensureGameTemplateSchema()
  const ownerId = await getQuickTemplateOwnerId()
  const existing = await getQuickMatchTemplate(id)
  if (!existing) throw new HttpError(404, 'TEMPLATE_NOT_FOUND', '模板不存在')
  const data = normalizeQuickTemplateInput(input)
  await getBusinessDb().$executeRawUnsafe(`
    update "GameTemplate"
    set name = ?, templateType = ?, quickMode = ?, title = ?, gameType = ?, playMode = ?, maxPlayers = ?,
        duration = ?, deposit = ?, fee = ?, isPrivate = ?, isEnabled = ?, requireVerified = ?,
        minCreditScore = ?, gender = ?, skillLevel = ?, description = ?, matchDescription = ?,
        personalityTags = ?, playStyleTags = ?, activeTimeTags = ?, preferredGameTypes = ?,
        lifestyleTags = ?, sortOrder = ?, updatedAt = ?
    where id = ? and userId = ?
  `,
    data.name,
    data.templateType,
    data.quickMode,
    data.title,
    data.gameType,
    data.playMode,
    data.maxPlayers,
    data.duration,
    data.deposit,
    data.fee,
    data.isPrivate,
    data.isEnabled,
    data.requireVerified,
    data.minCreditScore,
    data.gender,
    data.skillLevel,
    data.description,
    data.matchDescription,
    data.personalityTags,
    data.playStyleTags,
    data.activeTimeTags,
    data.preferredGameTypes,
    data.lifestyleTags,
    data.sortOrder,
    new Date().toISOString(),
    id,
    ownerId
  )
  return getQuickMatchTemplate(id)
}

export async function deleteQuickMatchTemplate(id: string) {
  await ensureGameTemplateSchema()
  const ownerId = await getQuickTemplateOwnerId()
  const existing = await getQuickMatchTemplate(id)
  if (!existing) throw new HttpError(404, 'TEMPLATE_NOT_FOUND', '模板不存在')
  return getBusinessDb().$executeRawUnsafe(
    'delete from "GameTemplate" where id = ? and userId = ?',
    id,
    ownerId
  )
}

export async function getMatchRules() {
  await ensureSystemConfigSchema()
  const rows = await getBusinessDb().$queryRawUnsafe<Array<{ value?: string | null }>>(
    'select `value` from `SystemConfig` where `configKey` = ? limit 1',
    matchRulesKey
  )
  if (!rows[0]?.value) return defaultMatchRules

  try {
    return normalizeMatchRules(JSON.parse(rows[0].value))
  } catch {
    return defaultMatchRules
  }
}

export async function saveMatchRules(input: Partial<MatchRules>) {
  await ensureSystemConfigSchema()
  const rules = normalizeMatchRules(input)
  const now = new Date().toISOString()
  const existing = await getBusinessDb().$queryRawUnsafe<Array<{ configKey?: string }>>(
    'select `configKey` from `SystemConfig` where `configKey` = ? limit 1',
    matchRulesKey
  )
  if (existing.length) {
    await getBusinessDb().$executeRawUnsafe(
      'update `SystemConfig` set `value` = ?, `updatedAt` = ? where `configKey` = ?',
      JSON.stringify(rules),
      now,
      matchRulesKey
    )
  } else {
    await getBusinessDb().$executeRawUnsafe(
      'insert into `SystemConfig` (`configKey`, `value`, `updatedAt`) values (?, ?, ?)',
      matchRulesKey,
      JSON.stringify(rules),
      now
    )
  }
  return rules
}

export async function expireMatchingPoolNow() {
  const now = new Date().toISOString()
  const nowMs = Date.now()
  const pendingCancelled = await getBusinessDb().$executeRawUnsafe(
    `update \`MatchingPool\` set \`status\` = ?, \`updatedAt\` = ? where \`status\` = ? and (
      (typeof(\`expiresAt\`) in ('integer', 'real') and \`expiresAt\` <= ?)
      or (typeof(\`expiresAt\`) = 'text' and \`expiresAt\` <= ?)
    )`,
    'CANCELLED',
    now,
    'PENDING',
    nowMs,
    now
  )
  const matchedRows = await getBusinessDb().$queryRawUnsafe<Array<{ gameId?: string | null }>>(
    `select distinct \`gameId\` from \`MatchingPool\` where \`status\` = ? and \`gameId\` is not null and (
      (typeof(\`expiresAt\`) in ('integer', 'real') and \`expiresAt\` <= ?)
      or (typeof(\`expiresAt\`) = 'text' and \`expiresAt\` <= ?)
    )`,
    'MATCHED',
    nowMs,
    now
  )
  const gameIds = matchedRows.map(row => row.gameId).filter((id): id is string => Boolean(id))
  let gamesCancelled = 0

  if (gameIds.length > 0) {
    const placeholders = gameIds.map(() => '?').join(',')
    gamesCancelled = await getBusinessDb().$executeRawUnsafe(
      `update \`Game\` set \`status\` = ?, \`updatedAt\` = ? where \`id\` in (${placeholders}) and \`status\` in (?, ?)`,
      'CANCELLED',
      now,
      ...gameIds,
      'PENDING',
      'WAITING'
    )
    await getBusinessDb().$executeRawUnsafe(
      `update \`MatchingPool\` set \`status\` = ?, \`updatedAt\` = ? where \`gameId\` in (${placeholders}) and \`status\` = ?`,
      'CANCELLED',
      now,
      ...gameIds,
      'MATCHED'
    )
  }

  return { pendingCancelled, gamesCancelled }
}

export async function listMatchingPool(params: { page: number; pageSize: number; offset: number; keyword?: string | null; status?: string | null; matchType?: string | null }) {
  const where: string[] = []
  const values: unknown[] = []
  if (params.status) {
    where.push('mp.status = ?')
    values.push(params.status)
  }
  if (params.matchType) {
    where.push('mp.matchType = ?')
    values.push(params.matchType)
  }
  if (params.keyword) {
    where.push('(u.phone like ? or u.nickname like ? or mu.phone like ? or g.title like ?)')
    values.push(like(params.keyword), like(params.keyword), like(params.keyword), like(params.keyword))
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''
  const total = await scalar(`
    select count(*) as value
    from \`MatchingPool\` mp
    left join \`User\` u on u.id = mp.userId
    left join \`User\` mu on mu.id = mp.matchedWith
    left join \`Game\` g on g.id = mp.gameId
    ${whereSql}
  `, values)
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select mp.*, u.phone as userPhone, u.nickname as userNickname, mu.phone as matchedPhone, g.title as gameTitle, g.status as gameStatus
    from \`MatchingPool\` mp
    left join \`User\` u on u.id = mp.userId
    left join \`User\` mu on mu.id = mp.matchedWith
    left join \`Game\` g on g.id = mp.gameId
    ${whereSql}
    order by mp.updatedAt desc
    limit ? offset ?
  `, ...values, params.pageSize, params.offset)
  return pageResult(normalizeRows<MatchingPoolRow>(rows), total, params.page, params.pageSize)
}

export async function cancelMatchingPool(id: string) {
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(
    'select * from `MatchingPool` where `id` = ? limit 1',
    id
  )
  const match = normalizeRows<MatchingPoolRow>(rows)[0]
  if (!match) throw new HttpError(404, 'MATCH_NOT_FOUND', '匹配记录不存在')
  if (match.status === 'CANCELLED') return match

  const now = new Date().toISOString()
  await getBusinessDb().$executeRawUnsafe(
    'update `MatchingPool` set `status` = ?, `updatedAt` = ? where `id` = ?',
    'CANCELLED',
    now,
    id
  )
  if (match.gameId) {
    await getBusinessDb().$executeRawUnsafe(
      'update `Game` set `status` = ?, `updatedAt` = ? where `id` = ? and `status` in (?, ?)',
      'CANCELLED',
      now,
      match.gameId,
      'PENDING',
      'WAITING'
    )
  }

  return normalizeRows<MatchingPoolRow>(await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(
    'select * from `MatchingPool` where `id` = ? limit 1',
    id
  ))[0]
}

export async function listUsers(params: { page: number; pageSize: number; offset: number; keyword?: string | null; verified?: string | null }) {
  const where: string[] = []
  const values: unknown[] = []
  if (params.keyword) {
    where.push('(phone like ? or nickname like ? or region like ?)')
    values.push(like(params.keyword), like(params.keyword), like(params.keyword))
  }
  if (params.verified === 'true') where.push('isVerified = 1')
  if (params.verified === 'false') where.push('isVerified = 0')
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''
  const total = await scalar(`select count(*) as value from "User" ${whereSql}`, values)
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select id, phone, nickname, avatar, gender, age, region, isVerified, creditScore, gamePreference, skillLevel, totalGames, createdAt
    from "User"
    ${whereSql}
    order by createdAt desc
    limit ? offset ?
  `, ...values, params.pageSize, params.offset)
  return pageResult(normalizeRows<UserRow>(rows), total, params.page, params.pageSize)
}

export async function listOrders(params: { page: number; pageSize: number; offset: number; keyword?: string | null; status?: string | null }) {
  const where: string[] = []
  const values: unknown[] = []
  if (params.status) {
    where.push('o.status = ?')
    values.push(params.status)
  }
  if (params.keyword) {
    where.push('(o.orderNo like ? or u.phone like ? or m.name like ? or r.name like ?)')
    values.push(like(params.keyword), like(params.keyword), like(params.keyword), like(params.keyword))
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''
  const total = await scalar(`select count(*) as value from "Order" o left join "User" u on u.id = o.userId left join "Merchant" m on m.id = o.merchantId left join "Room" r on r.id = o.roomId ${whereSql}`, values)
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select o.*, u.phone as userPhone, m.name as merchantName, r.name as roomName, p.status as paymentStatus
    from "Order" o
    left join "User" u on u.id = o.userId
    left join "Merchant" m on m.id = o.merchantId
    left join "Room" r on r.id = o.roomId
    left join "Payment" p on p.orderId = o.id
    ${whereSql}
    order by o.createdAt desc
    limit ? offset ?
  `, ...values, params.pageSize, params.offset)
  return pageResult(normalizeRows<OrderRow>(rows), total, params.page, params.pageSize)
}

export async function listGames(params: { page: number; pageSize: number; offset: number; keyword?: string | null; status?: string | null }) {
  const where: string[] = []
  const values: unknown[] = []
  if (params.status) {
    where.push('g.status = ?')
    values.push(params.status)
  }
  if (params.keyword) {
    where.push('(g.title like ? or g.location like ? or u.phone like ? or m.name like ?)')
    values.push(like(params.keyword), like(params.keyword), like(params.keyword), like(params.keyword))
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''
  const total = await scalar(`select count(*) as value from "Game" g left join "User" u on u.id = g.creatorId left join "Merchant" m on m.id = g.merchantId ${whereSql}`, values)
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select g.*, u.phone as creatorPhone, m.name as merchantName, r.name as roomName
    from "Game" g
    left join "User" u on u.id = g.creatorId
    left join "Merchant" m on m.id = g.merchantId
    left join "Room" r on r.id = g.roomId
    ${whereSql}
    order by g.scheduledTime desc
    limit ? offset ?
  `, ...values, params.pageSize, params.offset)
  return pageResult(normalizeRows<GameRow>(rows), total, params.page, params.pageSize)
}

export async function getRecentOrders() {
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select o.*, u.phone as userPhone, m.name as merchantName, r.name as roomName, p.status as paymentStatus
    from "Order" o
    left join "User" u on u.id = o.userId
    left join "Merchant" m on m.id = o.merchantId
    left join "Room" r on r.id = o.roomId
    left join "Payment" p on p.orderId = o.id
    order by o.createdAt desc
    limit 6
  `)
  return normalizeRows<OrderRow>(rows)
}

export async function getRecentGames() {
  const rows = await getBusinessDb().$queryRawUnsafe<Array<Record<string, unknown>>>(`
    select g.*, u.phone as creatorPhone, m.name as merchantName, r.name as roomName
    from "Game" g
    left join "User" u on u.id = g.creatorId
    left join "Merchant" m on m.id = g.merchantId
    left join "Room" r on r.id = g.roomId
    order by g.createdAt desc
    limit 6
  `)
  return normalizeRows<GameRow>(rows)
}
