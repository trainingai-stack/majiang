import crypto from 'crypto'

const WECHAT_PAY_API_BASE = 'https://api.mch.weixin.qq.com'
const WECHAT_PAY_AUTH_SCHEMA = 'WECHATPAY2-SHA256-RSA2048'
const CERT_CACHE_TTL_MS = 60 * 60 * 1000

export interface WechatPayConfig {
  appId: string
  mchId: string
  merchantSerialNo: string
  privateKey: string
  apiV3Key: string
  notifyUrl: string
  refundNotifyUrl?: string
  platformPublicKeyId?: string
  platformPublicKey?: string
}

export interface MiniProgramPayParams {
  timeStamp: string
  nonceStr: string
  package: string
  signType: 'RSA'
  paySign: string
}

export interface CreateWechatJsapiOrderInput {
  description: string
  outTradeNo: string
  amountCents: number
  payerOpenid: string
  attach?: string
}

export interface CreateWechatRefundInput {
  outTradeNo: string
  outRefundNo: string
  reason?: string
  totalCents: number
  refundCents: number
}

export interface WechatTransaction {
  appid?: string
  mchid?: string
  out_trade_no?: string
  transaction_id?: string
  trade_state?: string
  trade_state_desc?: string
  success_time?: string
  amount?: {
    total?: number
    payer_total?: number
    currency?: string
    payer_currency?: string
  }
  payer?: {
    openid?: string
  }
}

interface WechatPayCertificateCacheEntry {
  serialNo: string
  certificate: string
  expiresAt: number
}

const certificateCache = new Map<string, WechatPayCertificateCacheEntry>()

export function getWechatPayConfig(): WechatPayConfig {
  const appId = process.env.WECHAT_PAY_APPID || process.env.WECHAT_MINIPROGRAM_APPID
  const mchId = process.env.WECHAT_PAY_MCH_ID
  const merchantSerialNo = process.env.WECHAT_PAY_MERCHANT_SERIAL_NO
  const privateKey = readPrivateKey()
  const apiV3Key = process.env.WECHAT_PAY_API_V3_KEY
  const notifyUrl = process.env.WECHAT_PAY_NOTIFY_URL
  const refundNotifyUrl = process.env.WECHAT_PAY_REFUND_NOTIFY_URL
  const platformPublicKeyId = process.env.WECHAT_PAY_PLATFORM_PUBLIC_KEY_ID
  const platformPublicKey = readPlatformPublicKey()

  if (!appId || !mchId || !merchantSerialNo || !privateKey || !apiV3Key || !notifyUrl) {
    throw new Error('微信支付配置未完整设置')
  }

  if (Buffer.byteLength(apiV3Key) !== 32) {
    throw new Error('WECHAT_PAY_API_V3_KEY 必须是 32 字节')
  }

  return {
    appId,
    mchId,
    merchantSerialNo,
    privateKey,
    apiV3Key,
    notifyUrl,
    refundNotifyUrl,
    platformPublicKeyId,
    platformPublicKey
  }
}

function readPrivateKey() {
  const direct = process.env.WECHAT_PAY_PRIVATE_KEY?.replace(/\\n/g, '\n')
  if (direct) {
    return direct
  }

  const base64 = process.env.WECHAT_PAY_PRIVATE_KEY_BASE64
  if (base64) {
    return Buffer.from(base64, 'base64').toString('utf8')
  }

  return ''
}

function readPlatformPublicKey() {
  const direct = process.env.WECHAT_PAY_PLATFORM_PUBLIC_KEY?.replace(/\\n/g, '\n')
  if (direct) {
    return direct
  }

  const base64 = process.env.WECHAT_PAY_PLATFORM_PUBLIC_KEY_BASE64
  if (base64) {
    return Buffer.from(base64, 'base64').toString('utf8')
  }

  return undefined
}

export function moneyToCents(amount: number) {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('支付金额无效')
  }

  return Math.round(amount * 100)
}

export function generateNonce(size = 16) {
  return crypto.randomBytes(size).toString('hex')
}

export function signWithMerchantPrivateKey(message: string, privateKey: string) {
  return crypto
    .createSign('RSA-SHA256')
    .update(message, 'utf8')
    .end()
    .sign(privateKey, 'base64')
}

