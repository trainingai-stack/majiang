import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { test } from 'node:test'
import {
  buildMiniProgramPayParams,
  buildWechatPayAuthorization,
  decryptWechatPayResource,
  moneyToCents,
  parseWechatPayNotificationResource,
  WechatPayConfig
} from './wechatPay'

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' }
})

const config: WechatPayConfig = {
  appId: 'wx-test-appid',
  mchId: '1900000001',
  merchantSerialNo: 'serial-123',
  privateKey,
  apiV3Key: '12345678901234567890123456789012',
  notifyUrl: 'https://example.com/api/payments/wechat/notify'
}

test('converts yuan amounts to cents', () => {
  assert.equal(moneyToCents(1), 100)
  assert.equal(moneyToCents(19.9), 1990)
  assert.throws(() => moneyToCents(0), /支付金额无效/)
})

test('builds verifiable WeChat Pay API v3 authorization signature', () => {
  const result = buildWechatPayAuthorization(
    'POST',
    '/v3/pay/transactions/jsapi',
    '{"amount":{"total":100}}',
    config,
    '1710000000',
    'nonce-test'
  )

  assert.match(result.header, /WECHATPAY2-SHA256-RSA2048/)
  assert.match(result.header, /mchid="1900000001"/)
  assert.match(result.header, /serial_no="serial-123"/)

  const verifier = crypto.createVerify('RSA-SHA256')
  verifier.update(result.signatureMessage, 'utf8')
  verifier.end()
  assert.equal(verifier.verify(publicKey, result.signature, 'base64'), true)
})

test('builds verifiable mini program payment params', () => {
  const params = buildMiniProgramPayParams('prepay-123', config, '1710000000', 'nonce-test')
  const message = `${config.appId}\n${params.timeStamp}\n${params.nonceStr}\n${params.package}\n`
  const verifier = crypto.createVerify('RSA-SHA256')

  verifier.update(message, 'utf8')
  verifier.end()
  assert.equal(params.package, 'prepay_id=prepay-123')
  assert.equal(params.signType, 'RSA')
  assert.equal(verifier.verify(publicKey, params.paySign, 'base64'), true)
})

test('decrypts WeChat Pay AES-GCM notification resource', () => {
  const plaintext = JSON.stringify({
    out_trade_no: 'PAY202606260001',
    transaction_id: '4200000000000000',
    trade_state: 'SUCCESS',
    amount: { total: 100 }
  })
  const nonce = 'nonce-123456'
  const associatedData = 'transaction'
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(config.apiV3Key), Buffer.from(nonce))

  cipher.setAAD(Buffer.from(associatedData))
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const ciphertext = Buffer.concat([encrypted, cipher.getAuthTag()]).toString('base64')

  const transaction = decryptWechatPayResource({
    associated_data: associatedData,
    ciphertext,
    nonce
  }, config.apiV3Key)

  assert.equal(transaction.out_trade_no, 'PAY202606260001')
  assert.equal(transaction.trade_state, 'SUCCESS')
  assert.equal(transaction.amount?.total, 100)
})

test('parses encrypted notification resource without signature verification', () => {
  const plaintext = JSON.stringify({
    out_trade_no: 'PAY202606260002',
    transaction_id: '4200000000000001',
    trade_state: 'SUCCESS',
    amount: { total: 10 }
  })
  const nonce = 'nonce-654321'
  const associatedData = 'transaction'
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(config.apiV3Key), Buffer.from(nonce))

  cipher.setAAD(Buffer.from(associatedData))
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const ciphertext = Buffer.concat([encrypted, cipher.getAuthTag()]).toString('base64')
  const rawBody = JSON.stringify({
    event_type: 'TRANSACTION.SUCCESS',
    resource: {
      associated_data: associatedData,
      ciphertext,
      nonce
    }
  })

  const parsed = parseWechatPayNotificationResource(rawBody, config)

  assert.equal(parsed.eventType, 'TRANSACTION.SUCCESS')
  assert.equal(parsed.transaction.out_trade_no, 'PAY202606260002')
  assert.equal(parsed.transaction.amount?.total, 10)
})
