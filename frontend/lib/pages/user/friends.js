"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = FriendsPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const im_1 = require("../../utils/im");
const format_1 = require("../../utils/format");
const friends_module_scss_1 = require("./friends.module.scss");
function FriendsPage() {
    const [contacts, setContacts] = (0, react_1.useState)([]);
    const [editingTargetId, setEditingTargetId] = (0, react_1.useState)('');
    const [remark, setRemark] = (0, react_1.useState)('');
    const [groupName, setGroupName] = (0, react_1.useState)('常玩搭子');
    const [tags, setTags] = (0, react_1.useState)('四川,晚间');
    const [loading, setLoading] = (0, react_1.useState)(false);
    const [chattingTargetId, setChattingTargetId] = (0, react_1.useState)('');
    (0, taro_1.useDidShow)(() => {
        fetchContacts();
    });
    const fetchContacts = async () => {
        try {
            setLoading(true);
            const res = await request_1.default.get('/api/friend-contacts', undefined, { showError: false });
            setContacts(res.contacts || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const startEditContact = (contact) => {
        var _a;
        setEditingTargetId(contact.targetId);
        setRemark(contact.remark || ((_a = contact.target) === null || _a === void 0 ? void 0 : _a.nickname) || '');
        setGroupName(contact.groupName || '常玩搭子');
        setTags((contact.tags || []).join(',') || '四川,晚间');
    };
    const saveContact = async () => {
        if (!editingTargetId)
            return;
        try {
            await request_1.default.put(`/api/friend-contacts/${editingTargetId}`, {
                remark,
                groupName,
                tags: tags.split(/[,，\s]+/).map(item => item.trim()).filter(Boolean),
                source: 'friends'
            });
            setEditingTargetId('');
            await fetchContacts();
            taro_1.default.showToast({ title: '已保存', icon: 'success' });
        }
        catch (error) {
            taro_1.default.showToast({ title: error.message || '保存失败', icon: 'none' });
        }
    };
    const openChat = async (contact) => {
        const peer = contact.target;
        if (!(peer === null || peer === void 0 ? void 0 : peer.id))
            return;
        try {
            setChattingTargetId(peer.id);
            const channel = await im_1.default.createDirectChannel({
                peerId: peer.id,
                metadata: { greeting: '我们已经是好友，开始聊天吧。' }
            });
            taro_1.default.navigateTo({
                url: `/pages/user/direct-chat?channelId=${channel.id}&peerId=${peer.id}&name=${encodeURIComponent(contact.remark || peer.nickname || '麻友')}&avatar=${encodeURIComponent(peer.avatar || '')}`
            });
        }
        catch (error) {
            taro_1.default.showToast({ title: error.message || '进入私信失败', icon: 'none' });
        }
        finally {
            setChattingTargetId('');
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: friends_module_scss_1.default['friends-page'], children: [editingTargetId && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: friends_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: friends_module_scss_1.default['section-title'], children: "\u7F16\u8F91\u597D\u53CB\u8D44\u6599" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: friends_module_scss_1.default.input, placeholder: '\u5907\u6CE8\u540D', value: remark, onInput: event => setRemark(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: friends_module_scss_1.default.input, placeholder: '\u5206\u7EC4', value: groupName, onInput: event => setGroupName(event.detail.value) }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: friends_module_scss_1.default.input, placeholder: '\u6807\u7B7E\uFF0C\u7528\u9017\u53F7\u5206\u9694', value: tags, onInput: event => setTags(event.detail.value) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: friends_module_scss_1.default['edit-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.Button, { className: friends_module_scss_1.default['ghost-btn'], onClick: () => setEditingTargetId(''), children: "\u53D6\u6D88" }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: friends_module_scss_1.default['primary-btn'], onClick: saveContact, children: "\u4FDD\u5B58" })] })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: friends_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: friends_module_scss_1.default['section-title'], children: "\u6211\u7684\u597D\u53CB" }), loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: friends_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : contacts.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: friends_module_scss_1.default.empty, children: "\u8FD8\u6CA1\u6709\u597D\u53CB\u3002\u53BB\u7EC4\u5C40\u8BE6\u60C5\u91CC\u70B9\u9EBB\u53CB\u5934\u50CF\u6DFB\u52A0\u3002" })) : contacts.map(contact => {
                        var _a, _b, _c, _d;
                        return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: friends_module_scss_1.default['friend-card'], children: [(0, jsx_runtime_1.jsx)(Avatar, { user: contact.target }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: friends_module_scss_1.default.info, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: friends_module_scss_1.default.nickname, children: contact.remark || ((_a = contact.target) === null || _a === void 0 ? void 0 : _a.nickname) || '麻友' }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: friends_module_scss_1.default.meta, children: [contact.groupName || '未分组', " \u00B7 ", (contact.tags || []).join(' / ') || '未加标签'] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: friends_module_scss_1.default.meta, children: ["\u4FE1\u7528 ", ((_b = contact.target) === null || _b === void 0 ? void 0 : _b.creditScore) || 100, " \u00B7 ", (0, format_1.getSkillLevelText)(((_c = contact.target) === null || _c === void 0 ? void 0 : _c.skillLevel) || ''), " \u00B7 ", (0, format_1.getGameTypeText)(((_d = contact.target) === null || _d === void 0 ? void 0 : _d.gamePreference) || '')] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: friends_module_scss_1.default.actions, children: [(0, jsx_runtime_1.jsx)(components_1.Button, { className: friends_module_scss_1.default['ghost-btn'], onClick: () => startEditContact(contact), children: "\u5907\u6CE8" }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: friends_module_scss_1.default['primary-btn'], loading: chattingTargetId === contact.targetId, onClick: () => openChat(contact), children: "\u79C1\u4FE1" })] })] }, contact.id));
                    })] })] }));
}
function Avatar({ user }) {
    var _a;
    if (user === null || user === void 0 ? void 0 : user.avatar) {
        return (0, jsx_runtime_1.jsx)(components_1.Image, { className: friends_module_scss_1.default.avatar, src: getAssetUrl(user.avatar), mode: 'aspectFill' });
    }
    return ((0, jsx_runtime_1.jsx)(components_1.View, { className: friends_module_scss_1.default.avatar, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: ((_a = user === null || user === void 0 ? void 0 : user.nickname) === null || _a === void 0 ? void 0 : _a.charAt(0)) || '麻' }) }));
}
function getAssetUrl(url) {
    if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
        return url;
    }
    return `${request_1.default.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}
//# sourceMappingURL=friends.js.map