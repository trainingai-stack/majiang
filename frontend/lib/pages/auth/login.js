"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = LoginPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const storage_1 = require("../../utils/storage");
const login_module_scss_1 = require("./login.module.scss");
function LoginPage() {
    const [phone, setPhone] = (0, react_1.useState)('');
    const [code, setCode] = (0, react_1.useState)('');
    const [password, setPassword] = (0, react_1.useState)('');
    const [loginType, setLoginType] = (0, react_1.useState)('code');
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
    const handleLogin = async () => {
        if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
            taro_1.default.showToast({ title: '请输入正确的手机号', icon: 'none' });
            return;
        }
        if (loginType === 'code' && !code) {
            taro_1.default.showToast({ title: '请输入验证码', icon: 'none' });
            return;
        }
        if (loginType === 'password' && !password) {
            taro_1.default.showToast({ title: '请输入密码', icon: 'none' });
            return;
        }
        setLoading(true);
        try {
            const data = loginType === 'code'
                ? { phone, code }
                : { phone, password };
            const res = await request_1.default.post('/api/auth/login', data);
            (0, storage_1.setToken)(res.token);
            (0, storage_1.setUserInfo)(res.user);
            taro_1.default.showToast({ title: '登录成功', icon: 'success' });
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
    const handleWechatLogin = () => {
        taro_1.default.showToast({ title: '微信登录功能开发中', icon: 'none' });
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: login_module_scss_1.default['login-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: login_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: login_module_scss_1.default.title, children: "\u9EBB\u53CB\u5708" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: login_module_scss_1.default.subtitle, children: "\u627E\u9EBB\u53CB\uFF0C\u4E0A\u9EBB\u53CB\u5708" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: login_module_scss_1.default.form, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: login_module_scss_1.default['input-group'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: login_module_scss_1.default['input-icon'], children: "\uD83D\uDCF1" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: login_module_scss_1.default.input, type: 'number', placeholder: '\u8BF7\u8F93\u5165\u624B\u673A\u53F7', maxlength: 11, value: phone, onInput: (e) => setPhone(e.detail.value) })] }), loginType === 'code' ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: login_module_scss_1.default['input-group'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: login_module_scss_1.default['input-icon'], children: "\uD83D\uDD10" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: login_module_scss_1.default.input, type: 'number', placeholder: '\u8BF7\u8F93\u5165\u9A8C\u8BC1\u7801', maxlength: 6, value: code, onInput: (e) => setCode(e.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${login_module_scss_1.default['code-btn']} ${countdown > 0 ? login_module_scss_1.default.disabled : ''}`, onClick: sendCode, children: countdown > 0 ? `${countdown}s` : '获取验证码' })] })) : ((0, jsx_runtime_1.jsxs)(components_1.View, { className: login_module_scss_1.default['input-group'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: login_module_scss_1.default['input-icon'], children: "\uD83D\uDD11" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: login_module_scss_1.default.input, type: 'text', password: true, placeholder: '\u8BF7\u8F93\u5165\u5BC6\u7801', value: password, onInput: (e) => setPassword(e.detail.value) })] })), (0, jsx_runtime_1.jsx)(components_1.View, { className: login_module_scss_1.default['switch-type'], onClick: () => setLoginType(loginType === 'code' ? 'password' : 'code'), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: loginType === 'code' ? '密码登录' : '验证码登录' }) }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: login_module_scss_1.default['login-btn'], onClick: handleLogin, loading: loading, disabled: loading, children: "\u767B\u5F55" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: login_module_scss_1.default['register-link'], onClick: () => taro_1.default.navigateTo({ url: '/pages/auth/register' }), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u6CA1\u6709\u8D26\u53F7\uFF1F\u7ACB\u5373\u6CE8\u518C" }) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: login_module_scss_1.default['third-party'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: login_module_scss_1.default.divider, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: login_module_scss_1.default.line }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: login_module_scss_1.default.text, children: "\u5176\u4ED6\u767B\u5F55\u65B9\u5F0F" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: login_module_scss_1.default.line })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: login_module_scss_1.default['third-icons'], children: (0, jsx_runtime_1.jsx)(components_1.View, { className: `${login_module_scss_1.default['third-icon']} ${login_module_scss_1.default.wechat}`, onClick: handleWechatLogin, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u5FAE\u4FE1" }) }) })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: login_module_scss_1.default.agreement, children: (0, jsx_runtime_1.jsxs)(components_1.Text, { className: login_module_scss_1.default['agreement-text'], children: ["\u767B\u5F55\u5373\u8868\u793A\u540C\u610F", (0, jsx_runtime_1.jsx)(components_1.Text, { className: login_module_scss_1.default.link, children: "\u300A\u7528\u6237\u534F\u8BAE\u300B" }), "\u548C", (0, jsx_runtime_1.jsx)(components_1.Text, { className: login_module_scss_1.default.link, children: "\u300A\u9690\u79C1\u653F\u7B56\u300B" })] }) })] }));
}
//# sourceMappingURL=login.js.map