"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MerchantReviewsPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const reviews_module_scss_1 = require("./reviews.module.scss");
function MerchantReviewsPage() {
    const router = (0, taro_1.useRouter)();
    const [reviews, setReviews] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [merchantName, setMerchantName] = (0, react_1.useState)('');
    (0, taro_1.useDidShow)(() => {
        if (router.params.id) {
            fetchReviews(router.params.id);
        }
    });
    const fetchReviews = async (merchantId) => {
        var _a;
        try {
            setLoading(true);
            const res = await request_1.default.get(`/api/merchants/${merchantId}/reviews`);
            setReviews(res.reviews || []);
            setMerchantName(((_a = res.merchant) === null || _a === void 0 ? void 0 : _a.name) || '');
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '加载失败', icon: 'none' });
        }
        finally {
            setLoading(false);
        }
    };
    const renderStars = (rating) => {
        return ((0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default.stars, children: [1, 2, 3, 4, 5].map(star => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: `${reviews_module_scss_1.default.star} ${star <= rating ? reviews_module_scss_1.default.active : ''}`, children: "\u2605" }, star))) }));
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['reviews-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsxs)(components_1.Text, { className: reviews_module_scss_1.default.title, children: [merchantName, " - \u7528\u6237\u8BC4\u4EF7"] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: reviews_module_scss_1.default.count, children: ["\u5171", reviews.length, "\u6761\u8BC4\u4EF7"] })] }), reviews.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['empty-icon'], children: "\uD83D\uDCDD" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['empty-text'], children: "\u6682\u65E0\u8BC4\u4EF7" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default['review-list'], children: reviews.map(review => {
                    var _a, _b;
                    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['review-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['review-header'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['user-info'], children: [(0, jsx_runtime_1.jsx)(components_1.Image, { className: reviews_module_scss_1.default['user-avatar'], src: ((_a = review.user) === null || _a === void 0 ? void 0 : _a.avatar) || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['user-name'], children: ((_b = review.user) === null || _b === void 0 ? void 0 : _b.nickname) || '匿名用户' })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['review-time'], children: (0, format_1.formatTime)(review.createdAt) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['rating-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['rating-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['rating-label'], children: "\u7EFC\u5408\u8BC4\u5206" }), renderStars(review.rating)] }), review.environmentRating && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['rating-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['rating-label'], children: "\u73AF\u5883" }), renderStars(review.environmentRating)] })), review.serviceRating && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['rating-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['rating-label'], children: "\u670D\u52A1" }), renderStars(review.serviceRating)] })), review.facilityRating && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['rating-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['rating-label'], children: "\u8BBE\u65BD" }), renderStars(review.facilityRating)] }))] }), review.comment && ((0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default['comment-section'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['comment-text'], children: review.comment }) })), review.reply && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['reply-section'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['reply-label'], children: "\u5546\u5BB6\u56DE\u590D\uFF1A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['reply-text'], children: review.reply })] }))] }, review.id));
                }) }))] }));
}
//# sourceMappingURL=reviews.js.map