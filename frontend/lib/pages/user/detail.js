"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = UserDetailPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const im_1 = require("../../utils/im");
const format_1 = require("../../utils/format");
const detail_module_scss_1 = require("./detail.module.scss");
const tagLabels = {
    friendly: '友善',
    patient: '耐心',
    honest: '诚信',
    calm: '沉稳',
    humorous: '幽默',
    polite: '礼貌',
    fair: '公正',
    reliable: '靠谱',
    fast: '节奏快',
    slow: '慢节奏',
    defensive: '稳健防守',
    aggressive: '进攻型',
    casual: '娱乐为主',
    competitive: '认真竞技',
    talkative: '爱聊天',
    quiet: '安静打牌',
    weekday_morning: '工作日上午',
    weekday_afternoon: '工作日下午',
    weekday_evening: '工作日晚上',
    weekend_daytime: '周末白天',
    weekend_evening: '周末晚上',
    late_night: '夜猫子'
};
function UserDetailPage() {
    const router = (0, taro_1.useRouter)();
    const userId = router.params.id || '';
    const currentUser = (0, react_1.useMemo)(() => taro_1.default.getStorageSync('userInfo'), []);
    const [user, setUser] = (0, react_1.useState)(null);
    const [isFriend, setIsFriend] = (0, react_1.useState)(false);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [submitting, setSubmitting] = (0, react_1.useState)(false);
    (0, taro_1.useDidShow)(() => {
        fetchDetail();
    });
    const fetchDetail = async () => {
        var _a;
        if (!userId) {
            setLoading(false);
            return;
        }
        try {
            setLoading(true);
            const [profile, contactRes] = await Promise.all([
                request_1.default.get(`/api/users/${userId}`),
                request_1.default.get('/api/friend-contacts', undefined, { showError: false }).catch(() => ({ contacts: [] }))
            ]);
            setUser(profile);
            setIsFriend(Boolean((_a = contactRes.contacts) === null || _a === void 0 ? void 0 : _a.some(contact => contact.targetId === userId)));
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const addFriend = async () => {
        if (!userId || !user || isSelf)
            return;
        try {
            setSubmitting(true);
            await request_1.default.put(`/api/friend-contacts/${userId}`, {
                remark: user.nickname || '',
                groupName: '一起组局',
                tags: ['组局认识'],
                source: 'game-profile'
            });
            setIsFriend(true);
            taro_1.default.showToast({ title: '已添加好友', icon: 'success' });
        }
        catch (error) {
            taro_1.default.showToast({ title: error.message || '添加失败', icon: 'none' });
        }
        finally {
            setSubmitting(false);
        }
    };
    const openChat = async () => {
        if (!userId || !user || !isFriend || isSelf)
            return;
        try {
            setSubmitting(true);
            const channel = await im_1.default.createDirectChannel({
                peerId: userId,
                metadata: { greeting: '我们已经是好友，开始聊天吧。' }
            });
            taro_1.default.navigateTo({
                url: `/pages/user/direct-chat?channelId=${channel.id}&peerId=${userId}&name=${encodeURIComponent(user.nickname || '麻友')}&avatar=${encodeURIComponent(user.avatar || '')}`
            });
        }
        catch (error) {
            taro_1.default.showToast({ title: error.message || '进入私信失败', icon: 'none' });
        }
        finally {
            setSubmitting(false);
        }
    };
    const isSelf = Boolean((currentUser === null || currentUser === void 0 ? void 0 : currentUser.id) && currentUser.id === userId);
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    if (!user) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default.empty, children: "\u7528\u6237\u4E0D\u5B58\u5728" });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.page, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.profile, children: [(0, jsx_runtime_1.jsx)(Avatar, { user: user }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.info, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.nameRow, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.name, children: user.nickname || '麻友' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${detail_module_scss_1.default.badge} ${user.isVerified ? detail_module_scss_1.default.verified : detail_module_scss_1.default.unverified}`, children: user.isVerified ? '已实名' : '未实名' })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.meta, children: user.region || '未填地区' }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default.meta, children: ["\u4FE1\u7528 ", user.creditScore || 100, " \u00B7 ", (0, format_1.getSkillLevelText)(user.skillLevel || ''), " \u00B7 ", (0, format_1.getGameTypeText)(user.gamePreference || '')] })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.stats, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.statItem, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.statValue, children: user.totalGames || 0 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.statLabel, children: "\u5BF9\u5C40" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.statItem, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.statValue, children: user.winCount || 0 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.statLabel, children: "\u80DC\u573A" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.statItem, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.statValue, children: user.reviewCount || 0 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.statLabel, children: "\u8BC4\u4EF7" })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.sectionTitle, children: "\u8D44\u6599" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.bio, children: user.bio || '这个麻友还没有填写简介' }), (0, jsx_runtime_1.jsx)(TagList, { values: user.personalityTags || [] }), (0, jsx_runtime_1.jsx)(TagList, { values: user.playStyleTags || [] }), (0, jsx_runtime_1.jsx)(TagList, { values: user.activeTimeTags || [] })] }), !isSelf && ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default.actionBar, children: isFriend ? ((0, jsx_runtime_1.jsx)(components_1.Button, { className: detail_module_scss_1.default.primaryBtn, loading: submitting, onClick: openChat, children: "\u53D1\u79C1\u4FE1" })) : ((0, jsx_runtime_1.jsx)(components_1.Button, { className: detail_module_scss_1.default.primaryBtn, loading: submitting, onClick: addFriend, children: "\u7533\u8BF7\u597D\u53CB" })) }))] }));
}
function Avatar({ user }) {
    var _a;
    if (user.avatar) {
        return (0, jsx_runtime_1.jsx)(components_1.Image, { className: detail_module_scss_1.default.avatar, src: getAssetUrl(user.avatar), mode: 'aspectFill' });
    }
    return ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default.avatar, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_a = user.nickname) === null || _a === void 0 ? void 0 : _a.charAt(0)) || '麻' }) }));
}
function TagList({ values }) {
    if (!values.length)
        return null;
    return ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default.tags, children: values.slice(0, 8).map(value => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.tag, children: tagLabels[value] || value }, value))) }));
}
function getAssetUrl(url) {
    if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
        return url;
    }
    return `${request_1.default.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}
//# sourceMappingURL=detail.js.map