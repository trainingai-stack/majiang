"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MerchantDetail;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const detail_module_scss_1 = require("./detail.module.scss");
const facilityLabels = {
    air_conditioner: '空调',
    toilet: '厕所',
    heating: '暖气',
    auto_mahjong: '自动麻将机',
    bed: '床',
    computer: '电脑',
    tv: '电视',
    wifi: 'WiFi',
    water: '饮用水',
    tea: '茶水',
    snack: '零食',
    parking: '停车位'
};
const formatFacilities = (facilities) => {
    if (!facilities)
        return '';
    return facilities
        .split(',')
        .filter(f => f)
        .map(f => facilityLabels[f] || f)
        .join('、');
};
function MerchantDetail() {
    var _a;
    const router = (0, taro_1.useRouter)();
    const [merchant, setMerchant] = (0, react_1.useState)(null);
    const [rooms, setRooms] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    (0, taro_1.useDidShow)(() => {
        if (router.params.id) {
            fetchMerchant(router.params.id);
        }
    });
    const fetchMerchant = async (id) => {
        try {
            setLoading(true);
            const res = await request_1.default.get(`/api/merchants/${id}`);
            setMerchant(res);
            setRooms(res.rooms || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const handleBook = (room) => {
        const token = taro_1.default.getStorageSync('token');
        if (!token) {
            taro_1.default.navigateTo({ url: '/pages/auth/login' });
            return;
        }
        const bookingGameId = router.params.gameId || taro_1.default.getStorageSync('bookingForGameId') || '';
        const bookingQuery = bookingGameId ? `&gameId=${bookingGameId}` : '';
        taro_1.default.navigateTo({
            url: `/pages/orders/create?merchantId=${merchant === null || merchant === void 0 ? void 0 : merchant.id}&roomId=${room.id}${bookingQuery}`
        });
    };
    const handleCall = () => {
        if (merchant === null || merchant === void 0 ? void 0 : merchant.phone) {
            taro_1.default.makePhoneCall({ phoneNumber: merchant.phone });
        }
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    if (!merchant) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['empty-state'], children: "\u5546\u5BB6\u4E0D\u5B58\u5728" });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['detail-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Image, { className: detail_module_scss_1.default.cover, src: merchant.logo || 'https://via.placeholder.com/400', mode: 'aspectFill' }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['header-info'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.name, children: merchant.name }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['rating-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.star, children: "\u2605" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default.rating, children: ((_a = merchant.rating) === null || _a === void 0 ? void 0 : _a.toFixed(1)) || '暂无评分' }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default.count, children: ["(", merchant.reviewCount || 0, "\u6761\u8BC4\u4EF7)"] })] })] })] }), (router.params.gameId || taro_1.default.getStorageSync('bookingForGameId') || taro_1.default.getStorageSync('bookingReturnToCreateGame') === '1') && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['booking-context'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['booking-context-title'], children: router.params.gameId || taro_1.default.getStorageSync('bookingForGameId') ? '为组局选择房间' : '订完回到创建组局' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['booking-context-desc'], children: router.params.gameId || taro_1.default.getStorageSync('bookingForGameId') ? '预约并支付成功后，会同步到组局详情并推送到聊天群。' : '预约并支付成功后，会自动回到创建页使用这个房间。' })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-icon'], children: "\uD83D\uDCCD" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-text'], children: merchant.address })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-icon'], children: "\uD83D\uDCDE" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-text'], children: merchant.phone })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-icon'], children: "\uD83D\uDD50" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-text'], children: merchant.businessHours || '全天营业' })] }), merchant.description && ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default.description, children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['desc-text'], children: merchant.description }) }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['section-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['section-title'], children: "\u623F\u95F4\u5217\u8868" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default['section-count'], children: ["\u5171", rooms.length, "\u4E2A\u623F\u95F4"] })] }), rooms.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['empty-rooms'], children: "\u6682\u65E0\u623F\u95F4\u4FE1\u606F" })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['room-list'], children: rooms.map(room => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['room-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['room-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['room-name'], children: room.name }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${detail_module_scss_1.default['room-status']} ${detail_module_scss_1.default[`status-${room.status.toLowerCase()}`]}`, children: (0, format_1.getRoomStatusText)(room.status) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['room-info'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u5BB9\u7EB3\u4EBA\u6570\uFF1A" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: detail_module_scss_1.default['info-value'], children: [room.capacity, "\u4EBA"] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u65F6\u4EF7\uFF1A" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: `${detail_module_scss_1.default['info-value']} ${detail_module_scss_1.default.price}`, children: [(0, format_1.formatPrice)(room.hourlyPrice), "/\u5C0F\u65F6"] })] }), room.facilities && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['info-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-label'], children: "\u8BBE\u65BD\uFF1A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: detail_module_scss_1.default['info-value'], children: formatFacilities(room.facilities) })] }))] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: detail_module_scss_1.default['room-actions'], children: (0, jsx_runtime_1.jsx)(components_1.Button, { className: detail_module_scss_1.default['book-btn'], onClick: () => handleBook(room), disabled: room.status === 'MAINTENANCE', children: room.status === 'MAINTENANCE' ? '维护中' : '预约房间' }) })] }, room.id))) }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: detail_module_scss_1.default['action-bar'], children: [(0, jsx_runtime_1.jsx)(components_1.Button, { className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-secondary']}`, onClick: handleCall, children: "\u7535\u8BDD\u54A8\u8BE2" }), (0, jsx_runtime_1.jsx)(components_1.Button, { style: { marginTop: '0px' }, className: `${detail_module_scss_1.default['action-btn']} ${detail_module_scss_1.default['btn-primary']}`, onClick: () => taro_1.default.navigateTo({ url: `/pages/merchants/reviews?id=${merchant.id}` }), children: "\u67E5\u770B\u8BC4\u4EF7" })] })] }));
}
//# sourceMappingURL=detail.js.map