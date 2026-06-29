"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = BlacklistPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const blacklist_module_scss_1 = require("./blacklist.module.scss");
function BlacklistPage() {
    const [blacklist, setBlacklist] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    (0, taro_1.useDidShow)(() => {
        fetchBlacklist();
    });
    const fetchBlacklist = async () => {
        try {
            setLoading(true);
            const res = await request_1.default.get('/api/users/blacklist');
            setBlacklist(res || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const handleRemove = async (targetId) => {
        const { confirm } = await taro_1.default.showModal({
            title: '确认移出',
            content: '确定要将该用户移出黑名单吗？'
        });
        if (confirm) {
            try {
                await request_1.default.delete(`/api/users/blacklist/${targetId}`);
                taro_1.default.showToast({ title: '已移出', icon: 'success' });
                fetchBlacklist();
            }
            catch (error) {
                console.error(error);
            }
        }
    };
    return ((0, jsx_runtime_1.jsx)(components_1.View, { className: blacklist_module_scss_1.default['blacklist-page'], children: loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: blacklist_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : blacklist.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: blacklist_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: blacklist_module_scss_1.default['empty-icon'], children: "\uD83D\uDEAB" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: blacklist_module_scss_1.default['empty-text'], children: "\u9ED1\u540D\u5355\u4E3A\u7A7A" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: blacklist_module_scss_1.default.blacklist, children: blacklist.map(item => {
                var _a, _b, _c;
                return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: blacklist_module_scss_1.default['blacklist-item'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: blacklist_module_scss_1.default['user-info'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: blacklist_module_scss_1.default.avatar, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_b = (_a = item.target) === null || _a === void 0 ? void 0 : _a.nickname) === null || _b === void 0 ? void 0 : _b.charAt(0)) || '?' }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: blacklist_module_scss_1.default.info, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: blacklist_module_scss_1.default.nickname, children: ((_c = item.target) === null || _c === void 0 ? void 0 : _c.nickname) || '未知用户' }), item.reason && (0, jsx_runtime_1.jsxs)(components_1.Text, { className: blacklist_module_scss_1.default.reason, children: ["\u539F\u56E0\uFF1A", item.reason] })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: blacklist_module_scss_1.default['remove-btn'], onClick: () => handleRemove(item.targetId), children: "\u79FB\u51FA" })] }, item.id));
            }) })) }));
}
//# sourceMappingURL=blacklist.js.map