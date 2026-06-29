"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.api = void 0;
const taro_1 = require("@tarojs/taro");
const isH5 = process.env.TARO_ENV === 'h5';
const API_BASE_URL = isH5 ? '' : 'http://localhost:3001';
function buildUrl(url, data) {
    if (!data || Object.keys(data).length === 0) {
        return `${API_BASE_URL}${url}`;
    }
    const params = new URLSearchParams();
    Object.keys(data).forEach(key => {
        if (data[key] !== undefined && data[key] !== null) {
            params.append(key, data[key]);
        }
    });
    const queryString = params.toString();
    return queryString ? `${API_BASE_URL}${url}?${queryString}` : `${API_BASE_URL}${url}`;
}
async function request(options) {
    const { url, method = 'GET', data, header = {}, showLoading = false, showError = true } = options;
    const token = taro_1.default.getStorageSync('token');
    if (token) {
        header['Authorization'] = `Bearer ${token}`;
    }
    header['Content-Type'] = 'application/json';
    if (showLoading) {
        taro_1.default.showLoading({ title: '加载中...' });
    }
    try {
        const requestUrl = method === 'GET' ? buildUrl(url, data) : `${API_BASE_URL}${url}`;
        const response = await taro_1.default.request({
            url: requestUrl,
            method,
            data: method !== 'GET' ? data : undefined,
            header
        });
        if (showLoading) {
            taro_1.default.hideLoading();
        }
        const result = response.data;
        if (response.statusCode === 401) {
            taro_1.default.removeStorageSync('token');
            taro_1.default.removeStorageSync('userInfo');
            taro_1.default.navigateTo({ url: '/pages/auth/login' });
            throw new Error('请先登录');
        }
        if (response.statusCode >= 400 || result.error) {
            const errorMsg = result.error || result.message || '请求失败';
            if (showError) {
                taro_1.default.showToast({ title: errorMsg, icon: 'none' });
            }
            throw new Error(errorMsg);
        }
        return result.data || result;
    }
    catch (error) {
        if (showLoading) {
            taro_1.default.hideLoading();
        }
        if (showError && error.message) {
            taro_1.default.showToast({ title: error.message, icon: 'none' });
        }
        throw error;
    }
}
exports.api = {
    get(url, data, options) {
        return request(Object.assign({ url, method: 'GET', data }, options));
    },
    post(url, data, options) {
        return request(Object.assign({ url, method: 'POST', data }, options));
    },
    put(url, data, options) {
        return request(Object.assign({ url, method: 'PUT', data }, options));
    },
    delete(url, data, options) {
        return request(Object.assign({ url, method: 'DELETE', data }, options));
    },
    getBaseUrl() {
        return API_BASE_URL || window.location.origin;
    }
};
exports.default = exports.api;
//# sourceMappingURL=request.js.map