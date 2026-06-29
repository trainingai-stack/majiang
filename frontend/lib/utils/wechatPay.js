"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.payOrder = payOrder;
const taro_1 = require("@tarojs/taro");
const request_1 = require("./request");
async function payOrder(orderId) {
    const loginResult = await taro_1.default.login();
    if (!loginResult.code) {
        throw new Error('无法获取微信登录凭证');
    }
    const payment = await request_1.default.post('/api/payments/create', {
        orderId,
        method: 'wechat',
        wechatCode: loginResult.code
    });
    await taro_1.default.requestPayment(payment.payParams);
    await request_1.default.post('/api/payments/wechat/confirm', {
        paymentId: payment.paymentId
    });
    return payment;
}
//# sourceMappingURL=wechatPay.js.map