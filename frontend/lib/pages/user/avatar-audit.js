"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AvatarAuditPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const avatar_audit_module_scss_1 = require("./avatar-audit.module.scss");
function AvatarAuditPage() {
    const [avatarUrl, setAvatarUrl] = (0, react_1.useState)('');
    const [reviewKey, setReviewKey] = (0, react_1.useState)('');
    const [audits, setAudits] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(false);
    (0, taro_1.useDidShow)(() => {
        fetchAudits();
    });
    const fetchAudits = async () => {
        const res = await request_1.default.get('/api/users/avatar-verifications/my', undefined, { showError: false });
        setAudits(res.audits || []);
    };
    const submitAudit = async () => {
        if (!avatarUrl.trim()) {
            taro_1.default.showToast({ title: '请输入头像地址', icon: 'none' });
            return;
        }
        try {
            setLoading(true);
            await request_1.default.post('/api/users/avatar-verifications', { avatarUrl });
            setAvatarUrl('');
            await fetchAudits();
            taro_1.default.showToast({ title: '已提交审核', icon: 'success' });
        }
        finally {
            setLoading(false);
        }
    };
    const review = async (auditId, decision) => {
        if (!reviewKey.trim()) {
            taro_1.default.showToast({ title: '请输入审核 key', icon: 'none' });
            return;
        }
        await request_1.default.post(`/api/users/avatar-verifications/${auditId}/review`, {
            decision,
            reviewKey,
            reason: decision === 'REJECT' ? '头像不符合真人规范' : '',
        });
        await fetchAudits();
        taro_1.default.showToast({ title: decision === 'APPROVE' ? '已通过' : '已拒绝', icon: 'success' });
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: avatar_audit_module_scss_1.default.page, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: avatar_audit_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: avatar_audit_module_scss_1.default.title, children: "\u771F\u4EBA\u5934\u50CF\u5BA1\u6838" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: avatar_audit_module_scss_1.default.subtitle, children: "\u63D0\u4EA4\u6E05\u6670\u5934\u50CF\uFF0C\u5BA1\u6838\u901A\u8FC7\u540E\u5728\u8D44\u6599\u3001\u63A8\u8350\u3001\u804A\u5929\u548C\u7EC4\u5C40\u573A\u666F\u5C55\u793A\u53EF\u4FE1\u6807\u8BC6\u3002" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: avatar_audit_module_scss_1.default.panel, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: avatar_audit_module_scss_1.default.panelTitle, children: "\u63D0\u4EA4\u5934\u50CF" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: avatar_audit_module_scss_1.default.input, placeholder: '\u5934\u50CF\u56FE\u7247 URL', value: avatarUrl, onInput: event => setAvatarUrl(event.detail.value) }), avatarUrl ? (0, jsx_runtime_1.jsx)(components_1.Image, { className: avatar_audit_module_scss_1.default.preview, src: avatarUrl, mode: 'aspectFill' }) : null, (0, jsx_runtime_1.jsx)(components_1.Button, { className: avatar_audit_module_scss_1.default.primaryBtn, loading: loading, onClick: submitAudit, children: "\u63D0\u4EA4\u5BA1\u6838" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: avatar_audit_module_scss_1.default.panel, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: avatar_audit_module_scss_1.default.panelTitle, children: "\u5BA1\u6838\u8BB0\u5F55" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: avatar_audit_module_scss_1.default.input, placeholder: '\u672C\u5730\u5BA1\u6838 key\uFF0C\u53EF\u7531\u7BA1\u7406\u5458\u4F7F\u7528', value: reviewKey, onInput: event => setReviewKey(event.detail.value) }), audits.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: avatar_audit_module_scss_1.default.empty, children: "\u6682\u65E0\u5BA1\u6838\u8BB0\u5F55" })) : audits.map(audit => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: avatar_audit_module_scss_1.default.auditCard, children: [(0, jsx_runtime_1.jsx)(components_1.Image, { className: avatar_audit_module_scss_1.default.thumb, src: audit.avatarUrl, mode: 'aspectFill' }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: avatar_audit_module_scss_1.default.auditInfo, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: avatar_audit_module_scss_1.default.auditStatus, children: statusText(audit.status) }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: avatar_audit_module_scss_1.default.auditMeta, children: audit.reason || audit.createdAt })] }), audit.status === 'PENDING' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: avatar_audit_module_scss_1.default.auditActions, children: [(0, jsx_runtime_1.jsx)(components_1.Button, { className: avatar_audit_module_scss_1.default.smallBtn, onClick: () => review(audit.id, 'APPROVE'), children: "\u901A\u8FC7" }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: avatar_audit_module_scss_1.default.dangerBtn, onClick: () => review(audit.id, 'REJECT'), children: "\u62D2\u7EDD" })] }))] }, audit.id)))] })] }));
}
function statusText(status) {
    const text = {
        PENDING: '待审核',
        APPROVED: '已通过',
        REJECTED: '已拒绝',
    };
    return text[status] || status;
}
//# sourceMappingURL=avatar-audit.js.map