"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = GameChatPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const im_1 = require("../../utils/im");
const format_1 = require("../../utils/format");
const ChatComposer_1 = require("../../components/ChatComposer");
const chat_module_scss_1 = require("./chat.module.scss");
function GameChatPage() {
    const router = (0, taro_1.useRouter)();
    const gameId = router.params.id || '';
    const socketRef = (0, react_1.useRef)(null);
    const participantIdsRef = (0, react_1.useRef)([]);
    const localStreamRef = (0, react_1.useRef)(null);
    const peerConnectionsRef = (0, react_1.useRef)({});
    const remoteAudiosRef = (0, react_1.useRef)({});
    const pendingVoiceSignalsRef = (0, react_1.useRef)([]);
    const activeCallRef = (0, react_1.useRef)(null);
    const channelIdRef = (0, react_1.useRef)('');
    const recorderManagerRef = (0, react_1.useRef)(null);
    const recordStartedAtRef = (0, react_1.useRef)(0);
    const recordingCancelledRef = (0, react_1.useRef)(false);
    const [game, setGame] = (0, react_1.useState)(null);
    const [channelId, setChannelId] = (0, react_1.useState)('');
    const [messages, setMessages] = (0, react_1.useState)([]);
    const [input, setInput] = (0, react_1.useState)('');
    const [composerMode, setComposerMode] = (0, react_1.useState)('text');
    const [recording, setRecording] = (0, react_1.useState)(false);
    const [mediaPanelOpen, setMediaPanelOpen] = (0, react_1.useState)(false);
    const [mediaUrl, setMediaUrl] = (0, react_1.useState)('');
    const [mediaType, setMediaType] = (0, react_1.useState)('image');
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [sending, setSending] = (0, react_1.useState)(false);
    const [setupError, setSetupError] = (0, react_1.useState)('');
    const [connectionState, setConnectionState] = (0, react_1.useState)('disconnected');
    const [activeCall, setActiveCallState] = (0, react_1.useState)(null);
    const [voiceState, setVoiceState] = (0, react_1.useState)('idle');
    const [voiceMuted, setVoiceMuted] = (0, react_1.useState)(false);
    const [voiceError, setVoiceError] = (0, react_1.useState)('');
    const currentUser = (0, react_1.useMemo)(() => taro_1.default.getStorageSync('userInfo'), []);
    const scrollIntoView = messages.length > 0 ? `message-${messages[messages.length - 1].id}` : '';
    (0, taro_1.useDidShow)(() => {
        if (gameId) {
            setupChat(gameId);
        }
    });
    (0, react_1.useEffect)(() => {
        return () => {
            var _a;
            (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.close();
            socketRef.current = null;
            cleanupVoiceSession();
        };
    }, []);
    (0, react_1.useEffect)(() => {
        channelIdRef.current = channelId;
    }, [channelId]);
    const setActiveCall = (call) => {
        activeCallRef.current = call;
        setActiveCallState(call);
    };
    const setupChat = async (id) => {
        var _a;
        try {
            setLoading(true);
            setSetupError('');
            setConnectionState('disconnected');
            const detail = await request_1.default.get(`/api/games/${id}`);
            setGame(detail);
            const participantIds = (detail.participants || []).map(item => item.userId);
            participantIdsRef.current = participantIds;
            const existing = await request_1.default.get(`/api/games/${id}/im-channel`);
            let nextChannelId = existing.imChannelId;
            if (!nextChannelId) {
                nextChannelId = await createAndBindChannel(id, detail, participantIds);
            }
            else {
                try {
                    await im_1.default.joinRoom(nextChannelId);
                }
                catch (error) {
                    console.warn('IM room missing, recreating room channel:', error);
                    nextChannelId = await createAndBindChannel(id, detail, participantIds, true);
                }
            }
            setChannelId(nextChannelId);
            const history = await im_1.default.listMessages(nextChannelId, 100);
            setMessages(history);
            connectSocket(nextChannelId);
        }
        catch (error) {
            console.error(error);
            (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.close();
            socketRef.current = null;
            setChannelId('');
            setSetupError(getChatSetupError(error));
            taro_1.default.showToast({ title: '进入聊天失败', icon: 'none' });
        }
        finally {
            setLoading(false);
        }
    };
    const connectSocket = (nextChannelId) => {
        var _a;
        (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.close();
        socketRef.current = (0, im_1.createImSocket)({
            onReconnectState: ({ state }) => setConnectionState(state),
            onReady: () => {
                var _a;
                (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.joinChannel(nextChannelId);
            },
            onMessage: (message) => {
                var _a;
                if (message.channelId !== nextChannelId)
                    return;
                setMessages(prev => upsertMessage(prev, message));
                if (message.senderId !== (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id)) {
                    (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.markRead(nextChannelId, message.id);
                }
            },
            onMessageStatus: ({ messageId, clientMessageId, status, updatedAt }) => {
                setMessages(prev => prev.map(message => message.id === messageId || (clientMessageId && message.clientMessageId === clientMessageId)
                    ? Object.assign(Object.assign({}, message), { status, updatedAt }) : message));
            },
            onMessageRead: ({ messageId, status, updatedAt }) => {
                setMessages(prev => prev.map(message => message.id === messageId ? Object.assign(Object.assign({}, message), { status, updatedAt }) : message));
            },
            onError: error => console.error('IM socket error:', error)
        });
    };
    const createAndBindChannel = async (id, detail, participantIds, replace = false) => {
        const channel = await im_1.default.createRoom({
            title: detail.title,
            participantIds,
            maxParticipants: detail.maxPlayers,
            metadata: {
                gameId: id,
                source: 'game-chat'
            }
        });
        await request_1.default.post(`/api/games/${id}/im-channel`, { imChannelId: channel.id, replace }, { showError: false });
        return channel.id;
    };
    const handleSend = async () => {
        var _a;
        const content = input.trim();
        if (!content || sending)
            return;
        if (!channelId) {
            if (gameId) {
                await setupChat(gameId);
            }
            return;
        }
        const clientMessageId = `local-${Date.now()}`;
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
        const nextChannelId = channelIdRef.current;
        if (!nextChannelId || sending)
            return;
        setSending(true);
        try {
            const fileUrl = await uploadImageFile(filePath);
            const clientMessageId = `image-${Date.now()}`;
            const localMessage = {
                id: clientMessageId,
                channelId: nextChannelId,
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
            (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.sendText(nextChannelId, {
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
    const handleSendMedia = async () => {
        var _a;
        const url = mediaUrl.trim();
        if (!url || sending || !channelId)
            return;
        const clientMessageId = `media-${Date.now()}`;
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
    const toggleComposerMode = () => {
        setComposerMode(prev => prev === 'text' ? 'voice' : 'text');
        setMediaPanelOpen(false);
    };
    const startVoiceRecord = () => {
        var _a, _b, _c, _d;
        if (!channelId) {
            taro_1.default.showToast({ title: '聊天通道未连接', icon: 'none' });
            return;
        }
        const recorder = getRecorderManager();
        if (!recorder) {
            taro_1.default.showToast({ title: '当前端暂不支持录音', icon: 'none' });
            return;
        }
        (_a = recorder.offStop) === null || _a === void 0 ? void 0 : _a.call(recorder);
        (_b = recorder.offError) === null || _b === void 0 ? void 0 : _b.call(recorder);
        (_c = recorder.onStop) === null || _c === void 0 ? void 0 : _c.call(recorder, (result) => {
            void handleVoiceRecordStop(result);
        });
        (_d = recorder.onError) === null || _d === void 0 ? void 0 : _d.call(recorder, (error) => {
            console.error(error);
            setRecording(false);
            taro_1.default.showToast({ title: '录音失败，请重试', icon: 'none' });
        });
        recordingCancelledRef.current = false;
        recordStartedAtRef.current = Date.now();
        setRecording(true);
        try {
            recorder.start({
                duration: 60000,
                sampleRate: 16000,
                numberOfChannels: 1,
                encodeBitRate: 24000,
                format: 'mp3'
            });
        }
        catch (error) {
            console.error(error);
            setRecording(false);
            taro_1.default.showToast({ title: '录音启动失败', icon: 'none' });
        }
    };
    const stopVoiceRecord = () => {
        var _a;
        if (!recording)
            return;
        (_a = getRecorderManager()) === null || _a === void 0 ? void 0 : _a.stop();
    };
    const cancelVoiceRecord = () => {
        var _a;
        if (!recording)
            return;
        recordingCancelledRef.current = true;
        (_a = getRecorderManager()) === null || _a === void 0 ? void 0 : _a.stop();
    };
    const handleVoiceRecordStop = async (result) => {
        setRecording(false);
        if (recordingCancelledRef.current) {
            recordingCancelledRef.current = false;
            return;
        }
        const durationMs = Date.now() - recordStartedAtRef.current;
        if (!(result === null || result === void 0 ? void 0 : result.tempFilePath) || durationMs < 800) {
            taro_1.default.showToast({ title: '说话时间太短', icon: 'none' });
            return;
        }
        await sendVoiceMessage(result.tempFilePath, Math.max(1, Math.round(durationMs / 1000)));
    };
    const sendVoiceMessage = async (filePath, duration) => {
        var _a;
        const nextChannelId = channelIdRef.current;
        if (!nextChannelId || sending)
            return;
        setSending(true);
        try {
            const fileUrl = await uploadVoiceFile(filePath, duration);
            const clientMessageId = `voice-${Date.now()}`;
            const localMessage = {
                id: clientMessageId,
                channelId: nextChannelId,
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
            (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.sendText(nextChannelId, {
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
    const getRecorderManager = () => {
        var _a, _b;
        if (recorderManagerRef.current) {
            return recorderManagerRef.current;
        }
        const manager = (_b = (_a = taro_1.default).getRecorderManager) === null || _b === void 0 ? void 0 : _b.call(_a);
        recorderManagerRef.current = manager || null;
        return recorderManagerRef.current;
    };
    const handleVoiceToggle = async () => {
        if (activeCallRef.current) {
            await endVoiceCall(activeCallRef.current.id);
            return;
        }
        if (!channelId) {
            taro_1.default.showToast({ title: '聊天通道未连接', icon: 'none' });
            if (gameId) {
                await setupChat(gameId);
            }
            return;
        }
        if (!isBrowserVoiceSupported()) {
            taro_1.default.showToast({ title: '当前端暂不支持语音通话', icon: 'none' });
            return;
        }
        const peerIds = getVoicePeerIds();
        if (peerIds.length === 0) {
            taro_1.default.showToast({ title: '暂无可通话的麻友', icon: 'none' });
            return;
        }
        try {
            setVoiceState('starting');
            setVoiceError('');
            const stream = await ensureLocalVoiceStream();
            const call = await im_1.default.createCall(channelId);
            setActiveCall(call);
            await Promise.all(peerIds.map(peerId => createOfferForPeer(call, peerId, stream)));
            setVoiceState('connected');
        }
        catch (error) {
            console.error(error);
            setVoiceError(getVoiceError(error));
            cleanupVoiceSession();
            taro_1.default.showToast({ title: '语音发起失败', icon: 'none' });
        }
    };
    const goToGameDetail = () => {
        if (!gameId)
            return;
        taro_1.default.navigateTo({ url: `/pages/games/detail?id=${gameId}` });
    };
    const handleVoiceCallStarted = (call) => {
        if (call.createdBy === (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id)) {
            setActiveCall(call);
            return;
        }
        if (activeCallRef.current && activeCallRef.current.id !== call.id) {
            return;
        }
        setActiveCall(call);
        setVoiceState('ringing');
        setVoiceError('');
        taro_1.default.showModal({
            title: '语音通话',
            content: `${getUserName(call.createdBy)} 发起了语音通话`,
            confirmText: '接听',
            cancelText: '拒绝'
        }).then(async (result) => {
            if (result.confirm) {
                await acceptVoiceCall(call);
            }
            else {
                await endVoiceCall(call.id);
            }
        });
    };
    const handleVoiceCallEnded = (call) => {
        var _a;
        if (((_a = activeCallRef.current) === null || _a === void 0 ? void 0 : _a.id) !== call.id)
            return;
        cleanupVoiceSession();
        taro_1.default.showToast({ title: '语音已结束', icon: 'none' });
    };
    const acceptVoiceCall = async (call) => {
        try {
            setVoiceState('starting');
            setVoiceError('');
            setActiveCall(call);
            await ensureLocalVoiceStream();
            await flushPendingVoiceSignals(call.id);
            setVoiceState('connected');
        }
        catch (error) {
            console.error(error);
            setVoiceError(getVoiceError(error));
            await endVoiceCall(call.id);
            taro_1.default.showToast({ title: '接听失败', icon: 'none' });
        }
    };
    const endVoiceCall = async (callId) => {
        try {
            setVoiceState('ending');
            await im_1.default.endCall(callId);
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '结束通话失败', icon: 'none' });
        }
        finally {
            cleanupVoiceSession();
        }
    };
    const handleVoiceSignal = async (signal) => {
        if (signal.targetUserId !== (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id))
            return;
        const call = activeCallRef.current;
        if (!call || call.id !== signal.callId || !localStreamRef.current) {
            pendingVoiceSignalsRef.current.push(signal);
            return;
        }
        try {
            await applyVoiceSignal(call, signal);
        }
        catch (error) {
            console.error('Voice signal failed:', error);
            setVoiceError(getVoiceError(error));
        }
    };
    const flushPendingVoiceSignals = async (callId) => {
        const pending = pendingVoiceSignalsRef.current;
        pendingVoiceSignalsRef.current = [];
        for (const signal of pending) {
            if (signal.callId === callId) {
                await handleVoiceSignal(signal);
            }
            else {
                pendingVoiceSignalsRef.current.push(signal);
            }
        }
    };
    const applyVoiceSignal = async (call, signal) => {
        const stream = await ensureLocalVoiceStream();
        const pc = getPeerConnection(signal.fromUserId, call, stream);
        if (signal.signalType === 'offer') {
            await pc.setRemoteDescription(createSessionDescription(signal.payload));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendVoiceSignal(call, signal.fromUserId, 'answer', pickSessionDescription(answer));
            setVoiceState('connected');
            return;
        }
        if (signal.signalType === 'answer') {
            await pc.setRemoteDescription(createSessionDescription(signal.payload));
            setVoiceState('connected');
            return;
        }
        if (signal.signalType === 'ice-candidate' && signal.payload) {
            await pc.addIceCandidate(createIceCandidate(signal.payload));
            return;
        }
    };
    const createOfferForPeer = async (call, peerId, stream) => {
        const pc = getPeerConnection(peerId, call, stream);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        sendVoiceSignal(call, peerId, 'offer', pickSessionDescription(offer));
    };
    const getPeerConnection = (peerId, call, stream) => {
        if (peerConnectionsRef.current[peerId]) {
            return peerConnectionsRef.current[peerId];
        }
        const PeerConnection = globalThis.RTCPeerConnection;
        const pc = new PeerConnection({
            iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
        });
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
        pc.onicecandidate = (event) => {
            if (!event.candidate)
                return;
            sendVoiceSignal(call, peerId, 'ice-candidate', pickIceCandidate(event.candidate));
        };
        pc.ontrack = (event) => {
            var _a;
            const remoteStream = (_a = event.streams) === null || _a === void 0 ? void 0 : _a[0];
            if (remoteStream) {
                remoteAudiosRef.current[peerId] = attachRemoteAudio(peerId, remoteStream);
            }
        };
        pc.onconnectionstatechange = () => {
            if (pc.connectionState === 'connected') {
                setVoiceState('connected');
            }
            if (pc.connectionState === 'failed') {
                setVoiceError('语音连接失败，请挂断后重试。');
            }
        };
        peerConnectionsRef.current[peerId] = pc;
        return pc;
    };
    const ensureLocalVoiceStream = async () => {
        var _a;
        if (localStreamRef.current) {
            return localStreamRef.current;
        }
        const mediaDevices = (_a = globalThis.navigator) === null || _a === void 0 ? void 0 : _a.mediaDevices;
        const stream = await mediaDevices.getUserMedia({ audio: true, video: false });
        localStreamRef.current = stream;
        return stream;
    };
    const sendVoiceSignal = (call, targetUserId, signalType, payload) => {
        var _a;
        (_a = socketRef.current) === null || _a === void 0 ? void 0 : _a.sendVoiceSignal({
            channelId: call.channelId,
            callId: call.id,
            targetUserId,
            signalType,
            payload
        });
    };
    const toggleVoiceMute = () => {
        var _a, _b;
        const nextMuted = !voiceMuted;
        (_b = (_a = localStreamRef.current) === null || _a === void 0 ? void 0 : _a.getAudioTracks) === null || _b === void 0 ? void 0 : _b.call(_a).forEach((track) => {
            track.enabled = !nextMuted;
        });
        setVoiceMuted(nextMuted);
        const call = activeCallRef.current;
        if (call) {
            getVoicePeerIds().forEach(peerId => {
                sendVoiceSignal(call, peerId, nextMuted ? 'mute' : 'unmute', { muted: nextMuted });
            });
        }
    };
    const cleanupVoiceSession = () => {
        var _a, _b;
        Object.values(peerConnectionsRef.current).forEach((pc) => { var _a; return (_a = pc.close) === null || _a === void 0 ? void 0 : _a.call(pc); });
        peerConnectionsRef.current = {};
        (_b = (_a = localStreamRef.current) === null || _a === void 0 ? void 0 : _a.getTracks) === null || _b === void 0 ? void 0 : _b.call(_a).forEach((track) => { var _a; return (_a = track.stop) === null || _a === void 0 ? void 0 : _a.call(track); });
        localStreamRef.current = null;
        Object.values(remoteAudiosRef.current).forEach((audio) => { var _a; return (_a = audio.remove) === null || _a === void 0 ? void 0 : _a.call(audio); });
        remoteAudiosRef.current = {};
        pendingVoiceSignalsRef.current = [];
        setActiveCall(null);
        setVoiceState('idle');
        setVoiceMuted(false);
    };
    const getVoicePeerIds = () => {
        const ids = participantIdsRef.current.length
            ? participantIdsRef.current
            : ((game === null || game === void 0 ? void 0 : game.participants) || []).map(item => item.userId);
        return ids.filter(id => id && id !== (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id));
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: chat_module_scss_1.default.loading, children: "\u6B63\u5728\u8FDB\u5165\u804A\u5929..." });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: chat_module_scss_1.default['chat-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: chat_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: chat_module_scss_1.default['header-main'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default.title, children: (game === null || game === void 0 ? void 0 : game.title) || '对局聊天' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default.subtitle, children: connectionText(connectionState) })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: chat_module_scss_1.default['header-actions'], children: (0, jsx_runtime_1.jsx)(components_1.View, { className: chat_module_scss_1.default['detail-btn'], onClick: goToGameDetail, children: "\u8BE6\u60C5" }) })] }), (0, jsx_runtime_1.jsx)(components_1.ScrollView, { className: chat_module_scss_1.default['message-list'], scrollY: true, scrollIntoView: scrollIntoView, children: setupError ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: chat_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default['empty-title'], children: "\u804A\u5929\u901A\u9053\u6682\u65F6\u4E0D\u53EF\u7528" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default['empty-desc'], children: setupError }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: chat_module_scss_1.default['retry-btn'], onClick: () => gameId && setupChat(gameId), children: "\u91CD\u8BD5\u8FDE\u63A5" })] })) : messages.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: chat_module_scss_1.default['empty-state'], children: "\u8FD8\u6CA1\u6709\u6D88\u606F\uFF0C\u5148\u6253\u4E2A\u62DB\u547C\u5427" })) : messages.map(message => {
                    var _a, _b, _c, _d, _e, _f;
                    const mine = message.senderId === (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id);
                    const sender = getUserProfile(message.senderId);
                    const senderName = getUserName(message.senderId);
                    return ((0, jsx_runtime_1.jsxs)(components_1.View, { id: `message-${message.id}`, className: `${chat_module_scss_1.default['message-row']} ${mine ? chat_module_scss_1.default.mine : chat_module_scss_1.default.other}`, children: [!mine && renderAvatar(sender, senderName), (0, jsx_runtime_1.jsxs)(components_1.View, { className: chat_module_scss_1.default['message-body'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default.sender, children: senderName }), (0, jsx_runtime_1.jsx)(components_1.View, { className: chat_module_scss_1.default.bubble, children: message.messageType === 'image' && ((_b = (_a = message.attachments) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.url) ? ((0, jsx_runtime_1.jsx)(components_1.Image, { className: chat_module_scss_1.default['message-image'], src: getAssetUrl(message.attachments[0].url), mode: 'aspectFill' })) : message.messageType === 'video' && ((_d = (_c = message.attachments) === null || _c === void 0 ? void 0 : _c[0]) === null || _d === void 0 ? void 0 : _d.url) ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: chat_module_scss_1.default['message-video'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default['video-label'], children: "\u89C6\u9891\u6D88\u606F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default['video-url'], children: message.attachments[0].url })] })) : message.messageType === 'voice' ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: chat_module_scss_1.default['voice-message'], onClick: () => playVoiceMessage(message), children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default['voice-play'], children: "\u25B6" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: chat_module_scss_1.default['voice-duration'], children: [((_f = (_e = message.attachments) === null || _e === void 0 ? void 0 : _e[0]) === null || _f === void 0 ? void 0 : _f.duration) || 1, "\""] })] })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default.content, children: message.content })) }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: chat_module_scss_1.default.meta, children: [(0, format_1.formatTimeOnly)(message.createdAt), " ", mine ? statusText(message.status) : ''] })] }), mine && renderAvatar(sender, senderName)] }, message.id));
                }) }), false && recording && ((0, jsx_runtime_1.jsx)(components_1.View, { className: chat_module_scss_1.default['recording-mask'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: chat_module_scss_1.default['recording-panel'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default['recording-icon'], children: "\u25CF" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default['recording-title'], children: "\u6B63\u5728\u8BF4\u8BDD" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: chat_module_scss_1.default['recording-desc'], children: "\u677E\u5F00\u53D1\u9001\uFF0C\u4E0A\u6ED1\u53D6\u6D88" })] }) })), false && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: chat_module_scss_1.default.composer, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: chat_module_scss_1.default['composer-icon-btn'], onClick: toggleComposerMode, children: composerMode === 'voice' ? '键盘' : '语音' }), composerMode === 'voice' ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${chat_module_scss_1.default['voice-hold-btn']} ${recording ? chat_module_scss_1.default.recording : ''}`, onTouchStart: startVoiceRecord, onTouchEnd: stopVoiceRecord, onTouchCancel: cancelVoiceRecord, children: recording ? '松开发送' : '按住 说话' })) : ((0, jsx_runtime_1.jsx)(components_1.Input, { className: chat_module_scss_1.default.input, placeholder: '\u8F93\u5165\u6D88\u606F', value: input, confirmType: 'send', onInput: event => setInput(event.detail.value), onConfirm: handleSend })), composerMode === 'text' && input.trim() ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: chat_module_scss_1.default['send-btn'], onClick: handleSend, children: channelId ? '发送' : '重试' })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: chat_module_scss_1.default['composer-icon-btn'], onClick: () => setMediaPanelOpen(value => !value), children: "+" }))] })), (0, jsx_runtime_1.jsx)(ChatComposer_1.default, { value: input, disabled: Boolean(setupError), sending: sending, onChange: setInput, onSendText: handleSend, onSendImage: handleSendImage, onSendVoice: sendVoiceMessage })] }));
    function getUserName(userId) {
        const profile = getUserProfile(userId);
        return (profile === null || profile === void 0 ? void 0 : profile.nickname) || (userId === (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id) ? '我' : '麻友');
    }
    function getUserProfile(userId) {
        var _a;
        if (userId === (currentUser === null || currentUser === void 0 ? void 0 : currentUser.id)) {
            return currentUser;
        }
        const participant = (_a = game === null || game === void 0 ? void 0 : game.participants) === null || _a === void 0 ? void 0 : _a.find(item => item.userId === userId);
        return (participant === null || participant === void 0 ? void 0 : participant.user) || null;
    }
    function renderAvatar(user, name) {
        if (user === null || user === void 0 ? void 0 : user.avatar) {
            return (0, jsx_runtime_1.jsx)(components_1.Image, { className: chat_module_scss_1.default.avatar, src: getAssetUrl(user.avatar), mode: 'aspectFill' });
        }
        return ((0, jsx_runtime_1.jsx)(components_1.View, { className: chat_module_scss_1.default.avatar, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: name.charAt(0) || '麻' }) }));
    }
}
function isBrowserVoiceSupported() {
    var _a, _b;
    return Boolean((_b = (_a = globalThis.navigator) === null || _a === void 0 ? void 0 : _a.mediaDevices) === null || _b === void 0 ? void 0 : _b.getUserMedia)
        && typeof globalThis.RTCPeerConnection !== 'undefined';
}
function attachRemoteAudio(peerId, stream) {
    const browserDocument = globalThis.document;
    const browserWindow = globalThis.window;
    if (!browserDocument || !browserWindow)
        return null;
    const audioMap = browserWindow.__majiangImRemoteAudios || {};
    let audio = audioMap[peerId];
    if (!audio) {
        audio = browserDocument.createElement('audio');
        audio.autoplay = true;
        audio.playsInline = true;
        audio.style.display = 'none';
        browserDocument.body.appendChild(audio);
        audioMap[peerId] = audio;
        browserWindow.__majiangImRemoteAudios = audioMap;
    }
    audio.srcObject = stream;
    return audio;
}
function pickSessionDescription(description) {
    return {
        type: description.type,
        sdp: description.sdp
    };
}
function createSessionDescription(payload) {
    const SessionDescription = globalThis.RTCSessionDescription;
    return SessionDescription ? new SessionDescription(payload) : payload;
}
function pickIceCandidate(candidate) {
    return candidate.toJSON ? candidate.toJSON() : {
        candidate: candidate.candidate,
        sdpMid: candidate.sdpMid,
        sdpMLineIndex: candidate.sdpMLineIndex
    };
}
function createIceCandidate(payload) {
    const IceCandidate = globalThis.RTCIceCandidate;
    return IceCandidate ? new IceCandidate(payload) : payload;
}
function voiceStateText(state) {
    const text = {
        idle: '语音未开始',
        starting: '正在连接语音',
        ringing: '等待接听',
        connected: '语音通话中',
        ending: '正在结束'
    };
    return text[state];
}
function getVoiceError(error) {
    const message = error instanceof Error ? error.message : String(error || '');
    if (/permission|denied|NotAllowed/i.test(message)) {
        return '麦克风权限被拒绝，请允许浏览器使用麦克风。';
    }
    if (/not found|device/i.test(message)) {
        return '没有找到可用麦克风。';
    }
    return message || '语音连接失败，请稍后重试。';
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
function getChatSetupError(error) {
    const message = error instanceof Error ? error.message : String(error || '');
    if (/fail|refused|network|timeout|request/i.test(message)) {
        return 'IM 服务没有连上，请确认独立 IM 服务已运行，或稍后再试。';
    }
    return message || '创建房间聊天通道失败，请稍后重试。';
}
function getAssetUrl(url) {
    if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
        return url;
    }
    return `${request_1.default.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}
//# sourceMappingURL=chat.js.map