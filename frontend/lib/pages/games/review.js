"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = GameReviewPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const review_module_scss_1 = require("./review.module.scss");
function GameReviewPage() {
    var _a;
    const router = (0, taro_1.useRouter)();
    const [game, setGame] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [merchantReview, setMerchantReview] = (0, react_1.useState)({
        environment: 5,
        service: 5,
        catering: 5,
        comment: ''
    });
    const [playerReviews, setPlayerReviews] = (0, react_1.useState)({});
    const [submitting, setSubmitting] = (0, react_1.useState)(false);
    (0, taro_1.useDidShow)(() => {
        if (router.params.id) {
            fetchGame(router.params.id);
        }
    });
    const fetchGame = async (id) => {
        try {
            setLoading(true);
            const res = await request_1.default.get(`/api/games/${id}`);
            setGame(res);
            if (res.participants) {
                const userInfo = taro_1.default.getStorageSync('userInfo');
                const initialReviews = {};
                res.participants
                    .filter(p => p.userId !== (userInfo === null || userInfo === void 0 ? void 0 : userInfo.id))
                    .forEach(p => {
                    initialReviews[p.userId] = {
                        honesty: 5,
                        personality: 5,
                        skill: 5,
                        comment: ''
                    };
                });
                setPlayerReviews(initialReviews);
            }
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '加载失败', icon: 'none' });
        }
        finally {
            setLoading(false);
        }
    };
    const handleMerchantRatingChange = (field, value) => {
        setMerchantReview(prev => (Object.assign(Object.assign({}, prev), { [field]: value })));
    };
    const handlePlayerRatingChange = (userId, field, value) => {
        setPlayerReviews(prev => (Object.assign(Object.assign({}, prev), { [userId]: Object.assign(Object.assign({}, prev[userId]), { [field]: value }) })));
    };
    const handleSubmit = async () => {
        if (!game)
            return;
        setSubmitting(true);
        try {
            const reviewData = {};
            if (game.merchantId && merchantReview) {
                reviewData.merchantReview = {
                    environment: merchantReview.environment,
                    service: merchantReview.service,
                    catering: merchantReview.catering,
                    comment: merchantReview.comment || ''
                };
            }
            if (Object.keys(playerReviews).length > 0) {
                reviewData.playerReviews = Object.entries(playerReviews).map(([userId, data]) => ({
                    userId,
                    honesty: data.honesty,
                    personality: data.personality,
                    skill: data.skill,
                    comment: data.comment || ''
                }));
            }
            await request_1.default.post(`/api/games/${game.id}/review`, reviewData);
            taro_1.default.showToast({ title: '评价成功', icon: 'success' });
            setTimeout(() => {
                taro_1.default.navigateBack({ delta: 2 });
            }, 1500);
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '评价失败', icon: 'none' });
        }
        finally {
            setSubmitting(false);
        }
    };
    const renderStars = (rating, onChange) => {
        return ((0, jsx_runtime_1.jsx)(components_1.View, { className: review_module_scss_1.default.stars, children: [1, 2, 3, 4, 5].map(star => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: `${review_module_scss_1.default.star} ${star <= rating ? review_module_scss_1.default.active : ''}`, onClick: () => onChange === null || onChange === void 0 ? void 0 : onChange(star), children: "\u2605" }, star))) }));
    };
    const renderRatingItem = (label, rating, onChange) => {
        return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: review_module_scss_1.default['rating-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: review_module_scss_1.default['rating-label'], children: label }), renderStars(rating, onChange)] }));
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: review_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    if (!game) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: review_module_scss_1.default['empty-state'], children: "\u5BF9\u5C40\u4E0D\u5B58\u5728" });
    }
    const userInfo = taro_1.default.getStorageSync('userInfo');
    const otherParticipants = ((_a = game.participants) === null || _a === void 0 ? void 0 : _a.filter(p => p.userId !== (userInfo === null || userInfo === void 0 ? void 0 : userInfo.id))) || [];
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: review_module_scss_1.default['review-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: review_module_scss_1.default['page-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: review_module_scss_1.default['page-title'], children: "\u8BC4\u4EF7" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: review_module_scss_1.default['game-title'], children: game.title })] }), game.merchantId && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: review_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: review_module_scss_1.default['section-title'], children: "\uD83C\uDFEA \u5546\u5BB6\u8BC4\u4EF7" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: review_module_scss_1.default['review-card'], children: [renderRatingItem('环境', merchantReview.environment, (v) => handleMerchantRatingChange('environment', v)), renderRatingItem('服务', merchantReview.service, (v) => handleMerchantRatingChange('service', v)), renderRatingItem('餐饮配套', merchantReview.catering, (v) => handleMerchantRatingChange('catering', v)), (0, jsx_runtime_1.jsx)(components_1.Input, { className: review_module_scss_1.default['comment-input'], placeholder: '\u8BC4\u4EF7\u5546\u5BB6\u7684\u6574\u4F53\u4F53\u9A8C\uFF08\u53EF\u9009\uFF09', maxlength: 200, value: merchantReview.comment, onInput: (e) => handleMerchantRatingChange('comment', e.detail.value) })] })] })), otherParticipants.length > 0 && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: review_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: review_module_scss_1.default['section-title'], children: "\uD83D\uDC65 \u9EBB\u53CB\u8BC4\u4EF7" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: review_module_scss_1.default['review-list'], children: otherParticipants.map(p => {
                            var _a, _b, _c, _d, _e, _f, _g;
                            return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${review_module_scss_1.default['review-card']} ${review_module_scss_1.default['player-review']}`, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: review_module_scss_1.default['player-header'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: review_module_scss_1.default['player-avatar'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_b = (_a = p.user) === null || _a === void 0 ? void 0 : _a.nickname) === null || _b === void 0 ? void 0 : _b.charAt(0)) || '?' }) }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: review_module_scss_1.default['player-name'], children: ((_c = p.user) === null || _c === void 0 ? void 0 : _c.nickname) || '未知用户' })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: review_module_scss_1.default['rating-list'], children: [renderRatingItem('诚信', ((_d = playerReviews[p.userId]) === null || _d === void 0 ? void 0 : _d.honesty) || 5, (v) => handlePlayerRatingChange(p.userId, 'honesty', v)), renderRatingItem('性格', ((_e = playerReviews[p.userId]) === null || _e === void 0 ? void 0 : _e.personality) || 5, (v) => handlePlayerRatingChange(p.userId, 'personality', v)), renderRatingItem('麻将技术', ((_f = playerReviews[p.userId]) === null || _f === void 0 ? void 0 : _f.skill) || 5, (v) => handlePlayerRatingChange(p.userId, 'skill', v))] }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: review_module_scss_1.default['comment-input'], placeholder: '\u8BC4\u4EF7\u8FD9\u4F4D\u9EBB\u53CB\u7684\u8868\u73B0\uFF08\u53EF\u9009\uFF09', maxlength: 200, value: ((_g = playerReviews[p.userId]) === null || _g === void 0 ? void 0 : _g.comment) || '', onInput: (e) => handlePlayerRatingChange(p.userId, 'comment', e.detail.value) })] }, p.id));
                        }) })] })), (0, jsx_runtime_1.jsx)(components_1.View, { className: review_module_scss_1.default['tips-section'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: review_module_scss_1.default['tips-text'], children: "\u60A8\u7684\u8BC4\u4EF7\u5C06\u5E2E\u52A9\u5176\u4ED6\u7528\u6237\u505A\u51FA\u66F4\u597D\u7684\u9009\u62E9\uFF0C\u8BF7\u5BA2\u89C2\u516C\u6B63\u5730\u8BC4\u4EF7\u3002" }) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: review_module_scss_1.default['action-section'], children: (0, jsx_runtime_1.jsx)(components_1.Button, { className: review_module_scss_1.default['submit-btn'], onClick: handleSubmit, loading: submitting, disabled: submitting, children: "\u63D0\u4EA4\u8BC4\u4EF7" }) })] }));
}
//# sourceMappingURL=review.js.map