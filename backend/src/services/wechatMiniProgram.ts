import crypto from 'crypto'

export interface WechatCodeSession {
  openid: string
  unionid?: string
  sessionKey?: string
}

export interface WechatPhoneNumber {
  phoneNumber: string
  purePhoneNumber: string
  countryCode?: string
}

let accessTokenCache: { token: string; expiresAt: number } | null = null

export function getWechatMiniProgramConfig() {
  const appId = process.env.WECHAT_MINIPROGRAM_APPID || process.env.WECHAT_PAY_APPID
  const appSecret = process.env.WECHAT_MINIPROGRAM_SECRET

  if (!appId || !appSecret) {
    throw new Error('WECHAT_MINIPROGRAM_APPID/WECHAT_MINIPROGRAM_SECRET 未配置')
  }

  return { appId, appSecret }
}

export async function getWechatAccessToken(): Promise<string> {
  const now = Date.now()
  if (accessTokenCache && accessTokenCache.expiresAt > now + 60 * 1000) {
    return accessTokenCache.token
  }

  const { appId, appSecret } = getWechatMiniProgramConfig()
  const url = new URL('https://api.weixin.qq.com/cgi-bin/token')
  url.searchParams.set('grant_type', 'client_credential')
  url.searchParams.set('appid', appId)
  url.searchParams.set('secret', appSecret)

  const response = await fetch(url)
  const data = await response.json() as {
    access_token?: string
    expires_in?: number
    errcode?: number
    errmsg?: string
  }

  if (!response.ok || !data.access_token) {
    throw new Error(data.errmsg || '获取微信 access_token 失败')
  }

  accessTokenCache = {
    token: data.access_token,
    expiresAt: now + Math.max(60, Number(data.expires_in || 7200) - 300) * 1000
  }

  return data.access_token
}

export async function getWechatCodeSession(code: string): Promise<WechatCodeSession> {
  const trimmedCode = String(code || '').trim()
  if (!trimmedCode) {
    throw new Error('缺少微信登录 code')
  }

  const { appId, appSecret } = getWechatMiniProgramConfig()
  const url = new URL('https://api.weixin.qq.com/sns/jscode2session')
  url.searchParams.set('appid', appId)
  url.searchParams.set('secret', appSecret)
  url.searchParams.set('js_code', trimmedCode)
  url.searchParams.set('grant_type', 'authorization_code')

  const response = await fetch(url)
  const data = await response.json() as {
    openid?: string
    unionid?: string
    session_key?: string
    errcode?: number
    errmsg?: string
  }

  if (!response.ok || !data.openid) {
    throw new Error(data.errmsg || '获取微信 openid 失败')
  }

  return {
    openid: data.openid,
    unionid: data.unionid,
    sessionKey: data.session_key
  }
}

export async function getWechatPhoneNumber(code: string): Promise<WechatPhoneNumber> {
  const trimmedCode = String(code || '').trim()
  if (!trimmedCode) {
    throw new Error('缺少微信手机号授权 code')
  }

  const accessToken = await getWechatAccessToken()
  const url = new URL('https://api.weixin.qq.com/wxa/business/getuserphonenumber')
  url.searchParams.set('access_token', accessToken)

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: trimmedCode })
  })
  const data = await response.json() as {
    errcode?: number
    errmsg?: string
    phone_info?: {
      phoneNumber?: string
      purePhoneNumber?: string
      countryCode?: string
    }
  }

  if (!response.ok || data.errcode || !data.phone_info?.purePhoneNumber) {
    throw new Error(data.errmsg || '获取微信手机号失败')
  }

  return {
    phoneNumber: String(data.phone_info.phoneNumber || data.phone_info.purePhoneNumber),
    purePhoneNumber: String(data.phone_info.purePhoneNumber),
    countryCode: data.phone_info.countryCode
  }
}

export function decryptWechatPhoneNumber(sessionKey: string, encryptedData: string, iv: string): WechatPhoneNumber {
  const { appId } = getWechatMiniProgramConfig()
  const decipher = crypto.createDecipheriv(
    'aes-128-cbc',
    Buffer.from(sessionKey, 'base64'),
    Buffer.from(iv, 'base64')
  )
  decipher.setAutoPadding(true)

  const decoded = Buffer.concat([
    decipher.update(Buffer.from(encryptedData, 'base64')),
    decipher.final()
  ]).toString('utf8')
  const data = JSON.parse(decoded) as {
    phoneNumber?: string
    purePhoneNumber?: string
    countryCode?: string
    watermark?: { appid?: string }
  }

  if (data.watermark?.appid && data.watermark.appid !== appId) {
    throw new Error('微信手机号数据校验失败')
  }
  if (!data.purePhoneNumber) {
    throw new Error('微信手机号数据无效')
  }

  return {
    phoneNumber: String(data.phoneNumber || data.purePhoneNumber),
    purePhoneNumber: String(data.purePhoneNumber),
    countryCode: data.countryCode
  }
}