export function buildWechatPayAuthorization(
  method: string,
  urlPathWithQuery: string,
  body: string,
  config: WechatPayConfig,
  timestamp = Math.floor(Date.now() / 1000).toString(),
  nonce = generateNonce()
) {
  const signatureMessage = `${method.toUpperCase()}\n${urlPathWithQuery}\n${timestamp}\n${nonce}\n${body}\n`
  const signature = signWithMerchantPrivateKey(signatureMessage, config.privateKey)

  return {
    header: `${WECHAT_PAY_AUTH_SCHEMA} mchid="${config.mchId}",nonce_str="${nonce}",signature="${signature}",timestamp="${timestamp}",serial_no="${config.merchantSerialNo}"`,
    nonce,
    timestamp,
    signature,
    signatureMessage
  }
}

export function buildMiniProgramPayParams(
  prepayId: string,
  config: WechatPayConfig,
  timestamp = Math.floor(Date.now() / 1000).toString(),
  nonce = generateNonce()
): MiniProgramPayParams {
  const packageValue = `prepay_id=${prepayId}`
  const signatureMessage = `${config.appId}\n${timestamp}\n${nonce}\n${packageValue}\n`

  return {
    timeStamp: timestamp,
    nonceStr: nonce,
    package: packageValue,
    signType: 'RSA',
    paySign: signWithMerchantPrivateKey(signatureMessage, config.privateKey)
  }
}

async function requestWechatPay<T>(
  method: string,
  pathWithQuery: string,
  body: unknown,
  config: WechatPayConfig = getWechatPayConfig()
): Promise<T> {
  const bodyText = body ? JSON.stringify(body) : ''
  const authorization = buildWechatPayAuthorization(method, pathWithQuery, bodyText, config)
  const response = await fetch(`${WECHAT_PAY_API_BASE}${pathWithQuery}`, {
    method,
    headers: {
      Authorization: authorization.header,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'majiang-weapp'
    },
    body: bodyText || undefined
  })

  const text = await response.text()
  const data = text ? JSON.parse(text) : {}

  if (!response.ok) {
    throw new Error(data.message || data.code || '微信支付请求失败')
  }

  return data as T
}

export async function createWechatJsapiOrder(
  input: CreateWechatJsapiOrderInput,
  config: WechatPayConfig = getWechatPayConfig()
) {
  const response = await requestWechatPay<{ prepay_id?: string }>('POST', '/v3/pay/transactions/jsapi', {
    appid: config.appId,
    mchid: config.mchId,
    description: input.description.slice(0, 127),
    out_trade_no: input.outTradeNo,
    notify_url: config.notifyUrl,
    attach: input.attach,
    amount: {
      total: input.amountCents,
      currency: 'CNY'
    },
    payer: {
      openid: input.payerOpenid
    }
  }, config)

  if (!response.prepay_id) {
    throw new Error('微信支付未返回 prepay_id')
  }

  return {
    prepayId: response.prepay_id,
    payParams: buildMiniProgramPayParams(response.prepay_id, config)
  }
}

export async function queryWechatTransactionByOutTradeNo(
  outTradeNo: string,
  config: WechatPayConfig = getWechatPayConfig()
) {
  const path = `/v3/pay/transactions/out-trade-no/${encodeURIComponent(outTradeNo)}?mchid=${encodeURIComponent(config.mchId)}`
  return requestWechatPay<WechatTransaction>('GET', path, null, config)
}

export async function createWechatRefund(
  input: CreateWechatRefundInput,
  config: WechatPayConfig = getWechatPayConfig()
) {
  if (!input.outTradeNo || !input.outRefundNo) {
    throw new Error('微信退款单号参数不完整')
  }
  if (input.refundCents <= 0 || input.totalCents <= 0 || input.refundCents > input.totalCents) {
    throw new Error('微信退款金额无效')
  }

  return requestWechatPay<{ refund_id?: string; out_refund_no?: string; status?: string }>(
    'POST',
    '/v3/refund/domestic/refunds',
    {
      out_trade_no: input.outTradeNo,
      out_refund_no: input.outRefundNo,
      reason: input.reason?.slice(0, 80),
      notify_url: config.refundNotifyUrl,
      amount: {
        refund: input.refundCents,
        total: input.totalCents,
        currency: 'CNY'
      }
    },
    config
  )
}

export function decryptWechatPayResource(
  resource: {
    associated_data?: string
    ciphertext?: string
    nonce?: string
  },
  apiV3Key: string
) {
  const plaintext = decryptWechatPayAesGcm(resource, apiV3Key)

  return JSON.parse(plaintext) as WechatTransaction
}

