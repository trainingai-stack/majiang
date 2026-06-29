"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SettlementPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const settlement_module_scss_1 = require("./settlement.module.scss");
function SettlementPage() {
    const router = (0, taro_1.useRouter)();
    const gameId = router.params.id || '';
    const [title, setTitle] = (0, react_1.useState)('');
    const [items, setItems] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    (0, taro_1.useDidShow)(() => {
        if (gameId)
            fetchSettlement();
    });
    const fetchSettlement = async () => {
        try {
            setLoading(true);
            const res = await request_1.default.get(`/api/games/${gameId}/settlement`);
            setTitle(res.title);
            setItems(res.items || []);
        }
        finally {
            setLoading(false);
        }
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: settlement_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: settlement_module_scss_1.default.page, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: settlement_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: settlement_module_scss_1.default.title, children: "\u7ED3\u7B97\u660E\u7EC6" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: settlement_module_scss_1.default.subtitle, children: title })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: settlement_module_scss_1.default.panel, children: items.length === 0 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: settlement_module_scss_1.default.empty, children: "\u6682\u65E0\u7ED3\u7B97\u660E\u7EC6" })) : items.map(item => {
                    var _a;
                    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: settlement_module_scss_1.default.row, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: settlement_module_scss_1.default.rank, children: item.rank || '-' }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: settlement_module_scss_1.default.info, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: settlement_module_scss_1.default.name, children: ((_a = item.user) === null || _a === void 0 ? void 0 : _a.nickname) || '麻友' }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: settlement_module_scss_1.default.meta, children: ["\u57FA\u7840 ", item.baseScore, " \u00B7 \u5956\u52B1 ", item.bonusScore, " \u00B7 \u6263\u5206 ", item.penaltyScore] })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${settlement_module_scss_1.default.score} ${item.isWinner ? settlement_module_scss_1.default.winner : ''}`, children: item.totalScore })] }, item.participantId));
                }) })] }));
}
//# sourceMappingURL=settlement.js.map