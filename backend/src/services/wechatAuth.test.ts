import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { WechatAuthError, buildAuthResponse, upsertWechatUser } from './wechatAuth'

type UserRow = {
  id: string
  phone: string
  nickname: string | null
  avatar: string | null
  role: string
  creditScore: number
  isVerified: boolean
  openid?: string | null
  unionid?: string | null
  platform?: string | null
}

beforeEach(() => {
  process.env.JWT_SECRET = 'test-secret'
})

test('upsertWechatUser creates a new user with phone, openid and profile', async () => {
  const db = createFakeDb([])

  const user = await upsertWechatUser(db, {
    session: { openid: 'openid-1', unionid: 'union-1' },
    phone: '13800138000',
    nickname: '东风',
    avatar: 'https://example.com/avatar.png'
  })

  assert.equal(user.phone, '13800138000')
  assert.equal(user.openid, 'openid-1')
  assert.equal(user.unionid, 'union-1')
  assert.equal(user.platform, 'WECHAT_MINIPROGRAM')
  assert.equal(user.nickname, '东风')
  assert.equal(user.avatar, 'https://example.com/avatar.png')
})

test('upsertWechatUser binds openid to an existing phone account', async () => {
  const db = createFakeDb([
    createUser({ id: 'user-1', phone: '13800138000', nickname: '老账号' })
  ])

  const user = await upsertWechatUser(db, {
    session: { openid: 'openid-1' },
    phone: '13800138000',
    nickname: '新昵称'
  })

  assert.equal(user.id, 'user-1')
  assert.equal(user.openid, 'openid-1')
  assert.equal(user.nickname, '新昵称')
})

test('upsertWechatUser rejects when the openid is already bound to another phone', async () => {
  const db = createFakeDb([
    createUser({ id: 'openid-user', phone: '13800138000', openid: 'openid-1' }),
    createUser({ id: 'phone-user', phone: '13900139000' })
  ])

  await assert.rejects(
    () => upsertWechatUser(db, {
      session: { openid: 'openid-1' },
      phone: '13900139000'
    }),
    (error: unknown) => error instanceof WechatAuthError && error.statusCode === 409
  )
})

test('buildAuthResponse returns a jwt and public user fields only', () => {
  const result = buildAuthResponse(createUser({
    id: 'user-1',
    phone: '13800138000',
    openid: 'openid-1'
  }))

  assert.equal(typeof result.token, 'string')
  assert.equal(result.user.id, 'user-1')
  assert.equal(result.user.phone, '13800138000')
  assert.equal(Object.prototype.hasOwnProperty.call(result.user, 'openid'), false)
})

function createFakeDb(initialUsers: UserRow[]) {
  const users = [...initialUsers]

  return {
    user: {
      async findUnique(args: { where: { id?: string; phone?: string; openid?: string } }) {
        if (args.where.id) return users.find(user => user.id === args.where.id) || null
        if (args.where.phone) return users.find(user => user.phone === args.where.phone) || null
        if (args.where.openid) return users.find(user => user.openid === args.where.openid) || null
        return null
      },
      async create(args: { data: Record<string, unknown> }) {
        const user = createUser({
          id: `user-${users.length + 1}`,
          ...args.data
        })
        users.push(user)
        return user
      },
      async update(args: { where: { id: string }; data: Record<string, unknown> }) {
        const index = users.findIndex(user => user.id === args.where.id)
        assert.notEqual(index, -1)
        users[index] = {
          ...users[index],
          ...args.data
        }
        return users[index]
      }
    }
  }
}

function createUser(overrides: Partial<UserRow>): UserRow {
  return {
    id: 'user-1',
    phone: '13800138000',
    nickname: '麻友8000',
    avatar: null,
    role: 'USER',
    creditScore: 100,
    isVerified: false,
    openid: null,
    unionid: null,
    platform: null,
    ...overrides
  }
}
