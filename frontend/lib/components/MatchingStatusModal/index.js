"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MatchingStatusModal;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const MatchingStatusModal_module_scss_1 = require("./MatchingStatusModal.module.scss");
const gameTypeMap = {
    SICHUAN: '四川麻将',
    GUANGDONG: '广东麻将',
    BEIJING: '北京麻将',
    SHANGHAI: '上海麻将',
    WUHAN: '武汉麻将',
    CHANGSHA: '长沙麻将',
    OTHER: '其他'
};
const genderMap = {
    male: '男',
    female: '女'
};
const skillLevelMap = {
    BEGINNER: '新手',
    INTERMEDIATE: '中等',
    ADVANCED: '高手',
    EXPERT: '专家'
};
const personalityTagMap = {
    friendly: '友善',
    patient: '耐心',
    honest: '诚信',
    generous: '大方',
    calm: '沉稳',
    humorous: '幽默',
    polite: '礼貌',
    fair: '公正'
};
function MatchingStatusModal({ visible, matchingStatus, onClose, onCancelled }) {
    const [cancelling, setCancelling] = (0, react_1.useState)(false);
    const handleCancel = async () => {
        if (!matchingStatus)
            return;
        try {
            setCancelling(true);
            await request_1.default.post('/api/matching/cancel');
            taro_1.default.showToast({ title: '已取消匹配', icon: 'success' });
            onCancelled();
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '取消失败', icon: 'none' });
        }
        finally {
            setCancelling(false);
        }
    };
    if (!visible || !matchingStatus)
        return null;
    const getGameTypeName = (code) => {
        if (!code)
            return '不限';
        return gameTypeMap[code] || code;
    };
    return ((0, jsx_runtime_1.jsx)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['matching-overlay'], onClick: onClose, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['matching-container'], onClick: (e) => e.stopPropagation(), children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['modal-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['modal-title'], children: "\u6B63\u5728\u5339\u914D\u4E2D..." }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['modal-close'], onClick: onClose, children: "\u00D7" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['modal-body'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['matching-animation'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['matching-spinner'] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['matching-text'], children: "\u6B63\u5728\u4E3A\u60A8\u5BFB\u627E\u5408\u9002\u7684\u9EBB\u53CB" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['condition-section'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-title'], children: "\u5339\u914D\u6761\u4EF6" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['condition-list'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['condition-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-label'], children: "\u5339\u914D\u7C7B\u578B" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-value'], children: matchingStatus.type === 'random' ? '随机匹配' : '条件匹配' })] }), matchingStatus.gameType && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['condition-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-label'], children: "\u9EBB\u5C06\u79CD\u7C7B" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-value'], children: getGameTypeName(matchingStatus.gameType) })] })), matchingStatus.type === 'condition' && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [matchingStatus.gender && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['condition-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-label'], children: "\u6027\u522B" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-value'], children: genderMap[matchingStatus.gender] || '不限' })] })), matchingStatus.skillLevel && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['condition-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-label'], children: "\u6280\u672F\u6C34\u5E73" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-value'], children: skillLevelMap[matchingStatus.skillLevel] || '不限' })] })), matchingStatus.personalityTags && matchingStatus.personalityTags.length > 0 && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['condition-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-label'], children: "\u6027\u683C\u6807\u7B7E" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: MatchingStatusModal_module_scss_1.default['condition-value'], children: matchingStatus.personalityTags.map(t => personalityTagMap[t] || t).join('、') })] }))] }))] })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: MatchingStatusModal_module_scss_1.default['modal-footer'], children: (0, jsx_runtime_1.jsx)(components_1.View, { className: `${MatchingStatusModal_module_scss_1.default['cancel-btn']} ${cancelling ? MatchingStatusModal_module_scss_1.default.disabled : ''}`, onClick: () => !cancelling && handleCancel(), children: cancelling ? '取消中...' : '取消匹配' }) })] }) }));
}
//# sourceMappingURL=index.js.map