"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.imApi = void 0;
exports.createImSocket = createImSocket;
const taro_1 = require("@tarojs/taro");
const runtimeEnv = getRuntimeEnv();
const isH5 = runtimeEnv.TARO_ENV === 'h5';
const defaultHttpBaseUrl = getDefaultImHttpBaseUrl(isH5);
const IM_HTTP_BASE_URL = runtimeEnv.TARO_APP_IM_HTTP_URL || defaultHttpBaseUrl;
const IM_WS_BASE_URL = runtimeEnv.TARO_APP_IM_WS_URL || getDefaultImWsBaseUrl(isH5, IM_HTTP_BASE_URL);
const IM_KEY = runtimeEnv.TARO_APP_IM_KEY || 'majiang-local-im-key';
exports.imApi = {
    listChannels() {
        return requestIm('/api/im/channels');
    },
    getChannel(channelId) {
        return requestIm(`/api/im/channels/${channelId}`);
    },
    createRoom(data) {
        return requestIm('/api/im/rooms', {
            method: 'POST',
            data,
        });
    },
    createDirectChannel(data) {
        return requestIm('/api/im/direct-channels', {
            method: 'POST',
            data,
        });
    },
    listDirectGreetings(direction = 'incoming') {
        return requestIm('/api/im/direct-greetings', {
            data: { direction },
        });
    },
    createDirectGreeting(data) {
        return requestIm('/api/im/direct-greetings', {
            method: 'POST',
            data,
        });
    },
    respondDirectGreeting(requestId, action) {
        return requestIm(`/api/im/direct-greetings/${requestId}/respond`, {
            method: 'POST',
            data: { action },
        });
    },
    getPrivacySettings() {
        return requestIm('/api/im/privacy');
    },
    updatePrivacySettings(data) {
        return requestIm('/api/im/privacy', {
            method: 'POST',
            data,
        });
    },
    listBlockedUsers() {
        return requestIm('/api/im/blocked-users');
    },
    blockUser(data) {
        return requestIm('/api/im/blocked-users', {
            method: 'POST',
            data,
        });
    },
    unblockUser(targetUserId) {
        return requestIm(`/api/im/blocked-users/${targetUserId}`, {
            method: 'DELETE',
        });
    },
    joinRoom(channelId) {
        return requestIm(`/api/im/rooms/${channelId}/join`, {
            method: 'POST',
        });
    },
    leaveRoom(channelId) {
        return requestIm(`/api/im/rooms/${channelId}/leave`, {
            method: 'POST',
        });
    },
    listMessages(channelId, limit = 50) {
        return requestIm(`/api/im/channels/${channelId}/messages`, {
            data: { limit },
        });
    },
    sendMessage(channelId, data) {
        return requestIm(`/api/im/channels/${channelId}/messages`, {
            method: 'POST',
            data,
        });
    },
    markMessageRead(channelId, messageId) {
        return requestIm(`/api/im/channels/${channelId}/messages/read`, {
            method: 'POST',
            data: { messageId },
        });
    },
    revokeMessage(channelId, messageId) {
        return requestIm(`/api/im/channels/${channelId}/messages/${messageId}`, {
            method: 'DELETE',
        });
    },
    createMediaUpload(channelId, data) {
        return requestIm(`/api/im/channels/${channelId}/media-upload`, {
            method: 'POST',
            data,
        });
    },
    createCall(channelId) {
        return requestIm(`/api/im/channels/${channelId}/calls`, {
            method: 'POST',
        });
    },
    endCall(callId) {
        return requestIm(`/api/im/calls/${callId}/end`, {
            method: 'POST',
        });
    },
};
function createImSocket(handlers = {}, options = {}) {
    var _a, _b, _c;
    const autoReconnect = options.autoReconnect !== false;
    const maxReconnectAttempts = (_a = options.maxReconnectAttempts) !== null && _a !== void 0 ? _a : 8;
    const reconnectBaseDelayMs = (_b = options.reconnectBaseDelayMs) !== null && _b !== void 0 ? _b : 1000;
    const heartbeatIntervalMs = (_c = options.heartbeatIntervalMs) !== null && _c !== void 0 ? _c : 25000;
    const joinedChannelIds = new Set();
    let socketTask = null;
    let reconnectAttempts = 0;
    let reconnectTimer;
    let heartbeatTimer;
    let manuallyClosed = false;
    let socketVersion = 0;
    const connect = () => {
        var _a, _b;
        const userId = getImUserId();
        if (!userId) {
            (_a = handlers.onError) === null || _a === void 0 ? void 0 : _a.call(handlers, new Error('Missing IM user id'));
            (_b = handlers.onReconnectState) === null || _b === void 0 ? void 0 : _b.call(handlers, { state: 'failed', attempt: reconnectAttempts });
            return;
        }
        const currentVersion = socketVersion + 1;
        socketVersion = currentVersion;
        socketTask = taro_1.default.connectSocket({
            url: `${IM_WS_BASE_URL}/realtime?key=${encodeURIComponent(IM_KEY)}&userId=${encodeURIComponent(userId)}`,
            success: () => undefined,
            fail: (error) => {
                var _a;
                (_a = handlers.onError) === null || _a === void 0 ? void 0 : _a.call(handlers, error);
                scheduleReconnect();
            },
        });
        resolveSocketTask(socketTask)
            .then((task) => {
            if (currentVersion !== socketVersion || manuallyClosed)
                return;
            task.onMessage((result) => {
                handleSocketMessage(String(result.data));
            });
            task.onError((error) => {
                var _a;
                (_a = handlers.onError) === null || _a === void 0 ? void 0 : _a.call(handlers, error);
            });
            task.onClose(() => {
                var _a, _b;
                stopHeartbeat();
                (_a = handlers.onClose) === null || _a === void 0 ? void 0 : _a.call(handlers);
                if (!manuallyClosed) {
                    (_b = handlers.onReconnectState) === null || _b === void 0 ? void 0 : _b.call(handlers, { state: 'disconnected', attempt: reconnectAttempts });
                    scheduleReconnect();
                }
            });
        })
            .catch((error) => {
            var _a;
            (_a = handlers.onError) === null || _a === void 0 ? void 0 : _a.call(handlers, error);
            scheduleReconnect();
        });
    };
    const handleSocketMessage = (rawData) => {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o;
        try {
            const payload = JSON.parse(rawData);
            if (payload.event === 'connection.ready') {
                reconnectAttempts = 0;
                (_a = handlers.onReconnectState) === null || _a === void 0 ? void 0 : _a.call(handlers, { state: 'connected', attempt: 0 });
                (_b = handlers.onReady) === null || _b === void 0 ? void 0 : _b.call(handlers, payload.data);
                joinedChannelIds.forEach(channelId => sendSocketEvent(socketTask, 'channel.join', { channelId }));
                startHeartbeat();
                return;
            }
            if (payload.event === 'connection.pong') {
                (_c = handlers.onPong) === null || _c === void 0 ? void 0 : _c.call(handlers, payload.data);
                return;
            }
            if (payload.event === 'message.created') {
                (_d = handlers.onMessage) === null || _d === void 0 ? void 0 : _d.call(handlers, payload.data);
                return;
            }
            if (payload.event === 'message.status') {
                (_e = handlers.onMessageStatus) === null || _e === void 0 ? void 0 : _e.call(handlers, payload.data);
                return;
            }
            if (payload.event === 'message.read') {
                (_f = handlers.onMessageRead) === null || _f === void 0 ? void 0 : _f.call(handlers, payload.data);
                return;
            }
            if (payload.event === 'message.revoked') {
                (_g = handlers.onMessageRevoked) === null || _g === void 0 ? void 0 : _g.call(handlers, payload.data);
                return;
            }
            if (payload.event.startsWith('direct.greeting.')) {
                (_h = handlers.onDirectGreeting) === null || _h === void 0 ? void 0 : _h.call(handlers, payload.event, payload.data);
                return;
            }
            if (payload.event === 'voice.call.started') {
                (_j = handlers.onVoiceCallStarted) === null || _j === void 0 ? void 0 : _j.call(handlers, payload.data);
                return;
            }
            if (payload.event === 'voice.call.ended') {
                (_k = handlers.onVoiceCallEnded) === null || _k === void 0 ? void 0 : _k.call(handlers, payload.data);
                return;
            }
            if (payload.event === 'voice.signal') {
                (_l = handlers.onVoiceSignal) === null || _l === void 0 ? void 0 : _l.call(handlers, payload.data);
                return;
            }
            (_m = handlers.onChannelEvent) === null || _m === void 0 ? void 0 : _m.call(handlers, payload.event, payload.data);
        }
        catch (error) {
            (_o = handlers.onError) === null || _o === void 0 ? void 0 : _o.call(handlers, error);
        }
    };
    const scheduleReconnect = () => {
        var _a, _b;
        if (!autoReconnect || manuallyClosed || reconnectTimer) {
            return;
        }
        reconnectAttempts += 1;
        if (reconnectAttempts > maxReconnectAttempts) {
            (_a = handlers.onReconnectState) === null || _a === void 0 ? void 0 : _a.call(handlers, { state: 'failed', attempt: reconnectAttempts });
            return;
        }
        const nextDelayMs = Math.min(reconnectBaseDelayMs * 2 ** (reconnectAttempts - 1), 15000);
        (_b = handlers.onReconnectState) === null || _b === void 0 ? void 0 : _b.call(handlers, { state: 'reconnecting', attempt: reconnectAttempts, nextDelayMs });
        reconnectTimer = setTimeout(() => {
            reconnectTimer = undefined;
            connect();
        }, nextDelayMs);
    };
    const startHeartbeat = () => {
        stopHeartbeat();
        heartbeatTimer = setInterval(() => {
            sendSocketEvent(socketTask, 'connection.ping', { nonce: `${Date.now()}` });
        }, heartbeatIntervalMs);
    };
    const stopHeartbeat = () => {
        if (heartbeatTimer) {
            clearInterval(heartbeatTimer);
            heartbeatTimer = undefined;
        }
    };
    connect();
    return {
        joinChannel(channelId) {
            joinedChannelIds.add(channelId);
            sendSocketEvent(socketTask, 'channel.join', { channelId });
        },
        leaveChannel(channelId) {
            joinedChannelIds.delete(channelId);
            sendSocketEvent(socketTask, 'channel.leave', { channelId });
        },
        sendText(channelId, data) {
            sendSocketEvent(socketTask, 'message.send', Object.assign({ channelId }, data));
        },
        markRead(channelId, messageId) {
            sendSocketEvent(socketTask, 'message.read', {
                channelId,
                messageId,
            });
        },
        setTyping(channelId, isTyping) {
            sendSocketEvent(socketTask, 'typing', {
                channelId,
                isTyping,
            });
        },
        startCall(channelId) {
            sendSocketEvent(socketTask, 'voice.call.start', { channelId });
        },
        endCall(callId) {
            sendSocketEvent(socketTask, 'voice.call.end', { callId });
        },
        sendVoiceSignal(data) {
            sendSocketEvent(socketTask, 'voice.signal', data);
        },
        close() {
            manuallyClosed = true;
            socketVersion += 1;
            stopHeartbeat();
            if (reconnectTimer) {
                clearTimeout(reconnectTimer);
                reconnectTimer = undefined;
            }
            closeSocketTask(socketTask);
        },
    };
}
async function requestIm(path, options = {}) {
    const method = options.method || 'GET';
    const userId = getImUserId();
    if (!userId) {
        throw new Error('Missing IM user id');
    }
    const url = method === 'GET' ? buildUrl(path, options.data) : `${IM_HTTP_BASE_URL}${path}`;
    const response = await taro_1.default.request({
        url,
        method,
        data: method === 'GET' ? undefined : options.data,
        header: {
            'X-IM-Key': IM_KEY,
            'X-IM-User-Id': userId,
            'Content-Type': 'application/json',
        },
    });
    if (response.statusCode >= 400) {
        const data = response.data;
        throw new Error(data.message || data.error || 'IM request failed');
    }
    return response.data;
}
function sendSocketEvent(socketTask, event, data) {
    resolveSocketTask(socketTask).then((task) => task.send({
        data: JSON.stringify({ event, data }),
    }))
        .catch(() => undefined);
}
function closeSocketTask(socketTask) {
    resolveSocketTask(socketTask)
        .then((task) => task.close({}))
        .catch(() => undefined);
}
function resolveSocketTask(socketTask) {
    if (!socketTask) {
        return Promise.reject(new Error('Socket is not connected'));
    }
    if (typeof socketTask.then === 'function') {
        return socketTask;
    }
    return Promise.resolve(socketTask);
}
function buildUrl(path, data) {
    if (!data || Object.keys(data).length === 0) {
        return `${IM_HTTP_BASE_URL}${path}`;
    }
    const params = new URLSearchParams();
    Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            params.append(key, String(value));
        }
    });
    const queryString = params.toString();
    return queryString ? `${IM_HTTP_BASE_URL}${path}?${queryString}` : `${IM_HTTP_BASE_URL}${path}`;
}
function toWsUrl(httpUrl) {
    return httpUrl.replace(/^http/, 'ws');
}
function getDefaultImHttpBaseUrl(isH5Runtime) {
    return isH5Runtime ? getBrowserProxyBaseUrl('im-api', 'http') : 'http://localhost:3002';
}
function getDefaultImWsBaseUrl(isH5Runtime, httpBaseUrl) {
    return isH5Runtime ? getBrowserProxyBaseUrl('im-realtime', 'ws') : toWsUrl(httpBaseUrl);
}
function getBrowserProxyBaseUrl(path, protocol) {
    const browserWindow = globalThis.window;
    if (!browserWindow) {
        return '';
    }
    const browserProtocol = protocol === 'ws'
        ? browserWindow.location.protocol.replace(/^http/, 'ws')
        : browserWindow.location.protocol;
    return `${browserProtocol}//${browserWindow.location.host}/${path}`;
}
function getRuntimeEnv() {
    if (typeof process !== 'undefined' && process.env) {
        return process.env;
    }
    return {};
}
function getImUserId() {
    const userInfo = taro_1.default.getStorageSync('userInfo');
    return (userInfo === null || userInfo === void 0 ? void 0 : userInfo.id) || '';
}
exports.default = exports.imApi;
//# sourceMappingURL=im.js.map