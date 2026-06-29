"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = UserGamesPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const games_module_scss_1 = require("./games.module.scss");
function UserGamesPage() {
    const [games, setGames] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [activeTab, setActiveTab] = (0, react_1.useState)('all');
    const fetchGames = (0, react_1.useCallback)(async (status) => {
        try {
            setLoading(true);
            const params = { page: 1, limit: 20 };
            if (status !== 'all') {
                params.status = status.toUpperCase();
            }
            const res = await request_1.default.get('/api/users/games', params);
            setGames(res.games || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    }, []);
    (0, taro_1.useDidShow)(() => {
        fetchGames(activeTab);
    });
    const handleTabChange = (tab) => {
        if (tab !== activeTab) {
            setActiveTab(tab);
            fetchGames(tab);
        }
    };
    const goToDetail = (id) => {
        taro_1.default.navigateTo({ url: `/pages/games/detail?id=${id}` });
    };
    const goToSharePost = (event, id) => {
        event.stopPropagation();
        taro_1.default.navigateTo({ url: `/pages/user/posts?gameId=${id}` });
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: games_module_scss_1.default['user-games-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: games_module_scss_1.default.tabs, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${games_module_scss_1.default['tab-item']} ${activeTab === 'all' ? games_module_scss_1.default.active : ''}`, onClick: () => handleTabChange('all'), children: "\u5168\u90E8" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${games_module_scss_1.default['tab-item']} ${activeTab === 'pending' ? games_module_scss_1.default.active : ''}`, onClick: () => handleTabChange('pending'), children: "\u5F85\u5F00\u59CB" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${games_module_scss_1.default['tab-item']} ${activeTab === 'ongoing' ? games_module_scss_1.default.active : ''}`, onClick: () => handleTabChange('ongoing'), children: "\u8FDB\u884C\u4E2D" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${games_module_scss_1.default['tab-item']} ${activeTab === 'finished' ? games_module_scss_1.default.active : ''}`, onClick: () => handleTabChange('finished'), children: "\u5DF2\u7ED3\u675F" })] }), loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: games_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : games.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: games_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: games_module_scss_1.default['empty-icon'], children: "\uD83C\uDFB2" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: games_module_scss_1.default['empty-text'], children: "\u6682\u65E0\u5BF9\u5C40\u8BB0\u5F55" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: games_module_scss_1.default['game-list'], children: games.map(game => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: games_module_scss_1.default['game-card'], onClick: () => goToDetail(game.id), children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: games_module_scss_1.default['game-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: games_module_scss_1.default['game-title'], children: game.title }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${games_module_scss_1.default['game-status']} ${games_module_scss_1.default[`status-${game.status.toLowerCase()}`]}`, children: (0, format_1.getGameStatusText)(game.status) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: games_module_scss_1.default['game-info'], children: [(0, jsx_runtime_1.jsxs)(components_1.Text, { className: games_module_scss_1.default['info-text'], children: ["\u65F6\u95F4\uFF1A", (0, format_1.formatTime)(game.scheduledTime)] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: games_module_scss_1.default['info-text'], children: ["\u5730\u70B9\uFF1A", game.location || '待定'] })] }), game.status === 'FINISHED' && ((0, jsx_runtime_1.jsx)(components_1.View, { className: games_module_scss_1.default['game-actions'], children: (0, jsx_runtime_1.jsx)(components_1.View, { className: games_module_scss_1.default['share-btn'], onClick: (event) => goToSharePost(event, game.id), children: "\u5206\u4EAB\u6218\u7EE9" }) }))] }, game.id))) }))] }));
}
//# sourceMappingURL=games.js.map