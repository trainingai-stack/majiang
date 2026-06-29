"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ShopEditPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const shop_edit_module_scss_1 = require("./shop-edit.module.scss");
function ShopEditPage() {
    const [form, setForm] = (0, react_1.useState)({
        name: '',
        phone: '',
        address: '',
        description: '',
        businessHours: '',
        contactName: ''
    });
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [saving, setSaving] = (0, react_1.useState)(false);
    (0, taro_1.useDidShow)(() => {
        fetchShopInfo();
    });
    const fetchShopInfo = async () => {
        try {
            setLoading(true);
            const res = await request_1.default.get('/api/merchants/my', undefined, { showError: false });
            if (res) {
                setForm({
                    name: res.name || '',
                    phone: res.phone || '',
                    address: res.address || '',
                    description: res.description || '',
                    businessHours: res.businessHours || '',
                    contactName: res.contactName || ''
                });
            }
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '加载店铺信息失败', icon: 'none' });
        }
        finally {
            setLoading(false);
        }
    };
    const handleInputChange = (field, value) => {
        setForm(prev => (Object.assign(Object.assign({}, prev), { [field]: value })));
    };
    const handleSave = async () => {
        if (!form.name) {
            taro_1.default.showToast({ title: '请输入店铺名称', icon: 'none' });
            return;
        }
        if (!form.phone) {
            taro_1.default.showToast({ title: '请输入联系电话', icon: 'none' });
            return;
        }
        if (!form.address) {
            taro_1.default.showToast({ title: '请输入店铺地址', icon: 'none' });
            return;
        }
        setSaving(true);
        try {
            await request_1.default.put('/api/merchants/my', form);
            taro_1.default.showToast({ title: '保存成功', icon: 'success' });
            setTimeout(() => {
                taro_1.default.navigateBack();
            }, 1500);
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '保存失败，请重试', icon: 'none' });
        }
        finally {
            setSaving(false);
        }
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: shop_edit_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: shop_edit_module_scss_1.default['shop-edit-page'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: shop_edit_module_scss_1.default['page-header'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: shop_edit_module_scss_1.default['page-title'], children: "\u5E97\u94FA\u4FE1\u606F" }) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: shop_edit_module_scss_1.default['form-section'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: shop_edit_module_scss_1.default['form-group'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: shop_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: shop_edit_module_scss_1.default.label, children: "\u5E97\u94FA\u540D\u79F0" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: shop_edit_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u5E97\u94FA\u540D\u79F0', maxlength: 50, value: form.name, onInput: (e) => handleInputChange('name', e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: shop_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: shop_edit_module_scss_1.default.label, children: "\u8054\u7CFB\u4EBA" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: shop_edit_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u8054\u7CFB\u4EBA\u59D3\u540D', maxlength: 20, value: form.contactName, onInput: (e) => handleInputChange('contactName', e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: shop_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: shop_edit_module_scss_1.default.label, children: "\u8054\u7CFB\u7535\u8BDD" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: shop_edit_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u8054\u7CFB\u7535\u8BDD', maxlength: 20, value: form.phone, onInput: (e) => handleInputChange('phone', e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: shop_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: shop_edit_module_scss_1.default.label, children: "\u5E97\u94FA\u5730\u5740" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: shop_edit_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u8BE6\u7EC6\u5730\u5740', maxlength: 100, value: form.address, onInput: (e) => handleInputChange('address', e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: shop_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: shop_edit_module_scss_1.default.label, children: "\u8425\u4E1A\u65F6\u95F4" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: shop_edit_module_scss_1.default.input, placeholder: '\u5982\uFF1A09:00-24:00', maxlength: 50, value: form.businessHours, onInput: (e) => handleInputChange('businessHours', e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: shop_edit_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: shop_edit_module_scss_1.default.label, children: "\u5E97\u94FA\u7B80\u4ECB" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: `${shop_edit_module_scss_1.default.input} ${shop_edit_module_scss_1.default.textarea}`, placeholder: '\u8BF7\u7B80\u5355\u4ECB\u7ECD\u60A8\u7684\u5E97\u94FA', maxlength: 200, value: form.description, onInput: (e) => handleInputChange('description', e.detail.value) })] })] }) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: shop_edit_module_scss_1.default['action-section'], children: (0, jsx_runtime_1.jsx)(components_1.Button, { className: shop_edit_module_scss_1.default['save-btn'], onClick: handleSave, loading: saving, disabled: saving, children: "\u4FDD\u5B58\u4FEE\u6539" }) })] }));
}
//# sourceMappingURL=shop-edit.js.map