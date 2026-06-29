"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = RandomMatchModal;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const RandomMatchModal_module_scss_1 = require("./RandomMatchModal.module.scss");
const gameTypes = [
    { value: 'SICHUAN', label: '四川麻将' },
    { value: 'GUOBIAO', label: '国标麻将' },
    { value: 'GUANGDONG', label: '广东麻将' },
    { value: 'OTHER', label: '其他玩法' }
];
const defaultQuickModes = [
    {
        value: 'familiar',
        title: '熟人局',
        desc: '优先匹配好友、靠谱、同区麻友',
        gameType: 'SICHUAN',
        hidden: {
            personalityTags: ['reliable', 'friendly'],
            preferredGameTypes: ['SICHUAN'],
            lifestyleTags: ['nearby_only']
        }
    },
    {
        value: 'newbie',
        title: '新手局',
        desc: '节奏慢一点，适合新手和轻松局',
        gameType: 'SICHUAN',
        hidden: {
            skillLevel: 'BEGINNER',
            personalityTags: ['patient', 'friendly'],
            playStyleTags: ['slow', 'casual'],
            preferredGameTypes: ['SICHUAN']
        }
    },
    {
        value: 'casual',
        title: '休闲局',
        desc: '轻松好聊，娱乐为主，不赶节奏',
        gameType: 'GUOBIAO',
        hidden: {
            personalityTags: ['friendly', 'humorous'],
            playStyleTags: ['casual', 'talkative'],
            preferredGameTypes: ['GUOBIAO'],
            lifestyleTags: ['alcohol_ok']
        }
    },
    {
        value: 'competitive',
        title: '竞技局',
        desc: '认真打牌，节奏更快，胜负更明确',
        gameType: 'GUANGDONG',
        hidden: {
            skillLevel: 'EXPERT',
            playStyleTags: ['competitive', 'fast', 'aggressive'],
            personalityTags: ['fair'],
            preferredGameTypes: ['GUANGDONG']
        }
    }
];
function RandomMatchModal({ visible, onClose, onSuccess, onJoined, matchRegion }) {
    var _a;
    const [quickMode, setQuickMode] = (0, react_1.useState)('familiar');
    const [quickModes, setQuickModes] = (0, react_1.useState)(defaultQuickModes);
    const [gameType, setGameType] = (0, react_1.useState)(gameTypes[0].value);
    const [gameTypeIndex, setGameTypeIndex] = (0, react_1.useState)(0);
    const [loading, setLoading] = (0, react_1.useState)(false);
    (0, react_1.useEffect)(() => {
        if (visible) {
            loadQuickTemplates();
            loadUserProfile();
        }
    }, [visible]);
    const selectedMode = quickModes.find(item => item.value === quickMode) || quickModes[0];
    const loadQuickTemplates = async () => {
        try {
            const res = await request_1.default.get('/api/game-templates/quick', {}, { showError: false });
            const nextModes = (res.templates || [])
                .map(mapQuickTemplate)
                .filter((item) => Boolean(item));
            if (nextModes.length) {
                setQuickModes(nextModes);
                if (!nextModes.some(item => item.value === quickMode)) {
                    setQuickMode(nextModes[0].value);
                }
            }
        }
        catch (error) {
            setQuickModes(defaultQuickModes);
            if (!defaultQuickModes.some(item => item.value === quickMode)) {
                setQuickMode(defaultQuickModes[0].value);
            }
        }
    };
    const loadUserProfile = async () => {
        var _a;
        try {
            const res = await request_1.default.get('/api/users/profile', {}, { showError: false });
            const preferredGameType = (_a = res.user) === null || _a === void 0 ? void 0 : _a.gamePreference;
            const nextIndex = gameTypes.findIndex(item => item.value === preferredGameType);
            if (nextIndex >= 0) {
                setGameTypeIndex(nextIndex);
                setGameType(gameTypes[nextIndex].value);
            }
        }
        catch (error) {
            const userInfo = taro_1.default.getStorageSync('userInfo');
            const nextIndex = gameTypes.findIndex(item => item.value === (userInfo === null || userInfo === void 0 ? void 0 : userInfo.gamePreference));
            if (nextIndex >= 0) {
                setGameTypeIndex(nextIndex);
                setGameType(gameTypes[nextIndex].value);
            }
        }
    };
    const handleGameTypeChange = (e) => {
        const nextIndex = Number(e.detail.value);
        setGameTypeIndex(nextIndex);
        setGameType(gameTypes[nextIndex].value);
    };
    const handleConfirm = async () => {
        if (!(matchRegion === null || matchRegion === void 0 ? void 0 : matchRegion.districtCode)) {
            taro_1.default.showToast({ title: '请先在广场选择区域', icon: 'none' });
            return;
        }
        try {
            setLoading(true);
            const hidden = selectedMode.hidden || {};
            const preferredGameTypes = Array.from(new Set([
                gameType,
                ...(hidden.preferredGameTypes || [])
            ].filter(Boolean)));
            const res = await request_1.default.post('/api/matching/condition', Object.assign(Object.assign({ quickMode }, hidden), { provinceCode: matchRegion.provinceCode, cityCode: matchRegion.cityCode, districtCode: matchRegion.districtCode, gameType,
                preferredGameTypes }));
            if (res.matched && res.gameId) {
                onSuccess(res.gameId);
            }
            else {
                taro_1.default.showToast({ title: '已加入匹配池', icon: 'success' });
                setTimeout(() => {
                    onJoined();
                }, 500);
            }
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '匹配失败', icon: 'none' });
        }
        finally {
            setLoading(false);
        }
    };
    if (!visible)
        return null;
    return ((0, jsx_runtime_1.jsx)(components_1.View, { className: RandomMatchModal_module_scss_1.default['random-match-overlay'], onClick: onClose, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: RandomMatchModal_module_scss_1.default['random-match-container'], onClick: (e) => e.stopPropagation(), children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: RandomMatchModal_module_scss_1.default['modal-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: RandomMatchModal_module_scss_1.default['modal-title'], children: "\u5FEB\u901F\u51D1\u5C40" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: RandomMatchModal_module_scss_1.default['modal-close'], onClick: onClose, children: "\u00D7" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: RandomMatchModal_module_scss_1.default['modal-body'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: RandomMatchModal_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: RandomMatchModal_module_scss_1.default['form-label'], children: "\u9EBB\u5C06\u7C7B\u578B" }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: gameTypes, rangeKey: 'label', value: gameTypeIndex, onChange: handleGameTypeChange, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: RandomMatchModal_module_scss_1.default['picker-value'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_a = gameTypes[gameTypeIndex]) === null || _a === void 0 ? void 0 : _a.label) || '请选择' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: RandomMatchModal_module_scss_1.default['picker-arrow'], children: "\u203A" })] }) })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: RandomMatchModal_module_scss_1.default['quick-mode-list'], children: quickModes.map(mode => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${RandomMatchModal_module_scss_1.default['quick-mode']} ${quickMode === mode.value ? RandomMatchModal_module_scss_1.default.active : ''}`, onClick: () => setQuickMode(mode.value), children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: RandomMatchModal_module_scss_1.default['quick-dot'] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: RandomMatchModal_module_scss_1.default['quick-main'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: RandomMatchModal_module_scss_1.default['quick-title'], children: mode.title }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: RandomMatchModal_module_scss_1.default['quick-desc'], children: mode.desc })] })] }, mode.value))) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: RandomMatchModal_module_scss_1.default['modal-footer'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: RandomMatchModal_module_scss_1.default['btn-cancel'], onClick: onClose, children: "\u53D6\u6D88" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${RandomMatchModal_module_scss_1.default['btn-confirm']} ${loading ? RandomMatchModal_module_scss_1.default.disabled : ''}`, onClick: handleConfirm, children: loading ? '匹配中...' : '开始匹配' })] })] }) }));
}
function mapQuickTemplate(template) {
    var _a;
    const value = template.quickMode || template.id;
    if (!value)
        return null;
    return {
        value,
        title: template.name || template.title || '快速局',
        desc: template.description || template.matchDescription || '按平台模板自动匹配合适麻友',
        gameType: template.gameType || undefined,
        hidden: {
            gender: template.gender || undefined,
            skillLevel: template.skillLevel || undefined,
            personalityTags: template.personalityTags || [],
            playStyleTags: template.playStyleTags || [],
            activeTimeTags: template.activeTimeTags || [],
            preferredGameTypes: ((_a = template.preferredGameTypes) === null || _a === void 0 ? void 0 : _a.length)
                ? template.preferredGameTypes
                : template.gameType
                    ? [template.gameType]
                    : [],
            lifestyleTags: template.lifestyleTags || []
        }
    };
}
//# sourceMappingURL=index.js.map