"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = RegionPicker;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const regions_1 = require("../../data/regions");
const RegionPicker_module_scss_1 = require("./RegionPicker.module.scss");
function RegionPicker({ visible, onClose, onConfirm, defaultProvinceCode, defaultCityCode, defaultDistrictCode }) {
    var _a, _b, _c;
    const [provinceList] = (0, react_1.useState)(regions_1.regions);
    const getInitialIndexes = (0, react_1.useMemo)(() => {
        let pIndex = 0;
        let cIndex = 0;
        let dIndex = 0;
        if (defaultProvinceCode) {
            const pIdx = provinceList.findIndex(p => p.code === defaultProvinceCode);
            if (pIdx >= 0) {
                pIndex = pIdx;
                const province = provinceList[pIdx];
                if (province.children && defaultCityCode) {
                    const cIdx = province.children.findIndex(c => c.code === defaultCityCode);
                    if (cIdx >= 0) {
                        cIndex = cIdx;
                        const city = province.children[cIdx];
                        if (city.children && defaultDistrictCode) {
                            const dIdx = city.children.findIndex(d => d.code === defaultDistrictCode);
                            if (dIdx >= 0) {
                                dIndex = dIdx;
                            }
                        }
                    }
                }
            }
        }
        return { pIndex, cIndex, dIndex };
    }, [defaultProvinceCode, defaultCityCode, defaultDistrictCode, provinceList]);
    const [selectedIndex, setSelectedIndex] = (0, react_1.useState)([0, 0, 0]);
    (0, react_1.useEffect)(() => {
        if (visible) {
            setSelectedIndex([getInitialIndexes.pIndex, getInitialIndexes.cIndex, getInitialIndexes.dIndex]);
        }
    }, [visible, getInitialIndexes]);
    const getCityList = (provinceIndex) => {
        const province = provinceList[provinceIndex];
        return (province === null || province === void 0 ? void 0 : province.children) || [];
    };
    const getDistrictList = (provinceIndex, cityIndex) => {
        const city = getCityList(provinceIndex)[cityIndex];
        return (city === null || city === void 0 ? void 0 : city.children) || [];
    };
    const getRange = () => {
        const cities = getCityList(selectedIndex[0]);
        const districts = getDistrictList(selectedIndex[0], selectedIndex[1]);
        return [
            provinceList.map(p => p.name),
            cities.map(c => c.name),
            districts.map(d => d.name)
        ];
    };
    const handleChange = (e) => {
        const [pIdx, cIdx, dIdx] = e.detail.value;
        const oldPIdx = selectedIndex[0];
        const oldCIdx = selectedIndex[1];
        let newCIdx = cIdx;
        let newDIdx = dIdx;
        if (pIdx !== oldPIdx) {
            newCIdx = 0;
            newDIdx = 0;
        }
        else if (cIdx !== oldCIdx) {
            newDIdx = 0;
        }
        const cities = getCityList(pIdx);
        if (newCIdx >= cities.length) {
            newCIdx = Math.max(0, cities.length - 1);
        }
        const districts = getDistrictList(pIdx, newCIdx);
        if (newDIdx >= districts.length) {
            newDIdx = Math.max(0, districts.length - 1);
        }
        setSelectedIndex([pIdx, newCIdx, newDIdx]);
    };
    const handleConfirm = () => {
        const [pIdx, cIdx, dIdx] = selectedIndex;
        const province = provinceList[pIdx];
        const cities = getCityList(pIdx);
        const city = cities[cIdx];
        const districts = getDistrictList(pIdx, cIdx);
        const district = districts[dIdx];
        if (province && city && district) {
            onConfirm(province, city, district);
            onClose();
        }
        else {
            taro_1.default.showToast({ title: '请选择完整地区', icon: 'none' });
        }
    };
    if (!visible)
        return null;
    return ((0, jsx_runtime_1.jsx)(components_1.View, { className: RegionPicker_module_scss_1.default['region-picker-overlay'], onClick: onClose, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: RegionPicker_module_scss_1.default['region-picker-container'], onClick: (e) => e.stopPropagation(), children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: RegionPicker_module_scss_1.default['region-picker-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: RegionPicker_module_scss_1.default['region-picker-cancel'], onClick: onClose, children: "\u53D6\u6D88" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: RegionPicker_module_scss_1.default['region-picker-title'], children: "\u9009\u62E9\u5730\u533A" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: RegionPicker_module_scss_1.default['region-picker-confirm'], onClick: handleConfirm, children: "\u786E\u5B9A" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: RegionPicker_module_scss_1.default['region-picker-body'], children: [(0, jsx_runtime_1.jsx)(components_1.Picker, { mode: 'multiSelector', range: getRange(), value: selectedIndex, onChange: handleChange, children: (0, jsx_runtime_1.jsx)(components_1.View, { className: RegionPicker_module_scss_1.default['picker-trigger'], children: (0, jsx_runtime_1.jsxs)(components_1.Text, { className: RegionPicker_module_scss_1.default['picker-text'], children: [((_a = provinceList[selectedIndex[0]]) === null || _a === void 0 ? void 0 : _a.name) || '请选择', ((_b = getCityList(selectedIndex[0])[selectedIndex[1]]) === null || _b === void 0 ? void 0 : _b.name) || '', ((_c = getDistrictList(selectedIndex[0], selectedIndex[1])[selectedIndex[2]]) === null || _c === void 0 ? void 0 : _c.name) || ''] }) }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: RegionPicker_module_scss_1.default['region-display'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: RegionPicker_module_scss_1.default['region-column'], children: provinceList.map((province, idx) => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: `${RegionPicker_module_scss_1.default['region-item']} ${idx === selectedIndex[0] ? RegionPicker_module_scss_1.default.active : ''}`, onClick: () => handleChange({ detail: { value: [idx, 0, 0] } }), children: province.name }, province.code))) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: RegionPicker_module_scss_1.default['region-column'], children: getCityList(selectedIndex[0]).map((city, idx) => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: `${RegionPicker_module_scss_1.default['region-item']} ${idx === selectedIndex[1] ? RegionPicker_module_scss_1.default.active : ''}`, onClick: () => handleChange({ detail: { value: [selectedIndex[0], idx, 0] } }), children: city.name }, city.code))) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: RegionPicker_module_scss_1.default['region-column'], children: getDistrictList(selectedIndex[0], selectedIndex[1]).map((district, idx) => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: `${RegionPicker_module_scss_1.default['region-item']} ${idx === selectedIndex[2] ? RegionPicker_module_scss_1.default.active : ''}`, onClick: () => handleChange({ detail: { value: [selectedIndex[0], selectedIndex[1], idx] } }), children: district.name }, district.code))) })] })] })] }) }));
}
//# sourceMappingURL=index.js.map