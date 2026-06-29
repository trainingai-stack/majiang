"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.storeLocation = exports.getStoredLocation = exports.getCurrentLocation = void 0;
const taro_1 = require("@tarojs/taro");
const regions_1 = require("../data/regions");
const getCurrentLocation = async () => {
    try {
        const hasPermission = await checkLocationPermission();
        if (!hasPermission) {
            const authorized = await requestLocationPermission();
            if (!authorized) {
                taro_1.default.showToast({ title: '需要位置权限才能定位', icon: 'none' });
                return null;
            }
        }
        taro_1.default.showLoading({ title: '定位中...' });
        const location = await taro_1.default.getLocation({
            type: 'gcj02'
        });
        const { latitude, longitude } = location;
        const locationInfo = await reverseGeocode(latitude, longitude);
        taro_1.default.hideLoading();
        return locationInfo;
    }
    catch (error) {
        console.error('定位失败:', error);
        taro_1.default.hideLoading();
        taro_1.default.showToast({ title: '定位失败，请手动选择', icon: 'none' });
        return null;
    }
};
exports.getCurrentLocation = getCurrentLocation;
const checkLocationPermission = async () => {
    try {
        const setting = await taro_1.default.getSetting();
        return setting.authSetting['scope.userLocation'] === true;
    }
    catch (error) {
        return false;
    }
};
const requestLocationPermission = async () => {
    try {
        await taro_1.default.authorize({ scope: 'scope.userLocation' });
        return true;
    }
    catch (error) {
        try {
            await taro_1.default.showModal({
                title: '位置权限',
                content: '需要获取您的位置信息以提供更好的服务，请在设置中开启位置权限',
                confirmText: '去设置'
            });
            await taro_1.default.openSetting();
            const setting = await taro_1.default.getSetting();
            return setting.authSetting['scope.userLocation'] === true;
        }
        catch (e) {
            return false;
        }
    }
};
const reverseGeocode = async (latitude, longitude) => {
    try {
        const res = await taro_1.default.request({
            url: 'https://restapi.amap.com/v3/geocode/regeo',
            data: {
                key: 'YOUR_AMAP_KEY',
                location: `${longitude},${latitude}`,
                extensions: 'base'
            }
        });
        if (res.data && res.data.regeocode) {
            const addressComponent = res.data.regeocode.addressComponent;
            const provinceName = addressComponent.province;
            const cityName = addressComponent.city || addressComponent.province;
            const districtName = addressComponent.district;
            const locationInfo = findRegionByName(provinceName, cityName, districtName);
            if (locationInfo) {
                return Object.assign(Object.assign({}, locationInfo), { latitude,
                    longitude });
            }
        }
        return getDefaultLocation(latitude, longitude);
    }
    catch (error) {
        console.error('逆地理编码失败:', error);
        return getDefaultLocation(latitude, longitude);
    }
};
const findRegionByName = (provinceName, cityName, districtName) => {
    for (const province of regions_1.regions) {
        if (provinceName.includes(province.name) || province.name.includes(provinceName.replace('省', '').replace('市', ''))) {
            if (province.children) {
                for (const city of province.children) {
                    if (cityName.includes(city.name) || city.name.includes(cityName.replace('市', ''))) {
                        if (city.children) {
                            for (const district of city.children) {
                                if (districtName.includes(district.name) || district.name.includes(districtName.replace('区', '').replace('县', ''))) {
                                    return { province, city, district };
                                }
                            }
                            if (city.children.length > 0) {
                                return { province, city, district: city.children[0] };
                            }
                        }
                    }
                }
            }
        }
    }
    return null;
};
const getDefaultLocation = (latitude, longitude) => {
    const beijing = regions_1.regions.find(r => r.code === '110000');
    const beijingCity = beijing.children[0];
    const chaoyang = beijingCity.children.find(d => d.code === '110105');
    return {
        province: beijing,
        city: beijingCity,
        district: chaoyang,
        latitude,
        longitude
    };
};
const getStoredLocation = () => {
    try {
        const stored = taro_1.default.getStorageSync('userLocation');
        if (stored) {
            return JSON.parse(stored);
        }
        return null;
    }
    catch (error) {
        return null;
    }
};
exports.getStoredLocation = getStoredLocation;
const storeLocation = (location) => {
    try {
        taro_1.default.setStorageSync('userLocation', JSON.stringify(location));
    }
    catch (error) {
        console.error('存储位置失败:', error);
    }
};
exports.storeLocation = storeLocation;
//# sourceMappingURL=location.js.map