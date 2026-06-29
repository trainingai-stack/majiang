"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = RoomEditPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const room_edit_module_scss_1 = require("./room-edit.module.scss");
const facilityOptions = [
    { value: 'air_conditioner', label: '空调', icon: '❄️' },
    { value: 'toilet', label: '厕所', icon: '🚻' },
    { value: 'heating', label: '暖气', icon: '🔥' },
    { value: 'auto_mahjong', label: '自动麻将机', icon: '🀄' },
    { value: 'bed', label: '床', icon: '🛏️' },
    { value: 'computer', label: '电脑', icon: '💻' },
    { value: 'tv', label: '电视', icon: '📺' },
    { value: 'wifi', label: 'WiFi', icon: '📶' },
    { value: 'water', label: '饮用水', icon: '💧' },
    { value: 'tea', label: '茶水', icon: '🍵' },
    { value: 'snack', label: '零食', icon: '🍪' },
    { value: 'parking', label: '停车位', icon: '🅿️' }
];
function RoomEditPage() {
    const router = (0, taro_1.useRouter)();
    const roomId = router.params.id;
    const [form, setForm] = (0, react_1.useState)({
        name: '',
        capacity: 4,
        facilities: '',
        hourlyPrice: '',
        sessionPrice: '',
        description: '',
        images: ''
    });
    const [selectedFacilities, setSelectedFacilities] = (0, react_1.useState)([]);
    const [imageList, setImageList] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(false);
    (0, react_1.useEffect)(() => {
        if (roomId) {
            fetchRoom();
        }
    }, [roomId]);
    const fetchRoom = async () => {
        var _a, _b;
        try {
            const res = await request_1.default.get(`/api/rooms/${roomId}`);
            setForm({
                name: res.name || '',
                capacity: res.capacity || 4,
                facilities: res.facilities || '',
                hourlyPrice: ((_a = res.hourlyPrice) === null || _a === void 0 ? void 0 : _a.toString()) || '',
                sessionPrice: ((_b = res.sessionPrice) === null || _b === void 0 ? void 0 : _b.toString()) || '',
                description: res.description || '',
                images: res.images || ''
            });
            if (res.facilities) {
                setSelectedFacilities(res.facilities.split(',').filter((f) => f));
            }
            if (res.images) {
                setImageList(res.images.split(',').filter((img) => img));
            }
        }
        catch (error) {
            console.error(error);
        }
    };
    const toggleFacility = (value) => {
        setSelectedFacilities(prev => {
            if (prev.includes(value)) {
                return prev.filter(f => f !== value);
            }
            else {
                return [...prev, value];
            }
        });
    };
    const handleChooseImage = () => {
        if (imageList.length >= 5) {
            taro_1.default.showToast({ title: '最多上传5张图片', icon: 'none' });
            return;
        }
        taro_1.default.chooseImage({
            count: 5 - imageList.length,
            sizeType: ['compressed'],
            sourceType: ['album', 'camera'],
            success: async (res) => {
                const tempFilePaths = res.tempFilePaths;
                for (const filePath of tempFilePaths) {
                    await uploadImage(filePath);
                }
            }
        });
    };
    const uploadImage = async (filePath) => {
        try {
            taro_1.default.showLoading({ title: '上传中...' });
            const token = taro_1.default.getStorageSync('token');
            const res = await taro_1.default.uploadFile({
                url: `${request_1.default.getBaseUrl()}/api/upload`,
                filePath,
                name: 'file',
                header: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = JSON.parse(res.data);
            if (data.url) {
                const newImageList = [...imageList, data.url];
                setImageList(newImageList);
                setForm(Object.assign(Object.assign({}, form), { images: newImageList.join(',') }));
            }
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '上传失败', icon: 'none' });
        }
        finally {
            taro_1.default.hideLoading();
        }
    };
    const handleRemoveImage = (index) => {
        const newImageList = imageList.filter((_, i) => i !== index);
        setImageList(newImageList);
        setForm(Object.assign(Object.assign({}, form), { images: newImageList.join(',') }));
    };
    const handleSubmit = async () => {
        if (!form.name) {
            taro_1.default.showToast({ title: '请输入房间名称', icon: 'none' });
            return;
        }
        if (!form.hourlyPrice) {
            taro_1.default.showToast({ title: '请输入时价', icon: 'none' });
            return;
        }
        setLoading(true);
        try {
            const data = {
                name: form.name,
                capacity: Number(form.capacity),
                facilities: selectedFacilities.join(','),
                hourlyPrice: Number(form.hourlyPrice),
                sessionPrice: form.sessionPrice ? Number(form.sessionPrice) : null,
                description: form.description,
                images: form.images
            };
            if (roomId) {
                await request_1.default.put(`/api/rooms/${roomId}`, data);
                taro_1.default.showToast({ title: '修改成功', icon: 'success' });
            }
            else {
                await request_1.default.post('/api/rooms', data);
                taro_1.default.showToast({ title: '创建成功', icon: 'success' });
            }
            setTimeout(() => {
                taro_1.default.navigateBack();
            }, 1500);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['room-edit-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default.form, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['form-label'], children: "\u623F\u95F4\u540D\u79F0 *" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: room_edit_module_scss_1.default['form-input'], placeholder: '\u8BF7\u8F93\u5165\u623F\u95F4\u540D\u79F0', value: form.name, onInput: (e) => setForm(Object.assign(Object.assign({}, form), { name: e.detail.value })) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['form-label'], children: "\u5BB9\u7EB3\u4EBA\u6570" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: room_edit_module_scss_1.default['capacity-selector'], children: [2, 3, 4, 5, 6].map(num => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${room_edit_module_scss_1.default['capacity-option']} ${form.capacity === num ? room_edit_module_scss_1.default.active : ''}`, onClick: () => setForm(Object.assign(Object.assign({}, form), { capacity: num })), children: [num, "\u4EBA"] }, num))) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['form-label'], children: "\u623F\u95F4\u7167\u7247" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['image-upload-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['image-list'], children: [imageList.map((img, index) => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['image-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Image, { className: room_edit_module_scss_1.default['room-image'], src: img, mode: 'aspectFill' }), (0, jsx_runtime_1.jsx)(components_1.View, { className: room_edit_module_scss_1.default['remove-btn'], onClick: () => handleRemoveImage(index), children: "\u00D7" })] }, index))), imageList.length < 5 && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${room_edit_module_scss_1.default['image-item']} ${room_edit_module_scss_1.default['add-btn']}`, onClick: handleChooseImage, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['add-icon'], children: "+" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['add-text'], children: "\u4E0A\u4F20\u7167\u7247" })] }))] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['image-tip'], children: "\u6700\u591A\u4E0A\u4F205\u5F20\uFF0C\u5EFA\u8BAE\u5C3A\u5BF8800x600" })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['form-label'], children: "\u65F6\u4EF7 (\u5143/\u5C0F\u65F6) *" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: room_edit_module_scss_1.default['form-input'], type: 'digit', placeholder: '\u8BF7\u8F93\u5165\u6BCF\u5C0F\u65F6\u4EF7\u683C', value: form.hourlyPrice, onInput: (e) => setForm(Object.assign(Object.assign({}, form), { hourlyPrice: e.detail.value })) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['form-label'], children: "\u573A\u4EF7 (\u5143/\u573A)" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: room_edit_module_scss_1.default['form-input'], type: 'digit', placeholder: '\u8BF7\u8F93\u5165\u6BCF\u573A\u4EF7\u683C\uFF08\u9009\u586B\uFF09', value: form.sessionPrice, onInput: (e) => setForm(Object.assign(Object.assign({}, form), { sessionPrice: e.detail.value })) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['form-label'], children: "\u623F\u95F4\u8BBE\u65BD" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: room_edit_module_scss_1.default['facility-grid'], children: facilityOptions.map(facility => ((0, jsx_runtime_1.jsxs)(components_1.View, { className: `${room_edit_module_scss_1.default['facility-item']} ${selectedFacilities.includes(facility.value) ? room_edit_module_scss_1.default.active : ''}`, onClick: () => toggleFacility(facility.value), children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['facility-icon'], children: facility.icon }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['facility-label'], children: facility.label })] }, facility.value))) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: room_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: room_edit_module_scss_1.default['form-label'], children: "\u63CF\u8FF0" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: room_edit_module_scss_1.default['form-input'], placeholder: '\u623F\u95F4\u63CF\u8FF0\uFF08\u9009\u586B\uFF09', value: form.description, onInput: (e) => setForm(Object.assign(Object.assign({}, form), { description: e.detail.value })) })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: room_edit_module_scss_1.default['form-actions'], children: (0, jsx_runtime_1.jsx)(components_1.Button, { className: room_edit_module_scss_1.default['submit-btn'], onClick: handleSubmit, loading: loading, disabled: loading, children: roomId ? '保存修改' : '创建房间' }) })] }));
}
//# sourceMappingURL=room-edit.js.map