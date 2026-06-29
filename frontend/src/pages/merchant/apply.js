"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MerchantApplyPage;
var components_1 = require("@tarojs/components");
var taro_1 = require("@tarojs/taro");
var react_1 = require("react");
var request_1 = require("../../utils/request");
var apply_module_scss_1 = require("./apply.module.scss");
function MerchantApplyPage() {
    var _this = this;
    var _a = (0, react_1.useState)({
        name: '',
        phone: '',
        address: '',
        description: '',
        legalPersonName: '',
        legalPersonId: '',
        licenseUrl: ''
    }), form = _a[0], setForm = _a[1];
    var _b = (0, react_1.useState)(false), loading = _b[0], setLoading = _b[1];
    var _c = (0, react_1.useState)(false), uploadingLicense = _c[0], setUploadingLicense = _c[1];
    var handleInputChange = function (field, value) {
        setForm(function (prev) {
            var _a;
            return (__assign(__assign({}, prev), (_a = {}, _a[field] = value, _a)));
        });
    };
    var getAssetUrl = function (url) {
        if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
            return url;
        }
        return "".concat(request_1.default.getBaseUrl()).concat(url.startsWith('/') ? url : "/".concat(url));
    };
    var handleChooseLicense = function () {
        if (uploadingLicense)
            return;
        taro_1.default.chooseImage({
            count: 1,
            sizeType: ['compressed'],
            sourceType: ['album', 'camera'],
            success: function (res) { return __awaiter(_this, void 0, void 0, function () {
                var filePath;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            filePath = res.tempFilePaths[0];
                            if (!filePath) return [3 /*break*/, 2];
                            return [4 /*yield*/, uploadLicense(filePath)];
                        case 1:
                            _a.sent();
                            _a.label = 2;
                        case 2: return [2 /*return*/];
                    }
                });
            }); }
        });
    };
    var uploadLicense = function (filePath) { return __awaiter(_this, void 0, void 0, function () {
        var token, res, data_1, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, 3, 4]);
                    setUploadingLicense(true);
                    taro_1.default.showLoading({ title: '上传中...' });
                    token = taro_1.default.getStorageSync('token');
                    return [4 /*yield*/, taro_1.default.uploadFile({
                            url: "".concat(request_1.default.getBaseUrl(), "/api/upload?type=merchant-license"),
                            filePath: filePath,
                            name: 'file',
                            header: token ? { Authorization: "Bearer ".concat(token) } : {}
                        })];
                case 1:
                    res = _a.sent();
                    data_1 = JSON.parse(res.data || '{}');
                    if (res.statusCode >= 400 || !data_1.url) {
                        throw new Error(data_1.error || data_1.message || '上传失败');
                    }
                    setForm(function (prev) { return (__assign(__assign({}, prev), { licenseUrl: data_1.url })); });
                    taro_1.default.showToast({ title: '营业执照已上传', icon: 'success' });
                    return [3 /*break*/, 4];
                case 2:
                    error_1 = _a.sent();
                    taro_1.default.showToast({ title: error_1.message || '上传失败', icon: 'none' });
                    return [3 /*break*/, 4];
                case 3:
                    taro_1.default.hideLoading();
                    setUploadingLicense(false);
                    return [7 /*endfinally*/];
                case 4: return [2 /*return*/];
            }
        });
    }); };
    var handleSubmit = function () { return __awaiter(_this, void 0, void 0, function () {
        var error_2;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!form.name || !form.phone || !form.address) {
                        taro_1.default.showToast({ title: '请填写完整信息', icon: 'none' });
                        return [2 /*return*/];
                    }
                    if (!/^1[3-9]\d{9}$/.test(form.phone)) {
                        taro_1.default.showToast({ title: '请输入正确的手机号', icon: 'none' });
                        return [2 /*return*/];
                    }
                    if (!form.licenseUrl) {
                        taro_1.default.showToast({ title: '请上传营业执照', icon: 'none' });
                        return [2 /*return*/];
                    }
                    setLoading(true);
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 3, 4, 5]);
                    return [4 /*yield*/, request_1.default.post('/api/merchants/apply', form)];
                case 2:
                    _a.sent();
                    taro_1.default.showToast({ title: '申请已提交', icon: 'success' });
                    setTimeout(function () {
                        taro_1.default.navigateBack();
                    }, 1500);
                    return [3 /*break*/, 5];
                case 3:
                    error_2 = _a.sent();
                    console.error(error_2);
                    taro_1.default.showToast({ title: '提交失败，请重试', icon: 'none' });
                    return [3 /*break*/, 5];
                case 4:
                    setLoading(false);
                    return [7 /*endfinally*/];
                case 5: return [2 /*return*/];
            }
        });
    }); };
    return (<components_1.View className={apply_module_scss_1.default['apply-page']}>
      <components_1.View className={apply_module_scss_1.default['page-header']}>
        <components_1.Text className={apply_module_scss_1.default['page-title']}>商家入驻申请</components_1.Text>
        <components_1.Text className={apply_module_scss_1.default['page-subtitle']}>加入麻友圈，拓展您的客源</components_1.Text>
      </components_1.View>
      
      <components_1.View className={apply_module_scss_1.default['form-section']}>
        <components_1.View className={apply_module_scss_1.default['section-title']}>店铺信息</components_1.View>
        <components_1.View className={apply_module_scss_1.default['form-group']}>
          <components_1.View className={apply_module_scss_1.default['form-item']}>
            <components_1.Text className={apply_module_scss_1.default.label}>店铺名称</components_1.Text>
            <components_1.Input className={apply_module_scss_1.default.input} placeholder='请输入店铺名称' maxlength={50} value={form.name} onInput={function (e) { return handleInputChange('name', e.detail.value); }}/>
          </components_1.View>
          <components_1.View className={apply_module_scss_1.default['form-item']}>
            <components_1.Text className={apply_module_scss_1.default.label}>联系电话</components_1.Text>
            <components_1.Input className={apply_module_scss_1.default.input} placeholder='请输入联系电话' maxlength={11} type='number' value={form.phone} onInput={function (e) { return handleInputChange('phone', e.detail.value); }}/>
          </components_1.View>
          <components_1.View className={apply_module_scss_1.default['form-item']}>
            <components_1.Text className={apply_module_scss_1.default.label}>详细地址</components_1.Text>
            <components_1.Input className={apply_module_scss_1.default.input} placeholder='请输入店铺详细地址' maxlength={100} value={form.address} onInput={function (e) { return handleInputChange('address', e.detail.value); }}/>
          </components_1.View>
          <components_1.View className={apply_module_scss_1.default['form-item']}>
            <components_1.Text className={apply_module_scss_1.default.label}>店铺简介</components_1.Text>
            <components_1.Input className={"".concat(apply_module_scss_1.default.input, " ").concat(apply_module_scss_1.default.textarea)} placeholder='请简单介绍您的店铺（可选）' maxlength={200} value={form.description} onInput={function (e) { return handleInputChange('description', e.detail.value); }}/>
          </components_1.View>
        </components_1.View>
      </components_1.View>

      <components_1.View className={apply_module_scss_1.default['form-section']}>
        <components_1.View className={apply_module_scss_1.default['section-title']}>经营资质</components_1.View>
        <components_1.View className={apply_module_scss_1.default['form-group']}>
          <components_1.View className={"".concat(apply_module_scss_1.default['form-item'], " ").concat(apply_module_scss_1.default['license-item'])}>
            <components_1.View className={apply_module_scss_1.default['license-header']}>
              <components_1.Text className={apply_module_scss_1.default.label}>营业执照</components_1.Text>
              <components_1.Text className={apply_module_scss_1.default['required-text']}>必传</components_1.Text>
            </components_1.View>
            {form.licenseUrl ? (<components_1.View className={apply_module_scss_1.default['license-preview']}>
                <components_1.Image className={apply_module_scss_1.default['license-image']} src={getAssetUrl(form.licenseUrl)} mode='aspectFill'/>
                <components_1.View className={apply_module_scss_1.default['license-actions']}>
                  <components_1.Text className={apply_module_scss_1.default['license-status']}>已上传，审核时将同步给后台</components_1.Text>
                  <components_1.View className={apply_module_scss_1.default['license-change-btn']} onClick={handleChooseLicense}>
                    {uploadingLicense ? '上传中' : '重新上传'}
                  </components_1.View>
                </components_1.View>
              </components_1.View>) : (<components_1.View className={apply_module_scss_1.default['license-uploader']} onClick={handleChooseLicense}>
                <components_1.Text className={apply_module_scss_1.default['upload-icon']}>+</components_1.Text>
                <components_1.Text className={apply_module_scss_1.default['upload-title']}>{uploadingLicense ? '上传中...' : '上传营业执照'}</components_1.Text>
                <components_1.Text className={apply_module_scss_1.default['upload-tip']}>支持拍照或从相册选择，图片需清晰完整</components_1.Text>
              </components_1.View>)}
          </components_1.View>
        </components_1.View>
      </components_1.View>
      
      <components_1.View className={apply_module_scss_1.default['form-section']}>
        <components_1.View className={apply_module_scss_1.default['section-title']}>法人信息</components_1.View>
        <components_1.View className={apply_module_scss_1.default['form-group']}>
          <components_1.View className={apply_module_scss_1.default['form-item']}>
            <components_1.Text className={apply_module_scss_1.default.label}>法人姓名</components_1.Text>
            <components_1.Input className={apply_module_scss_1.default.input} placeholder='请输入法人姓名' maxlength={20} value={form.legalPersonName} onInput={function (e) { return handleInputChange('legalPersonName', e.detail.value); }}/>
          </components_1.View>
          <components_1.View className={apply_module_scss_1.default['form-item']}>
            <components_1.Text className={apply_module_scss_1.default.label}>身份证号</components_1.Text>
            <components_1.Input className={apply_module_scss_1.default.input} placeholder='请输入法人身份证号' maxlength={18} value={form.legalPersonId} onInput={function (e) { return handleInputChange('legalPersonId', e.detail.value); }}/>
          </components_1.View>
        </components_1.View>
      </components_1.View>
      
      <components_1.View className={apply_module_scss_1.default['tips-section']}>
        <components_1.Text className={apply_module_scss_1.default['tips-text']}>
          提交申请后，我们将在1-3个工作日内完成审核，审核结果将通过短信通知您。
        </components_1.Text>
      </components_1.View>
      
      <components_1.View className={apply_module_scss_1.default['submit-section']}>
        <components_1.Button className={apply_module_scss_1.default['submit-btn']} onClick={handleSubmit} loading={loading} disabled={loading || uploadingLicense}>
          {uploadingLicense ? '营业执照上传中' : '提交申请'}
        </components_1.Button>
      </components_1.View>
    </components_1.View>);
}
