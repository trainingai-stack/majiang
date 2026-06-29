"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = OrderDetail;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const wechatPay_1 = require("../../utils/wechatPay");
const format_1 = require("../../utils/format");
const detail_module_scss_1 = require("./detail.module.scss");
function OrderDetail() {
    var _a, _b;
    const router = (0, taro_1.useRouter)();
    const [order, setOrder] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    (0, taro_1.useDidShow)(() => {
        if (router.params.id) {
            fetchOrder(router.params.id);
        }
    });
    const fetchOrder = async (id) => {
        try {
            setLoading(true);
            const res = await request_1.default.get(`/api/orders/${id}`);
            setOrder(res);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const handlePay = async () => {
        if (!order)
            return;
        try {
            await (0, wechatPay_1.payOrder)(order.id);
            taro_1.default.showToast({ title: '支付成功', icon: 'success' });
            fetchOrder(order.id);
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleCancel = async () => {
        if (!order)
            return;
        const { confirm } = await taro_1.default.showModal({
            title: '确认取消',
            content: '确定要取消此订单吗？'
        });
        if (confirm) {
            try {
                await request_1.default.post(`/api/orders/${order.id}/cancel`);
                taro_1.default.showToast({ title: '已取消', icon: 'success' });
                fetchOrder(order.id);
            }
            catch (error) {
                console.error(error);
            }
        }
    };
    const handleReview = () => {
        taro_1.default.navigateTo({ url: `/pages/orders/review?id=${order === null || order === void 0 ? void 0 : order.id}` });
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    if (!order) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['empty-state'], children: "\u8BA2\u5355\u4E0D\u5B58\u5728" });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['order-detail-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['status-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: `${detail_module_scss_1.default['status-icon']} ${detail_module_scss_1.default[`status-${order.status.toLowerCase()}`]}`, children: [order.status === 'PENDING_PAYMENT' && '💰', order.status === 'PENDING_CHECKIN' && '🎫', order.status === 'ONGOING' && '🎮', order.status === 'COMPLETED' && '✓', order.status === 'CANCELLED' && '✕'] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['status-text'], children: (0, format_1.getOrderStatusText)(order.status) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['section-title'], children: "\u8BA2\u5355\u4FE1\u606F" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-list'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u8BA2\u5355\u7F16\u53F7" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-value'], children: order.orderNo })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u5546\u5BB6" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-value'], children: (_a = order.merchant) === null || _a === void 0 ? void 0 : _a.name })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u623F\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-value'], children: (_b = order.room) === null || _b === void 0 ? void 0 : _b.name })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u9884\u7EA6\u65E5\u671F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-value'], children: (0, format_1.formatTime)(order.scheduledDate) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u9884\u7EA6\u65F6\u6BB5" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default['info-value'], children: [order.startTime, " - ", order.endTime] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u65F6\u957F" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default['info-value'], children: [order.duration, "\u5C0F\u65F6"] })] })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['section-title'], children: "\u8D39\u7528\u660E\u7EC6" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-list'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u539F\u4EF7" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-value'], children: (0, format_1.formatPrice)(order.originalPrice) })] }), order.discountAmount > 0 && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u4F18\u60E0" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: `${detail_module_scss_1.default['info-value']} ${detail_module_scss_1.default.discount}`, children: ["-", (0, format_1.formatPrice)(order.discountAmount)] })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: `${detail_module_scss_1.default['info-item']} ${detail_module_scss_1.default.total}`, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u5B9E\u4ED8" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${detail_module_scss_1.default['info-value']} ${detail_module_scss_1.default.price}`, children: (0, format_1.formatPrice)(order.finalPrice) })] })] })] }), order.checkinCode && order.status === 'PENDING_CHECKIN' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['checkin-section'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['checkin-label'], children: "\u6838\u9500\u7801" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['checkin-code'], children: order.checkinCode }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['checkin-tip'], children: "\u5230\u5E97\u540E\u51FA\u793A\u6B64\u6838\u9500\u7801" })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['action-bar'], children: [order.status === 'PENDING_PAYMENT' && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(components_1.Button, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-secondary']}`, onClick: handleCancel, children: "\u53D6\u6D88\u8BA2\u5355" }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: handlePay, children: "\u7ACB\u5373\u652F\u4ED8" })] })), order.status === 'COMPLETED' && ((0, jsx_runtime_1.jsx)(components_1.Button, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: handleReview, children: "\u53BB\u8BC4\u4EF7" }))] })] }));
}
//# sourceMappingURL=detail.js.map