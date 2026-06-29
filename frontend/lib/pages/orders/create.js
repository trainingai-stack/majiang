"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CreateOrderPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const im_1 = require("../../utils/im");
const wechatPay_1 = require("../../utils/wechatPay");
const format_1 = require("../../utils/format");
const create_module_scss_1 = require("./create.module.scss");
function addHours(time, hours) {
    const [startHour, startMinute] = time.split(':').map(Number);
    const endHour = Math.min(startHour + hours, 24);
    return `${String(endHour).padStart(2, '0')}:${String(startMinute || 0).padStart(2, '0')}`;
}
function CreateOrderPage() {
    const router = (0, taro_1.useRouter)();
    const bookingGameId = router.params.gameId || '';
    const [merchant, setMerchant] = (0, react_1.useState)(null);
    const [room, setRoom] = (0, react_1.useState)(null);
    const [dateIndex, setDateIndex] = (0, react_1.useState)(0);
    const [timeIndex, setTimeIndex] = (0, react_1.useState)(0);
    const [durationIndex, setDurationIndex] = (0, react_1.useState)(2);
    const [remark, setRemark] = (0, react_1.useState)('');
    const [loading, setLoading] = (0, react_1.useState)(false);
    const dates = (0, react_1.useMemo)(() => {
        const nextDates = [];
        const now = new Date();
        for (let i = 0; i < 14; i++) {
            const date = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
            nextDates.push({
                value: date.toISOString().split('T')[0],
                label: i === 0 ? '今天' : i === 1 ? '明天' : `${date.getMonth() + 1}月${date.getDate()}日`
            });
        }
        return nextDates;
    }, []);
    const times = (0, react_1.useMemo)(() => {
        const nextTimes = [];
        for (let hour = 8; hour <= 22; hour += 1) {
            nextTimes.push({
                value: `${String(hour).padStart(2, '0')}:00`,
                label: `${hour}:00`
            });
        }
        return nextTimes;
    }, []);
    const durations = [1, 2, 3, 4, 5, 6, 7, 8].map(value => ({
        value,
        label: `${value}小时`
    }));
    (0, taro_1.useDidShow)(() => {
        if (router.params.merchantId) {
            fetchMerchant(router.params.merchantId, router.params.roomId);
        }
    });
    const fetchMerchant = async (merchantId, roomId) => {
        var _a;
        try {
            const data = await request_1.default.get(`/api/merchants/${merchantId}`);
            const selectedRoom = (data.rooms || []).find(item => item.id === roomId) || ((_a = data.rooms) === null || _a === void 0 ? void 0 : _a[0]) || null;
            setMerchant(data);
            setRoom(selectedRoom);
        }
        catch (error) {
            console.error(error);
        }
    };
    const selectedDate = dates[dateIndex] || dates[0];
    const selectedTime = times[timeIndex] || times[0];
    const selectedDuration = durations[durationIndex] || durations[0];
    const endTime = addHours(selectedTime.value, selectedDuration.value);
    const totalAmount = room ? room.hourlyPrice * selectedDuration.value : 0;
    const handleSubmit = async () => {
        if (!merchant || !room || loading) {
            return;
        }
        setLoading(true);
        try {
            let paid = false;
            const order = await request_1.default.post('/api/orders', {
                merchantId: merchant.id,
                roomId: room.id,
                scheduledDate: selectedDate.value,
                startTime: selectedTime.value,
                endTime,
                duration: selectedDuration.value,
                remark
            });
            try {
                await (0, wechatPay_1.payOrder)(order.id);
                paid = true;
                if (bookingGameId) {
                    try {
                        await syncBookingToGame(order);
                    }
                    catch (syncError) {
                        console.error(syncError);
                        taro_1.default.showToast({ title: '支付成功，组局同步失败', icon: 'none' });
                        return;
                    }
                }
                taro_1.default.showToast({ title: '支付成功', icon: 'success' });
            }
            catch (paymentError) {
                console.error(paymentError);
                taro_1.default.showToast({ title: '订单已创建，可稍后支付', icon: 'none' });
            }
            setTimeout(() => {
                const shouldReturnToCreate = !bookingGameId && paid && taro_1.default.getStorageSync('bookingReturnToCreateGame') === '1';
                if (shouldReturnToCreate) {
                    taro_1.default.setStorageSync('createGameSelectedOrderId', order.id);
                    taro_1.default.redirectTo({ url: '/pages/games/create' });
                    return;
                }
                if (!bookingGameId) {
                    taro_1.default.removeStorageSync('bookingReturnToCreateGame');
                }
                taro_1.default.redirectTo({ url: bookingGameId ? `/pages/games/detail?id=${bookingGameId}` : `/pages/orders/detail?id=${order.id}` });
            }, 1200);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const syncBookingToGame = async (order) => {
        const result = await request_1.default.post(`/api/games/${bookingGameId}/booking`, {
            orderId: order.id
        });
        taro_1.default.removeStorageSync('bookingForGameId');
        taro_1.default.removeStorageSync('bookingForGameTitle');
        try {
            const channel = await request_1.default.get(`/api/games/${bookingGameId}/im-channel`, undefined, {
                showError: false
            });
            if (channel.imChannelId) {
                await im_1.default.sendMessage(channel.imChannelId, {
                    content: result.message || buildBookingMessage(order),
                    messageType: 'text'
                });
            }
        }
        catch (error) {
            console.error('Failed to push booking message to IM:', error);
        }
    };
    if (!merchant || !room) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: create_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['create-order-page'], children: [bookingGameId && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['booking-context'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['booking-context-title'], children: "\u4E3A\u7EC4\u5C40\u8BA2\u623F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['booking-context-desc'], children: "\u652F\u4ED8\u6210\u529F\u540E\uFF0C\u623F\u95F4\u4F1A\u540C\u6B65\u5230\u7EC4\u5C40\u8BE6\u60C5\uFF0C\u5E76\u5728\u804A\u5929\u7FA4\u91CC\u901A\u77E5\u6240\u6709\u9EBB\u53CB\u3002" })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['merchant-name'], children: merchant.name }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default.address, children: merchant.address })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['section-title'], children: "\u9884\u7EA6\u623F\u95F4" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['room-card'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['room-name'], children: room.name }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: create_module_scss_1.default['room-meta'], children: [room.capacity, "\u4EBA \u00B7 ", (0, format_1.formatPrice)(room.hourlyPrice), "/\u5C0F\u65F6"] })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['section-title'], children: "\u9884\u7EA6\u65F6\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: dates, rangeKey: 'label', value: dateIndex, onChange: (event) => setDateIndex(Number(event.detail.value)), children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default.label, children: "\u65E5\u671F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default.value, children: selectedDate.label })] }) }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: times, rangeKey: 'label', value: timeIndex, onChange: (event) => setTimeIndex(Number(event.detail.value)), children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default.label, children: "\u5F00\u59CB\u65F6\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default.value, children: selectedTime.label })] }) }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: durations, rangeKey: 'label', value: durationIndex, onChange: (event) => setDurationIndex(Number(event.detail.value)), children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default.label, children: "\u65F6\u957F" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default.value, children: selectedDuration.label })] }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default.label, children: "\u7ED3\u675F\u65F6\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default.value, children: endTime })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['section-title'], children: "\u5907\u6CE8" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: create_module_scss_1.default.input, placeholder: '\u53EF\u586B\u5199\u5230\u5E97\u8BF4\u660E', value: remark, onInput: (event) => setRemark(event.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['price-panel'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['price-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['price-label'], children: "\u5E94\u4ED8\u91D1\u989D" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default.price, children: (0, format_1.formatPrice)(totalAmount) })] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: create_module_scss_1.default['price-desc'], children: [(0, format_1.formatPrice)(room.hourlyPrice), " \u00D7 ", selectedDuration.value, "\u5C0F\u65F6"] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: create_module_scss_1.default['submit-bar'], children: (0, jsx_runtime_1.jsx)(components_1.Button, { className: create_module_scss_1.default['pay-btn'], loading: loading, disabled: loading, onClick: handleSubmit, children: "\u9884\u7EA6\u5E76\u652F\u4ED8" }) })] }));
}
function buildBookingMessage(order) {
    var _a, _b;
    const merchantName = ((_a = order.merchant) === null || _a === void 0 ? void 0 : _a.name) || '已订棋牌室';
    const roomName = ((_b = order.room) === null || _b === void 0 ? void 0 : _b.name) || '已订房间';
    const date = order.scheduledDate ? order.scheduledDate.slice(0, 10) : '';
    return `房主已订房：${merchantName} · ${roomName}，时间 ${date} ${order.startTime}-${order.endTime}。`;
}
//# sourceMappingURL=create.js.map