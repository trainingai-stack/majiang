import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  RealNameVerificationClient,
  validateRealNameInput,
  verifyRealNameIdentity
} from './realNameVerification'

class FakeRealNameVerificationClient implements RealNameVerificationClient {
  request: any
  code = '200'
  message = 'success'
  bizCode = '1'

  async id2MetaVerify(request: any) {
    this.request = request
    return {
      body: {
        code: this.code,
        message: this.message,
        requestId: 'request-123',
        resultObject: {
          bizCode: this.bizCode
        }
      }
    }
  }
}

test('validates Chinese real name and ID card format', () => {
  assert.equal(validateRealNameInput('张三', '110101199003071234'), null)
  assert.equal(validateRealNameInput('A', '110101199003071234'), '请输入真实姓名')
  assert.equal(validateRealNameInput('张三', '123'), '请输入有效的身份证号')
})

test('verifies real name identity with Aliyun ID two-factor API', async () => {
  const client = new FakeRealNameVerificationClient()
  const result = await verifyRealNameIdentity({
    realName: '张三',
    idCard: '11010119900307123x'
  }, client)

  assert.equal(client.request.userName, '张三')
  assert.equal(client.request.identifyNum, '11010119900307123X')
  assert.equal(client.request.paramType, 'normal')
  assert.equal(result.realName, '张三')
  assert.equal(result.idCard, '11010119900307123X')
  assert.equal(result.bizCode, '1')
  assert.equal(result.requestId, 'request-123')
})

test('rejects when Aliyun returns inconsistent identity', async () => {
  const client = new FakeRealNameVerificationClient()
  client.bizCode = '2'

  await assert.rejects(
    () => verifyRealNameIdentity({
      realName: '张三',
      idCard: '11010119900307123X'
    }, client),
    /姓名和身份证号不一致/
  )
})

test('rejects when Aliyun response is not successful', async () => {
  const client = new FakeRealNameVerificationClient()
  client.code = '400'
  client.message = 'service unavailable'

  await assert.rejects(
    () => verifyRealNameIdentity({
      realName: '张三',
      idCard: '11010119900307123X'
    }, client),
    /service unavailable/
  )
})
