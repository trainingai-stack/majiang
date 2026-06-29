"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MerchantPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const index_module_scss_1 = require("./index.module.scss");
function MerchantPage() {
    var _a;
    const [merchant, setMerchant] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [stats, setStats] = (0, react_1.useState)(null);
    const [error, setError] = (0, react_1.useState)(false);
    (0, taro_1.useDidShow)(() => {
        fetchMerchant();
    });
    const fetchMerchant = async () => {
        setLoading(true);
        setError(false);
        const token = taro_1.default.getStorageSync('token');
        if (!token) {
            setMerchant(null);
            setLoading(false);
            return;
        }
        request_1.default.get('/api/merchants/my', undefined, { showError: false })
            .then(res => {
            setMerchant(res || null);
            if (res && res.status === 'APPROVED') {
                request_1.default.get('/api/merchants/my/stats', undefined, { showError: false })
                    .then(statsRes => {
                    setStats(statsRes || {});
                })
                    .catch(statsError => {
                    console.error('Failed to fetch stats:', statsError);
                    setStats({});
                });
            }
        })
            .catch(error => {
            console.error('Failed to fetch merchant:', error);
            setMerchant(null);
        })
            .finally(() => {
            setLoading(false);
        });
    };
    const goToRooms = () => {
        taro_1.default.navigateTo({ url: '/pages/merchant/rooms' });
    };
    const goToOrders = () => {
        taro_1.default.navigateTo({ url: '/pages/merchant/orders' });
    };
    const goToStats = () => {
        taro_1.default.navigateTo({ url: '/pages/merchant/stats' });
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    if (!merchant) {
        return ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['merchant-page'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['not-merchant'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.icon, children: "\uD83C\uDFEA" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.title, children: "\u6210\u4E3A\u5546\u5BB6" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.desc, children: "\u5165\u9A7B\u9EBB\u53CB\u5708\uFF0C\u627F\u63A5\u66F4\u591A\u5BA2\u6237" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['apply-btn'], onClick: () => taro_1.default.navigateTo({ url: '/pages/merchant/apply' }), children: "\u7ACB\u5373\u5165\u9A7B" })] }) }));
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['merchant-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['merchant-info'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['merchant-name'], children: (merchant === null || merchant === void 0 ? void 0 : merchant.name) || '商家' }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default.status} ${index_module_scss_1.default[`status-${((merchant === null || merchant === void 0 ? void 0 : merchant.status) || 'PENDING').toLowerCase()}`]}`, children: (0, format_1.getMerchantStatusText)((merchant === null || merchant === void 0 ? void 0 : merchant.status) || 'PENDING') })] }), (merchant === null || merchant === void 0 ? void 0 : merchant.status) === 'APPROVED' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['stats-row'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['stat-item'], children: [(0, jsx_runtime_1.jsxs)(components_1.Text, { className: index_module_scss_1.default['stat-value'], children: ["\u00A5", ((stats === null || stats === void 0 ? void 0 : stats.totalRevenue) || 0).toFixed(2)] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-label'], children: "\u603B\u6536\u5165" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['stat-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-value'], children: (stats === null || stats === void 0 ? void 0 : stats.totalOrders) || 0 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-label'], children: "\u8BA2\u5355\u6570" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['stat-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-value'], children: ((_a = merchant === null || merchant === void 0 ? void 0 : merchant.rooms) === null || _a === void 0 ? void 0 : _a.length) || 0 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-label'], children: "\u623F\u95F4\u6570" })] })] }))] }), (merchant === null || merchant === void 0 ? void 0 : merchant.status) === 'PENDING' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['notice-card'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['notice-icon'], children: "\u23F3" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['notice-text'], children: "\u60A8\u7684\u5165\u9A7B\u7533\u8BF7\u6B63\u5728\u5BA1\u6838\u4E2D\uFF0C\u8BF7\u8010\u5FC3\u7B49\u5F85" })] })), (merchant === null || merchant === void 0 ? void 0 : merchant.status) === 'REJECTED' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${index_module_scss_1.default['notice-card']} ${index_module_scss_1.default.error}`, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['notice-icon'], children: "\u2715" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['notice-text'], children: "\u60A8\u7684\u5165\u9A7B\u7533\u8BF7\u672A\u901A\u8FC7\uFF0C\u8BF7\u4FEE\u6539\u540E\u91CD\u65B0\u63D0\u4EA4" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['retry-btn'], onClick: () => taro_1.default.navigateTo({ url: '/pages/merchant/apply' }), children: "\u91CD\u65B0\u7533\u8BF7" })] })), (merchant === null || merchant === void 0 ? void 0 : merchant.status) === 'APPROVED' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToRooms, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-icon'], children: "\uD83C\uDFE0" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u623F\u95F4\u7BA1\u7406" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-arrow'], children: ">" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToOrders, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-icon'], children: "\uD83D\uDCCB" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u8BA2\u5355\u7BA1\u7406" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-arrow'], children: ">" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToStats, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-icon'], children: "\uD83D\uDCCA" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u7ECF\u8425\u6570\u636E" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-arrow'], children: ">" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: () => taro_1.default.navigateTo({ url: '/pages/merchant/shop-edit' }), children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-icon'], children: "\uD83C\uDFEA" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u5E97\u94FA\u4FE1\u606F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-arrow'], children: ">" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: () => taro_1.default.navigateTo({ url: '/pages/merchant/reviews' }), children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-icon'], children: "\u2B50" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u8BC4\u4EF7\u7BA1\u7406" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-arrow'], children: ">" })] })] }))] }));
}
//# sourceMappingURL=index.js.map