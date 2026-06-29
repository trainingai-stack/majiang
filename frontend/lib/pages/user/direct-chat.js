"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = DirectChatPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const im_1 = require("../../utils/im");
const format_1 = require("../../utils/format");
const ChatComposer_1 = require("../../components/ChatComposer");
const direct_chat_module_scss_1 = require("./direct-chat.module.scss");
function DirectChatPage() {
    const router = (0, taro_1.useRouter)();
    const channelId = router.params.channelId || '';
    const peerId = router.params.peerId || '';
    const peerName = decodeURIComponent(router.params.name || '麻友');
    const peerAvatar = decodeURIComponent(router.params.avatar || '');
    const socketRef = (0, react_1.useRef)(null);
    const [messages, setMessages] = (0, react_1.useState)([]);
    const [input, setInput] = (0, react_1.useState)('');
    const [mediaPanelOpen, setMediaPanelOpen] = (0, react_1.useState)(false);
    const [mediaUrl, setMediaUrl] = (0, react_1.useState)('');
    const [mediaType, setMediaType] = (0, react_1.useState)('image');
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [sending, setSending] = (0, react_1.useState)(false);
    const [blocked, setBlocked] = (0, react_1.useState)(false);
    const [setupError, setSetupError] = (0, react_1.useState)('');
    const [connectionState, setConnectionState] = (0, react_1.useState)('disconnected');
    const currentUser = (0, react_1.useMemo)(() => taro_1.default.getStorageSync('userInfo'), []);
    const scrollIntoView = messages.length > 0 ? `direct-message-${messages[messages.length - 1].id}` : '';
    (0, react_1.useEffect)(() => {
        setup();
        return () => {
            var _a;
            (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.close();
            socketRef.current = null;
        };
    }, [channelId]);
    (0, react_1.useEffect)(() => {
        taro_1.default.setNavigationBarTitle({ title: peerName || '私聊' });
    }, [peerName]);
    const setup = async () => {
        var _a;
        if (!channelId) {
            setSetupError('缺少私聊通道，请先通过打招呼申请。');
            setLoading(false);
            return;
        }
        try {
            setLoading(true);
            setSetupError('');
            const channel = await im_1.default.getChannel(channelId);
            if (peerId && channel.type === 'direct' && ((_a = channel.metadata) === null || _a === void 0 ? void 0 : _a.directStatus) !== 'accepted') {
                await im_1.default.createDirectChannel({
                    peerId,
                    metadata: { source: 'direct-chat-recover' }
                });
            }
            const [history, blockedUsers] = await Promise.all([
                im_1.default.listMessages(channelId, 100),
                im_1.default.listBlockedUsers().catch(() => [])
            ]);
            setMessages(history);
            setBlocked(Boolean(peerId && blockedUsers.some(item => item.targetUserId === peerId)));
            connectSocket();
        }
        catch (error) {
            console.error(error);
            setSetupError(error.message || '进入私聊失败');
        }
        finally {
            setLoading(false);
        }
    };
    const connectSocket = () => {
        var _a;
        (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.close();
        socketRef.current = (0, im_1.createImSocket)({
            onReconnectState: ({ state }) => setConnectionState(state),
            onReady: () => {
                var _a;
                (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.joinChannel(channelId);
            },
            onMessage: (message) => {
                var _a;
                if (message.channelId !== channelId)
                    return;
                setMessages(prev => upsertMessage(prev, message));
                if (message.senderId !== (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id)) {
                    (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.markRead(channelId, message.id);
                }
            },
            onMessageStatus: ({ messageId, clientMessageId, status, updatedAt }) => {
                setMessages(prev => prev.map(message => message.id === messageId || (clientMessageId && message.clientMessageId === clientMessageId)
                    ? Object.assign(Object.assign({}, message), { status, updatedAt }) : message));
            },
            onMessageRead: ({ messageId, status, updatedAt }) => {
                setMessages(prev => prev.map(message => message.id === messageId ? Object.assign(Object.assign({}, message), { status, updatedAt }) : message));
            },
            onChannelEvent: (event, data) => {
                if (event === 'direct.user_blocked') {
                    const payload = data;
                    if (payload.ownerId === (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id) && payload.targetUserId === peerId) {
                        setBlocked(true);
                    }
                }
            },
            onError: error => console.error('Direct IM socket error:', error)
        });
    };
    const handleSend = async () => {
        var _a;
        const content = input.trim();
        if (!content || sending || !channelId || blocked)
            return;
        const clientMessageId = `direct-${Date.now()}`;
        const localMessage = {
            id: clientMessageId,
            channelId,
            senderId: (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id) || '',
            clientMessageId,
            messageType: 'text',
            content,
            status: 'sending',
            receipts: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        setMessages(prev => [...prev, localMessage]);
        setInput('');
        setSending(true);
        try {
            (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.sendText(channelId, { content, messageType: 'text', clientMessageId });
        }
        catch (error) {
            console.error(error);
            setMessages(prev => prev.map(message => message.clientMessageId === clientMessageId ? Object.assign(Object.assign({}, message), { status: 'failed' }) : message));
        }
        finally {
            setSending(false);
        }
    };
    const handleSendImage = async (filePath) => {
        var _a;
        if (!channelId || sending || blocked)
            return;
        setSending(true);
        try {
            const fileUrl = await uploadImageFile(filePath);
            const clientMessageId = `direct-image-${Date.now()}`;
            const localMessage = {
                id: clientMessageId,
                channelId,
                senderId: (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id) || '',
                clientMessageId,
                messageType: 'image',
                content: '[图片]',
                attachments: [{ url: fileUrl, name: '图片消息' }],
                status: 'sending',
                receipts: [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            setMessages(prev => [...prev, localMessage]);
            (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.sendText(channelId, {
                content: '[图片]',
                messageType: 'image',
                attachments: localMessage.attachments,
                clientMessageId
            });
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '图片发送失败', icon: 'none' });
        }
        finally {
            setSending(false);
        }
    };
    const sendVoiceMessage = async (filePath, duration) => {
        var _a;
        if (!channelId || sending || blocked)
            return;
        setSending(true);
        try {
            const fileUrl = await uploadVoiceFile(filePath, duration);
            const clientMessageId = `direct-voice-${Date.now()}`;
            const localMessage = {
                id: clientMessageId,
                channelId,
                senderId: (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id) || '',
                clientMessageId,
                messageType: 'voice',
                content: '[语音]',
                attachments: [{ url: fileUrl, name: '语音消息', mimeType: 'audio/mpeg', duration }],
                status: 'sending',
                receipts: [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            setMessages(prev => [...prev, localMessage]);
            (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.sendText(channelId, {
                content: '[语音]',
                messageType: 'voice',
                attachments: localMessage.attachments,
                clientMessageId
            });
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '语音发送失败', icon: 'none' });
        }
        finally {
            setSending(false);
        }
    };
    const handleSendMedia = async () => {
        var _a;
        const url = mediaUrl.trim();
        if (!url || sending || !channelId || blocked)
            return;
        const clientMessageId = `direct-media-${Date.now()}`;
        const localMessage = {
            id: clientMessageId,
            channelId,
            senderId: (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id) || '',
            clientMessageId,
            messageType: mediaType,
            content: url,
            attachments: [{ url, name: mediaType === 'image' ? '图片消息' : '视频消息' }],
            status: 'sending',
            receipts: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        setMessages(prev => [...prev, localMessage]);
        setMediaUrl('');
        setMediaPanelOpen(false);
        setSending(true);
        try {
            (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.sendText(channelId, {
                content: url,
                messageType: mediaType,
                attachments: localMessage.attachments,
                clientMessageId
            });
        }
        catch (error) {
            console.error(error);
            setMessages(prev => prev.map(message => message.clientMessageId === clientMessageId ? Object.assign(Object.assign({}, message), { status: 'failed' }) : message));
        }
        finally {
            setSending(false);
        }
    };
    const uploadImageFile = async (filePath) => {
        const token = taro_1.default.getStorageSync('token');
        const response = await taro_1.default.uploadFile({
            url: `${request_1.default.getBaseUrl()}/api/upload?type=chat`,
            filePath,
            name: 'file',
            header: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
        if (response.statusCode >= 400 || (data === null || data === void 0 ? void 0 : data.error) || !(data === null || data === void 0 ? void 0 : data.url)) {
            throw new Error((data === null || data === void 0 ? void 0 : data.error) || '上传失败');
        }
        return data.url;
    };
    const uploadVoiceFile = async (filePath, duration) => {
        const token = taro_1.default.getStorageSync('token');
        const response = await taro_1.default.uploadFile({
            url: `${request_1.default.getBaseUrl()}/api/upload?type=voice`,
            filePath,
            name: 'file',
            formData: { duration },
            header: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
        if (response.statusCode >= 400 || (data === null || data === void 0 ? void 0 : data.error) || !(data === null || data === void 0 ? void 0 : data.url)) {
            throw new Error((data === null || data === void 0 ? void 0 : data.error) || '上传失败');
        }
        return data.url;
    };
    const playVoiceMessage = (message) => {
        var _a, _b;
        const url = (_b = (_a = message.attachments) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.url;
        if (!url)
            return;
        const audio = taro_1.default.createInnerAudioContext();
        audio.src = getAssetUrl(url);
        audio.onError(error => {
            console.error(error);
            taro_1.default.showToast({ title: '语音播放失败', icon: 'none' });
        });
        audio.onEnded(() => audio.destroy());
        audio.play();
    };
    const toggleBlock = async () => {
        if (!peerId)
            return;
        if (!blocked) {
            const result = await taro_1.default.showModal({
                title: '拉黑确认',
                content: `拉黑后，你和 ${peerName} 将不能继续私聊，对方也会从后续推荐里过滤。`,
                confirmText: '拉黑',
                confirmColor: '#dc2626'
            });
            if (!result.confirm)
                return;
            try {
                await im_1.default.blockUser({ targetUserId: peerId, reason: '私聊拉黑' });
                await request_1.default.post('/api/users/blacklist', { targetId: peerId, reason: '私聊拉黑' }, { showError: false }).catch(() => undefined);
                setBlocked(true);
                taro_1.default.showToast({ title: '已拉黑', icon: 'success' });
            }
            catch (error) {
                taro_1.default.showToast({ title: error.message || '拉黑失败', icon: 'none' });
            }
            return;
        }
        const result = await taro_1.default.showModal({
            title: '解除拉黑',
            content: `解除后可以继续和 ${peerName} 私聊。`,
            confirmText: '解除'
        });
        if (!result.confirm)
            return;
        try {
            await im_1.default.unblockUser(peerId);
            await request_1.default.delete(`/api/users/blacklist/${peerId}`, undefined, { showError: false }).catch(() => undefined);
            setBlocked(false);
            taro_1.default.showToast({ title: '已解除', icon: 'success' });
        }
        catch (error) {
            taro_1.default.showToast({ title: error.message || '解除失败', icon: 'none' });
        }
    };
    const reportPeer = async () => {
        if (!peerId)
            return;
        const result = await taro_1.default.showModal({
            title: '举报骚扰',
            content: `确认举报 ${peerName} 的私聊骚扰行为？系统会扣减对方信用分并记录处理。`,
            confirmText: '举报',
            confirmColor: '#dc2626'
        });
        if (!result.confirm)
            return;
        try {
            await request_1.default.post('/api/reports', {
                targetId: peerId,
                reason: 'HARASSMENT',
                description: `私聊通道 ${channelId} 中存在骚扰行为`
            });
            taro_1.default.showToast({ title: '已举报', icon: 'success' });
        }
        catch (error) {
            console.error(error);
        }
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: direct_chat_module_scss_1.default.loading, children: "\u6B63\u5728\u8FDB\u5165\u79C1\u804A..." });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: direct_chat_module_scss_1.default['direct-chat-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.ScrollView, { className: direct_chat_module_scss_1.default['message-list'], scrollY: true, scrollIntoView: scrollIntoView, children: [!setupError && ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${direct_chat_module_scss_1.default['status-strip']} ${blocked ? direct_chat_module_scss_1.default.blocked : ''}`, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: blocked ? '已拉黑，私聊已阻断' : connectionText(connectionState) }) })), setupError ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: direct_chat_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: direct_chat_module_scss_1.default['empty-title'], children: "\u79C1\u804A\u4E0D\u53EF\u7528" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: direct_chat_module_scss_1.default['empty-desc'], children: setupError }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: direct_chat_module_scss_1.default['retry-btn'], onClick: setup, children: "\u91CD\u8BD5" })] })) : messages.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: direct_chat_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: direct_chat_module_scss_1.default['empty-title'], children: "\u8FD8\u6CA1\u6709\u6D88\u606F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: direct_chat_module_scss_1.default['empty-desc'], children: "\u53D1\u4E00\u53E5\u95EE\u5019\uFF0C\u5F00\u59CB\u804A\u8FD9\u5C40\u9EBB\u5C06\u3002" })] })) : messages.map(message => {
                        var _a, _b, _c, _d, _e, _f;
                        const mine = message.senderId === (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id);
                        const senderName = getSenderName(message.senderId);
                        const senderAvatar = getSenderAvatar(message.senderId);
                        return ((0, jsx_runtime_1.jsxs)(components_1.View, { id: `direct-message-${message.id}`, className: `${direct_chat_module_scss_1.default['message-row']} ${mine ? direct_chat_module_scss_1.default.mine : direct_chat_module_scss_1.default.other}`, children: [!mine && renderAvatar(senderAvatar, senderName), (0, jsx_runtime_1.jsxs)(components_1.View, { className: direct_chat_module_scss_1.default['message-body'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: direct_chat_module_scss_1.default.sender, children: senderName }), (0, jsx_runtime_1.jsx)(components_1.View, { className: direct_chat_module_scss_1.default.bubble, children: message.messageType === 'image' && ((_b = (_a = message.attachments) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.url) ? ((0, jsx_runtime_1.jsx)(components_1.Image, { className: direct_chat_module_scss_1.default['message-image'], src: getAssetUrl(message.attachments[0].url), mode: 'aspectFill' })) : message.messageType === 'video' && ((_d = (_c = message.attachments) === null || _c === void 0 ? void 0 : _c[0]) === null || _d === void 0 ? void 0 : _d.url) ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: direct_chat_module_scss_1.default['message-video'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: direct_chat_module_scss_1.default['video-label'], children: "\u89C6\u9891\u6D88\u606F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: direct_chat_module_scss_1.default['video-url'], children: message.attachments[0].url })] })) : message.messageType === 'voice' ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: direct_chat_module_scss_1.default['voice-message'], onClick: () => playVoiceMessage(message), children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: direct_chat_module_scss_1.default['voice-play'], children: "\u25B6" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: direct_chat_module_scss_1.default['voice-duration'], children: [((_f = (_e = message.attachments) === null || _e === void 0 ? void 0 : _e[0]) === null || _f === void 0 ? void 0 : _f.duration) || 1, "\""] })] })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: direct_chat_module_scss_1.default.content, children: message.content })) }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: direct_chat_module_scss_1.default.meta, children: [(0, format_1.formatTimeOnly)(message.createdAt), " ", mine ? statusText(message.status) : ''] })] }), mine && renderAvatar(senderAvatar, senderName)] }, message.id));
                    })] }), false && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: direct_chat_module_scss_1.default.composer, children: [(0, jsx_runtime_1.jsx)(components_1.Button, { className: direct_chat_module_scss_1.default['media-btn'], onClick: () => setMediaPanelOpen(value => !value), children: mediaPanelOpen ? '×' : '+' }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: direct_chat_module_scss_1.default.input, placeholder: blocked ? '已拉黑，不能发送消息' : '输入消息', value: input, disabled: blocked, confirmType: 'send', onInput: event => setInput(event.detail.value), onConfirm: handleSend }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: direct_chat_module_scss_1.default['send-btn'], disabled: !input.trim() || Boolean(setupError) || blocked, onClick: handleSend, children: "\u53D1\u9001" })] })), (0, jsx_runtime_1.jsx)(ChatComposer_1.default, { value: input, disabled: Boolean(setupError) || blocked, sending: sending, placeholder: blocked ? '已拉黑，不能发送消息' : '输入消息', onChange: setInput, onSendText: handleSend, onSendImage: handleSendImage, onSendVoice: sendVoiceMessage })] }));
    function getSenderName(senderId) {
        if (senderId === (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id)) {
            return (currentUser === null || currentUser === void 0 ? void 0 : currentUser.nickname) || '我';
        }
        return peerName || '麻友';
    }
    function getSenderAvatar(senderId) {
        if (senderId === (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id)) {
            return (currentUser === null || currentUser === void 0 ? void 0 : currentUser.avatar) || '';
        }
        return peerAvatar;
    }
    function renderAvatar(avatar, name) {
        if (avatar) {
            return (0, jsx_runtime_1.jsx)(components_1.Image, { className: direct_chat_module_scss_1.default.avatar, src: getAssetUrl(avatar), mode: 'aspectFill' });
        }
        return ((0, jsx_runtime_1.jsx)(components_1.View, { className: direct_chat_module_scss_1.default.avatar, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: name.charAt(0) || '麻' }) }));
    }
}
function upsertMessage(messages, nextMessage) {
    const index = messages.findIndex(message => message.id === nextMessage.id || (nextMessage.clientMessageId
        && message.clientMessageId === nextMessage.clientMessageId));
    if (index < 0) {
        return [...messages, nextMessage];
    }
    const copy = [...messages];
    copy[index] = nextMessage;
    return copy;
}
function connectionText(state) {
    const text = {
        connected: '已连接',
        disconnected: '已断开',
        reconnecting: '重连中',
        failed: '重连失败'
    };
    return text[state];
}
function statusText(status) {
    const text = {
        sending: '发送中',
        sent: '已发送',
        delivered: '已送达',
        read: '已读',
        failed: '发送失败',
        revoked: '已撤回'
    };
    return text[status] || '';
}
function getAssetUrl(url) {
    if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
        return url;
    }
    return `${request_1.default.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}
//# sourceMappingURL=direct-chat.js.map