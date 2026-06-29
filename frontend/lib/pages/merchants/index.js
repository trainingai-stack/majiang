"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MerchantsPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const location_1 = require("../../utils/location");
const RegionPicker_1 = require("../../components/RegionPicker");
const index_module_scss_1 = require("./index.module.scss");
function MerchantsPage() {
    var _a, _b, _c;
    const [merchants, setMerchants] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [searchKeyword, setSearchKeyword] = (0, react_1.useState)('');
    const [activeFilter, setActiveFilter] = (0, react_1.useState)('all');
    const [page, setPage] = (0, react_1.useState)(1);
    const [hasMore, setHasMore] = (0, react_1.useState)(true);
    const [locationInfo, setLocationInfo] = (0, react_1.useState)(null);
    const [showRegionPicker, setShowRegionPicker] = (0, react_1.useState)(false);
    const [isLocating, setIsLocating] = (0, react_1.useState)(false);
    const [bookingGameId, setBookingGameId] = (0, react_1.useState)('');
    const [bookingGameTitle, setBookingGameTitle] = (0, react_1.useState)('');
    const [bookingReturnToCreate, setBookingReturnToCreate] = (0, react_1.useState)(false);
    const filters = [
        { key: 'all', label: '全部' },
        { key: 'nearby', label: '附近' },
        { key: 'rating', label: '好评优先' },
        { key: 'price_low', label: '价格从低到高' },
        { key: 'price_high', label: '价格从高到低' }
    ];
    (0, taro_1.useDidShow)(() => {
        setBookingGameId(taro_1.default.getStorageSync('bookingForGameId') || '');
        setBookingGameTitle(taro_1.default.getStorageSync('bookingForGameTitle') || '');
        setBookingReturnToCreate(taro_1.default.getStorageSync('bookingReturnToCreateGame') === '1');
        initLocation();
    });
    (0, taro_1.usePullDownRefresh)(() => {
        setPage(1);
        setHasMore(true);
        fetchMerchants().then(() => {
            taro_1.default.stopPullDownRefresh();
        });
    });
    const initLocation = async () => {
        const stored = (0, location_1.getStoredLocation)();
        if (stored) {
            setLocationInfo(stored);
            fetchMerchants(true, stored);
        }
        else {
            await handleAutoLocate();
        }
    };
    const handleAutoLocate = async () => {
        setIsLocating(true);
        const location = await (0, location_1.getCurrentLocation)();
        setIsLocating(false);
        if (location) {
            setLocationInfo(location);
            (0, location_1.storeLocation)(location);
            setPage(1);
            setHasMore(true);
            fetchMerchants(true, location);
        }
        else {
            const defaultLocation = {
                province: { code: '110000', name: '北京市' },
                city: { code: '110100', name: '北京市' },
                district: { code: '110105', name: '朝阳区' },
                latitude: 0,
                longitude: 0
            };
            setLocationInfo(defaultLocation);
            (0, location_1.storeLocation)(defaultLocation);
            setPage(1);
            setHasMore(true);
            fetchMerchants(true, defaultLocation);
        }
    };
    const fetchMerchants = async (refresh = false, locationOverride) => {
        var _a, _b, _c, _d, _e;
        try {
            setLoading(refresh);
            const currentPage = refresh ? 1 : page;
            const currentLocation = locationOverride === undefined ? locationInfo : locationOverride;
            const res = await request_1.default.get('/api/merchants/nearby', {
                page: currentPage,
                limit: 10,
                province: (_a = currentLocation === null || currentLocation === void 0 ? void 0 : currentLocation.province) === null || _a === void 0 ? void 0 : _a.code,
                city: (_b = currentLocation === null || currentLocation === void 0 ? void 0 : currentLocation.city) === null || _b === void 0 ? void 0 : _b.code,
                district: (_c = currentLocation === null || currentLocation === void 0 ? void 0 : currentLocation.district) === null || _c === void 0 ? void 0 : _c.code
            });
            if (refresh) {
                setMerchants(res.merchants || []);
            }
            else {
                setMerchants(prev => [...prev, ...(res.merchants || [])]);
            }
            setHasMore(((_d = res.pagination) === null || _d === void 0 ? void 0 : _d.page) < ((_e = res.pagination) === null || _e === void 0 ? void 0 : _e.totalPages));
            if (!refresh) {
                setPage(prev => prev + 1);
            }
        }
        catch (error) {
            console.error(error);
            taro_1.default.showToast({ title: '加载失败', icon: 'none' });
        }
        finally {
            setLoading(false);
        }
    };
    const handleSearch = () => {
        setPage(1);
        setHasMore(true);
        fetchMerchants(true);
    };
    const handleFilterChange = (key) => {
        setActiveFilter(key);
        setPage(1);
        setHasMore(true);
        fetchMerchants(true, newLocation);
    };
    const handleLocationClick = () => {
        setShowRegionPicker(true);
    };
    const handleRegionConfirm = (0, react_1.useCallback)((province, city, district) => {
        const newLocation = {
            province,
            city,
            district,
            latitude: (locationInfo === null || locationInfo === void 0 ? void 0 : locationInfo.latitude) || 0,
            longitude: (locationInfo === null || locationInfo === void 0 ? void 0 : locationInfo.longitude) || 0
        };
        setLocationInfo(newLocation);
        (0, location_1.storeLocation)(newLocation);
        setPage(1);
        setHasMore(true);
        fetchMerchants(true);
    }, [locationInfo]);
    const goToDetail = (id) => {
        const query = bookingGameId ? `&gameId=${bookingGameId}` : '';
        taro_1.default.navigateTo({ url: `/pages/merchants/detail?id=${id}${query}` });
    };
    const clearBookingGame = () => {
        taro_1.default.removeStorageSync('bookingForGameId');
        taro_1.default.removeStorageSync('bookingForGameTitle');
        taro_1.default.removeStorageSync('bookingReturnToCreateGame');
        setBookingGameId('');
        setBookingGameTitle('');
        setBookingReturnToCreate(false);
    };
    const getStatusText = (status) => {
        return status === 1 ? '营业中' : '休息中';
    };
    const getLocationText = () => {
        if (locationInfo) {
            return `${locationInfo.province.name} ${locationInfo.city.name} ${locationInfo.district.name}`;
        }
        return '点击选择地区';
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['venues-page'], children: [(bookingGameId || bookingReturnToCreate) && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['booking-context'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['booking-context-title'], children: bookingGameId ? '正在为组局订房' : '订完回到创建组局' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['booking-context-desc'], children: bookingGameId ? (bookingGameTitle || '选择房间后会同步到组局，并推送到群聊') : '选择房间并支付后，会自动回到创建页使用这个房间' })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['booking-context-clear'], onClick: clearBookingGame, children: "\u53D6\u6D88" })] })), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['search-section'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['search-box'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['search-icon'] }), (0, jsx_runtime_1.jsx)(components_1.Input, { className: index_module_scss_1.default['search-input'], placeholder: '\u641C\u7D22\u68CB\u724C\u5BA4\u540D\u79F0', value: searchKeyword, onInput: (e) => setSearchKeyword(e.detail.value), onConfirm: handleSearch })] }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['location-row'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['location-section'], onClick: handleLocationClick, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['location-icon'] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['location-text'], children: getLocationText() }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['location-arrow'] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: `${index_module_scss_1.default['locate-button']} ${isLocating ? index_module_scss_1.default.locating : ''}`, onClick: handleAutoLocate, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['locate-icon'] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['locate-text'], children: isLocating ? '定位中' : '定位' })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['filter-tags'], children: filters.map(filter => ((0, jsx_runtime_1.jsx)(components_1.Text, { className: `${index_module_scss_1.default['filter-tag']} ${activeFilter === filter.key ? index_module_scss_1.default.active : ''}`, onClick: () => handleFilterChange(filter.key), children: filter.label }, filter.key))) }), loading && page === 1 ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : merchants.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['empty-icon'] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['empty-text'], children: "\u6682\u65E0\u68CB\u724C\u5BA4" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['empty-desc'], children: "\u8BE5\u5730\u533A\u8FD8\u6CA1\u6709\u68CB\u724C\u5BA4\uFF0C\u8BF7\u5C1D\u8BD5\u5207\u6362\u5730\u533A" })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['venue-list'], children: merchants.map(merchant => {
                    var _a;
                    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['venue-card'], onClick: () => goToDetail(merchant.id), children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['venue-image'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['venue-rating'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['rating-star'] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['rating-value'], children: ((_a = merchant.rating) === null || _a === void 0 ? void 0 : _a.toFixed(1)) || '4.5' })] }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['venue-info'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['venue-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['venue-name'], children: merchant.name }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${index_module_scss_1.default['venue-status']} ${index_module_scss_1.default[`status-${merchant.status === 1 ? 'open' : 'closed'}`]}`, children: getStatusText(merchant.status || 1) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['venue-features'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['feature-tag'], children: "\u514D\u8D39\u505C\u8F66" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['feature-tag'], children: "\u7A7A\u8C03\u5F00\u653E" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['feature-tag'], children: "\u514D\u8D39\u8336\u6C34" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['venue-footer'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['venue-location'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['location-icon-small'] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['location-address'], children: merchant.address || '距离1.5km' })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['venue-price'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['price-unit'], children: "\u00A5" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['price-value'], children: merchant.pricePerHour || 60 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['price-unit'], children: "/\u5C0F\u65F6" })] })] })] })] }, merchant.id));
                }) })), (0, jsx_runtime_1.jsx)(RegionPicker_1.default, { visible: showRegionPicker, onClose: () => setShowRegionPicker(false), onConfirm: handleRegionConfirm, defaultProvinceCode: (_a = locationInfo === null || locationInfo === void 0 ? void 0 : locationInfo.province) === null || _a === void 0 ? void 0 : _a.code, defaultCityCode: (_b = locationInfo === null || locationInfo === void 0 ? void 0 : locationInfo.city) === null || _b === void 0 ? void 0 : _b.code, defaultDistrictCode: (_c = locationInfo === null || locationInfo === void 0 ? void 0 : locationInfo.district) === null || _c === void 0 ? void 0 : _c.code })] }));
}
//# sourceMappingURL=index.js.map