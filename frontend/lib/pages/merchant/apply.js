"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MerchantApplyPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const apply_module_scss_1 = require("./apply.module.scss");
function MerchantApplyPage() {
    const [form, setForm] = (0, react_1.useState)({
        name: '',
        phone: '',
        address: '',
        description: '',
        legalPersonName: '',
        legalPersonId: '',
        licenseUrl: ''
    });
    const [loading, setLoading] = (0, react_1.useState)(false);
    const [uploadingLicense, setUploadingLicense] = (0, react_1.useState)(false);
    const handleInputChange = (field, value) => {
        setForm(prev => (Object.assign(Object.assign({}, prev), { [field]: value })));
    };
    const getAssetUrl = (url) => {
        if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
            return url;
        }
        return `${request_1.default.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
    };
    const handleChooseLicense = () => {
        if (uploadingLicense)
            return;
        taro_1.default.chooseImage({
            count: 1,
            sizeType: ['compressed'],
            sourceType: ['album', 'camera'],
            success: async (res) => {
                const filePath = res.tempFilePaths[0];
                if (filePath) {
                    await uploadLicense(filePath);
                }
            }
        });
    };
    const uploadLicense = async (filePath) => {
        try {
            setUploadingLicense(true);
            taro_1.default.showLoading({ title: '上传中...' });
            const token = taro_1.default.getStorageSync('token');
            const res = await taro_1.default.uploadFile({
                url: `${request_1.default.getBaseUrl()}/api/upload?type=merchant-license`,
                filePath,
                name: 'file',
                header: token ? { Authorization: `Bearer ${token}` } : {}
            });
            const data = JSON.parse(res.data || '{}');
            if (res.statusCode >= 400 || !data.url) {
                throw new Error(data.error || data.message || '上传失败');
            }
            setForm(prev => (Object.assign(Object.assign({}, prev), { licenseUrl: data.url })));
            taro_1.default.showToast({ title: '营业执照已上传', icon: 'success' });
        }
        catch (error) {
            taro_1.default.showToast({ title: error.message || '上传失败', icon: 'none' });
        }
        finally {
            taro_1.default.hideLoading();
            setUploadingLicense(false);
        }
    };
    const handleSubmit = async () => {
        if (!form.name || !form.phone || !form.address) {
            taro_1.default.showToast({ title: '请填写完整信息', icon: 'none' });
            return;
        }
        if (!/^1[3-9]\d{9}$/.test(form.phone)) {
            taro_1.default.showToast({ title: '请输入正确的手机号', icon: 'none' });
            return;
        }
        if (!form.licenseUrl) {
            taro_1.default.showToast({ title: '请上传营业执照', icon: 'none' });
            return;
        }
        setLoading(true);
        try {
            await request_1.default.post('/api/merchants/apply', form);
            taro_1.default.showToast({ title: '申请已提交', icon: 'success' });
            setTimeout(() => {
                taro_1.default.navigateBack();
            }, 1500);
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '提交失败，请重试', icon: 'none' });
        }
        finally {
            setLoading(false);
        }
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['apply-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['page-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default['page-title'], children: "\u5546\u5BB6\u5165\u9A7B\u7533\u8BF7" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default['page-subtitle'], children: "\u52A0\u5165\u9EBB\u53CB\u5708\uFF0C\u62D3\u5C55\u60A8\u7684\u5BA2\u6E90" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-section'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: apply_module_scss_1.default['section-title'], children: "\u5E97\u94FA\u4FE1\u606F" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-group'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default.label, children: "\u5E97\u94FA\u540D\u79F0" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: apply_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u5E97\u94FA\u540D\u79F0', maxlength: 50, value: form.name, onInput: (e) => handleInputChange('name', e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default.label, children: "\u8054\u7CFB\u7535\u8BDD" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: apply_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u8054\u7CFB\u7535\u8BDD', maxlength: 11, type: 'number', value: form.phone, onInput: (e) => handleInputChange('phone', e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default.label, children: "\u8BE6\u7EC6\u5730\u5740" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: apply_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u5E97\u94FA\u8BE6\u7EC6\u5730\u5740', maxlength: 100, value: form.address, onInput: (e) => handleInputChange('address', e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default.label, children: "\u5E97\u94FA\u7B80\u4ECB" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: `${apply_module_scss_1.default.input} ${apply_module_scss_1.default.textarea}`, placeholder: '\u8BF7\u7B80\u5355\u4ECB\u7ECD\u60A8\u7684\u5E97\u94FA\uFF08\u53EF\u9009\uFF09', maxlength: 200, value: form.description, onInput: (e) => handleInputChange('description', e.detail.value) })] })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-section'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: apply_module_scss_1.default['section-title'], children: "\u7ECF\u8425\u8D44\u8D28" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: apply_module_scss_1.default['form-group'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: `${apply_module_scss_1.default['form-item']} ${apply_module_scss_1.default['license-item']}`, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['license-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default.label, children: "\u8425\u4E1A\u6267\u7167" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default['required-text'], children: "\u5FC5\u4F20" })] }), form.licenseUrl ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['license-preview'], children: [(0, jsx_runtime_1.jsx)(components_1.Image, { className: apply_module_scss_1.default['license-image'], src: getAssetUrl(form.licenseUrl), mode: 'aspectFill' }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['license-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default['license-status'], children: "\u5DF2\u4E0A\u4F20\uFF0C\u5BA1\u6838\u65F6\u5C06\u540C\u6B65\u7ED9\u540E\u53F0" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: apply_module_scss_1.default['license-change-btn'], onClick: handleChooseLicense, children: uploadingLicense ? '上传中' : '重新上传' })] })] })) : ((0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['license-uploader'], onClick: handleChooseLicense, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default['upload-icon'], children: "+" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default['upload-title'], children: uploadingLicense ? '上传中...' : '上传营业执照' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default['upload-tip'], children: "\u652F\u6301\u62CD\u7167\u6216\u4ECE\u76F8\u518C\u9009\u62E9\uFF0C\u56FE\u7247\u9700\u6E05\u6670\u5B8C\u6574" })] }))] }) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-section'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: apply_module_scss_1.default['section-title'], children: "\u6CD5\u4EBA\u4FE1\u606F" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-group'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default.label, children: "\u6CD5\u4EBA\u59D3\u540D" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: apply_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u6CD5\u4EBA\u59D3\u540D', maxlength: 20, value: form.legalPersonName, onInput: (e) => handleInputChange('legalPersonName', e.detail.value) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: apply_module_scss_1.default['form-item'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default.label, children: "\u8EAB\u4EFD\u8BC1\u53F7" }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: apply_module_scss_1.default.input, placeholder: '\u8BF7\u8F93\u5165\u6CD5\u4EBA\u8EAB\u4EFD\u8BC1\u53F7', maxlength: 18, value: form.legalPersonId, onInput: (e) => handleInputChange('legalPersonId', e.detail.value) })] })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: apply_module_scss_1.default['tips-section'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: apply_module_scss_1.default['tips-text'], children: "\u63D0\u4EA4\u7533\u8BF7\u540E\uFF0C\u6211\u4EEC\u5C06\u57281-3\u4E2A\u5DE5\u4F5C\u65E5\u5185\u5B8C\u6210\u5BA1\u6838\uFF0C\u5BA1\u6838\u7ED3\u679C\u5C06\u901A\u8FC7\u77ED\u4FE1\u901A\u77E5\u60A8\u3002" }) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: apply_module_scss_1.default['submit-section'], children: (0, jsx_runtime_1.jsx)(components_1.Button, { className: apply_module_scss_1.default['submit-btn'], onClick: handleSubmit, loading: loading, disabled: loading || uploadingLicense, children: uploadingLicense ? '营业执照上传中' : '提交申请' }) })] }));
}
//# sourceMappingURL=apply.js.map