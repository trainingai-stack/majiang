"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = UserCreditPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const credit_module_scss_1 = require("./credit.module.scss");
function UserCreditPage() {
    const [creditScore, setCreditScore] = (0, react_1.useState)(100);
    const [records, setRecords] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    (0, taro_1.useDidShow)(() => {
        fetchCreditRecords();
    });
    const fetchCreditRecords = async () => {
        try {
            setLoading(true);
            const res = await request_1.default.get('/api/reports/credit-records');
            setCreditScore(res.creditScore);
            setRecords(res.records || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const creditInfo = (0, format_1.getCreditLevel)(creditScore);
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: credit_module_scss_1.default['credit-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: credit_module_scss_1.default.header, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: credit_module_scss_1.default.title, children: "\u4FE1\u7528\u8BB0\u5F55" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: credit_module_scss_1.default.subtitle, children: "\u7EC4\u5C40\u3001\u9080\u8BF7\u548C\u79C1\u804A\u4F1A\u53C2\u8003\u4FE1\u7528\u5206\u9650\u5236" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: credit_module_scss_1.default['score-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: credit_module_scss_1.default['score-label'], children: "\u5F53\u524D\u4FE1\u7528\u5206" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: credit_module_scss_1.default['score-value'], children: creditScore })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: credit_module_scss_1.default.level, style: { background: creditInfo.color + '18', color: creditInfo.color }, children: creditInfo.level })] }), loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: credit_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : records.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: credit_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: credit_module_scss_1.default['empty-title'], children: "\u6682\u65E0\u4FE1\u7528\u53D8\u52A8" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: credit_module_scss_1.default['empty-text'], children: "\u4FDD\u6301\u826F\u597D\u724C\u54C1\uFF0C\u4FE1\u7528\u5206\u4F1A\u6301\u7EED\u4F5C\u4E3A\u7EC4\u5C40\u4FE1\u4EFB\u4F9D\u636E\u3002" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: credit_module_scss_1.default['record-list'], children: records.map(record => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: credit_module_scss_1.default['record-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: credit_module_scss_1.default['record-main'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: credit_module_scss_1.default['record-reason'], children: record.reason }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: credit_module_scss_1.default['record-time'], children: (0, format_1.formatTime)(record.createdAt) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: credit_module_scss_1.default['record-side'], children: [(0, jsx_runtime_1.jsxs)(components_1.Text, { className: `${credit_module_scss_1.default.delta} ${record.delta >= 0 ? credit_module_scss_1.default.positive : credit_module_scss_1.default.negative}`, children: [record.delta >= 0 ? '+' : '', record.delta] }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: credit_module_scss_1.default['score-after'], children: ["\u5269\u4F59 ", record.scoreAfter] })] })] }, record.id))) }))] }));
}
//# sourceMappingURL=credit.js.map