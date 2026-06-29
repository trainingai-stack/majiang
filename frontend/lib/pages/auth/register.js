"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = RegisterPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const storage_1 = require("../../utils/storage");
const register_module_scss_1 = require("./register.module.scss");
function RegisterPage() {
    const [phone, setPhone] = (0, react_1.useState)('');
    const [password, setPassword] = (0, react_1.useState)('');
    const [confirmPassword, setConfirmPassword] = (0, react_1.useState)('');
    const [nickname, setNickname] = (0, react_1.useState)('');
    const [code, setCode] = (0, react_1.useState)('');
    const [countdown, setCountdown] = (0, react_1.useState)(0);
    const [loading, setLoading] = (0, react_1.useState)(false);
    const sendCode = async () => {
        if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
            taro_1.default.showToast({ title: '请输入正确的手机号', icon: 'none' });
            return;
        }
        if (countdown > 0)
            return;
        try {
            await request_1.default.post('/api/auth/send-code', { phone });
            taro_1.default.showToast({ title: '验证码已发送', icon: 'success' });
            setCountdown(60);
            const timer = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        catch (error) {
            console.error(error);
        }
    };
    const handleRegister = async () => {
        if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
            taro_1.default.showToast({ title: '请输入正确的手机号', icon: 'none' });
            return;
        }
        if (!code) {
            taro_1.default.showToast({ title: '请输入验证码', icon: 'none' });
            return;
        }
        if (!password || password.length < 6) {
            taro_1.default.showToast({ title: '密码至少6位', icon: 'none' });
            return;
        }
        if (password !== confirmPassword) {
            taro_1.default.showToast({ title: '两次密码不一致', icon: 'none' });
            return;
        }
        setLoading(true);
        try {
            const res = await request_1.default.post('/api/auth/register', {
                phone,
                password,
                nickname,
                code
            });
            (0, storage_1.setToken)(res.token);
            (0, storage_1.setUserInfo)(res.user);
            taro_1.default.showToast({ title: '注册成功', icon: 'success' });
            setTimeout(() => {
                taro_1.default.switchTab({ url: '/pages/user/index' });
            }, 1500);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: register_module_scss_1.default['register-page'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: register_module_scss_1.default['header'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: register_module_scss_1.default['title'], children: "\u6CE8\u518C\u8D26\u53F7" }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: register_module_scss_1.default['form'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: register_module_scss_1.default['input-group'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: register_module_scss_1.default['input-icon'], children: "\uD83D\uDCF1" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: register_module_scss_1.default['input'], type: 'number', placeholder: '\u8BF7\u8F93\u5165\u624B\u673A\u53F7', maxlength: 11, value: phone, onInput: (e) => setPhone(e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: register_module_scss_1.default['input-group'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: register_module_scss_1.default['input-icon'], children: "\uD83D\uDD10" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: register_module_scss_1.default['input'], type: 'number', placeholder: '\u8BF7\u8F93\u5165\u9A8C\u8BC1\u7801', maxlength: 6, value: code, onInput: (e) => setCode(e.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${register_module_scss_1.default['code-btn']} ${countdown > 0 ? register_module_scss_1.default.disabled : ''}`, onClick: sendCode, children: countdown > 0 ? `${countdown}s` : '获取验证码' })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: register_module_scss_1.default['input-group'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: register_module_scss_1.default['input-icon'], children: "\uD83D\uDC64" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: register_module_scss_1.default['input'], placeholder: '\u8BF7\u8F93\u5165\u6635\u79F0\uFF08\u9009\u586B\uFF09', value: nickname, onInput: (e) => setNickname(e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: register_module_scss_1.default['input-group'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: register_module_scss_1.default['input-icon'], children: "\uD83D\uDD11" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: register_module_scss_1.default['input'], type: 'text', password: true, placeholder: '\u8BF7\u8F93\u5165\u5BC6\u7801\uFF08\u81F3\u5C116\u4F4D\uFF09', value: password, onInput: (e) => setPassword(e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: register_module_scss_1.default['input-group'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: register_module_scss_1.default['input-icon'], children: "\uD83D\uDD11" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: register_module_scss_1.default['input'], type: 'text', password: true, placeholder: '\u8BF7\u786E\u8BA4\u5BC6\u7801', value: confirmPassword, onInput: (e) => setConfirmPassword(e.detail.value) })] }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: register_module_scss_1.default['register-btn'], onClick: handleRegister, loading: loading, disabled: loading, children: "\u6CE8\u518C" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: register_module_scss_1.default['login-link'], onClick: () => taro_1.default.navigateBack(), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u5DF2\u6709\u8D26\u53F7\uFF1F\u7ACB\u5373\u767B\u5F55" }) })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: register_module_scss_1.default['agreement'], children: (0, jsx_runtime_1.jsxs)(components_1.Text, { className: register_module_scss_1.default['agreement-text'], children: ["\u6CE8\u518C\u5373\u8868\u793A\u540C\u610F", (0, jsx_runtime_1.jsx)(components_1.Text, { className: register_module_scss_1.default['link'], children: "\u300A\u7528\u6237\u534F\u8BAE\u300B" }), "\u548C", (0, jsx_runtime_1.jsx)(components_1.Text, { className: register_module_scss_1.default['link'], children: "\u300A\u9690\u79C1\u653F\u7B56\u300B" })] }) })] }));
}
//# sourceMappingURL=register.js.map