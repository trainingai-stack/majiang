import CloudAuthClient, { Id2MetaVerifyRequest } from '@alicloud/cloudauth20190307'
import { Config as OpenApiConfig } from '@alicloud/openapi-core/dist/utils'

const ID_CARD_PATTERN = /^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/
const REAL_NAME_PATTERN = /^[\u4e00-\u9fa5·]{2,20}$/

export interface RealNameVerificationClient {
  id2MetaVerify(request: Id2MetaVerifyRequest): Promise<{
    body?: {
      code?: string
      message?: string
      requestId?: string
      resultObject?: {
        bizCode?: string
      }
    }
  }>
}

export interface VerifyRealNameIdentityInput {
  realName: string
  idCard: string
}

export function normalizeRealName(realName: string) {
  return String(realName || '').trim()
}

export function normalizeIdCard(idCard: string) {
  return String(idCard || '').trim().toUpperCase()
}

export function validateRealNameInput(realName: string, idCard: string) {
  if (!REAL_NAME_PATTERN.test(normalizeRealName(realName))) {
    return '请输入真实姓名'
  }

  if (!ID_CARD_PATTERN.test(normalizeIdCard(idCard))) {
    return '请输入有效的身份证号'
  }

  return null
}

export function createRealNameVerificationClient() {
  const accessKeyId = process.env.ALIYUN_CLOUDAUTH_ACCESS_KEY_ID
  const accessKeySecret = process.env.ALIYUN_CLOUDAUTH_ACCESS_KEY_SECRET
  const regionId = process.env.ALIYUN_CLOUDAUTH_REGION_ID || 'cn-shanghai'

  if (!accessKeyId || !accessKeySecret) {
    throw new Error('阿里云身份二要素核验服务未配置')
  }

  return new CloudAuthClient(new OpenApiConfig({
    accessKeyId,
    accessKeySecret,
    regionId,
    endpoint: process.env.ALIYUN_CLOUDAUTH_ENDPOINT
  })) as RealNameVerificationClient
}

function getBizCodeMessage(bizCode?: string) {
  if (bizCode === '2') {
    return '姓名和身份证号不一致'
  }

  if (bizCode === '3') {
    return '未查询到该身份信息'
  }

  return '实名认证未通过'
}

export async function verifyRealNameIdentity(
  input: VerifyRealNameIdentityInput,
  client: RealNameVerificationClient = createRealNameVerificationClient()
) {
  const realName = normalizeRealName(input.realName)
  const idCard = normalizeIdCard(input.idCard)
  const inputError = validateRealNameInput(realName, idCard)

  if (inputError) {
    throw new Error(inputError)
  }

  const response = await client.id2MetaVerify(new Id2MetaVerifyRequest({
    identifyNum: idCard,
    paramType: 'normal',
    userName: realName
  }))

  const body = response.body
  const bizCode = body?.resultObject?.bizCode

  if (body?.code !== '200') {
    throw new Error(body?.message || '身份二要素核验失败')
  }

  if (bizCode !== '1') {
    throw new Error(getBizCodeMessage(bizCode))
  }

  return {
    realName,
    idCard,
    bizCode,
    requestId: body.requestId
  }
}
