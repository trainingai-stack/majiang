import Taro from '@tarojs/taro'
import api from './request'

export interface WechatMiniProgramPayParams {
  timeStamp: string
  nonceStr: string
  package: string
  signType: 'RSA'
  paySign: string
}

export interface CreatePaymentResponse {
  paymentId: string
  paymentNo: string
  amount: number
  payParams: WechatMiniProgramPayParams
}

export async function payOrder(orderId: string) {
  const loginResult = await Taro.login()
  if (!loginResult.code) {
    throw new Error('无法获取微信登录凭证')
  }

  const payment = await api.post<CreatePaymentResponse>('/api/payments/create', {
    orderId,
    method: 'wechat',
    wechatCode: loginResult.code
  })

  await Taro.requestPayment(payment.payParams)
  await api.post('/api/payments/wechat/confirm', {
    paymentId: payment.paymentId
  })

  return payment
}
