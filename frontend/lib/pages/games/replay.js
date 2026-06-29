"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ReplayPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const settlement_module_scss_1 = require("./settlement.module.scss");
function ReplayPage() {
    const router = (0, taro_1.useRouter)();
    const gameId = router.params.id || '';
    const [events, setEvents] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    (0, taro_1.useDidShow)(() => {
        if (gameId)
            fetchReplay();
    });
    const fetchReplay = async () => {
        try {
            setLoading(true);
            const res = await request_1.default.get(`/api/games/${gameId}/replay`);
            setEvents(res.events || []);
        }
        finally {
            setLoading(false);
        }
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: settlement_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: settlement_module_scss_1.default.page, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: settlement_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: settlement_module_scss_1.default.title, children: "\u56DE\u653E\u8FFD\u6EAF" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: settlement_module_scss_1.default.subtitle, children: "\u5173\u952E\u64CD\u4F5C\u3001\u5F02\u5E38\u63D0\u793A\u548C\u7ED3\u7B97\u52A8\u4F5C\u4F1A\u6309\u65F6\u95F4\u7EBF\u7559\u75D5\u3002" })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: settlement_module_scss_1.default.panel, children: events.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: settlement_module_scss_1.default.empty, children: "\u6682\u65E0\u56DE\u653E\u8BB0\u5F55" })) : events.map(event => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: settlement_module_scss_1.default.timelineRow, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: settlement_module_scss_1.default.dot }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: settlement_module_scss_1.default.info, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: settlement_module_scss_1.default.name, children: event.title }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: settlement_module_scss_1.default.meta, children: [event.eventType, " \u00B7 ", formatTime(event.occurredAt)] }), !!event.detail && (0, jsx_runtime_1.jsx)(components_1.Text, { className: settlement_module_scss_1.default.detail, children: event.detail })] })] }, `${event.source}-${event.id}`))) })] }));
}
function formatTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime()))
        return value;
    return `${date.getMonth() + 1}-${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
//# sourceMappingURL=replay.js.map