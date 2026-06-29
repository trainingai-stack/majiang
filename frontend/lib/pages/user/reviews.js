"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = UserReviewsPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const reviews_module_scss_1 = require("./reviews.module.scss");
function UserReviewsPage() {
    const [reviews, setReviews] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [stats, setStats] = (0, react_1.useState)({ avgRating: 0, total: 0 });
    (0, taro_1.useDidShow)(() => {
        fetchReviews();
    });
    const fetchReviews = async () => {
        try {
            setLoading(true);
            const res = await request_1.default.get('/api/users/reviews');
            setReviews(res.reviews || []);
            if (res.reviews && res.reviews.length > 0) {
                const avg = res.reviews.reduce((sum, r) => sum + r.rating, 0) / res.reviews.length;
                setStats({ avgRating: avg, total: res.reviews.length });
            }
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['reviews-page'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default['page-header'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['page-title'], children: "\u6211\u7684\u8BC4\u4EF7" }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['stats-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['stat-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['stat-value'], children: stats.avgRating.toFixed(1) }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['stat-label'], children: "\u5E73\u5747\u8BC4\u5206" })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default['stat-divider'] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['stat-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['stat-value'], children: stats.total }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['stat-label'], children: "\u8BC4\u4EF7\u6570" })] })] }), loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : reviews.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['empty-icon'], children: "\uD83D\uDCDD" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['empty-text'], children: "\u6682\u65E0\u8BC4\u4EF7" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default['review-list'], children: reviews.map(review => {
                    var _a, _b, _c;
                    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['review-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['review-header'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['reviewer-info'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default['reviewer-avatar'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_b = (_a = review.user) === null || _a === void 0 ? void 0 : _a.nickname) === null || _b === void 0 ? void 0 : _b.charAt(0)) || '?' }) }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['reviewer-name'], children: ((_c = review.user) === null || _c === void 0 ? void 0 : _c.nickname) || '匿名用户' })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default.rating, children: [1, 2, 3, 4, 5].map(i => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: `${reviews_module_scss_1.default.star} ${i <= review.rating ? reviews_module_scss_1.default.active : ''}`, children: "\u2605" }, i))) })] }), review.tags && ((0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default['review-tags'], children: review.tags.split(',').map((tag, idx) => ((0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default.tag, children: tag }, idx))) })), review.comment && ((0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['review-content'], children: review.comment })), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['review-time'], children: (0, format_1.formatRelativeTime)(review.createdAt) })] }, review.id));
                }) }))] }));
}
//# sourceMappingURL=reviews.js.map