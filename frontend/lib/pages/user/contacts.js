"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ContactsPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const contacts_module_scss_1 = require("./contacts.module.scss");
function ContactsPage() {
    const [contacts, setContacts] = (0, react_1.useState)([]);
    const [users, setUsers] = (0, react_1.useState)([]);
    const [keyword, setKeyword] = (0, react_1.useState)('');
    const [editingTargetId, setEditingTargetId] = (0, react_1.useState)('');
    const [remark, setRemark] = (0, react_1.useState)('');
    const [groupName, setGroupName] = (0, react_1.useState)('常玩搭子');
    const [tags, setTags] = (0, react_1.useState)('四川,晚间');
    const [loading, setLoading] = (0, react_1.useState)(false);
    (0, taro_1.useDidShow)(() => {
        fetchContacts();
        fetchRecommendations();
    });
    const fetchContacts = async () => {
        const res = await request_1.default.get('/api/friend-contacts', undefined, { showError: false });
        setContacts(res.contacts || []);
    };
    const fetchRecommendations = async () => {
        const res = await request_1.default.get('/api/users/recommendations', {
            keyword,
            minCreditScore: 80,
            limit: 10,
        }, { showError: false });
        setUsers(res.users || []);
    };
    const startEdit = (targetId, current) => {
        var _a;
        setEditingTargetId(targetId);
        setRemark((current === null || current === void 0 ? void 0 : current.remark) || ((_a = current === null || current === void 0 ? void 0 : current.target) === null || _a === void 0 ? void 0 : _a.nickname) || '');
        setGroupName((current === null || current === void 0 ? void 0 : current.groupName) || '常玩搭子');
        setTags(((current === null || current === void 0 ? void 0 : current.tags) || []).join(',') || '四川,晚间');
    };
    const saveContact = async () => {
        if (!editingTargetId)
            return;
        try {
            setLoading(true);
            await request_1.default.put(`/api/friend-contacts/${editingTargetId}`, {
                remark,
                groupName,
                tags: tags.split(/[,，\s]+/).map(item => item.trim()).filter(Boolean),
                source: 'profile',
            });
            setEditingTargetId('');
            await fetchContacts();
            taro_1.default.showToast({ title: '已保存', icon: 'success' });
        }
        finally {
            setLoading(false);
        }
    };
    const removeContact = async (targetId) => {
        await request_1.default.delete(`/api/friend-contacts/${targetId}`);
        await fetchContacts();
        taro_1.default.showToast({ title: '已移除', icon: 'success' });
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.page, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: contacts_module_scss_1.default.title, children: "\u597D\u53CB\u7BA1\u7406" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: contacts_module_scss_1.default.subtitle, children: "\u7ED9\u5E38\u73A9\u642D\u5B50\u52A0\u5907\u6CE8\u3001\u5206\u7EC4\u548C\u6807\u7B7E\uFF0C\u7EC4\u5C40\u65F6\u66F4\u5FEB\u627E\u5230\u5408\u9002\u7684\u4EBA\u3002" })] }), editingTargetId && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.panel, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: contacts_module_scss_1.default.panelTitle, children: "\u7F16\u8F91\u597D\u53CB\u8D44\u6599" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: contacts_module_scss_1.default.input, placeholder: '\u5907\u6CE8\u540D', value: remark, onInput: event => setRemark(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: contacts_module_scss_1.default.input, placeholder: '\u5206\u7EC4', value: groupName, onInput: event => setGroupName(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: contacts_module_scss_1.default.input, placeholder: '\u6807\u7B7E\uFF0C\u7528\u9017\u53F7\u5206\u9694', value: tags, onInput: event => setTags(event.detail.value) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.actions, children: [(0, jsx_runtime_1.jsx)(components_1.Button, { className: contacts_module_scss_1.default.ghostBtn, onClick: () => setEditingTargetId(''), children: "\u53D6\u6D88" }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: contacts_module_scss_1.default.primaryBtn, loading: loading, onClick: saveContact, children: "\u4FDD\u5B58" })] })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.panel, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: contacts_module_scss_1.default.panelTitle, children: "\u6211\u7684\u597D\u53CB\u6807\u7B7E" }), contacts.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: contacts_module_scss_1.default.empty, children: "\u8FD8\u6CA1\u6709\u7BA1\u7406\u8FC7\u597D\u53CB" })) : contacts.map(contact => {
                        var _a, _b;
                        return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.card, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: contacts_module_scss_1.default.avatar, children: (contact.remark || ((_a = contact.target) === null || _a === void 0 ? void 0 : _a.nickname) || '?').charAt(0) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.info, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: contacts_module_scss_1.default.name, children: contact.remark || ((_b = contact.target) === null || _b === void 0 ? void 0 : _b.nickname) || '麻友' }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: contacts_module_scss_1.default.meta, children: [contact.groupName || '未分组', " \u00B7 ", (contact.tags || []).join(' / ') || '无标签'] })] }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: contacts_module_scss_1.default.smallBtn, onClick: () => startEdit(contact.targetId, contact), children: "\u7F16\u8F91" }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: contacts_module_scss_1.default.dangerBtn, onClick: () => removeContact(contact.targetId), children: "\u79FB\u9664" })] }, contact.id));
                    })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.panel, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.search, children: [(0, jsx_runtime_1.jsx)(components_1.Input, { className: contacts_module_scss_1.default.searchInput, placeholder: '\u641C\u7D22\u6635\u79F0\u3001\u5730\u533A\u6216\u624B\u673A\u53F7', value: keyword, onInput: event => setKeyword(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: contacts_module_scss_1.default.searchBtn, onClick: fetchRecommendations, children: "\u641C\u7D22" })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: contacts_module_scss_1.default.panelTitle, children: "\u63A8\u8350\u9EBB\u53CB" }), users.map(user => {
                        var _a;
                        const contact = contacts.find(item => item.targetId === user.id);
                        return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.card, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: contacts_module_scss_1.default.avatar, children: ((_a = user.nickname) === null || _a === void 0 ? void 0 : _a.charAt(0)) || '?' }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: contacts_module_scss_1.default.info, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: contacts_module_scss_1.default.name, children: user.nickname || '麻友' }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: contacts_module_scss_1.default.meta, children: ["\u4FE1\u7528 ", user.creditScore || 100, " \u00B7 ", user.region || '未填地区'] })] }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: contacts_module_scss_1.default.primarySmallBtn, onClick: () => startEdit(user.id, contact), children: contact ? '编辑' : '加标签' })] }, user.id));
                    })] })] }));
}
//# sourceMappingURL=contacts.js.map