"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = GamesPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const im_1 = require("../../utils/im");
const format_1 = require("../../utils/format");
const index_module_scss_1 = require("./index.module.scss");
const categories = [
    { key: 'all', label: '全部' },
    { key: 'group', label: '组局' },
    { key: 'private', label: '私信' },
    { key: 'system', label: '系统' }
];
function GamesPage() {
    const [games, setGames] = (0, react_1.useState)([]);
    const [contacts, setContacts] = (0, react_1.useState)([]);
    const [channels, setChannels] = (0, react_1.useState)([]);
    const [activeCategory, setActiveCategory] = (0, react_1.useState)('all');
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [openingPeerId, setOpeningPeerId] = (0, react_1.useState)('');
    const currentUser = (0, react_1.useMemo)(() => taro_1.default.getStorageSync('userInfo'), []);
    (0, taro_1.useDidShow)(() => {
        fetchMessages();
    });
    (0, taro_1.usePullDownRefresh)(() => {
        fetchMessages().finally(() => taro_1.default.stopPullDownRefresh());
    });
    const rows = (0, react_1.useMemo)(() => {
        const allRows = [
            ...buildSystemRows(),
            ...buildGroupRows(games),
            ...buildPrivateRows(channels, contacts, currentUser === null || currentUser === void 0 ? void 0 : currentUser.id)
        ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
        if (activeCategory === 'all') {
            return allRows;
        }
        return allRows.filter(row => row.category === activeCategory);
    }, [activeCategory, channels, contacts, currentUser === null || currentUser === void 0 ? void 0 : currentUser.id, games]);
    const counts = (0, react_1.useMemo)(() => ({
        group: games.length,
        private: Math.max(channels.filter(channel => channel.type === 'direct').length, contacts.length),
        system: 2
    }), [channels, contacts, games]);
    const fetchMessages = async () => {
        try {
            setLoading(true);
            const [myGamesRes, contactsRes, channelRes] = await Promise.all([
                request_1.default.get('/api/games/my', { limit: 12 }, { showError: false }).catch(() => ({ games: [] })),
                request_1.default.get('/api/friend-contacts', undefined, { showError: false }).catch(() => ({ contacts: [] })),
                im_1.default.listChannels().catch(() => [])
            ]);
            setGames(myGamesRes.games || []);
            setContacts(contactsRes.contacts || []);
            setChannels(channelRes || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const handleRowClick = async (row) => {
        if (row.category === 'group' && row.gameId) {
            taro_1.default.navigateTo({ url: `/pages/games/chat?id=${row.gameId}` });
            return;
        }
        if (row.category === 'private' && row.peerId) {
            await openPrivateChat(row);
            return;
        }
        taro_1.default.showModal({
            title: row.title,
            content: row.subtitle,
            showCancel: false,
            confirmText: '知道了'
        });
    };
    const openPrivateChat = async (row) => {
        if (!row.peerId)
            return;
        try {
            setOpeningPeerId(row.peerId);
            const channel = row.channelId
                ? { id: row.channelId }
                : await im_1.default.createDirectChannel({
                    peerId: row.peerId,
                    metadata: { source: 'messages-tab' }
                });
            taro_1.default.navigateTo({
                url: `/pages/user/direct-chat?channelId=${channel.id}&peerId=${row.peerId}&name=${encodeURIComponent(row.peerName || row.title)}&avatar=${encodeURIComponent(row.avatarUrl || '')}`
            });
        }
        catch (error) {
            taro_1.default.showToast({ title: error.message || '进入私信失败', icon: 'none' });
        }
        finally {
            setOpeningPeerId('');
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['messages-page'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.header, children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.title, children: "\u6D88\u606F" }) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['category-tabs'], children: categories.map(item => ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['category-tab']} ${activeCategory === item.key ? index_module_scss_1.default.active : ''}`, onClick: () => setActiveCategory(item.key), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: categoryLabel(item, counts, rows.length) }) }, item.key))) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['message-list'], children: loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : rows.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['empty-title'], children: "\u6682\u65E0\u6D88\u606F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['empty-desc'], children: "\u53C2\u52A0\u4E00\u5C40\u6216\u6DFB\u52A0\u597D\u53CB\u540E\uFF0C\u6D88\u606F\u4F1A\u5728\u8FD9\u91CC\u6C47\u603B\u3002" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['empty-btn'], onClick: () => taro_1.default.switchTab({ url: '/pages/index/index' }), children: "\u53BB\u5E7F\u573A\u770B\u770B" })] })) : (rows.map(row => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['message-row'], onClick: () => handleRowClick(row), children: [(0, jsx_runtime_1.jsx)(Avatar, { row: row }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['message-main'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['message-title-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['message-title'], children: row.title }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.time, children: (0, format_1.formatRelativeTime)(row.time) })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.subtitle, children: row.subtitle }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['message-meta'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: `${index_module_scss_1.default.badge} ${index_module_scss_1.default[row.category]}`, children: row.badge || categoryText(row.category) }), row.peerId && openingPeerId === row.peerId ? (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.opening, children: "\u8FDB\u5165\u4E2D" }) : null] })] }), row.unread && (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['unread-dot'] })] }, row.id)))) })] }));
}
function Avatar({ row }) {
    if (row.avatarUrl) {
        return (0, jsx_runtime_1.jsx)(components_1.Image, { className: index_module_scss_1.default.avatar, src: getAssetUrl(row.avatarUrl), mode: 'aspectFill' });
    }
    return ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default.avatar} ${index_module_scss_1.default[`avatar-${row.category}`]}`, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: row.avatarText }) }));
}
function buildSystemRows() {
    const now = new Date().toISOString();
    return [
        {
            id: 'system-credit',
            category: 'system',
            title: '系统消息',
            subtitle: '实名认证、信用分和支付规则会影响发起组局、进局和预约。',
            time: now,
            badge: '系统',
            avatarText: '系'
        },
        {
            id: 'system-safety',
            category: 'system',
            title: '系统消息',
            subtitle: '线下打牌请确认门店、时间和费用，异常行为可在对局内举报。',
            time: now,
            badge: '系统',
            avatarText: '系'
        }
    ];
}
function buildGroupRows(games) {
    return games.map(game => {
        const seatsLeft = Math.max(game.maxPlayers - game.currentPlayers, 0);
        return {
            id: `game-${game.id}`,
            category: 'group',
            title: game.title,
            subtitle: `${(0, format_1.getGameStatusText)(game.status)} · ${game.currentPlayers}/${game.maxPlayers}人 · ${seatsLeft > 0 ? `还差${seatsLeft}人` : '人数已满'}`,
            time: game.updatedAt || game.scheduledTime || game.createdAt,
            badge: '组局',
            unread: game.status === 'PENDING' && seatsLeft > 0,
            avatarText: '局',
            gameId: game.id
        };
    });
}
function buildPrivateRows(channels, contacts, currentUserId) {
    const directChannels = channels.filter(channel => channel.type === 'direct');
    const rows = directChannels.map(channel => {
        const peerId = channel.participantIds.find(id => id !== currentUserId) || '';
        const contact = contacts.find(item => item.targetId === peerId);
        const peer = contact === null || contact === void 0 ? void 0 : contact.target;
        const peerName = (contact === null || contact === void 0 ? void 0 : contact.remark) || (peer === null || peer === void 0 ? void 0 : peer.nickname) || '麻友';
        return {
            id: `direct-${channel.id}`,
            category: 'private',
            title: peerName,
            subtitle: '私信会话，点击继续聊天',
            time: channel.updatedAt || channel.createdAt,
            badge: '私信',
            avatarText: peerName.charAt(0) || '私',
            avatarUrl: peer === null || peer === void 0 ? void 0 : peer.avatar,
            channelId: channel.id,
            peerId,
            peerName
        };
    });
    const channelPeerIds = new Set(rows.map(row => row.peerId).filter(Boolean));
    contacts.forEach(contact => {
        var _a, _b;
        if (!contact.targetId || channelPeerIds.has(contact.targetId))
            return;
        const peerName = contact.remark || ((_a = contact.target) === null || _a === void 0 ? void 0 : _a.nickname) || '麻友';
        rows.push({
            id: `contact-${contact.targetId}`,
            category: 'private',
            title: peerName,
            subtitle: `${contact.groupName || '好友'} · 点击发起私信`,
            time: contact.updatedAt || contact.createdAt,
            badge: '好友',
            avatarText: peerName.charAt(0) || '私',
            avatarUrl: (_b = contact.target) === null || _b === void 0 ? void 0 : _b.avatar,
            peerId: contact.targetId,
            peerName
        });
    });
    return rows;
}
function categoryText(category) {
    const text = {
        group: '组局',
        private: '私信',
        system: '系统'
    };
    return text[category];
}
function categoryLabel(item, counts, total) {
    if (item.key === 'all')
        return `${item.label} ${total}`;
    return `${item.label} ${counts[item.key]}`;
}
function getAssetUrl(url) {
    if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
        return url;
    }
    return `${request_1.default.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}
//# sourceMappingURL=index.js.map