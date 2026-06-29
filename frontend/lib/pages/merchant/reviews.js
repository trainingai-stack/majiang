"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MerchantReviewsPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const reviews_module_scss_1 = require("./reviews.module.scss");
function MerchantReviewsPage() {
    const [reviews, setReviews] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [replyText, setReplyText] = (0, react_1.useState)({});
    const [replyingId, setReplyingId] = (0, react_1.useState)(null);
    const [submitting, setSubmitting] = (0, react_1.useState)(false);
    (0, taro_1.useDidShow)(() => {
        fetchReviews();
    });
    const fetchReviews = async () => {
        try {
            setLoading(true);
            // const res = await api.get('/api/merchants/reviews')
            // 模拟数据
            const mockReviews = [
                {
                    id: 1,
                    orderId: 1001,
                    userId: 1,
                    userName: '麻将爱好者',
                    userAvatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=cute%20asian%20girl%20avatar%20cartoon%20style&image_size=square_hd',
                    rating: 5,
                    content: '环境很好，房间干净整洁，麻将机也很新。老板娘服务态度很好，下次还会再来！',
                    reply: '',
                    images: [],
                    roomName: '豪华大包间',
                    createdAt: '2024-01-15 14:30',
                    status: 'pending'
                },
                {
                    id: 2,
                    orderId: 1002,
                    userId: 2,
                    userName: '雀神小白',
                    userAvatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=young%20man%20avatar%20cartoon%20style%20smiling&image_size=square_hd',
                    rating: 4,
                    content: '整体体验不错，就是停车位有点紧张。房间设施都很好，推荐！',
                    reply: '感谢您的评价，我们门口有合作的停车场，下次来可以提前联系我们预留车位哦~',
                    images: [],
                    roomName: '舒适中包间',
                    createdAt: '2024-01-14 20:00',
                    status: 'replied'
                },
                {
                    id: 3,
                    orderId: 1003,
                    userId: 3,
                    userName: '周末娱乐',
                    userAvatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=happy%20family%20avatar%20cartoon%20style&image_size=square_hd',
                    rating: 5,
                    content: '周末和朋友一起来的，环境很棒，价格也实惠，茶水供应及时，非常满意！',
                    reply: '',
                    images: [],
                    roomName: '经济小包间',
                    createdAt: '2024-01-13 16:45',
                    status: 'pending'
                }
            ];
            setReviews(mockReviews);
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
        return ((0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default.stars, children: [1, 2, 3, 4, 5].map(star => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: `${reviews_module_scss_1.default.star} ${star <= rating ? reviews_module_scss_1.default.filled : ''}`, children: "\u2605" }, star))) }));
    };
    const handleReply = async (reviewId) => {
        const content = replyText[reviewId];
        if (!content || !content.trim()) {
            taro_1.default.showToast({ title: '请输入回复内容', icon: 'none' });
            return;
        }
        setSubmitting(true);
        try {
            // await api.post(`/api/merchants/reviews/${reviewId}/reply`, { content })
            setReviews(prev => prev.map(review => review.id === reviewId
                ? Object.assign(Object.assign({}, review), { reply: content, status: 'replied' }) : review));
            setReplyText(prev => (Object.assign(Object.assign({}, prev), { [reviewId]: '' })));
            setReplyingId(null);
            taro_1.default.showToast({ title: '回复成功', icon: 'success' });
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '回复失败，请重试', icon: 'none' });
        }
        finally {
            setSubmitting(false);
        }
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['reviews-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['page-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['page-title'], children: "\u8BC4\u4EF7\u7BA1\u7406" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: reviews_module_scss_1.default['page-subtitle'], children: ["\u5171 ", reviews.length, " \u6761\u8BC4\u4EF7"] })] }), reviews.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['empty-icon'], children: "\uD83D\uDCDD" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['empty-text'], children: "\u6682\u65E0\u8BC4\u4EF7" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default['reviews-list'], children: reviews.map(review => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['review-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['review-header'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['user-info'], children: [(0, jsx_runtime_1.jsx)(components_1.Image, { className: reviews_module_scss_1.default['user-avatar'], src: review.userAvatar, mode: 'aspectFill' }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['user-detail'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['user-name'], children: review.userName }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['review-meta'], children: [renderStars(review.rating), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['review-date'], children: review.createdAt })] })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${reviews_module_scss_1.default['status-badge']} ${reviews_module_scss_1.default[review.status]}`, children: review.status === 'pending' ? '待回复' : '已回复' })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['room-info'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['room-label'], children: "\u8BA2\u5355\u623F\u95F4\uFF1A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['room-name'], children: review.roomName })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default['review-content'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['content-text'], children: review.content }) }), review.reply && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['reply-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['reply-label'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['reply-icon'], children: "\uD83D\uDCAC" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['reply-title'], children: "\u5546\u5BB6\u56DE\u590D" })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['reply-content'], children: review.reply })] })), !review.reply && ((0, jsx_runtime_1.jsx)(components_1.View, { className: reviews_module_scss_1.default['reply-input-section'], children: replyingId === review.id ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['reply-input-wrapper'], children: [(0, jsx_runtime_1.jsx)(components_1.Input, { className: reviews_module_scss_1.default['reply-input'], placeholder: '\u8BF7\u8F93\u5165\u56DE\u590D\u5185\u5BB9...', maxlength: 200, value: replyText[review.id] || '', onInput: (e) => setReplyText(prev => (Object.assign(Object.assign({}, prev), { [review.id]: e.detail.value }))) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: reviews_module_scss_1.default['reply-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['cancel-btn'], onClick: () => {
                                                    setReplyingId(null);
                                                    setReplyText(prev => (Object.assign(Object.assign({}, prev), { [review.id]: '' })));
                                                }, children: "\u53D6\u6D88" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${reviews_module_scss_1.default['submit-btn']} ${submitting ? reviews_module_scss_1.default.disabled : ''}`, onClick: () => !submitting && handleReply(review.id), children: submitting ? '发送中...' : '发送' })] })] })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: reviews_module_scss_1.default['reply-trigger'], onClick: () => setReplyingId(review.id), children: "\u70B9\u51FB\u56DE\u590D\u7528\u6237" })) }))] }, review.id))) }))] }));
}
//# sourceMappingURL=reviews.js.map