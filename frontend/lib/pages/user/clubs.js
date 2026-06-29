"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ClubsPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const clubs_module_scss_1 = require("./clubs.module.scss");
function ClubsPage() {
    const [clubs, setClubs] = (0, react_1.useState)([]);
    const [keyword, setKeyword] = (0, react_1.useState)('');
    const [name, setName] = (0, react_1.useState)('');
    const [city, setCity] = (0, react_1.useState)('同城');
    const [description, setDescription] = (0, react_1.useState)('');
    const [loading, setLoading] = (0, react_1.useState)(false);
    (0, taro_1.useDidShow)(() => {
        fetchClubs();
    });
    const fetchClubs = async () => {
        const res = await request_1.default.get('/api/clubs', {
            keyword,
            limit: 30,
        }, { showError: false });
        setClubs(res.clubs || []);
    };
    const createClub = async () => {
        if (!name.trim()) {
            taro_1.default.showToast({ title: '请输入俱乐部名称', icon: 'none' });
            return;
        }
        try {
            setLoading(true);
            await request_1.default.post('/api/clubs', {
                name,
                city,
                description,
                gameTypes: ['SICHUAN'],
                defaultRule: { gameType: 'SICHUAN', maxPlayers: 4, duration: 3 },
                announcement: '欢迎固定搭子加入',
            });
            setName('');
            setDescription('');
            await fetchClubs();
            taro_1.default.showToast({ title: '已创建', icon: 'success' });
        }
        finally {
            setLoading(false);
        }
    };
    const joinClub = async (clubId) => {
        await request_1.default.post(`/api/clubs/${clubId}/join`);
        await fetchClubs();
        taro_1.default.showToast({ title: '已加入', icon: 'success' });
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.page, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.title, children: "\u540C\u57CE\u4FF1\u4E50\u90E8" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.subtitle, children: "\u56FA\u5B9A\u73A9\u6CD5\u3001\u56FA\u5B9A\u642D\u5B50\u3001\u56FA\u5B9A\u7EA6\u5C40\uFF0C\u628A\u4E34\u65F6\u7EC4\u5C40\u6C89\u6DC0\u6210\u957F\u671F\u5708\u5B50\u3002" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.panel, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.panelTitle, children: "\u521B\u5EFA\u4FF1\u4E50\u90E8" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: clubs_module_scss_1.default.input, placeholder: '\u4FF1\u4E50\u90E8\u540D\u79F0', value: name, onInput: event => setName(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: clubs_module_scss_1.default.input, placeholder: '\u57CE\u5E02/\u533A\u57DF', value: city, onInput: event => setCity(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: clubs_module_scss_1.default.input, placeholder: '\u7B80\u4ECB', value: description, onInput: event => setDescription(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: clubs_module_scss_1.default.primaryBtn, loading: loading, onClick: createClub, children: "\u521B\u5EFA" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.panel, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.search, children: [(0, jsx_runtime_1.jsx)(components_1.Input, { className: clubs_module_scss_1.default.searchInput, placeholder: '\u641C\u7D22\u4FF1\u4E50\u90E8', value: keyword, onInput: event => setKeyword(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: clubs_module_scss_1.default.searchBtn, onClick: fetchClubs, children: "\u641C\u7D22" })] }), clubs.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: clubs_module_scss_1.default.empty, children: "\u6682\u65E0\u4FF1\u4E50\u90E8" })) : clubs.map(club => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.clubCard, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: clubs_module_scss_1.default.clubMain, onClick: () => taro_1.default.navigateTo({ url: `/pages/user/club-detail?id=${club.id}` }), children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.clubName, children: club.name }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: clubs_module_scss_1.default.clubMeta, children: [club.city || '同城', " \u00B7 ", club.memberCount, "/", club.memberLimit, " \u4EBA"] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: clubs_module_scss_1.default.clubDesc, children: club.description || club.announcement || '固定圈子约局' })] }), club.isJoined ? ((0, jsx_runtime_1.jsx)(components_1.Button, { className: clubs_module_scss_1.default.ghostBtn, onClick: () => taro_1.default.navigateTo({ url: `/pages/user/club-detail?id=${club.id}` }), children: "\u8FDB\u5165" })) : ((0, jsx_runtime_1.jsx)(components_1.Button, { className: clubs_module_scss_1.default.primarySmallBtn, onClick: () => joinClub(club.id), children: "\u52A0\u5165" }))] }, club.id)))] })] }));
}
//# sourceMappingURL=clubs.js.map