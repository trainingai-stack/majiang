"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = GameFinishPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const finish_module_scss_1 = require("./finish.module.scss");
function GameFinishPage() {
    var _a;
    const router = (0, taro_1.useRouter)();
    const [game, setGame] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [submitting, setSubmitting] = (0, react_1.useState)(false);
    const [scores, setScores] = (0, react_1.useState)({});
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
            const nextScores = {};
            (res.participants || []).forEach(participant => {
                nextScores[participant.id] = String(participant.score || 0);
            });
            setScores(nextScores);
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '加载失败', icon: 'none' });
        }
        finally {
            setLoading(false);
        }
    };
    const handleFinish = async () => {
        if (!game)
            return;
        const { confirm } = await taro_1.default.showModal({
            title: '确认结束',
            content: '确定要结束这个对局吗？结束后将对商家和参与者进行评价。'
        });
        if (!confirm)
            return;
        setSubmitting(true);
        try {
            await request_1.default.post(`/api/games/${game.id}/finish`, {
                scores: (game.participants || []).map(participant => ({
                    participantId: participant.id,
                    userId: participant.userId,
                    score: Number(scores[participant.id] || 0),
                    baseScore: Number(scores[participant.id] || 0),
                    bonusScore: 0,
                    penaltyScore: 0,
                    detail: { source: 'finish-page' },
                })),
                replayEvents: [{
                        eventType: 'SCORE_CONFIRMED',
                        title: '确认结算分数',
                        detail: '创建者在结束对局页录入每位玩家分数',
                    }],
            });
            taro_1.default.showToast({ title: '对局已结束', icon: 'success' });
            setTimeout(() => {
                taro_1.default.redirectTo({ url: `/pages/games/review?id=${game.id}` });
            }, 1500);
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '操作失败', icon: 'none' });
        }
        finally {
            setSubmitting(false);
        }
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: finish_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    if (!game) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: finish_module_scss_1.default['empty-state'], children: "\u5BF9\u5C40\u4E0D\u5B58\u5728" });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default['finish-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default['page-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: finish_module_scss_1.default['page-title'], children: "\u7ED3\u675F\u5BF9\u5C40" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: finish_module_scss_1.default['game-title'], children: game.title })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: finish_module_scss_1.default['section-title'], children: "\u5BF9\u5C40\u4FE1\u606F" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default['info-list'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: finish_module_scss_1.default['info-label'], children: "\u5BF9\u5C40\u72B6\u6001" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${finish_module_scss_1.default['info-value']} ${finish_module_scss_1.default['status-ongoing']}`, children: "\u8FDB\u884C\u4E2D" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: finish_module_scss_1.default['info-label'], children: "\u53C2\u4E0E\u4EBA\u6570" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: finish_module_scss_1.default['info-value'], children: [game.currentPlayers, "\u4EBA"] })] }), game.location && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: finish_module_scss_1.default['info-label'], children: "\u5BF9\u5C40\u5730\u70B9" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: finish_module_scss_1.default['info-value'], children: game.location })] }))] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: finish_module_scss_1.default['section-title'], children: "\u53C2\u4E0E\u8005" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: finish_module_scss_1.default['participant-list'], children: (_a = game.participants) === null || _a === void 0 ? void 0 : _a.map(p => {
                            var _a, _b, _c;
                            return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default['participant-item'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: finish_module_scss_1.default['participant-avatar'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_b = (_a = p.user) === null || _a === void 0 ? void 0 : _a.nickname) === null || _b === void 0 ? void 0 : _b.charAt(0)) || '?' }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default['participant-info'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: finish_module_scss_1.default['participant-name'], children: ((_c = p.user) === null || _c === void 0 ? void 0 : _c.nickname) || '未知用户' }), p.isCreator && (0, jsx_runtime_1.jsx)(components_1.View, { className: finish_module_scss_1.default.badge, children: "\u521B\u5EFA\u8005" })] }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: finish_module_scss_1.default['score-input'], type: 'number', value: scores[p.id] || '0', onInput: event => setScores(prev => (Object.assign(Object.assign({}, prev), { [p.id]: event.detail.value }))) })] }, p.id));
                        }) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: finish_module_scss_1.default['tips-section'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: finish_module_scss_1.default['tips-icon'], children: "\uD83D\uDCA1" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: finish_module_scss_1.default['tips-text'], children: "\u7ED3\u675F\u540E\u60A8\u5C06\u5BF9\u5546\u5BB6\u548C\u5176\u4ED6\u53C2\u4E0E\u8005\u8FDB\u884C\u8BC4\u4EF7\uFF0C\u8BF7\u786E\u8BA4\u6240\u6709\u53C2\u4E0E\u8005\u90FD\u5DF2\u5230\u573A\u3002" })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: finish_module_scss_1.default['action-section'], children: (0, jsx_runtime_1.jsx)(components_1.Button, { className: finish_module_scss_1.default['finish-btn'], onClick: handleFinish, loading: submitting, disabled: submitting, children: "\u786E\u8BA4\u7ED3\u675F\u5BF9\u5C40" }) })] }));
}
//# sourceMappingURL=finish.js.map