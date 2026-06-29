"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = VerifyPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const verify_module_scss_1 = require("./verify.module.scss");
const REAL_NAME_PATTERN = /^[\u4e00-\u9fa5·]{2,20}$/;
const ID_CARD_PATTERN = /^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/;
function normalizeIdCard(value) {
    return value.trim().toUpperCase();
}
function maskIdCard(value) {
    const normalized = normalizeIdCard(value);
    if (normalized.length < 10) {
        return normalized;
    }
    return `${normalized.slice(0, 6)}********${normalized.slice(-4)}`;
}
function VerifyPage() {
    const [name, setName] = (0, react_1.useState)('');
    const [idCard, setIdCard] = (0, react_1.useState)('');
    const [loading, setLoading] = (0, react_1.useState)(false);
    const [step, setStep] = (0, react_1.useState)(1);
    const [statusText, setStatusText] = (0, react_1.useState)('');
    const handleSubmit = () => {
        const realName = name.trim();
        const normalizedIdCard = normalizeIdCard(idCard);
        if (!realName || !normalizedIdCard) {
            taro_1.default.showToast({ title: '请填写完整信息', icon: 'none' });
            return;
        }
        if (!REAL_NAME_PATTERN.test(realName)) {
            taro_1.default.showToast({ title: '请输入真实姓名', icon: 'none' });
            return;
        }
        if (!ID_CARD_PATTERN.test(normalizedIdCard)) {
            taro_1.default.showToast({ title: '请输入有效的身份证号', icon: 'none' });
            return;
        }
        setName(realName);
        setIdCard(normalizedIdCard);
        setStatusText('');
        setStep(2);
    };
    const handleVerify = async () => {
        if (loading) {
            return;
        }
        setLoading(true);
        setStatusText('正在核验身份信息');
        try {
            const result = await request_1.default.post('/api/users/realname-verifications/verify', {
                realName: name,
                idCard
            });
            if (!result.isVerified) {
                throw new Error(result.message || '实名认证未通过');
            }
            setStep(3);
            setStatusText('');
            taro_1.default.showToast({ title: '认证成功', icon: 'success' });
            setTimeout(() => {
                taro_1.default.navigateBack();
            }, 1500);
        }
        catch (error) {
            setStatusText((error === null || error === void 0 ? void 0 : error.message) || '实名认证失败，请重试');
        }
        finally {
            setLoading(false);
        }
    };
    const renderStep = () => {
        switch (step) {
            case 1:
                return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default['step-content'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default['info-form'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default.label, children: "\u771F\u5B9E\u59D3\u540D" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: verify_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u60A8\u7684\u771F\u5B9E\u59D3\u540D', maxlength: 20, value: name, onInput: (event) => setName(event.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default.label, children: "\u8EAB\u4EFD\u8BC1\u53F7" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: verify_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u60A8\u7684\u8EAB\u4EFD\u8BC1\u53F7\u7801', maxlength: 18, type: 'idcard', value: idCard, onInput: (event) => setIdCard(event.detail.value) })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default.tips, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['tips-icon'], children: "\u5B89\u5168" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['tips-text'], children: "\u4FE1\u606F\u4EC5\u7528\u4E8E\u5B9E\u540D\u8BA4\u8BC1\u6838\u9A8C\uFF0C\u8BA4\u8BC1\u901A\u8FC7\u540E\u624D\u4F1A\u66F4\u65B0\u8D26\u53F7\u5B9E\u540D\u72B6\u6001\u3002" })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: verify_module_scss_1.default['submit-btn'], onClick: handleSubmit, children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['submit-text'], children: "\u4E0B\u4E00\u6B65" }) })] }));
            case 2:
                return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${verify_module_scss_1.default['step-content']} ${verify_module_scss_1.default['verify-step']}`, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default['confirm-card'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['confirm-title'], children: "\u786E\u8BA4\u5B9E\u540D\u4FE1\u606F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['confirm-desc'], children: "\u5C06\u4F7F\u7528\u963F\u91CC\u4E91\u8EAB\u4EFD\u4E8C\u8981\u7D20\u6838\u9A8C\u59D3\u540D\u548C\u8EAB\u4EFD\u8BC1\u53F7\u662F\u5426\u4E00\u81F4\u3002" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default['identity-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['identity-label'], children: "\u59D3\u540D" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['identity-value'], children: name })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default['identity-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['identity-label'], children: "\u8EAB\u4EFD\u8BC1\u53F7" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['identity-value'], children: maskIdCard(idCard) })] })] }), statusText ? (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['status-text'], children: statusText }) : null, (0, jsx_runtime_1.jsx)(components_1.View, { className: `${verify_module_scss_1.default['verify-btn']} ${loading ? verify_module_scss_1.default.loading : ''}`, onClick: handleVerify, children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['verify-text'], children: loading ? '核验中...' : '提交核验' }) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: verify_module_scss_1.default['secondary-btn'], onClick: () => setStep(1), children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['secondary-text'], children: "\u8FD4\u56DE\u4FEE\u6539" }) })] }));
            case 3:
                return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${verify_module_scss_1.default['step-content']} ${verify_module_scss_1.default['success-step']}`, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: verify_module_scss_1.default['success-icon'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u2713" }) }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['success-title'], children: "\u5B9E\u540D\u8BA4\u8BC1\u6210\u529F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['success-desc'], children: "\u60A8\u7684\u8D26\u53F7\u5DF2\u5B8C\u6210\u5B9E\u540D\u8BA4\u8BC1" })] }));
            default:
                return null;
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default['verify-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default['page-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['page-title'], children: "\u5B9E\u540D\u8BA4\u8BC1" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['page-subtitle'], children: "\u5B8C\u6210\u5B9E\u540D\u8BA4\u8BC1\uFF0C\u89E3\u9501\u5168\u90E8\u529F\u80FD" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: verify_module_scss_1.default['step-indicator'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: `${verify_module_scss_1.default.step} ${step >= 1 ? verify_module_scss_1.default.active : ''}`, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['step-number'], children: "1" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['step-text'], children: "\u586B\u5199\u4FE1\u606F" })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${verify_module_scss_1.default['step-line']} ${step >= 2 ? verify_module_scss_1.default.active : ''}` }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: `${verify_module_scss_1.default.step} ${step >= 2 ? verify_module_scss_1.default.active : ''}`, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['step-number'], children: "2" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['step-text'], children: "\u8EAB\u4EFD\u6838\u9A8C" })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${verify_module_scss_1.default['step-line']} ${step >= 3 ? verify_module_scss_1.default.active : ''}` }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: `${verify_module_scss_1.default.step} ${step >= 3 ? verify_module_scss_1.default.active : ''}`, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['step-number'], children: "3" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: verify_module_scss_1.default['step-text'], children: "\u5B8C\u6210" })] })] }), renderStep()] }));
}
//# sourceMappingURL=verify.js.map