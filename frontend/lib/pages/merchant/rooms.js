"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MerchantRooms;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const rooms_module_scss_1 = require("./rooms.module.scss");
function MerchantRooms() {
    const [rooms, setRooms] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    (0, taro_1.useDidShow)(() => {
        fetchRooms();
    });
    const fetchRooms = async () => {
        try {
            setLoading(true);
            const res = await request_1.default.get('/api/rooms/merchant/my');
            setRooms(res || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const handleStatusChange = async (room, status) => {
        try {
            await request_1.default.put(`/api/rooms/${room.id}/status`, { status });
            taro_1.default.showToast({ title: '状态已更新', icon: 'success' });
            fetchRooms();
        }
        catch (error) {
            console.error(error);
        }
    };
    const goToEdit = (roomId) => {
        if (roomId) {
            taro_1.default.navigateTo({ url: `/pages/merchant/room-edit?id=${roomId}` });
        }
        else {
            taro_1.default.navigateTo({ url: '/pages/merchant/room-edit' });
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default['rooms-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: rooms_module_scss_1.default.title, children: "\u623F\u95F4\u7BA1\u7406" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: rooms_module_scss_1.default['add-btn'], onClick: () => goToEdit(), children: "+ \u6DFB\u52A0\u623F\u95F4" })] }), loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: rooms_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : rooms.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: rooms_module_scss_1.default['empty-icon'], children: "\uD83C\uDFE0" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: rooms_module_scss_1.default['empty-text'], children: "\u6682\u65E0\u623F\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: rooms_module_scss_1.default['add-room-btn'], onClick: () => goToEdit(), children: "\u6DFB\u52A0\u623F\u95F4" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: rooms_module_scss_1.default['room-list'], children: rooms.map(room => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default['room-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default['room-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: rooms_module_scss_1.default['room-name'], children: room.name }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${rooms_module_scss_1.default['room-status']} ${rooms_module_scss_1.default[`status-${room.status.toLowerCase()}`]}`, children: (0, format_1.getRoomStatusText)(room.status) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default['room-info'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: rooms_module_scss_1.default['info-label'], children: "\u5BB9\u7EB3\u4EBA\u6570\uFF1A" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: rooms_module_scss_1.default['info-value'], children: [room.capacity, "\u4EBA"] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: rooms_module_scss_1.default['info-label'], children: "\u65F6\u4EF7\uFF1A" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: `${rooms_module_scss_1.default['info-value']} ${rooms_module_scss_1.default.price}`, children: [(0, format_1.formatPrice)(room.hourlyPrice), "/\u5C0F\u65F6"] })] }), room.facilities && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: rooms_module_scss_1.default['info-label'], children: "\u8BBE\u65BD\uFF1A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: rooms_module_scss_1.default['info-value'], children: room.facilities })] }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default['room-actions'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: rooms_module_scss_1.default['status-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${rooms_module_scss_1.default['status-btn']} ${room.status === 'AVAILABLE' ? rooms_module_scss_1.default.active : ''}`, onClick: () => handleStatusChange(room, 'AVAILABLE'), children: "\u7A7A\u95F2" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${rooms_module_scss_1.default['status-btn']} ${room.status === 'MAINTENANCE' ? rooms_module_scss_1.default.active : ''}`, onClick: () => handleStatusChange(room, 'MAINTENANCE'), children: "\u7EF4\u62A4" })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: rooms_module_scss_1.default['edit-btn'], onClick: () => goToEdit(room.id), children: "\u7F16\u8F91" })] })] }, room.id))) }))] }));
}
//# sourceMappingURL=rooms.js.map