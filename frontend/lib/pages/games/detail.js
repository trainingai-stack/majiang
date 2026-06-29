"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = GameDetail;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const detail_module_scss_1 = require("./detail.module.scss");
const gameTypeText = {
    SICHUAN: '四川麻将',
    GUOBIAO: '国标麻将',
    GUANGDONG: '广东麻将',
    OTHER: '其他'
};
const gameStatusText = {
    PENDING: '待开始',
    ONGOING: '进行中',
    FINISHED: '已结束',
    CANCELLED: '已取消'
};
const invitationStatusText = {
    PENDING: '待响应',
    ACCEPTED: '已接受',
    DECLINED: '已拒绝',
    EXPIRED: '已超时',
    CANCELLED: '已取消'
};
const gameTypeOptions = [
    { value: '', label: '不限玩法' },
    { value: 'SICHUAN', label: '四川麻将' },
    { value: 'GUOBIAO', label: '国标麻将' },
    { value: 'GUANGDONG', label: '广东麻将' },
    { value: 'OTHER', label: '其他' }
];
const skillLevelOptions = [
    { value: '', label: '不限水平' },
    { value: 'BEGINNER', label: '新手' },
    { value: 'INTERMEDIATE', label: '进阶' },
    { value: 'EXPERT', label: '高手' }
];
const creditOptions = [
    { value: '', label: '不限信用' },
    { value: '80', label: '80分以上' },
    { value: '100', label: '100分以上' },
    { value: '120', label: '120分以上' }
];
const playStyleFilterOptions = [
    { value: 'fast', label: '节奏快' },
    { value: 'defensive', label: '稳健' },
    { value: 'aggressive', label: '进攻' },
    { value: 'casual', label: '娱乐' },
    { value: 'competitive', label: '竞技' }
];
const activeTimeFilterOptions = [
    { value: 'weekday_evening', label: '工作日晚' },
    { value: 'weekend_daytime', label: '周末白天' },
    { value: 'weekend_evening', label: '周末晚上' },
    { value: 'late_night', label: '夜间' }
];
const reportReasons = [
    { value: 'AFK', label: '挂机', tip: '长时间不操作或中途离局' },
    { value: 'ABUSE', label: '辱骂', tip: '言语攻击、恶意争吵' },
    { value: 'HARASSMENT', label: '骚扰', tip: '私信骚扰或低俗内容' },
    { value: 'AD', label: '广告', tip: '刷广告、引流或诈骗信息' },
    { value: 'OTHER', label: '其他', tip: '其他影响组局体验的问题' }
];
const userTagLabels = {
    fast: '节奏快',
    slow: '慢节奏',
    defensive: '稳健',
    aggressive: '进攻型',
    casual: '娱乐',
    competitive: '竞技',
    talkative: '爱聊天',
    quiet: '安静',
    weekday_morning: '工作日上午',
    weekday_afternoon: '工作日下午',
    weekday_evening: '工作日晚',
    weekend_daytime: '周末白天',
    weekend_evening: '周末晚上',
    late_night: '夜猫子',
    SICHUAN: '四川',
    GUOBIAO: '国标',
    GUANGDONG: '广东',
    OTHER: '其他',
    non_smoking: '不抽烟',
    smoking_ok: '可烟',
    no_alcohol: '不喝酒',
    alcohol_ok: '可小酌',
    clean: '爱干净',
    nearby_only: '只约附近'
};
function GameDetail() {
    var _a, _b, _c, _d, _e, _f, _g;
    const router = (0, taro_1.useRouter)();
    const [game, setGame] = (0, react_1.useState)(null);
    const [invitations, setInvitations] = (0, react_1.useState)([]);
    const [candidates, setCandidates] = (0, react_1.useState)([]);
    const [selectedInviteeIds, setSelectedInviteeIds] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [isParticipant, setIsParticipant] = (0, react_1.useState)(false);
    const [isCreator, setIsCreator] = (0, react_1.useState)(false);
    const [isMatchedGame, setIsMatchedGame] = (0, react_1.useState)(false);
    const [showPasswordInput, setShowPasswordInput] = (0, react_1.useState)(false);
    const [showInvitePanel, setShowInvitePanel] = (0, react_1.useState)(false);
    const [password, setPassword] = (0, react_1.useState)('');
    const [inviteKeyword, setInviteKeyword] = (0, react_1.useState)('');
    const [inviteFilters, setInviteFilters] = (0, react_1.useState)({
        gameType: '',
        skillLevel: '',
        minCreditScore: '',
        playStyleTags: [],
        activeTimeTags: []
    });
    const [inviteLoading, setInviteLoading] = (0, react_1.useState)(false);
    const [reportTarget, setReportTarget] = (0, react_1.useState)(null);
    const [reportReason, setReportReason] = (0, react_1.useState)('AFK');
    const [reportDescription, setReportDescription] = (0, react_1.useState)('');
    const [reportSubmitting, setReportSubmitting] = (0, react_1.useState)(false);
    const [tick, setTick] = (0, react_1.useState)(0);
    const currentUser = (0, react_1.useMemo)(() => taro_1.default.getStorageSync('userInfo'), [tick]);
    const myPendingInvitation = invitations.find(invitation => invitation.inviteeId === (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id) && invitation.status === 'PENDING');
    (0, taro_1.useDidShow)(() => {
        if (router.params.id) {
            fetchGame(router.params.id);
            fetchInvitations(router.params.id);
        }
    });
    (0, react_1.useEffect)(() => {
        const timer = setInterval(() => {
            setTick(value => value + 1);
        }, 1000);
        return () => clearInterval(timer);
    }, []);
    const fetchGame = async (id) => {
        try {
            setLoading(true);
            const res = await request_1.default.get(`/api/games/${id}`);
            setGame(res);
            setIsMatchedGame(!!res.isMatchedGame);
            const userInfo = taro_1.default.getStorageSync('userInfo');
            if (userInfo && res.participants) {
                const participant = res.participants.find(item => item.userId === userInfo.id);
                setIsParticipant(!!participant);
                setIsCreator(!!(participant === null || participant === void 0 ? void 0 : participant.isCreator) || res.creatorId === userInfo.id);
            }
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const fetchInvitations = async (gameId) => {
        try {
            const res = await request_1.default.get(`/api/game-invitations/games/${gameId}`, undefined, {
                showError: false
            });
            setInvitations(res.invitations || []);
        }
        catch (error) {
            console.error(error);
            setInvitations([]);
        }
    };
    const fetchCandidates = async () => {
        if (!game)
            return;
        try {
            setInviteLoading(true);
            const res = await request_1.default.get(`/api/game-invitations/games/${game.id}/candidates`, {
                keyword: inviteKeyword,
                limit: 30,
                gameType: inviteFilters.gameType,
                skillLevel: inviteFilters.skillLevel,
                minCreditScore: inviteFilters.minCreditScore,
                playStyleTags: inviteFilters.playStyleTags.join(','),
                activeTimeTags: inviteFilters.activeTimeTags.join(',')
            });
            setCandidates(res.users || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setInviteLoading(false);
        }
    };
    const handleJoin = async () => {
        if (!game)
            return;
        const token = taro_1.default.getStorageSync('token');
        if (!token) {
            taro_1.default.navigateTo({ url: '/pages/auth/login' });
            return;
        }
        if (game.isPrivate && !showPasswordInput) {
            setShowPasswordInput(true);
            return;
        }
        try {
            if (game.isPrivate) {
                if (!password) {
                    taro_1.default.showToast({ title: '请输入口令', icon: 'none' });
                    return;
                }
                await request_1.default.post(`/api/games/${game.id}/join`, { password });
            }
            else {
                await request_1.default.post(`/api/games/${game.id}/join`);
            }
            taro_1.default.showToast({ title: '加入成功', icon: 'success' });
            setShowPasswordInput(false);
            setPassword('');
            fetchGame(game.id);
            fetchInvitations(game.id);
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleLeave = async () => {
        if (!game)
            return;
        try {
            const res = await request_1.default.post(`/api/games/${game.id}/leave`);
            taro_1.default.showToast({ title: '已退出', icon: 'success' });
            if (res.gameDeleted || res.gameCancelled) {
                setTimeout(() => taro_1.default.navigateBack(), 1500);
            }
            else {
                fetchGame(game.id);
                fetchInvitations(game.id);
            }
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleReady = async () => {
        if (!game)
            return;
        try {
            await request_1.default.post(`/api/games/${game.id}/ready`);
            fetchGame(game.id);
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleStart = async () => {
        if (!game)
            return;
        try {
            await request_1.default.post(`/api/games/${game.id}/start`);
            taro_1.default.showToast({ title: '对局已开始', icon: 'success' });
            fetchGame(game.id);
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleCancel = async () => {
        if (!game)
            return;
        const { confirm } = await taro_1.default.showModal({
            title: '确认取消',
            content: '确定要取消这个对局吗？'
        });
        if (!confirm)
            return;
        try {
            await request_1.default.delete(`/api/games/${game.id}`);
            taro_1.default.showToast({ title: '已取消', icon: 'success' });
            setTimeout(() => taro_1.default.navigateBack(), 1500);
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleOpenInvitePanel = async () => {
        setShowInvitePanel(value => !value);
        if (!showInvitePanel) {
            await fetchCandidates();
        }
    };
    const openUserProfile = (userId, event) => {
        var _a;
        (_a = event === null || event === void 0 ? void 0 : event.stopPropagation) === null || _a === void 0 ? void 0 : _a.call(event);
        if (!userId)
            return;
        taro_1.default.navigateTo({ url: `/pages/user/detail?id=${userId}` });
    };
    const toggleInvitee = (userId) => {
        setSelectedInviteeIds(prev => prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]);
    };
    const updateInviteFilter = (field, value) => {
        setInviteFilters(prev => (Object.assign(Object.assign({}, prev), { [field]: value })));
    };
    const toggleInviteFilterTag = (field, value) => {
        setInviteFilters(prev => {
            const values = prev[field];
            return Object.assign(Object.assign({}, prev), { [field]: values.includes(value) ? values.filter(item => item !== value) : [...values, value] });
        });
    };
    const resetInviteFilters = () => {
        setInviteKeyword('');
        setInviteFilters({
            gameType: '',
            skillLevel: '',
            minCreditScore: '',
            playStyleTags: [],
            activeTimeTags: []
        });
    };
    const handleSendInvitations = async () => {
        if (!game)
            return;
        if (selectedInviteeIds.length === 0) {
            taro_1.default.showToast({ title: '请选择麻友', icon: 'none' });
            return;
        }
        try {
            setInviteLoading(true);
            await request_1.default.post(`/api/game-invitations/games/${game.id}`, {
                inviteeIds: selectedInviteeIds,
                expiresInMinutes: 10,
                message: `${game.title} 邀请你加入`
            });
            taro_1.default.showToast({ title: '邀请已发送', icon: 'success' });
            setSelectedInviteeIds([]);
            await fetchInvitations(game.id);
            await fetchCandidates();
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setInviteLoading(false);
        }
    };
    const handleCancelInvitation = async (invitationId) => {
        if (!game)
            return;
        try {
            await request_1.default.post(`/api/game-invitations/${invitationId}/cancel`);
            taro_1.default.showToast({ title: '邀请已取消', icon: 'success' });
            fetchInvitations(game.id);
            fetchCandidates();
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleRespondInvitation = async (invitationId, action) => {
        if (!game)
            return;
        try {
            await request_1.default.post(`/api/game-invitations/${invitationId}/respond`, { action });
            taro_1.default.showToast({ title: action === 'ACCEPT' ? '已接受邀请' : '已拒绝邀请', icon: 'success' });
            fetchGame(game.id);
            fetchInvitations(game.id);
        }
        catch (error) {
            console.error(error);
        }
    };
    const openReportModal = (user) => {
        if (!user) {
            taro_1.default.showToast({ title: '用户信息缺失', icon: 'none' });
            return;
        }
        setReportTarget(user);
        setReportReason('AFK');
        setReportDescription('');
    };
    const closeReportModal = () => {
        if (reportSubmitting)
            return;
        setReportTarget(null);
        setReportDescription('');
    };
    const handleSubmitReport = async () => {
        if (!game || !reportTarget || reportSubmitting)
            return;
        try {
            setReportSubmitting(true);
            await request_1.default.post('/api/reports', {
                targetId: reportTarget.id,
                gameId: game.id,
                reason: reportReason,
                description: reportDescription.trim()
            });
            taro_1.default.showToast({ title: '举报已提交', icon: 'success' });
            setReportTarget(null);
            setReportDescription('');
            fetchGame(game.id);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setReportSubmitting(false);
        }
    };
    const openGameChat = () => {
        if (!game)
            return;
        if (!isParticipant) {
            taro_1.default.showToast({ title: '加入对局后才能聊天', icon: 'none' });
            return;
        }
        taro_1.default.navigateTo({ url: `/pages/games/chat?id=${game.id}` });
    };
    const handleBookVenueForGame = () => {
        if (!game)
            return;
        taro_1.default.setStorageSync('bookingForGameId', game.id);
        taro_1.default.setStorageSync('bookingForGameTitle', game.title);
        taro_1.default.switchTab({ url: '/pages/merchants/index' });
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    if (!game) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['empty-state'], children: "\u5BF9\u5C40\u4E0D\u5B58\u5728" });
    }
    const pendingInvitations = invitations.filter(invitation => invitation.status === 'PENDING');
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['detail-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['header-top'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.title, children: game.title }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default.status} ${detail_module_scss_1.default[`status-${game.status.toLowerCase()}`]}`, children: gameStatusText[game.status] || game.status })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.tags, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default.tag, children: gameTypeText[game.gameType] || game.gameType }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.tag, children: [game.currentPlayers, "/", game.maxPlayers, "\u4EBA"] }), game.isPrivate && (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default.tag} ${detail_module_scss_1.default['tag-private']}`, children: "\u79C1\u5BC6" })] })] }), myPendingInvitation && !isParticipant && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${detail_module_scss_1.default.section} ${detail_module_scss_1.default['invite-response-section']}`, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['section-title'], children: "\u4F60\u6536\u5230\u4E00\u4E2A\u7EC4\u5C40\u9080\u8BF7" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default['invite-tip'], children: ["\u5269\u4F59 ", formatRemaining(myPendingInvitation.expiresAt)] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['invite-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['small-btn']} ${detail_module_scss_1.default['btn-secondary']}`, onClick: () => handleRespondInvitation(myPendingInvitation.id, 'DECLINE'), children: "\u62D2\u7EDD" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['small-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: () => handleRespondInvitation(myPendingInvitation.id, 'ACCEPT'), children: "\u63A5\u53D7\u5E76\u52A0\u5165" })] })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['section-title'], children: "\u5BF9\u5C40\u4FE1\u606F" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-list'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-icon'], children: "\u65F6\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-text'], children: (0, format_1.formatTime)(game.scheduledTime) })] }), game.duration && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-icon'], children: "\u65F6\u957F" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default['info-text'], children: [game.duration, "\u5C0F\u65F6"] })] })), game.location && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-icon'], children: "\u5730\u70B9" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-text'], children: game.location })] }))] }), game.description && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.description, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['desc-label'], children: "\u5907\u6CE8\uFF1A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['desc-text'], children: game.description })] }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: `${detail_module_scss_1.default.section} ${detail_module_scss_1.default['venue-section']}`, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['venue-status-head'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['section-title'], children: "\u573A\u5730\u5B89\u6392" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['venue-subtitle'], children: game.roomId || game.merchantId ? '已订房，麻友可以按这个地址集合' : game.location ? '自定义地点，不走平台订房' : '先组局，人数差不多后再订房' })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['venue-badge']} ${game.roomId || game.merchantId ? detail_module_scss_1.default.booked : game.location ? detail_module_scss_1.default.custom : detail_module_scss_1.default.pending}`, children: game.roomId || game.merchantId ? '已订房' : game.location ? '自定义' : '待订房' })] }), (game.roomId || game.merchantId) ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['venue-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default['venue-name'], children: [((_a = game.merchant) === null || _a === void 0 ? void 0 : _a.name) || '已订棋牌室', " \u00B7 ", ((_b = game.room) === null || _b === void 0 ? void 0 : _b.name) || '已订房间'] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['venue-meta'], children: game.location || ((_c = game.merchant) === null || _c === void 0 ? void 0 : _c.address) || '到店后按订单核销' })] })) : game.location ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['venue-card'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['venue-name'], children: "\u81EA\u5B9A\u4E49\u5730\u70B9" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['venue-meta'], children: game.location })] })) : ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['venue-card'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['venue-name'], children: "\u8FD8\u6CA1\u6709\u8BA2\u623F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['venue-meta'], children: "\u623F\u4E3B\u53EF\u4EE5\u5148\u51D1\u4EBA\uFF0C\u786E\u5B9A\u4EBA\u6570\u540E\u518D\u9884\u7EA6\u68CB\u724C\u5BA4\u3002" })] })), isCreator && game.status === 'PENDING' && !(game.roomId || game.merchantId) && ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['small-btn']} ${detail_module_scss_1.default['btn-primary']} ${detail_module_scss_1.default['venue-book-btn']}`, onClick: handleBookVenueForGame, children: "\u53BB\u8BA2\u623F\u5E76\u901A\u77E5\u7FA4\u804A" }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['section-header'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['section-title'], children: ["\u53C2\u4E0E\u8005 (", game.currentPlayers, "/", game.maxPlayers, ")"] }), isCreator && game.status === 'PENDING' && game.currentPlayers < game.maxPlayers && ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['link-btn'], onClick: handleOpenInvitePanel, children: showInvitePanel ? '收起邀请' : '邀请麻友' }))] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['participant-list'], children: (_d = game.participants) === null || _d === void 0 ? void 0 : _d.map(participant => {
                            var _a, _b, _c, _d, _e, _f;
                            return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['participant-item'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['participant-avatar'], onClick: (event) => openUserProfile(participant.userId, event), children: ((_a = participant.user) === null || _a === void 0 ? void 0 : _a.avatar) ? ((0, jsx_runtime_1.jsx)(components_1.Image, { className: detail_module_scss_1.default['avatar-image'], src: getAssetUrl(participant.user.avatar), mode: 'aspectFill' })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_c = (_b = participant.user) === null || _b === void 0 ? void 0 : _b.nickname) === null || _c === void 0 ? void 0 : _c.charAt(0)) || '?' })) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['participant-info'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['participant-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['participant-name'], children: ((_d = participant.user) === null || _d === void 0 ? void 0 : _d.nickname) || '未知用户' }), participant.userId !== (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id) && ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['report-link'], onClick: (event) => {
                                                            event.stopPropagation();
                                                            openReportModal(participant.user);
                                                        }, children: "\u4E3E\u62A5" }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['participant-badges'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default.badge} ${((_e = participant.user) === null || _e === void 0 ? void 0 : _e.isVerified) ? detail_module_scss_1.default['badge-verified'] : detail_module_scss_1.default['badge-unverified']}`, children: ((_f = participant.user) === null || _f === void 0 ? void 0 : _f.isVerified) ? '已实名' : '未实名' }), participant.isCreator && (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default.badge} ${detail_module_scss_1.default['badge-creator']}`, children: "\u521B\u5EFA\u8005" }), participant.isReady && (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default.badge} ${detail_module_scss_1.default['badge-ready']}`, children: "\u5DF2\u51C6\u5907" })] }), (0, jsx_runtime_1.jsx)(UserTagStrip, { user: participant.user })] })] }, participant.id));
                        }) }), showInvitePanel && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['invite-panel'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['invite-search'], children: [(0, jsx_runtime_1.jsx)(components_1.Input, { className: detail_module_scss_1.default['invite-input'], placeholder: '\u641C\u7D22\u6635\u79F0\u3001\u624B\u673A\u53F7\u6216\u5730\u533A', value: inviteKeyword, onInput: (event) => setInviteKeyword(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['search-btn'], onClick: fetchCandidates, children: "\u641C\u7D22" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['invite-filter-grid'], children: [(0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: gameTypeOptions, rangeKey: 'label', value: Math.max(0, gameTypeOptions.findIndex(item => item.value === inviteFilters.gameType)), onChange: (event) => updateInviteFilter('gameType', gameTypeOptions[Number(event.detail.value)].value), children: (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['filter-select'], children: ((_e = gameTypeOptions.find(item => item.value === inviteFilters.gameType)) === null || _e === void 0 ? void 0 : _e.label) || '不限玩法' }) }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: skillLevelOptions, rangeKey: 'label', value: Math.max(0, skillLevelOptions.findIndex(item => item.value === inviteFilters.skillLevel)), onChange: (event) => updateInviteFilter('skillLevel', skillLevelOptions[Number(event.detail.value)].value), children: (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['filter-select'], children: ((_f = skillLevelOptions.find(item => item.value === inviteFilters.skillLevel)) === null || _f === void 0 ? void 0 : _f.label) || '不限水平' }) }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: creditOptions, rangeKey: 'label', value: Math.max(0, creditOptions.findIndex(item => item.value === inviteFilters.minCreditScore)), onChange: (event) => updateInviteFilter('minCreditScore', creditOptions[Number(event.detail.value)].value), children: (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['filter-select'], children: ((_g = creditOptions.find(item => item.value === inviteFilters.minCreditScore)) === null || _g === void 0 ? void 0 : _g.label) || '不限信用' }) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['filter-tag-section'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['filter-tag-title'], children: "\u6253\u6CD5" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['filter-tag-row'], children: playStyleFilterOptions.map(option => ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['filter-tag']} ${inviteFilters.playStyleTags.includes(option.value) ? detail_module_scss_1.default.active : ''}`, onClick: () => toggleInviteFilterTag('playStyleTags', option.value), children: option.label }, option.value))) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['filter-tag-section'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['filter-tag-title'], children: "\u65F6\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['filter-tag-row'], children: activeTimeFilterOptions.map(option => ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['filter-tag']} ${inviteFilters.activeTimeTags.includes(option.value) ? detail_module_scss_1.default.active : ''}`, onClick: () => toggleInviteFilterTag('activeTimeTags', option.value), children: option.label }, option.value))) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['filter-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['filter-action'], onClick: resetInviteFilters, children: "\u91CD\u7F6E" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['filter-action']} ${detail_module_scss_1.default.primary}`, onClick: fetchCandidates, children: "\u5E94\u7528\u7B5B\u9009" })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['candidate-list'], children: candidates.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['empty-inline'], children: inviteLoading ? '加载中...' : '暂无可邀请麻友' })) : candidates.map(candidate => {
                                    var _a;
                                    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${detail_module_scss_1.default['candidate-item']} ${selectedInviteeIds.includes(candidate.id) ? detail_module_scss_1.default.selected : ''}`, onClick: () => toggleInvitee(candidate.id), children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['candidate-avatar'], onClick: (event) => openUserProfile(candidate.id, event), children: candidate.avatar ? ((0, jsx_runtime_1.jsx)(components_1.Image, { className: detail_module_scss_1.default['avatar-image'], src: getAssetUrl(candidate.avatar), mode: 'aspectFill' })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_a = candidate.nickname) === null || _a === void 0 ? void 0 : _a.charAt(0)) || '?' })) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['candidate-info'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['candidate-name'], children: candidate.nickname || '未命名用户' }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default['candidate-meta'], children: ["\u4FE1\u7528 ", candidate.creditScore || 100, " \u00B7 ", candidate.region || '地区未知'] }), candidate.matchReasons && candidate.matchReasons.length > 0 && ((0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['match-reasons'], children: candidate.matchReasons.slice(0, 2).join(' · ') })), (0, jsx_runtime_1.jsx)(UserTagStrip, { user: candidate })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['candidate-check'], children: selectedInviteeIds.includes(candidate.id) ? '已选' : '选择' })] }, candidate.id));
                                }) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['small-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: handleSendInvitations, children: "\u53D1\u9001\u9080\u8BF7" })] }))] }), (isCreator || invitations.length > 0) && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['section-title'], children: "\u9080\u8BF7\u72B6\u6001" }), invitations.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['empty-inline'], children: "\u8FD8\u6CA1\u6709\u9080\u8BF7\u8BB0\u5F55" })) : invitations.map(invitation => {
                        var _a;
                        return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['invitation-item'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['invitation-name'], children: ((_a = invitation.invitee) === null || _a === void 0 ? void 0 : _a.nickname) || '未知用户' }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default['invitation-meta'], children: [invitationStatusText[invitation.status] || invitation.status, invitation.status === 'PENDING' ? ` · 剩余 ${formatRemaining(invitation.expiresAt)}` : ''] }), (0, jsx_runtime_1.jsx)(UserTagStrip, { user: invitation.invitee })] }), isCreator && invitation.status === 'PENDING' && ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['mini-btn']} ${detail_module_scss_1.default['btn-secondary']}`, onClick: () => handleCancelInvitation(invitation.id), children: "\u53D6\u6D88" }))] }, invitation.id));
                    }), pendingInvitations.length > 0 && ((0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['invite-tip'], children: "\u8D85\u65F6\u540E\u9080\u8BF7\u4F1A\u81EA\u52A8\u5931\u6548\uFF0C\u4E0D\u518D\u5360\u7528\u7B49\u5F85\u540D\u989D\u3002" }))] })), reportTarget && ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['report-modal'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['report-content'], children: [(0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default['report-title'], children: ["\u4E3E\u62A5 ", reportTarget.nickname || '用户'] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['report-subtitle'], children: "\u8BF7\u9009\u62E9\u6700\u7B26\u5408\u7684\u95EE\u9898\u7C7B\u578B\uFF0C\u63D0\u4EA4\u540E\u4F1A\u5F71\u54CD\u5BF9\u65B9\u4FE1\u7528\u5206\u3002" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['reason-grid'], children: reportReasons.map(reason => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${detail_module_scss_1.default['reason-item']} ${reportReason === reason.value ? detail_module_scss_1.default.active : ''}`, onClick: () => setReportReason(reason.value), children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['reason-label'], children: reason.label }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['reason-tip'], children: reason.tip })] }, reason.value))) }), (0, jsx_runtime_1.jsx)(components_1.Textarea, { className: detail_module_scss_1.default['report-input'], maxlength: 500, placeholder: '\u8865\u5145\u8BF4\u660E\uFF0C\u53EF\u586B\u5199\u65F6\u95F4\u70B9\u3001\u884C\u4E3A\u63CF\u8FF0\u6216\u8BC1\u636E\u7EBF\u7D22', value: reportDescription, onInput: (event) => setReportDescription(event.detail.value) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['report-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['report-cancel'], onClick: closeReportModal, children: "\u53D6\u6D88" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['report-submit'], onClick: handleSubmitReport, children: reportSubmitting ? '提交中...' : '提交举报' })] })] }) })), showPasswordInput && ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['password-modal'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['password-content'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['password-title'], children: "\u8BF7\u8F93\u5165\u53E3\u4EE4" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: detail_module_scss_1.default['password-input'], type: 'text', placeholder: '\u8BF7\u8F93\u5165\u79C1\u5BC6\u5C40\u53E3\u4EE4', value: password, onInput: (e) => setPassword(e.detail.value) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['password-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['cancel-btn'], onClick: () => { setShowPasswordInput(false); setPassword(''); }, children: "\u53D6\u6D88" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['confirm-btn'], onClick: handleJoin, children: "\u786E\u8BA4" })] })] }) })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['action-bar'], children: [isParticipant && ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-chat']}`, onClick: openGameChat, children: "\u804A\u5929" })), game.status === 'PENDING' && !isParticipant && ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: handleJoin, children: "\u52A0\u5165\u5BF9\u5C40" })), game.status === 'PENDING' && isParticipant && !isCreator && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-secondary']}`, onClick: handleLeave, children: "\u9000\u51FA" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: handleReady, children: "\u51C6\u5907" })] })), game.status === 'PENDING' && isCreator && isMatchedGame && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-secondary']}`, onClick: handleLeave, children: "\u9000\u51FA" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: handleStart, children: "\u5F00\u59CB\u5BF9\u5C40" })] })), game.status === 'PENDING' && isCreator && !isMatchedGame && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-danger']}`, onClick: handleCancel, children: "\u53D6\u6D88\u5BF9\u5C40" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: handleStart, children: "\u5F00\u59CB\u5BF9\u5C40" })] })), game.status === 'ONGOING' && isCreator && ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: () => taro_1.default.navigateTo({ url: `/pages/games/finish?id=${game.id}` }), children: "\u7ED3\u675F\u5BF9\u5C40" })), game.status === 'FINISHED' && isParticipant && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-secondary']}`, onClick: () => taro_1.default.navigateTo({ url: `/pages/games/settlement?id=${game.id}` }), children: "\u7ED3\u7B97\u660E\u7EC6" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-secondary']}`, onClick: () => taro_1.default.navigateTo({ url: `/pages/games/replay?id=${game.id}` }), children: "\u56DE\u653E\u8FFD\u6EAF" })] })), game.status === 'FINISHED' && isParticipant && ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: () => taro_1.default.navigateTo({ url: `/pages/games/review?id=${game.id}` }), children: "\u8BC4\u4EF7\u9EBB\u53CB" }))] })] }));
}
function formatRemaining(expiresAt) {
    const remaining = Math.max(0, new Date(expiresAt).getTime() - Date.now());
    const totalSeconds = Math.floor(remaining / 1000);
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
}
function UserTagStrip({ user }) {
    const tags = [
        ...((user === null || user === void 0 ? void 0 : user.playStyleTags) || []),
        ...((user === null || user === void 0 ? void 0 : user.activeTimeTags) || []),
        ...((user === null || user === void 0 ? void 0 : user.preferredGameTypes) || []),
        ...((user === null || user === void 0 ? void 0 : user.lifestyleTags) || [])
    ]
        .map(tag => userTagLabels[tag] || tag)
        .slice(0, 4);
    if (tags.length === 0) {
        return null;
    }
    return ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['user-tag-strip'], children: tags.map(tag => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['user-tag-chip'], children: tag }, tag))) }));
}
function getAssetUrl(url) {
    if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
        return url;
    }
    return `${request_1.default.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}
//# sourceMappingURL=detail.js.map