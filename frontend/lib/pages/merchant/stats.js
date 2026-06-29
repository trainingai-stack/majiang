"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MerchantStats;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const stats_module_scss_1 = require("./stats.module.scss");
function MerchantStats() {
    const [stats, setStats] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    (0, taro_1.useDidShow)(() => {
        fetchStats();
    });
    const fetchStats = async () => {
        try {
            setLoading(true);
            const res = await request_1.default.get('/api/merchants/my/stats');
            setStats(res);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: stats_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: stats_module_scss_1.default['stats-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: stats_module_scss_1.default.overview, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: stats_module_scss_1.default['overview-title'], children: "\u6536\u5165\u6982\u89C8" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: stats_module_scss_1.default['overview-value'], children: (0, format_1.formatPrice)((stats === null || stats === void 0 ? void 0 : stats.totalRevenue) || 0) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: stats_module_scss_1.default['stats-grid'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: stats_module_scss_1.default['stat-card'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: stats_module_scss_1.default['stat-value'], children: (stats === null || stats === void 0 ? void 0 : stats.totalOrders) || 0 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: stats_module_scss_1.default['stat-label'], children: "\u603B\u8BA2\u5355\u6570" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: stats_module_scss_1.default['stat-card'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: stats_module_scss_1.default['stat-value'], children: (stats === null || stats === void 0 ? void 0 : stats.completedOrders) || 0 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: stats_module_scss_1.default['stat-label'], children: "\u5DF2\u5B8C\u6210" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: stats_module_scss_1.default['stat-card'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: stats_module_scss_1.default['stat-value'], children: (stats === null || stats === void 0 ? void 0 : stats.cancelledOrders) || 0 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: stats_module_scss_1.default['stat-label'], children: "\u5DF2\u53D6\u6D88" })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: stats_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: stats_module_scss_1.default['section-title'], children: "\u623F\u95F4\u5229\u7528\u7387" }), (stats === null || stats === void 0 ? void 0 : stats.roomUtilization) && stats.roomUtilization.length > 0 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: stats_module_scss_1.default['room-list'], children: stats.roomUtilization.map((room) => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: stats_module_scss_1.default['room-item'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: stats_module_scss_1.default['room-info'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: stats_module_scss_1.default['room-name'], children: room.roomName }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: stats_module_scss_1.default['room-rate'], children: [room.utilization, "%"] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: stats_module_scss_1.default['progress-bar'], children: (0, jsx_runtime_1.jsx)(components_1.View, { className: stats_module_scss_1.default['progress-fill'], style: { width: `${room.utilization}%` } }) })] }, room.roomId))) })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: stats_module_scss_1.default['empty-tip'], children: "\u6682\u65E0\u6570\u636E" }))] })] }));
}
//# sourceMappingURL=stats.js.map