import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { validationResult } from 'express-validator'
import { merchantApplyValidators } from './merchant'

async function validateMerchantApply(body: Record<string, unknown>) {
  const req = { body } as any
  for (const validator of merchantApplyValidators) {
    await validator.run(req)
  }
  return validationResult(req)
}

describe('merchantApplyValidators', () => {
  it('requires a business license image URL', async () => {
    const result = await validateMerchantApply({
      name: '春风棋牌室',
      address: '杭州市西湖区文三路 100 号',
      phone: '13800138000'
    })

    assert.equal(result.isEmpty(), false)
    assert.equal(result.array()[0].msg, '请上传营业执照')
  })

  it('accepts an application with a business license image URL', async () => {
    const result = await validateMerchantApply({
      name: '春风棋牌室',
      address: '杭州市西湖区文三路 100 号',
      phone: '13800138000',
      licenseUrl: '/uploads/merchant-license/license.png'
    })

    assert.equal(result.isEmpty(), true)
  })
})
