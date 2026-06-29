export interface WechatMiniProgramPayParams {
    timeStamp: string;
    nonceStr: string;
    package: string;
    signType: 'RSA';
    paySign: string;
}
export interface CreatePaymentResponse {
    paymentId: string;
    paymentNo: string;
    amount: number;
    payParams: WechatMiniProgramPayParams;
}
export declare function payOrder(orderId: string): Promise<CreatePaymentResponse>;
//# sourceMappingURL=wechatPay.d.ts.map