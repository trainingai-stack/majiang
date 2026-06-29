"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ProfilePage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const types_1 = require("../../types");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const profile_module_scss_1 = require("./profile.module.scss");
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
    { value: 'weekday_evening', label: '工作日晚上' },
    { value: 'weekend_daytime', label: '周末白天' },
    { value: 'weekend_evening', label: '周末晚上' },
    { value: 'late_night', label: '夜猫子' }
];
const preferredGameTypeTags = [
    { value: types_1.GameType.SICHUAN, label: '四川麻将' },
    { value: types_1.GameType.GUOBIAO, label: '国标麻将' },
    { value: types_1.GameType.GUANGDONG, label: '广东麻将' },
    { value: types_1.GameType.OTHER, label: '其他玩法' }
];
const lifestyleTags = [
    { value: 'non_smoking', label: '不抽烟' },
    { value: 'smoking_ok', label: '可接受抽烟' },
    { value: 'no_alcohol', label: '不喝酒' },
    { value: 'alcohol_ok', label: '可小酌' },
    { value: 'clean', label: '爱干净' },
    { value: 'nearby_only', label: '只约附近' }
];
const gameTypes = [
    { value: '', label: '请选择' },
    { value: types_1.GameType.SICHUAN, label: '四川麻将' },
    { value: types_1.GameType.GUOBIAO, label: '国标麻将' },
    { value: types_1.GameType.GUANGDONG, label: '广东麻将' },
    { value: types_1.GameType.OTHER, label: '其他' }
];
const skillLevels = [
    { value: types_1.SkillLevel.BEGINNER, label: '新手' },
    { value: types_1.SkillLevel.INTERMEDIATE, label: '进阶' },
    { value: types_1.SkillLevel.EXPERT, label: '高手' }
];
const initialForm = {
    nickname: '',
    gender: '',
    age: '',
    region: '',
    bio: '',
    gamePreference: '',
    skillLevel: types_1.SkillLevel.BEGINNER,
    personalityTags: [],
    playStyleTags: [],
    activeTimeTags: [],
    preferredGameTypes: [],
    lifestyleTags: []
};
function ProfilePage() {
    var _a, _b, _c;
    const [user, setUser] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [editing, setEditing] = (0, react_1.useState)(false);
    const [avatarUploading, setAvatarUploading] = (0, react_1.useState)(false);
    const [form, setForm] = (0, react_1.useState)(initialForm);
    (0, taro_1.useDidShow)(() => {
        fetchUser();
    });
    const fetchUser = async () => {
        var _a;
        try {
            setLoading(true);
            const res = await request_1.default.get('/api/auth/me');
            setUser(res);
            setForm({
                nickname: res.nickname || '',
                gender: res.gender || '',
                age: ((_a = res.age) === null || _a === void 0 ? void 0 : _a.toString()) || '',
                region: res.region || '',
                bio: res.bio || '',
                gamePreference: res.gamePreference || '',
                skillLevel: res.skillLevel || types_1.SkillLevel.BEGINNER,
                personalityTags: res.personalityTags || [],
                playStyleTags: res.playStyleTags || [],
                activeTimeTags: res.activeTimeTags || [],
                preferredGameTypes: res.preferredGameTypes || [],
                lifestyleTags: res.lifestyleTags || []
            });
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const handleInputChange = (field, value) => {
        setForm(prev => (Object.assign(Object.assign({}, prev), { [field]: value })));
    };
    const toggleTag = (field, value) => {
        setForm(prev => {
            const values = prev[field];
            const nextValues = values.includes(value)
                ? values.filter(item => item !== value)
                : [...values, value];
            return Object.assign(Object.assign({}, prev), { [field]: nextValues });
        });
    };
    const handleSave = async () => {
        try {
            const data = Object.assign(Object.assign({}, form), { age: form.age ? Number(form.age) : null });
            await request_1.default.put('/api/users/profile', data);
            taro_1.default.showToast({ title: '保存成功', icon: 'success' });
            setEditing(false);
            fetchUser();
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleChooseAvatar = () => {
        taro_1.default.chooseImage({
            count: 1,
            sizeType: ['compressed'],
            sourceType: ['album', 'camera'],
            success: async (res) => {
                const filePath = res.tempFilePaths[0];
                if (filePath) {
                    await uploadAvatar(filePath);
                }
            }
        });
    };
    const uploadAvatar = async (filePath) => {
        try {
            setAvatarUploading(true);
            taro_1.default.showLoading({ title: '上传中...' });
            const token = taro_1.default.getStorageSync('token');
            const res = await taro_1.default.uploadFile({
                url: `${request_1.default.getBaseUrl()}/api/upload?type=avatar`,
                filePath,
                name: 'file',
                header: {
                    Authorization: `Bearer ${token}`
                }
            });
            const data = JSON.parse(res.data);
            if (!data.url) {
                throw new Error(data.error || '上传失败');
            }
            await request_1.default.put('/api/users/profile', Object.assign(Object.assign({}, form), { age: form.age ? Number(form.age) : null, avatar: data.url }));
            taro_1.default.setStorageSync('userInfo', Object.assign(Object.assign({}, (taro_1.default.getStorageSync('userInfo') || {})), { avatar: data.url }));
            setUser(prev => prev ? Object.assign(Object.assign({}, prev), { avatar: data.url }) : prev);
            taro_1.default.showToast({ title: '头像已更新', icon: 'success' });
        }
        catch (error) {
            taro_1.default.showToast({ title: error.message || '上传失败', icon: 'none' });
        }
        finally {
            taro_1.default.hideLoading();
            setAvatarUploading(false);
        }
    };
    const handleCancel = () => {
        var _a;
        if (user) {
            setForm({
                nickname: user.nickname || '',
                gender: user.gender || '',
                age: ((_a = user.age) === null || _a === void 0 ? void 0 : _a.toString()) || '',
                region: user.region || '',
                bio: user.bio || '',
                gamePreference: user.gamePreference || '',
                skillLevel: user.skillLevel || types_1.SkillLevel.BEGINNER,
                personalityTags: user.personalityTags || [],
                playStyleTags: user.playStyleTags || [],
                activeTimeTags: user.activeTimeTags || [],
                preferredGameTypes: user.preferredGameTypes || [],
                lifestyleTags: user.lifestyleTags || []
            });
        }
        setEditing(false);
    };
    const handleVerify = () => {
        taro_1.default.navigateTo({ url: '/pages/user/verify' });
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: profile_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['profile-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['avatar-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default.avatar, onClick: handleChooseAvatar, children: [(user === null || user === void 0 ? void 0 : user.avatar) ? ((0, jsx_runtime_1.jsx)(components_1.Image, { className: profile_module_scss_1.default['avatar-image'], src: getAssetUrl(user.avatar), mode: 'aspectFill' })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_a = user === null || user === void 0 ? void 0 : user.nickname) === null || _a === void 0 ? void 0 : _a.charAt(0)) || '麻' })), (0, jsx_runtime_1.jsx)(components_1.View, { className: profile_module_scss_1.default['avatar-mask'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: avatarUploading ? '上传中' : '换头像' }) })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['avatar-tip'], children: "\u70B9\u51FB\u5934\u50CF\u4E0A\u4F20" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: profile_module_scss_1.default['verify-status'], children: (0, jsx_runtime_1.jsx)(components_1.View, { className: `${profile_module_scss_1.default['verify-badge']} ${(user === null || user === void 0 ? void 0 : user.isVerified) ? profile_module_scss_1.default.verified : profile_module_scss_1.default.unverified}`, onClick: () => !(user === null || user === void 0 ? void 0 : user.isVerified) && handleVerify(), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: (user === null || user === void 0 ? void 0 : user.isVerified) ? '已实名' : '未实名' }) }) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['form-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-label'], children: "\u6635\u79F0" }), editing ? ((0, jsx_runtime_1.jsx)(components_1.Input, { className: profile_module_scss_1.default['form-input'], value: form.nickname, onInput: (e) => handleInputChange('nickname', e.detail.value) })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-value'], children: (user === null || user === void 0 ? void 0 : user.nickname) || '未设置' }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-label'], children: "\u6027\u522B" }), editing ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['gender-options'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${profile_module_scss_1.default['gender-option']} ${form.gender === '男' ? profile_module_scss_1.default.active : ''}`, onClick: () => handleInputChange('gender', '男'), children: "\u7537" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${profile_module_scss_1.default['gender-option']} ${form.gender === '女' ? profile_module_scss_1.default.active : ''}`, onClick: () => handleInputChange('gender', '女'), children: "\u5973" })] })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-value'], children: (user === null || user === void 0 ? void 0 : user.gender) || '未设置' }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-label'], children: "\u5E74\u9F84" }), editing ? ((0, jsx_runtime_1.jsx)(components_1.Input, { className: profile_module_scss_1.default['form-input'], type: 'number', value: form.age, onInput: (e) => handleInputChange('age', e.detail.value) })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-value'], children: (user === null || user === void 0 ? void 0 : user.age) || '未设置' }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-label'], children: "\u5730\u533A" }), editing ? ((0, jsx_runtime_1.jsx)(components_1.Input, { className: profile_module_scss_1.default['form-input'], value: form.region, onInput: (e) => handleInputChange('region', e.detail.value) })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-value'], children: (user === null || user === void 0 ? void 0 : user.region) || '未设置' }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-label'], children: "\u9ED8\u8BA4\u73A9\u6CD5" }), editing ? ((0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: gameTypes, rangeKey: 'label', value: Math.max(0, gameTypes.findIndex(item => item.value === form.gamePreference)), onChange: (e) => handleInputChange('gamePreference', gameTypes[Number(e.detail.value)].value), children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['form-picker'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_b = gameTypes.find(item => item.value === form.gamePreference)) === null || _b === void 0 ? void 0 : _b.label) || '请选择' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['picker-arrow'], children: ">" })] }) })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-value'], children: (user === null || user === void 0 ? void 0 : user.gamePreference) ? (0, format_1.getGameTypeText)(user.gamePreference) : '未设置' }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-label'], children: "\u6280\u672F\u6C34\u5E73" }), editing ? ((0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: skillLevels, rangeKey: 'label', value: Math.max(0, skillLevels.findIndex(item => item.value === form.skillLevel)), onChange: (e) => handleInputChange('skillLevel', skillLevels[Number(e.detail.value)].value), children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['form-picker'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_c = skillLevels.find(item => item.value === form.skillLevel)) === null || _c === void 0 ? void 0 : _c.label) || '请选择' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['picker-arrow'], children: ">" })] }) })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-value'], children: (user === null || user === void 0 ? void 0 : user.skillLevel) ? (0, format_1.getSkillLevelText)(user.skillLevel) : '未设置' }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: profile_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-label'], children: "\u7B80\u4ECB" }), editing ? ((0, jsx_runtime_1.jsx)(components_1.Input, { className: profile_module_scss_1.default['form-input'], value: form.bio, onInput: (e) => handleInputChange('bio', e.detail.value), placeholder: '\u4ECB\u7ECD\u4E00\u4E0B\u81EA\u5DF1' })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-value'], children: (user === null || user === void 0 ? void 0 : user.bio) || '未设置' }))] }), (0, jsx_runtime_1.jsx)(TagSection, { title: '\u6027\u683C\u6807\u7B7E', editing: editing, options: personalityTags, values: form.personalityTags, displayValues: (user === null || user === void 0 ? void 0 : user.personalityTags) || [], onToggle: (value) => toggleTag('personalityTags', value) }), (0, jsx_runtime_1.jsx)(TagSection, { title: '\u6253\u6CD5\u98CE\u683C', editing: editing, options: playStyleTags, values: form.playStyleTags, displayValues: (user === null || user === void 0 ? void 0 : user.playStyleTags) || [], onToggle: (value) => toggleTag('playStyleTags', value) }), (0, jsx_runtime_1.jsx)(TagSection, { title: '\u5E38\u73A9\u65F6\u95F4', editing: editing, options: activeTimeTags, values: form.activeTimeTags, displayValues: (user === null || user === void 0 ? void 0 : user.activeTimeTags) || [], onToggle: (value) => toggleTag('activeTimeTags', value) }), (0, jsx_runtime_1.jsx)(TagSection, { title: '\u5E38\u73A9\u73A9\u6CD5', editing: editing, options: preferredGameTypeTags, values: form.preferredGameTypes, displayValues: (user === null || user === void 0 ? void 0 : user.preferredGameTypes) || [], onToggle: (value) => toggleTag('preferredGameTypes', value) }), (0, jsx_runtime_1.jsx)(TagSection, { title: '\u751F\u6D3B\u504F\u597D', editing: editing, options: lifestyleTags, values: form.lifestyleTags, displayValues: (user === null || user === void 0 ? void 0 : user.lifestyleTags) || [], onToggle: (value) => toggleTag('lifestyleTags', value) })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: profile_module_scss_1.default['action-section'], children: editing ? ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: profile_module_scss_1.default['cancel-btn'], onClick: handleCancel, children: "\u53D6\u6D88" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: profile_module_scss_1.default['save-btn'], onClick: handleSave, children: "\u4FDD\u5B58" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: profile_module_scss_1.default['edit-btn'], onClick: () => setEditing(true), children: "\u7F16\u8F91\u8D44\u6599" })) })] }));
}
function getAssetUrl(url) {
    if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
        return url;
    }
    return `${request_1.default.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}
function TagSection({ title, editing, options, values, displayValues, onToggle }) {
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${profile_module_scss_1.default['form-item']} ${profile_module_scss_1.default['form-item-tags']}`, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-label'], children: title }), editing ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: profile_module_scss_1.default['tags-grid'], children: options.map(tag => ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${profile_module_scss_1.default['tag-item']} ${values.includes(tag.value) ? profile_module_scss_1.default.active : ''}`, onClick: () => onToggle(tag.value), children: tag.label }, tag.value))) })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: profile_module_scss_1.default['tags-display'], children: displayValues.length > 0 ? (displayValues.map(tagValue => {
                    const tag = options.find(item => item.value === tagValue);
                    return tag ? (0, jsx_runtime_1.jsx)(components_1.View, { className: profile_module_scss_1.default['display-tag'], children: tag.label }, tagValue) : null;
                })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { className: profile_module_scss_1.default['form-value'], children: "\u672A\u8BBE\u7F6E" })) }))] }));
}
//# sourceMappingURL=profile.js.map