function decryptWechatPayAesGcm(
  resource: {
    associated_data?: string
    ciphertext?: string
    nonce?: string
  },
  apiV3Key: string
) {
  if (!resource.ciphertext || !resource.nonce) {
    throw new Error('微信支付通知资源格式不正确')
  }

  const ciphertext = Buffer.from(resource.ciphertext, 'base64')
  const authTag = ciphertext.subarray(ciphertext.length - 16)
  const encrypted = ciphertext.subarray(0, ciphertext.length - 16)
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(apiV3Key), Buffer.from(resource.nonce))

  if (resource.associated_data) {
    decipher.setAAD(Buffer.from(resource.associated_data))
  }

  decipher.setAuthTag(authTag)
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8')
}

export function verifyWechatPaySignature(
  timestamp: string,
  nonce: string,
  body: string,
  signature: string,
  certificate: string
) {
  const verifier = crypto.createVerify('RSA-SHA256')
  verifier.update(`${timestamp}\n${nonce}\n${body}\n`, 'utf8')
  verifier.end()

  return verifier.verify(certificate, signature, 'base64')
}

async function getPlatformCertificate(serialNo: string, config: WechatPayConfig) {
  const cached = certificateCache.get(serialNo)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.certificate
  }

  const response = await requestWechatPay<{
    data?: Array<{
      serial_no?: string
      encrypt_certificate?: {
        associated_data?: string
        ciphertext?: string
        nonce?: string
      }
    }>
  }>('GET', '/v3/certificates', null, config)

  for (const item of response.data || []) {
    if (!item.serial_no || !item.encrypt_certificate) {
      continue
    }

    const certificate = decryptCertificate(item.encrypt_certificate, config.apiV3Key)
    certificateCache.set(item.serial_no, {
      serialNo: item.serial_no,
      certificate,
      expiresAt: Date.now() + CERT_CACHE_TTL_MS
    })
  }

  const certificate = certificateCache.get(serialNo)?.certificate
  if (!certificate) {
    throw new Error('未找到微信支付平台证书')
  }

  return certificate
}

function decryptCertificate(
  resource: {
    associated_data?: string
    ciphertext?: string
    nonce?: string
  },
  apiV3Key: string
) {
  return decryptWechatPayAesGcm(resource, apiV3Key)
}

export async function parseWechatPayNotification(
  headers: Record<string, string | string[] | undefined>,
  rawBody: Buffer | string,
  config: WechatPayConfig = getWechatPayConfig()
) {
  const bodyText = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody
  const timestamp = getHeader(headers, 'wechatpay-timestamp')
  const nonce = getHeader(headers, 'wechatpay-nonce')
  const signature = getHeader(headers, 'wechatpay-signature')
  const serialNo = getHeader(headers, 'wechatpay-serial')

  if (!timestamp || !nonce || !signature || !serialNo) {
    throw new Error('微信支付通知缺少签名头')
  }

  const verifierKey = await getWechatPayNotificationVerifierKey(serialNo, config)
  if (!verifyWechatPaySignature(timestamp, nonce, bodyText, signature, verifierKey)) {
    throw new Error('微信支付通知签名验证失败')
  }

  const payload = JSON.parse(bodyText) as {
    event_type?: string
    resource?: {
      associated_data?: string
      ciphertext?: string
      nonce?: string
    }
  }

  if (!payload.resource) {
    throw new Error('微信支付通知资源为空')
  }

  return {
    eventType: payload.event_type,
    transaction: decryptWechatPayResource(payload.resource, config.apiV3Key)
  }
}

export function parseWechatPayNotificationResource(
  rawBody: Buffer | string,
  config: WechatPayConfig = getWechatPayConfig()
) {
  const bodyText = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody
  const payload = JSON.parse(bodyText) as {
    event_type?: string
    resource?: {
      associated_data?: string
      ciphertext?: string
      nonce?: string
    }
  }

  if (!payload.resource) {
    throw new Error('寰俊鏀粯閫氱煡璧勬簮涓虹┖')
  }

  return {
    eventType: payload.event_type,
    transaction: decryptWechatPayResource(payload.resource, config.apiV3Key)
  }
}

function getHeader(headers: Record<string, string | string[] | undefined>, key: string) {
  const value = headers[key] || headers[key.toLowerCase()]
  return Array.isArray(value) ? value[0] : value
}

async function getWechatPayNotificationVerifierKey(serialNo: string, config: WechatPayConfig) {
  if (serialNo.startsWith('PUB_KEY_ID_')) {
    if (!config.platformPublicKey || config.platformPublicKeyId !== serialNo) {
      throw new Error('寰俊鏀粯鍏挜鏈厤缃垨涓嶅尮閰?')
    }

    return config.platformPublicKey
  }

  return getPlatformCertificate(serialNo, config)
}
