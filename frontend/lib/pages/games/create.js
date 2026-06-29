"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CreateGame;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const im_1 = require("../../utils/im");
const types_1 = require("../../types");
const create_module_scss_1 = require("./create.module.scss");
const initialForm = {
    title: '',
    gameType: types_1.GameType.SICHUAN,
    maxPlayers: 4,
    location: '',
    merchantId: '',
    roomId: '',
    scheduledTime: '',
    duration: 3,
    isPrivate: false,
    password: '',
    description: ''
};
function CreateGame() {
    var _a, _b;
    const [form, setForm] = (0, react_1.useState)(initialForm);
    const [gameTypeIndex, setGameTypeIndex] = (0, react_1.useState)(0);
    const [dateIndex, setDateIndex] = (0, react_1.useState)(0);
    const [timeIndex, setTimeIndex] = (0, react_1.useState)(0);
    const [loading, setLoading] = (0, react_1.useState)(false);
    const [venueFlow, setVenueFlow] = (0, react_1.useState)('GROUP_FIRST');
    const [unusedOrders, setUnusedOrders] = (0, react_1.useState)([]);
    const [selectedBookingOrderId, setSelectedBookingOrderId] = (0, react_1.useState)('');
    const gameTypes = [
        { value: types_1.GameType.SICHUAN, label: '四川麻将' },
        { value: types_1.GameType.GUOBIAO, label: '国标麻将' },
        { value: types_1.GameType.GUANGDONG, label: '广东麻将' },
        { value: types_1.GameType.OTHER, label: '其他' }
    ];
    const dates = (0, react_1.useMemo)(() => {
        const nextDates = [];
        const now = new Date();
        for (let i = 0; i < 7; i++) {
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
        for (let h = 8; h <= 23; h++) {
            nextTimes.push({
                value: `${h.toString().padStart(2, '0')}:00`,
                label: `${h}:00`
            });
        }
        return nextTimes;
    }, []);
    const selectedBookingOrder = unusedOrders.find(order => order.id === selectedBookingOrderId);
    (0, taro_1.useDidShow)(() => {
        fetchUnusedOrders();
    });
    const fetchUnusedOrders = async () => {
        try {
            const res = await request_1.default.get('/api/orders/my', {
                status: 'PENDING_CHECKIN',
                limit: 5
            }, { showError: false });
            const orders = res.orders || [];
            setUnusedOrders(orders);
            const preferredOrderId = taro_1.default.getStorageSync('createGameSelectedOrderId');
            const preferredOrder = preferredOrderId ? orders.find(order => order.id === preferredOrderId) : null;
            if (preferredOrder) {
                taro_1.default.removeStorageSync('createGameSelectedOrderId');
                taro_1.default.removeStorageSync('bookingReturnToCreateGame');
                await applyUnusedOrder(preferredOrder);
            }
            else if (selectedBookingOrderId && !orders.some(order => order.id === selectedBookingOrderId)) {
                handleVenueFlowChange('GROUP_FIRST');
            }
        }
        catch (error) {
            console.error(error);
            setUnusedOrders([]);
        }
    };
    const handleInputChange = (field, value) => {
        setForm(prev => (Object.assign(Object.assign({}, prev), { [field]: value })));
    };
    const handleVenueFlowChange = (nextFlow) => {
        setVenueFlow(nextFlow);
        if (nextFlow === 'GROUP_FIRST') {
            setSelectedBookingOrderId('');
            setForm(prev => (Object.assign(Object.assign({}, prev), { merchantId: '', roomId: '', location: '' })));
        }
    };
    const applyUnusedOrder = async (order) => {
        setVenueFlow('BOOKED_FIRST');
        setSelectedBookingOrderId(order.id);
        const scheduledDate = getDateValue(order.scheduledDate);
        const startTime = normalizeTime(order.startTime);
        const nextDateIndex = dates.findIndex(item => item.value === scheduledDate);
        const nextTimeIndex = times.findIndex(item => item.value === startTime);
        if (nextDateIndex >= 0)
            setDateIndex(nextDateIndex);
        if (nextTimeIndex >= 0)
            setTimeIndex(nextTimeIndex);
        let selectedRoom = order.room;
        try {
            const merchantDetail = await request_1.default.get(`/api/merchants/${order.merchantId}`, undefined, { showError: false });
            selectedRoom = (merchantDetail.rooms || []).find(item => item.id === order.roomId) || selectedRoom;
        }
        catch (error) {
            console.error(error);
        }
        setForm(prev => (Object.assign(Object.assign({}, prev), { merchantId: order.merchantId, roomId: order.roomId, maxPlayers: (selectedRoom === null || selectedRoom === void 0 ? void 0 : selectedRoom.capacity) || prev.maxPlayers, scheduledTime: `${scheduledDate}T${startTime}:00`, duration: order.duration || prev.duration, location: buildOrderLocation(order) })));
    };
    const goBookRoom = () => {
        taro_1.default.setStorageSync('bookingReturnToCreateGame', '1');
        taro_1.default.showToast({ title: '订完房会回到这里', icon: 'none' });
        setTimeout(() => {
            taro_1.default.switchTab({ url: '/pages/merchants/index' });
        }, 600);
    };
    const handleGameTypeChange = (e) => {
        const index = Number(e.detail.value);
        setGameTypeIndex(index);
        handleInputChange('gameType', gameTypes[index].value);
    };
    const handleDateChange = (e) => {
        const index = Number(e.detail.value);
        setDateIndex(index);
        updateScheduledTime(index, timeIndex);
    };
    const handleTimeChange = (e) => {
        const index = Number(e.detail.value);
        setTimeIndex(index);
        updateScheduledTime(dateIndex, index);
    };
    const updateScheduledTime = (dateIdx, timeIdx) => {
        var _a, _b;
        const date = ((_a = dates[dateIdx]) === null || _a === void 0 ? void 0 : _a.value) || dates[0].value;
        const time = ((_b = times[timeIdx]) === null || _b === void 0 ? void 0 : _b.value) || times[0].value;
        handleInputChange('scheduledTime', `${date}T${time}:00`);
    };
    const buildGamePayload = (scheduledTime) => {
        const hasBookedRoom = venueFlow === 'BOOKED_FIRST' && Boolean(selectedBookingOrderId);
        return Object.assign(Object.assign({}, form), { merchantId: hasBookedRoom ? form.merchantId : '', roomId: hasBookedRoom ? form.roomId : '', location: hasBookedRoom ? form.location : '', scheduledTime: selectedBookingOrder ? buildOrderScheduledTime(selectedBookingOrder) : scheduledTime || form.scheduledTime || `${dates[dateIndex].value}T${times[timeIndex].value}:00`, deposit: null, fee: null, maxPlayers: Number(form.maxPlayers), duration: selectedBookingOrder ? selectedBookingOrder.duration : Number(form.duration) });
    };
    const handleSubmit = async () => {
        if (!form.title.trim()) {
            taro_1.default.showToast({ title: '请输入标题', icon: 'none' });
            return;
        }
        if (venueFlow === 'BOOKED_FIRST' && !selectedBookingOrderId) {
            taro_1.default.showToast({ title: '请先选择一个已支付未使用的订房', icon: 'none' });
            return;
        }
        const scheduledTime = form.scheduledTime || `${dates[dateIndex].value}T${times[timeIndex].value}:00`;
        setLoading(true);
        try {
            const data = buildGamePayload(scheduledTime);
            const game = await request_1.default.post('/api/games', data);
            try {
                const channel = await im_1.default.createRoom({
                    title: game.title || data.title,
                    maxParticipants: data.maxPlayers,
                    metadata: {
                        gameId: game.id,
                        source: 'game-create'
                    }
                });
                await request_1.default.post(`/api/games/${game.id}/im-channel`, { imChannelId: channel.id }, { showError: false });
            }
            catch (imError) {
                console.error('Failed to create IM room:', imError);
            }
            if (venueFlow === 'BOOKED_FIRST' && selectedBookingOrderId) {
                await request_1.default.post(`/api/games/${game.id}/booking`, {
                    orderId: selectedBookingOrderId
                }, { showError: false });
            }
            taro_1.default.showToast({ title: '创建成功', icon: 'success' });
            setTimeout(() => {
                taro_1.default.redirectTo({ url: `/pages/games/detail?id=${game.id}` });
            }, 1500);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const submitText = venueFlow === 'BOOKED_FIRST'
        ? '用已订房间发起组局'
        : '先发起组局，稍后订房';
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['create-page'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: create_module_scss_1.default['flow-section'], children: unusedOrders.length > 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['booking-panel'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['booking-panel-head'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['booking-panel-title'], children: "\u4F60\u6709\u5F85\u6838\u9500\u623F\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['booking-panel-desc'], children: "\u9009\u4E00\u4E2A\u5DF2\u9884\u8BA2\u623F\u95F4\uFF0C\u4E0B\u9762\u53EA\u586B\u7EC4\u5C40\u4FE1\u606F\u5C31\u80FD\u53D1\u8D77\u3002" })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['flow-badge'], children: "\u53EF\u76F4\u63A5\u7528" })] }), unusedOrders.map(order => {
                            var _a, _b;
                            return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${create_module_scss_1.default['booked-order']} ${selectedBookingOrderId === order.id ? create_module_scss_1.default.active : ''}`, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['booked-order-main'], children: [(0, jsx_runtime_1.jsxs)(components_1.Text, { className: create_module_scss_1.default['booked-order-title'], children: [((_a = order.merchant) === null || _a === void 0 ? void 0 : _a.name) || '已订商家', " \u00B7 ", ((_b = order.room) === null || _b === void 0 ? void 0 : _b.name) || '房间'] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: create_module_scss_1.default['booked-order-meta'], children: [getDateValue(order.scheduledDate), " ", order.startTime, "-", order.endTime, " \u00B7 ", order.duration, "\u5C0F\u65F6"] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: create_module_scss_1.default['booked-use-btn'], onClick: () => applyUnusedOrder(order), children: selectedBookingOrderId === order.id ? '已选' : '使用' })] }, order.id));
                        }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['booking-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${create_module_scss_1.default['booking-action']} ${create_module_scss_1.default.primary}`, onClick: goBookRoom, children: "\u91CD\u65B0\u8BA2" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: create_module_scss_1.default['booking-action'], onClick: () => handleVenueFlowChange('GROUP_FIRST'), children: "\u4EE5\u540E\u518D\u8BA2" })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['booking-choice-note'], children: selectedBookingOrder
                                ? `当前使用：${((_a = selectedBookingOrder.merchant) === null || _a === void 0 ? void 0 : _a.name) || '已订商家'} · ${((_b = selectedBookingOrder.room) === null || _b === void 0 ? void 0 : _b.name) || '房间'}`
                                : venueFlow === 'GROUP_FIRST'
                                    ? '当前选择：以后再订，创建后房主可在详情页订房。'
                                    : '请选择一个已预订房间。' })] })) : ((0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['booking-panel'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: create_module_scss_1.default['booking-panel-head'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['booking-panel-title'], children: "\u8FD8\u6CA1\u6709\u9884\u8BA2\u623F\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['booking-panel-desc'], children: "\u53EF\u4EE5\u5148\u8BA2\u623F\uFF0C\u4E5F\u53EF\u4EE5\u5148\u53D1\u8D77\u7EC4\u5C40\uFF0C\u4EBA\u6570\u5DEE\u4E0D\u591A\u540E\u518D\u8BA2\u3002" })] }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['booking-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${create_module_scss_1.default['booking-action']} ${create_module_scss_1.default.primary}`, onClick: goBookRoom, children: "\u9884\u8BA2\u623F\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: create_module_scss_1.default['booking-action'], onClick: () => handleVenueFlowChange('GROUP_FIRST'), children: "\u4EE5\u540E\u518D\u8BA2" })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['booking-choice-note'], children: "\u5F53\u524D\u9009\u62E9\uFF1A\u4EE5\u540E\u518D\u8BA2\uFF0C\u521B\u5EFA\u540E\u623F\u4E3B\u53EF\u5728\u8BE6\u60C5\u9875\u8BA2\u623F\u3002" })] })) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u6807\u9898" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: create_module_scss_1.default['form-input'], placeholder: '\u8BF7\u8F93\u5165\u7EC4\u5C40\u6807\u9898', value: form.title, onInput: (e) => handleInputChange('title', e.detail.value) })] }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: gameTypes, rangeKey: 'label', value: gameTypeIndex, onChange: handleGameTypeChange, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u9EBB\u5C06\u7C7B\u578B" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-picker'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['picker-label'], children: gameTypes[gameTypeIndex].label }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['picker-arrow'], children: ">" })] })] }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u4EBA\u6570" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: create_module_scss_1.default['player-count'], children: [2, 3, 4].map(num => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${create_module_scss_1.default['count-btn']} ${form.maxPlayers === num ? create_module_scss_1.default.active : ''}`, onClick: () => handleInputChange('maxPlayers', num), children: [num, "\u4EBA"] }, num))) })] }), venueFlow === 'BOOKED_FIRST' ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u65F6\u95F4\u548C\u65F6\u957F" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['locked-booking-time'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['locked-booking-title'], children: selectedBookingOrder ? `${getDateValue(selectedBookingOrder.scheduledDate)} ${selectedBookingOrder.startTime}-${selectedBookingOrder.endTime}` : '选择已订房间后自动带入' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['locked-booking-meta'], children: selectedBookingOrder ? `${selectedBookingOrder.duration}小时，创建后按订单时间同步到组局` : '先订房路径不允许手动改时间，避免组局时间和订单冲突。' })] })] })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: dates, rangeKey: 'label', value: dateIndex, onChange: handleDateChange, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: `${create_module_scss_1.default['form-item']} ${create_module_scss_1.default.half}`, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u65E5\u671F" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-picker'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['picker-label'], children: dates[dateIndex].label }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['picker-arrow'], children: ">" })] })] }) }), (0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'selector', range: times, rangeKey: 'label', value: timeIndex, onChange: handleTimeChange, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: `${create_module_scss_1.default['form-item']} ${create_module_scss_1.default.half}`, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u65F6\u95F4" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-picker'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['picker-label'], children: times[timeIndex].label }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['picker-arrow'], children: ">" })] })] }) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u65F6\u957F(\u5C0F\u65F6)" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: create_module_scss_1.default['form-input'], type: 'number', placeholder: '\u8BF7\u8F93\u5165\u65F6\u957F', value: String(form.duration), onInput: (e) => handleInputChange('duration', e.detail.value) })] })] })), venueFlow === 'BOOKED_FIRST' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u5730\u70B9" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['locked-booking-time'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['locked-booking-title'], children: selectedBookingOrder ? buildOrderLocation(selectedBookingOrder) : '选择已订房间后自动带入' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['locked-booking-meta'], children: "\u5730\u70B9\u6765\u81EA\u8BA2\u5355\uFF0C\u521B\u5EFA\u540E\u4F1A\u663E\u793A\u4E3A\u201C\u5DF2\u8BA2\u623F\u201D\u3002" })] })] })), venueFlow === 'GROUP_FIRST' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u5730\u70B9" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['locked-booking-time'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['locked-booking-title'], children: "\u6682\u4E0D\u586B\u5199\u5730\u70B9" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['locked-booking-meta'], children: "\u5148\u628A\u4EBA\u51D1\u8D77\u6765\uFF0C\u623F\u4E3B\u5728\u7EC4\u5C40\u8BE6\u60C5\u8BA2\u623F\u540E\u518D\u540C\u6B65\u5730\u70B9\u5E76\u901A\u77E5\u7FA4\u804A\u3002" })] })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-switch-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u79C1\u5BC6\u5C40" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${create_module_scss_1.default.switch} ${form.isPrivate ? create_module_scss_1.default.active : ''}`, onClick: () => handleInputChange('isPrivate', !form.isPrivate), children: (0, jsx_runtime_1.jsx)(components_1.View, { className: create_module_scss_1.default['switch-dot'] }) })] }), form.isPrivate && ((0, jsx_runtime_1.jsx)(components_1.Input, { className: `${create_module_scss_1.default['form-input']} ${create_module_scss_1.default['mt-20']}`, placeholder: '\u8BF7\u8F93\u5165\u53E3\u4EE4', value: form.password, onInput: (e) => handleInputChange('password', e.detail.value) }))] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: create_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: create_module_scss_1.default['form-label'], children: "\u5907\u6CE8" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: create_module_scss_1.default['form-input'], placeholder: '\u5176\u4ED6\u8BF4\u660E', value: form.description, onInput: (e) => handleInputChange('description', e.detail.value) })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: create_module_scss_1.default['submit-section'], children: (0, jsx_runtime_1.jsx)(components_1.Button, { className: create_module_scss_1.default['submit-btn'], onClick: handleSubmit, loading: loading, disabled: loading, children: submitText }) })] }));
}
function getDateValue(date) {
    if (!date)
        return new Date().toISOString().split('T')[0];
    if (/^\d{4}-\d{2}-\d{2}/.test(date))
        return date.slice(0, 10);
    return new Date(date).toISOString().split('T')[0];
}
function normalizeTime(time) {
    if (!time)
        return '08:00';
    const [hour = '08', minute = '00'] = time.split(':');
    return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
}
function buildOrderScheduledTime(order) {
    return `${getDateValue(order.scheduledDate)}T${normalizeTime(order.startTime)}:00`;
}
function buildOrderLocation(order) {
    var _a, _b, _c;
    const merchantName = ((_a = order.merchant) === null || _a === void 0 ? void 0 : _a.name) || '已订棋牌室';
    const roomName = ((_b = order.room) === null || _b === void 0 ? void 0 : _b.name) || '已订房间';
    const address = ((_c = order.merchant) === null || _c === void 0 ? void 0 : _c.address) ? ` · ${order.merchant.address}` : '';
    return `${merchantName} · ${roomName}${address}`;
}
//# sourceMappingURL=create.js.map