import prisma from '../db'

export interface PlatformOption {
  id: string
  category: string
  value: string
  label: string
  sortOrder: number
  isEnabled: boolean
  createdAt?: string | Date
  updatedAt?: string | Date
}

export const platformOptionCategories = [
  'game_type',
  'personality_tag',
  'play_style_tag',
  'active_time_tag',
  'lifestyle_tag'
] as const

export type PlatformOptionCategory = typeof platformOptionCategories[number]

export const defaultPlatformOptions: Array<Omit<PlatformOption, 'id' | 'createdAt' | 'updatedAt'>> = [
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

type DbLike = {
  $queryRawUnsafe<T = unknown>(query: string, ...values: unknown[]): Promise<T>
  $executeRawUnsafe(query: string, ...values: unknown[]): Promise<number>
}

let schemaReady = false

export async function ensurePlatformOptionsSchema(db: DbLike = prisma) {
  if (schemaReady) return
  await db.$executeRawUnsafe(`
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
  await db.$executeRawUnsafe('create index if not exists "PlatformOption_category_sort_idx" on "PlatformOption"("category", "isEnabled", "sortOrder")')
  await seedDefaultPlatformOptions(db)
  schemaReady = true
}

export async function listEnabledPlatformOptions(db: DbLike = prisma) {
  await ensurePlatformOptionsSchema(db)
  const rows = await db.$queryRawUnsafe<Array<Record<string, unknown>>>(
    'select * from "PlatformOption" where isEnabled = 1 order by category asc, sortOrder asc, updatedAt desc'
  )
  return groupPlatformOptions(rows.map(normalizePlatformOption))
}

export function groupPlatformOptions(rows: PlatformOption[]) {
  return rows.reduce<Record<string, PlatformOption[]>>((result, option) => {
    result[option.category] ||= []
    result[option.category].push(option)
    return result
  }, {})
}

export function normalizePlatformOption(row: Record<string, unknown>): PlatformOption {
  return {
    id: String(row.id),
    category: String(row.category),
    value: String(row.value),
    label: String(row.label),
    sortOrder: Number(row.sortOrder || 0),
    isEnabled: row.isEnabled === true || row.isEnabled === 1 || row.isEnabled === '1',
    createdAt: row.createdAt as string | Date | undefined,
    updatedAt: row.updatedAt as string | Date | undefined
  }
}

async function seedDefaultPlatformOptions(db: DbLike) {
  const existingRows = await db.$queryRawUnsafe<Array<{ count?: number | bigint }>>('select count(*) as count from "PlatformOption"')
  if (Number(existingRows[0]?.count || 0) > 0) return

  const now = new Date().toISOString()
  for (const option of defaultPlatformOptions) {
    await db.$executeRawUnsafe(`
      insert or ignore into "PlatformOption" (id, category, value, label, sortOrder, isEnabled, createdAt, updatedAt)
      values (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      `${option.category}-${option.value}`,
      option.category,
      option.value,
      option.label,
      option.sortOrder,
      option.isEnabled ? 1 : 0,
      now,
      now
    )
  }
}
