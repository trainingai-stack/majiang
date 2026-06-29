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
exports.api = void 0;
var taro_1 = require("@tarojs/taro");
var isH5 = process.env.TARO_ENV === 'h5';
var API_BASE_URL = isH5 ? '' : 'http://localhost:3001';
function buildUrl(url, data) {
    if (!data || Object.keys(data).length === 0) {
        return "".concat(API_BASE_URL).concat(url);
    }
    var params = new URLSearchParams();
    Object.keys(data).forEach(function (key) {
        if (data[key] !== undefined && data[key] !== null) {
            params.append(key, data[key]);
        }
    });
    var queryString = params.toString();
    return queryString ? "".concat(API_BASE_URL).concat(url, "?").concat(queryString) : "".concat(API_BASE_URL).concat(url);
}
function request(options) {
    return __awaiter(this, void 0, void 0, function () {
        var url, _a, method, data, _b, header, _c, showLoading, _d, showError, token, requestUrl, response, result, errorMsg, error_1;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    url = options.url, _a = options.method, method = _a === void 0 ? 'GET' : _a, data = options.data, _b = options.header, header = _b === void 0 ? {} : _b, _c = options.showLoading, showLoading = _c === void 0 ? false : _c, _d = options.showError, showError = _d === void 0 ? true : _d;
                    token = taro_1.default.getStorageSync('token');
                    if (token) {
                        header['Authorization'] = "Bearer ".concat(token);
                    }
                    header['Content-Type'] = 'application/json';
                    if (showLoading) {
                        taro_1.default.showLoading({ title: '加载中...' });
                    }
                    _e.label = 1;
                case 1:
                    _e.trys.push([1, 3, , 4]);
                    requestUrl = method === 'GET' ? buildUrl(url, data) : "".concat(API_BASE_URL).concat(url);
                    return [4 /*yield*/, taro_1.default.request({
                            url: requestUrl,
                            method: method,
                            data: method !== 'GET' ? data : undefined,
                            header: header
                        })];
                case 2:
                    response = _e.sent();
                    if (showLoading) {
                        taro_1.default.hideLoading();
                    }
                    result = response.data;
                    if (response.statusCode === 401) {
                        taro_1.default.removeStorageSync('token');
                        taro_1.default.removeStorageSync('userInfo');
                        taro_1.default.navigateTo({ url: '/pages/auth/login' });
                        throw new Error('请先登录');
                    }
                    if (response.statusCode >= 400 || result.error) {
                        errorMsg = result.error || result.message || '请求失败';
                        if (showError) {
                            taro_1.default.showToast({ title: errorMsg, icon: 'none' });
                        }
                        throw new Error(errorMsg);
                    }
                    return [2 /*return*/, result.data || result];
                case 3:
                    error_1 = _e.sent();
                    if (showLoading) {
                        taro_1.default.hideLoading();
                    }
                    if (showError && error_1.message) {
                        taro_1.default.showToast({ title: error_1.message, icon: 'none' });
                    }
                    throw error_1;
                case 4: return [2 /*return*/];
            }
        });
    });
}
exports.api = {
    get: function (url, data, options) {
        return request(__assign({ url: url, method: 'GET', data: data }, options));
    },
    post: function (url, data, options) {
        return request(__assign({ url: url, method: 'POST', data: data }, options));
    },
    put: function (url, data, options) {
        return request(__assign({ url: url, method: 'PUT', data: data }, options));
    },
    delete: function (url, data, options) {
        return request(__assign({ url: url, method: 'DELETE', data: data }, options));
    },
    getBaseUrl: function () {
        return API_BASE_URL || window.location.origin;
    }
};
exports.default = exports.api;
