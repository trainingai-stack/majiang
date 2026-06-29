"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = OrdersPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const wechatPay_1 = require("../../utils/wechatPay");
const format_1 = require("../../utils/format");
const index_module_scss_1 = require("./index.module.scss");
function OrdersPage() {
    const [orders, setOrders] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [activeTab, setActiveTab] = (0, react_1.useState)('all');
    const tabs = [
        { key: 'all', label: '全部' },
        { key: 'PENDING_PAYMENT', label: '待支付' },
        { key: 'PENDING_CHECKIN', label: '待核销' },
        { key: 'COMPLETED', label: '已完成' }
    ];
    (0, taro_1.useDidShow)(() => {
        fetchOrders();
    });
    const fetchOrders = async (tabKey = activeTab) => {
        try {
            setLoading(true);
            const params = { page: 1, limit: 20 };
            if (tabKey !== 'all') {
                params.status = tabKey;
            }
            const res = await request_1.default.get('/api/orders/my', params);
            setOrders(res.orders || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const handleTabChange = (key) => {
        setActiveTab(key);
        fetchOrders(key);
    };
    const goToDetail = (id) => {
        taro_1.default.navigateTo({ url: `/pages/orders/detail?id=${id}` });
    };
    const handlePay = async (order) => {
        try {
            await (0, wechatPay_1.payOrder)(order.id);
            taro_1.default.showToast({ title: '支付成功', icon: 'success' });
            fetchOrders();
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleCancel = async (order) => {
        const { confirm } = await taro_1.default.showModal({
            title: '确认取消',
            content: '确定要取消此订单吗？'
        });
        if (confirm) {
            try {
                await request_1.default.post(`/api/orders/${order.id}/cancel`);
                taro_1.default.showToast({ title: '已取消', icon: 'success' });
                fetchOrders();
            }
            catch (error) {
                console.error(error);
            }
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['orders-page'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.tabs, children: tabs.map(tab => ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['tab-item']} ${activeTab === tab.key ? index_module_scss_1.default.active : ''}`, onClick: () => handleTabChange(tab.key), children: tab.label }, tab.key))) }), loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : orders.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['empty-icon'], children: "\uD83D\uDCCB" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['empty-text'], children: "\u6682\u65E0\u8BA2\u5355" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['order-list'], children: orders.map(order => {
                    var _a, _b;
                    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['order-card'], onClick: () => goToDetail(order.id), children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['order-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['merchant-name'], children: (_a = order.merchant) === null || _a === void 0 ? void 0 : _a.name }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['order-status']} ${index_module_scss_1.default[`status-${order.status.toLowerCase()}`]}`, children: (0, format_1.getOrderStatusText)(order.status) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['order-info'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['info-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['info-label'], children: "\u623F\u95F4\uFF1A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['info-value'], children: (_b = order.room) === null || _b === void 0 ? void 0 : _b.name })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['info-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['info-label'], children: "\u65F6\u95F4\uFF1A" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: index_module_scss_1.default['info-value'], children: [(0, format_1.formatTime)(order.scheduledDate), " ", order.startTime, "-", order.endTime] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['info-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['info-label'], children: "\u91D1\u989D\uFF1A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${index_module_scss_1.default['info-value']} ${index_module_scss_1.default.price}`, children: (0, format_1.formatPrice)(order.finalPrice) })] })] }), order.status === 'PENDING_PAYMENT' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['order-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['action-btn']} ${index_module_scss_1.default['btn-cancel']}`, onClick: (e) => { e.stopPropagation(); handleCancel(order); }, children: "\u53D6\u6D88\u8BA2\u5355" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['action-btn']} ${index_module_scss_1.default['btn-pay']}`, onClick: (e) => { e.stopPropagation(); handlePay(order); }, children: "\u7ACB\u5373\u652F\u4ED8" })] })), order.status === 'PENDING_CHECKIN' && order.checkinCode && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['checkin-code'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['code-label'], children: "\u6838\u9500\u7801\uFF1A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['code-value'], children: order.checkinCode })] }))] }, order.id));
                }) }))] }));
}
//# sourceMappingURL=index.js.map