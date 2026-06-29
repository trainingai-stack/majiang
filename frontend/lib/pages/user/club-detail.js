"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ClubDetailPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const clubs_module_scss_1 = require("./clubs.module.scss");
function ClubDetailPage() {
    const router = (0, taro_1.useRouter)();
    const clubId = router.params.id || '';
    const [club, setClub] = (0, react_1.useState)(null);
    const [announcement, setAnnouncement] = (0, react_1.useState)('');
    const [gameTitle, setGameTitle] = (0, react_1.useState)('');
    (0, taro_1.useDidShow)(() => {
        if (clubId)
            fetchClub();
    });
    const fetchClub = async () => {
        const res = await request_1.default.get(`/api/clubs/${clubId}`);
        setClub(res);
        setAnnouncement(res.announcement || '');
        setGameTitle(`${res.name} 固定局`);
    };
    const joinClub = async () => {
        await request_1.default.post(`/api/clubs/${clubId}/join`);
        await fetchClub();
    };
    const publishAnnouncement = async () => {
        if (!announcement.trim())
            return;
        await request_1.default.post(`/api/clubs/${clubId}/announcements`, {
            title: '群公告',
            content: announcement,
        });
        await fetchClub();
        taro_1.default.showToast({ title: '公告已发布', icon: 'success' });
    };
    const createClubGame = async () => {
        const game = await request_1.default.post(`/api/clubs/${clubId}/games`, {
            title: gameTitle || `${club === null || club === void 0 ? void 0 : club.name} 固定局`,
            scheduledTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        });
        taro_1.default.navigateTo({ url: `/pages/games/detail?id=${game.id}` });
    };
    if (!club) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: clubs_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    const canManage = club.myRole === 'OWNER' || club.myRole === 'ADMIN';
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.page, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.title, children: club.name }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: clubs_module_scss_1.default.subtitle, children: [club.city || '同城', " \u00B7 ", club.memberCount, "/", club.memberLimit, " \u4EBA \u00B7 ", club.isJoined ? '已加入' : '未加入'] })] }), !club.isJoined && ((0, jsx_runtime_1.jsx)(components_1.View, { className: clubs_module_scss_1.default.panel, children: (0, jsx_runtime_1.jsx)(components_1.Button, { className: clubs_module_scss_1.default.primaryBtn, onClick: joinClub, children: "\u52A0\u5165\u4FF1\u4E50\u90E8" }) })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.panel, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.panelTitle, children: "\u516C\u544A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.clubDesc, children: club.announcement || '暂无公告' }), canManage && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(components_1.Input, { className: clubs_module_scss_1.default.input, value: announcement, placeholder: '\u53D1\u5E03\u7FA4\u516C\u544A', onInput: event => setAnnouncement(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: clubs_module_scss_1.default.primaryBtn, onClick: publishAnnouncement, children: "\u53D1\u5E03\u516C\u544A" })] }))] }), club.isJoined && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.panel, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.panelTitle, children: "\u56FA\u5B9A\u73A9\u6CD5\u5FEB\u901F\u7EA6\u5C40" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: clubs_module_scss_1.default.input, value: gameTitle, placeholder: '\u7EC4\u5C40\u6807\u9898', onInput: event => setGameTitle(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: clubs_module_scss_1.default.primaryBtn, onClick: createClubGame, children: "\u53D1\u8D77\u7FA4\u5185\u7EC4\u5C40" })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.panel, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.panelTitle, children: "\u6210\u5458" }), (club.members || []).map(member => {
                        var _a, _b;
                        return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.memberRow, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: clubs_module_scss_1.default.avatar, children: ((_a = member.displayName) === null || _a === void 0 ? void 0 : _a.charAt(0)) || '?' }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.memberInfo, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.memberName, children: member.displayName || ((_b = member.user) === null || _b === void 0 ? void 0 : _b.nickname) || '麻友' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.clubMeta, children: member.role })] })] }, member.id));
                    })] })] }));
}
//# sourceMappingURL=club-detail.js.map