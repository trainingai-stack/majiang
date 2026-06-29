"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ConditionMatchModal;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const ConditionMatchModal_module_scss_1 = require("./ConditionMatchModal.module.scss");
const genderOptions = [
    { value: '', label: '不限' },
    { value: 'male', label: '男' },
    { value: 'female', label: '女' }
];
const gameTypes = [
    { value: '', label: '不限' },
    { value: 'SICHUAN', label: '四川麻将' },
    { value: 'GUANGDONG', label: '广东麻将' },
    { value: 'BEIJING', label: '北京麻将' },
    { value: 'SHANGHAI', label: '上海麻将' },
    { value: 'WUHAN', label: '武汉麻将' },
    { value: 'CHANGSHA', label: '长沙麻将' },
    { value: 'OTHER', label: '其他' }
];
const skillLevels = [
    { value: '', label: '不限' },
    { value: 'BEGINNER', label: '新手' },
    { value: 'INTERMEDIATE', label: '中等' },
    { value: 'ADVANCED', label: '高手' },
    { value: 'EXPERT', label: '专家' }
];
const personalityTags = [
    { value: 'friendly', label: '友善' },
    { value: 'patient', label: '耐心' },
    { value: 'honest', label: '诚信' },
    { value: 'calm', label: '沉稳' },
    { value: 'humorous', label: '幽默' },
    { value: 'polite', label: '礼貌' },
    { value: 'fair', label: '公正' },
    { value: 'reliable', label: '靠谱' }
];
const playStyleTags = [
    { value: 'fast', label: '节奏快' },
    { value: 'slow', label: '慢节奏' },
    { value: 'defensive', label: '稳健防守' },
    { value: 'aggressive', label: '进攻型' },
    { value: 'casual', label: '娱乐为主' },
    { value: 'competitive', label: '认真竞技' },
    { value: 'talkative', label: '爱聊天' },
    { value: 'quiet', label: '安静打牌' }
];
const activeTimeTags = [
    { value: 'weekday_morning', label: '工作日上午' },
    { value: 'weekday_afternoon', label: '工作日下午' },
    { value: 'weekday_evening', label: '工作日晚间' },
    { value: 'weekend_daytime', label: '周末白天' },
    { value: 'weekend_evening', label: '周末晚上' },
    { value: 'late_night', label: '夜猫子' }
];
const preferredGameTypeTags = [
    { value: 'SICHUAN', label: '四川麻将' },
    { value: 'GUOBIAO', label: '国标麻将' },
    { value: 'GUANGDONG', label: '广东麻将' },
    { value: 'OTHER', label: '其他玩法' }
];
const lifestyleTags = [
    { value: 'non_smoking', label: '不抽烟' },
    { value: 'smoking_ok', label: '可接受抽烟' },
    { value: 'no_alcohol', label: '不喝酒' },
    { value: 'alcohol_ok', label: '可小酌' },
    { value: 'clean', label: '爱干净' },
    { value: 'nearby_only', label: '只约附近' }
];
function ConditionMatchModal({ visible, onClose, onSuccess, onJoined, matchRegion }) {
    var _a, _b, _c;
    const [gender, setGender] = (0, react_1.useState)('');
    const [genderIndex, setGenderIndex] = (0, react_1.useState)(0);
    const [gameType, setGameType] = (0, react_1.useState)('');
    const [gameTypeIndex, setGameTypeIndex] = (0, react_1.useState)(0);
    const [skillLevel, setSkillLevel] = (0, react_1.useState)('');
    const [skillLevelIndex, setSkillLevelIndex] = (0, react_1.useState)(0);
    const [selectedPersonalityTags, setSelectedPersonalityTags] = (0, react_1.useState)([]);
    const [selectedPlayStyleTags, setSelectedPlayStyleTags] = (0, react_1.useState)([]);
    const [selectedActiveTimeTags, setSelectedActiveTimeTags] = (0, react_1.useState)([]);
    const [selectedPreferredGameTypes, setSelectedPreferredGameTypes] = (0, react_1.useState)([]);
    const [selectedLifestyleTags, setSelectedLifestyleTags] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(false);
    (0, react_1.useEffect)(() => {
        if (visible) {
            loadUserProfile();
        }
    }, [visible]);
    const loadUserProfile = async () => {
        try {
            const res = await request_1.default.get('/api/users/profile');
            const user = res.user;
            if (user.gender) {
                const idx = genderOptions.findIndex(g => g.value === user.gender);
                if (idx >= 0) {
                    setGenderIndex(idx);
                    setGender(genderOptions[idx].value);
                }
            }
            if (user.gamePreference) {
                const idx = gameTypes.findIndex(t => t.value === user.gamePreference);
                if (idx >= 0) {
                    setGameTypeIndex(idx);
                    setGameType(gameTypes[idx].value);
                }
            }
            if (user.skillLevel) {
                const idx = skillLevels.findIndex(s => s.value === user.skillLevel);
                if (idx >= 0) {
                    setSkillLevelIndex(idx);
                    setSkillLevel(skillLevels[idx].value);
                }
            }
            setSelectedPersonalityTags(user.personalityTags || []);
            setSelectedPlayStyleTags(user.playStyleTags || []);
            setSelectedActiveTimeTags(user.activeTimeTags || []);
            setSelectedPreferredGameTypes(user.preferredGameTypes || []);
            setSelectedLifestyleTags(user.lifestyleTags || []);
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleGenderChange = (e) => {
        const idx = e.detail.value;
        setGenderIndex(idx);
        setGender(genderOptions[idx].value);
    };
    const handleGameTypeChange = (e) => {
        const idx = e.detail.value;
        setGameTypeIndex(idx);
        setGameType(gameTypes[idx].value);
    };
    const handleSkillLevelChange = (e) => {
        const idx = e.detail.value;
        setSkillLevelIndex(idx);
        setSkillLevel(skillLevels[idx].value);
    };
    const toggleTag = (setter, tagValue) => {
        setter(prev => {
            if (prev.includes(tagValue)) {
                return prev.filter(t => t !== tagValue);
            }
            else {
                return [...prev, tagValue];
            }
        });
    };
    const handleConfirm = async () => {
        if (!(matchRegion === null || matchRegion === void 0 ? void 0 : matchRegion.districtCode)) {
            taro_1.default.showToast({ title: '请先在广场选择区域', icon: 'none' });
            return;
        }
        try {
            setLoading(true);
            const res = await request_1.default.post('/api/matching/condition', {
                provinceCode: matchRegion.provinceCode,
                cityCode: matchRegion.cityCode,
                districtCode: matchRegion.districtCode,
                gender: gender || undefined,
                gameType: gameType || undefined,
                skillLevel: skillLevel || undefined,
                personalityTags: selectedPersonalityTags.length > 0 ? selectedPersonalityTags : undefined,
                playStyleTags: selectedPlayStyleTags.length > 0 ? selectedPlayStyleTags : undefined,
                activeTimeTags: selectedActiveTimeTags.length > 0 ? selectedActiveTimeTags : undefined,
                preferredGameTypes: selectedPreferredGameTypes.length > 0 ? selectedPreferredGameTypes : undefined,
                lifestyleTags: selectedLifestyleTags.length > 0 ? selectedLifestyleTags : undefined
            });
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
    return ((0, jsx_runtime_1.jsx)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['condition-match-overlay'], onClick: onClose, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['condition-match-container'], onClick: (e) => e.stopPropagation(), children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['modal-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: ConditionMatchModal_module_scss_1.default['modal-title'], children: "\u6761\u4EF6\u5339\u914D" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: ConditionMatchModal_module_scss_1.default['modal-close'], onClick: onClose, children: "\u00D7" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['modal-body'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: ConditionMatchModal_module_scss_1.default['form-label'], children: "\u6027\u522B" }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: genderOptions, rangeKey: 'label', value: genderIndex, onChange: handleGenderChange, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['picker-value'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_a = genderOptions[genderIndex]) === null || _a === void 0 ? void 0 : _a.label) || '请选择' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: ConditionMatchModal_module_scss_1.default['picker-arrow'], children: "\u203A" })] }) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: ConditionMatchModal_module_scss_1.default['form-label'], children: "\u9EBB\u5C06\u79CD\u7C7B" }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: gameTypes, rangeKey: 'label', value: gameTypeIndex, onChange: handleGameTypeChange, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['picker-value'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_b = gameTypes[gameTypeIndex]) === null || _b === void 0 ? void 0 : _b.label) || '请选择' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: ConditionMatchModal_module_scss_1.default['picker-arrow'], children: "\u203A" })] }) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: ConditionMatchModal_module_scss_1.default['form-label'], children: "\u6280\u672F\u6C34\u5E73" }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: skillLevels, rangeKey: 'label', value: skillLevelIndex, onChange: handleSkillLevelChange, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['picker-value'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_c = skillLevels[skillLevelIndex]) === null || _c === void 0 ? void 0 : _c.label) || '请选择' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: ConditionMatchModal_module_scss_1.default['picker-arrow'], children: "\u203A" })] }) })] }), (0, jsx_runtime_1.jsx)(TagGroup, { title: '\u6027\u683C\u6807\u7B7E', options: personalityTags, selectedValues: selectedPersonalityTags, onToggle: (value) => toggleTag(setSelectedPersonalityTags, value) }), (0, jsx_runtime_1.jsx)(TagGroup, { title: '\u6253\u6CD5\u98CE\u683C', options: playStyleTags, selectedValues: selectedPlayStyleTags, onToggle: (value) => toggleTag(setSelectedPlayStyleTags, value) }), (0, jsx_runtime_1.jsx)(TagGroup, { title: '\u5E38\u73A9\u65F6\u95F4', options: activeTimeTags, selectedValues: selectedActiveTimeTags, onToggle: (value) => toggleTag(setSelectedActiveTimeTags, value) }), (0, jsx_runtime_1.jsx)(TagGroup, { title: '\u5E38\u73A9\u73A9\u6CD5', options: preferredGameTypeTags, selectedValues: selectedPreferredGameTypes, onToggle: (value) => toggleTag(setSelectedPreferredGameTypes, value) }), (0, jsx_runtime_1.jsx)(TagGroup, { title: '\u751F\u6D3B\u504F\u597D', options: lifestyleTags, selectedValues: selectedLifestyleTags, onToggle: (value) => toggleTag(setSelectedLifestyleTags, value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['modal-footer'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: ConditionMatchModal_module_scss_1.default['btn-cancel'], onClick: onClose, children: "\u53D6\u6D88" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${ConditionMatchModal_module_scss_1.default['btn-confirm']} ${loading ? ConditionMatchModal_module_scss_1.default.disabled : ''}`, onClick: handleConfirm, children: loading ? '匹配中...' : '开始匹配' })] })] }) }));
}
function TagGroup({ title, options, selectedValues, onToggle }) {
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: ConditionMatchModal_module_scss_1.default['form-label'], children: title }), (0, jsx_runtime_1.jsx)(components_1.View, { className: ConditionMatchModal_module_scss_1.default['tag-list'], children: options.map(tag => ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${ConditionMatchModal_module_scss_1.default['tag-item']} ${selectedValues.includes(tag.value) ? ConditionMatchModal_module_scss_1.default.active : ''}`, onClick: () => onToggle(tag.value), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: tag.label }) }, tag.value))) })] }));
}
//# sourceMappingURL=index.js.map