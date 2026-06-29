"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ChatComposer;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const index_module_scss_1 = require("./index.module.scss");
const recentEmojis = ['😎', '👌', '😂', '👍', '🥺', '😁', '🤫', '😳'];
const emojis = [
    '🙂', '😢', '😍', '😳', '😎', '😭', '😴', '😬',
    '😌', '😖', '😡', '😠', '😉', '😁', '😱', '🙁',
    '🥺', '😆', '🥲', '🤭', '😊', '😮', '😋', '😇',
    '😅', '🤣', '😄', '😃', '😏', '🤔', '🙄', '😤'
];
function ChatComposer({ value, disabled = false, sending = false, placeholder = '输入消息', onChange, onSendText, onSendImage, onSendVoice }) {
    const [mode, setMode] = (0, react_1.useState)('text');
    const [panel, setPanel] = (0, react_1.useState)(null);
    const [recording, setRecording] = (0, react_1.useState)(false);
    const recorderManagerRef = (0, react_1.useRef)(null);
    const recordStartedAtRef = (0, react_1.useRef)(0);
    const recordingCancelledRef = (0, react_1.useRef)(false);
    const canSendText = value.trim().length > 0 && !disabled && !sending;
    const toggleMode = () => {
        setMode(prev => prev === 'text' ? 'voice' : 'text');
        setPanel(null);
    };
    const togglePanel = (nextPanel) => {
        setMode('text');
        setPanel(prev => prev === nextPanel ? null : nextPanel);
    };
    const appendEmoji = (emoji) => {
        onChange(`${value}${emoji}`);
    };
    const chooseImage = async (source) => {
        if (disabled || sending)
            return;
        try {
            const result = await taro_1.default.chooseImage({
                count: source === 'album' ? 9 : 1,
                sizeType: ['compressed'],
                sourceType: [source]
            });
            for (const filePath of result.tempFilePaths || []) {
                await onSendImage(filePath, source);
            }
            setPanel(null);
        }
        catch (error) {
            if (!isCancelError(error)) {
                console.error(error);
                taro_1.default.showToast({ title: '选择图片失败', icon: 'none' });
            }
        }
    };
    const startRecord = () => {
        var _a, _b, _c, _d;
        if (disabled || sending || !onSendVoice)
            return;
        const recorder = getRecorderManager();
        if (!recorder) {
            taro_1.default.showToast({ title: '当前端暂不支持录音', icon: 'none' });
            return;
        }
        (_a = recorder.offStop) === null || _a === void 0 ? void 0 : _a.call(recorder);
        (_b = recorder.offError) === null || _b === void 0 ? void 0 : _b.call(recorder);
        (_c = recorder.onStop) === null || _c === void 0 ? void 0 : _c.call(recorder, (result) => {
            void handleRecordStop(result);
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
    const stopRecord = () => {
        var _a;
        if (!recording)
            return;
        (_a = getRecorderManager()) === null || _a === void 0 ? void 0 : _a.stop();
    };
    const cancelRecord = () => {
        var _a;
        if (!recording)
            return;
        recordingCancelledRef.current = true;
        (_a = getRecorderManager()) === null || _a === void 0 ? void 0 : _a.stop();
    };
    const handleRecordStop = async (result) => {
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
        await (onSendVoice === null || onSendVoice === void 0 ? void 0 : onSendVoice(result.tempFilePath, Math.max(1, Math.round(durationMs / 1000))));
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
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default.composer, children: [recording && ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['recording-mask'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['recording-panel'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['recording-icon'], children: "\u25CF" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['recording-title'], children: "\u6B63\u5728\u8BF4\u8BDD" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['recording-desc'], children: "\u677E\u5F00\u53D1\u9001\uFF0C\u4E0A\u6ED1\u53D6\u6D88" })] }) })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default.bar, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['icon-btn'], onClick: toggleMode, children: mode === 'voice' ? ((0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['keyboard-icon'], children: "\u2328" })) : ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['mic-icon'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['mic-head'] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['mic-neck'] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['mic-base'] })] })) }), mode === 'voice' ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['voice-btn']} ${recording ? index_module_scss_1.default.recording : ''}`, onTouchStart: startRecord, onTouchEnd: stopRecord, onTouchCancel: cancelRecord, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: recording ? '松开 发送' : '按住 说话' }) })) : ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['input-wrap'], children: [(0, jsx_runtime_1.jsx)(components_1.Input, { className: index_module_scss_1.default.input, value: value, disabled: disabled, confirmType: 'send', placeholder: disabled ? '' : placeholder, onInput: event => onChange(event.detail.value), onConfirm: onSendText }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['mic-mark'], children: "\u2315" })] })), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['icon-btn']} ${panel === 'emoji' ? index_module_scss_1.default.active : ''}`, onClick: () => togglePanel('emoji'), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u263A" }) }), canSendText ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['send-btn'], onClick: onSendText, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u53D1\u9001" }) })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['icon-btn']} ${panel === 'more' ? index_module_scss_1.default.active : ''}`, onClick: () => togglePanel('more'), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\uFF0B" }) }))] }), panel === 'emoji' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['emoji-panel'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['emoji-tabs'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['emoji-tab'], children: "\u2315" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${index_module_scss_1.default['emoji-tab']} ${index_module_scss_1.default.active}`, children: "\u263A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['emoji-tab'], children: "\u2661" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['emoji-tab'], children: "\u270C" })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['panel-title'], children: "\u6700\u8FD1\u4F7F\u7528" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['emoji-grid'], children: recentEmojis.map(emoji => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.emoji, onClick: () => appendEmoji(emoji), children: emoji }, `recent-${emoji}`))) }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['panel-title'], children: "\u6240\u6709\u8868\u60C5" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['emoji-grid'], children: emojis.map((emoji, index) => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.emoji, onClick: () => appendEmoji(emoji), children: emoji }, `${emoji}-${index}`))) })] })), panel === 'more' && ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['more-panel'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['action-grid'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['action-item'], onClick: () => chooseImage('album'), children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['action-icon'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u25A7" }) }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['action-label'], children: "\u76F8\u518C" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['action-item'], onClick: () => chooseImage('camera'), children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['action-icon'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u25D9" }) }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['action-label'], children: "\u62CD\u6444" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['action-item'], onClick: () => showComingSoon('位置'), children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['action-icon'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u2316" }) }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['action-label'], children: "\u4F4D\u7F6E" })] })] }) }))] }));
}
function showComingSoon(label) {
    taro_1.default.showToast({ title: `${label}暂未开放`, icon: 'none' });
}
function isCancelError(error) {
    const message = error instanceof Error ? error.message : String(error || '');
    return /cancel|abort|fail cancel/i.test(message);
}
//# sourceMappingURL=index.js.map