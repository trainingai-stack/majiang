import jwt from 'jsonwebtoken'
import prisma from '../db'
import {
  WechatCodeSession,
  decryptWechatPhoneNumber,
  getWechatCodeSession,
  getWechatPhoneNumber
} from './wechatMiniProgram'

type UserRecord = {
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

type UserStore = {
  findUnique(args: { where: { openid?: string; phone?: string; id?: string } }): Promise<UserRecord | null>
  create(args: { data: Record<string, unknown> }): Promise<UserRecord>
  update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<UserRecord>
}

export type WechatAuthDb = {
  user: UserStore
}

export interface WechatLoginInput {
  code: string
  phoneCode?: string
  encryptedData?: string
  iv?: string
  nickname?: string
  avatar?: string
}

export class WechatAuthError extends Error {
  constructor(message: string, public statusCode = 400) {
    super(message)
  }
}

export async function loginWithWechatMiniProgram(input: WechatLoginInput, db: WechatAuthDb = prisma) {
  const code = cleanString(input.code, 128)
  if (!code) {
    throw new WechatAuthError('缺少微信登录 code')
  }

  const session = await getWechatCodeSession(code)
  const phone = await resolvePhone(input, session)
  const user = await upsertWechatUser(db, {
    session,
    phone,
    nickname: cleanNickname(input.nickname),
    avatar: cleanAvatar(input.avatar)
  })

  return buildAuthResponse(user)
}

export async function upsertWechatUser(
  db: WechatAuthDb,
  input: {
    session: WechatCodeSession
    phone: string
    nickname?: string
    avatar?: string
  }
) {
  const openid = cleanString(input.session.openid, 128)
  const phone = cleanPhone(input.phone)
  if (!openid) {
    throw new WechatAuthError('微信登录凭证无效')
  }
  if (!phone) {
    throw new WechatAuthError('微信手机号无效')
  }

  const [openidUser, phoneUser] = await Promise.all([
    db.user.findUnique({ where: { openid } }),
    db.user.findUnique({ where: { phone } })
  ])

  const profileData = buildProfileData(input.nickname, input.avatar)
  const bindData = {
    openid,
    unionid: input.session.unionid || null,
    platform: 'WECHAT_MINIPROGRAM',
    ...profileData
  }

  if (openidUser) {
    if (phoneUser && phoneUser.id !== openidUser.id) {
      throw new WechatAuthError('该微信账号已绑定其他手机号', 409)
    }
    return db.user.update({
      where: { id: openidUser.id },
      data: {
        phone,
        unionid: input.session.unionid || openidUser.unionid || null,
        platform: 'WECHAT_MINIPROGRAM',
        ...profileData
      }
    })
  }

  if (phoneUser) {
    if (phoneUser.openid && phoneUser.openid !== openid) {
      throw new WechatAuthError('该手机号已绑定其他微信账号', 409)
    }
    return db.user.update({
      where: { id: phoneUser.id },
      data: bindData
    })
  }

  return db.user.create({
    data: {
      phone,
      nickname: input.nickname || `麻友${phone.slice(-4)}`,
      avatar: input.avatar || null,
      role: 'USER',
      ...bindData
    }
  })
}

export function buildAuthResponse(user: UserRecord) {
  const token = jwt.sign(
    { userId: user.id },
    process.env.JWT_SECRET!,
    { expiresIn: '7d' }
  )

  return {
    token,
    user: sanitizeAuthUser(user)
  }
}

export function sanitizeAuthUser(user: UserRecord) {
  return {
    id: user.id,
    phone: user.phone,
    nickname: user.nickname,
    avatar: user.avatar,
    role: user.role,
    creditScore: user.creditScore,
    isVerified: user.isVerified
  }
}

async function resolvePhone(input: WechatLoginInput, session: WechatCodeSession) {
  const phoneCode = cleanString(input.phoneCode, 256)
  if (phoneCode) {
    const phoneInfo = await getWechatPhoneNumber(phoneCode)
    return phoneInfo.purePhoneNumber
  }

  const encryptedData = cleanString(input.encryptedData, 4096)
  const iv = cleanString(input.iv, 256)
  if (encryptedData && iv && session.sessionKey) {
    return decryptWechatPhoneNumber(session.sessionKey, encryptedData, iv).purePhoneNumber
  }

  throw new WechatAuthError('请授权获取手机号')
}

function buildProfileData(nickname?: string, avatar?: string) {
  const data: Record<string, unknown> = {}
  if (nickname) data.nickname = nickname
  if (avatar) data.avatar = avatar
  return data
}

function cleanPhone(value: unknown) {
  const phone = cleanString(value, 20)
  return /^1[3-9]\d{9}$/.test(phone) ? phone : ''
}

function cleanNickname(value: unknown) {
  return cleanString(value, 30) || undefined
}

function cleanAvatar(value: unknown) {
  const avatar = cleanString(value, 500)
  if (!avatar) return undefined
  return /^https?:\/\//i.test(avatar) ? avatar : undefined
}

function cleanString(value: unknown, maxLength: number) {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, maxLength)
}
