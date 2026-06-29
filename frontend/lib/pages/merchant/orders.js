"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MerchantOrders;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const orders_module_scss_1 = require("./orders.module.scss");
function MerchantOrders() {
    const [orders, setOrders] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [activeTab, setActiveTab] = (0, react_1.useState)('all');
    const tabs = [
        { key: 'all', label: '全部' },
        { key: 'PENDING_CHECKIN', label: '待核销' },
        { key: 'ONGOING', label: '使用中' },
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
            const res = await request_1.default.get('/api/orders/merchant/my', params);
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
    const handleCheckin = async (order) => {
        try {
            await request_1.default.post(`/api/orders/${order.id}/checkin`);
            taro_1.default.showToast({ title: '核销成功', icon: 'success' });
            fetchOrders();
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleComplete = async (order) => {
        try {
            await request_1.default.post(`/api/orders/${order.id}/complete`);
            taro_1.default.showToast({ title: '已完成', icon: 'success' });
            fetchOrders();
        }
        catch (error) {
            console.error(error);
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: orders_module_scss_1.default['merchant-orders-page'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: orders_module_scss_1.default['tabs'], children: tabs.map(tab => ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${orders_module_scss_1.default['tab-item']} ${activeTab === tab.key ? orders_module_scss_1.default.active : ''}`, onClick: () => handleTabChange(tab.key), children: tab.label }, tab.key))) }), loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: orders_module_scss_1.default['loading'], children: "\u52A0\u8F7D\u4E2D..." })) : orders.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: orders_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: orders_module_scss_1.default['empty-icon'], children: "\uD83D\uDCCB" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: orders_module_scss_1.default['empty-text'], children: "\u6682\u65E0\u8BA2\u5355" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: orders_module_scss_1.default['order-list'], children: orders.map(order => {
                    var _a, _b, _c, _d, _e;
                    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: orders_module_scss_1.default['order-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: orders_module_scss_1.default['order-header'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: orders_module_scss_1.default['user-info'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: orders_module_scss_1.default.avatar, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_b = (_a = order.user) === null || _a === void 0 ? void 0 : _a.nickname) === null || _b === void 0 ? void 0 : _b.charAt(0)) || '?' }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: orders_module_scss_1.default.info, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: orders_module_scss_1.default.nickname, children: ((_c = order.user) === null || _c === void 0 ? void 0 : _c.nickname) || '未知用户' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: orders_module_scss_1.default.phone, children: (_d = order.user) === null || _d === void 0 ? void 0 : _d.phone })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${orders_module_scss_1.default['order-status']} ${orders_module_scss_1.default[`status-${order.status.toLowerCase()}`]}`, children: (0, format_1.getOrderStatusText)(order.status) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: orders_module_scss_1.default['order-info'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: orders_module_scss_1.default['info-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: orders_module_scss_1.default['info-label'], children: "\u623F\u95F4\uFF1A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: orders_module_scss_1.default['info-value'], children: (_e = order.room) === null || _e === void 0 ? void 0 : _e.name })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: orders_module_scss_1.default['info-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: orders_module_scss_1.default['info-label'], children: "\u65F6\u95F4\uFF1A" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: orders_module_scss_1.default['info-value'], children: [(0, format_1.formatTime)(order.scheduledDate), " ", order.startTime, "-", order.endTime] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: orders_module_scss_1.default['info-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: orders_module_scss_1.default['info-label'], children: "\u91D1\u989D\uFF1A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${orders_module_scss_1.default['info-value']} ${orders_module_scss_1.default.price}`, children: (0, format_1.formatPrice)(order.finalPrice) })] })] }), order.status === 'PENDING_CHECKIN' && ((0, jsx_runtime_1.jsx)(components_1.View, { className: orders_module_scss_1.default['order-actions'], children: (0, jsx_runtime_1.jsx)(components_1.View, { className: `${orders_module_scss_1.default['action-btn']} ${orders_module_scss_1.default['btn-primary']}`, onClick: () => handleCheckin(order), children: "\u6838\u9500\u5165\u573A" }) })), order.status === 'ONGOING' && ((0, jsx_runtime_1.jsx)(components_1.View, { className: orders_module_scss_1.default['order-actions'], children: (0, jsx_runtime_1.jsx)(components_1.View, { className: `${orders_module_scss_1.default['action-btn']} ${orders_module_scss_1.default['btn-primary']}`, onClick: () => handleComplete(order), children: "\u7ED3\u675F\u4F7F\u7528" }) }))] }, order.id));
                }) }))] }));
}
//# sourceMappingURL=orders.js.map