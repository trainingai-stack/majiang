"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SettingsPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const settings_module_scss_1 = require("./settings.module.scss");
function SettingsPage() {
    const handleClearCache = () => {
        taro_1.default.showModal({
            title: '清除缓存',
            content: '确定要清除缓存吗？',
            success: (res) => {
                if (res.confirm) {
                    taro_1.default.clearStorageSync();
                    taro_1.default.showToast({ title: '缓存已清除', icon: 'success' });
                }
            }
        });
    };
    const handleAbout = () => {
        taro_1.default.showModal({
            title: '关于',
            content: '麻友圈 v1.0.0\n\n专注于麻将爱好者"凑局"的社交应用',
            showCancel: false
        });
    };
    const handleFeedback = () => {
        taro_1.default.showToast({ title: '反馈功能开发中', icon: 'none' });
    };
    const handlePrivacy = () => {
        taro_1.default.showToast({ title: '隐私政策开发中', icon: 'none' });
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: settings_module_scss_1.default['settings-page'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: settings_module_scss_1.default['page-header'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: settings_module_scss_1.default['page-title'], children: "\u8BBE\u7F6E" }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: settings_module_scss_1.default['settings-list'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: settings_module_scss_1.default['setting-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: settings_module_scss_1.default['setting-item'], onClick: handleClearCache, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: settings_module_scss_1.default['setting-text'], children: "\u6E05\u9664\u7F13\u5B58" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: settings_module_scss_1.default['setting-arrow'], children: "\u203A" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: settings_module_scss_1.default['setting-item'], onClick: handleFeedback, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: settings_module_scss_1.default['setting-text'], children: "\u610F\u89C1\u53CD\u9988" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: settings_module_scss_1.default['setting-arrow'], children: "\u203A" })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: settings_module_scss_1.default['setting-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: settings_module_scss_1.default['setting-item'], onClick: handlePrivacy, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: settings_module_scss_1.default['setting-text'], children: "\u9690\u79C1\u653F\u7B56" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: settings_module_scss_1.default['setting-arrow'], children: "\u203A" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: settings_module_scss_1.default['setting-item'], onClick: handleAbout, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: settings_module_scss_1.default['setting-text'], children: "\u5173\u4E8E\u6211\u4EEC" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: settings_module_scss_1.default['setting-arrow'], children: "\u203A" })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: settings_module_scss_1.default['version-info'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: settings_module_scss_1.default['version-text'], children: "\u7248\u672C v1.0.0" }) })] })] }));
}
//# sourceMappingURL=settings.js.map