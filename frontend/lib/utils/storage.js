"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isLoggedIn = exports.removeUserInfo = exports.setUserInfo = exports.getUserInfo = exports.removeToken = exports.setToken = exports.getToken = exports.clearStorage = exports.removeStorage = exports.getStorage = exports.setStorage = void 0;
const taro_1 = require("@tarojs/taro");
const setStorage = (key, value) => {
    taro_1.default.setStorageSync(key, value);
};
exports.setStorage = setStorage;
const getStorage = (key) => {
    try {
        return taro_1.default.getStorageSync(key);
    }
    catch (_a) {
        return null;
    }
};
exports.getStorage = getStorage;
const removeStorage = (key) => {
    taro_1.default.removeStorageSync(key);
};
exports.removeStorage = removeStorage;
const clearStorage = () => {
    taro_1.default.clearStorageSync();
};
exports.clearStorage = clearStorage;
const getToken = () => {
    return (0, exports.getStorage)('token');
};
exports.getToken = getToken;
const setToken = (token) => {
    (0, exports.setStorage)('token', token);
};
exports.setToken = setToken;
const removeToken = () => {
    (0, exports.removeStorage)('token');
};
exports.removeToken = removeToken;
const getUserInfo = () => {
    return (0, exports.getStorage)('userInfo');
};
exports.getUserInfo = getUserInfo;
const setUserInfo = (userInfo) => {
    (0, exports.setStorage)('userInfo', userInfo);
};
exports.setUserInfo = setUserInfo;
const removeUserInfo = () => {
    (0, exports.removeStorage)('userInfo');
};
exports.removeUserInfo = removeUserInfo;
const isLoggedIn = () => {
    return !!(0, exports.getToken)();
};
exports.isLoggedIn = isLoggedIn;
//# sourceMappingURL=storage.js.map