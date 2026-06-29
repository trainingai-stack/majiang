"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Index;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const regions_1 = require("../../data/regions");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const location_1 = require("../../utils/location");
const RegionPicker_1 = require("../../components/RegionPicker");
const RandomMatchModal_1 = require("../../components/RandomMatchModal");
const ConditionMatchModal_1 = require("../../components/ConditionMatchModal");
const MatchingStatusModal_1 = require("../../components/MatchingStatusModal");
const index_module_scss_1 = require("./index.module.scss");
const SCOPE_MODE_STORAGE_KEY = 'squareScopeMode';
const RADIUS_STORAGE_KEY = 'squareRadiusKm';
const SQUARE_LOCATION_STORAGE_KEY = 'squareLocation';
const SQUARE_DISTRICT_LOCATION_STORAGE_KEY = 'squareDistrictLocation';
const SQUARE_RADIUS_LOCATION_STORAGE_KEY = 'squareRadiusLocation';
const feedFilters = [
    { key: 'all', label: '全部' },
    { key: 'needPlayers', label: '缺人' },
    { key: 'today', label: '今天' }
];
const radiusOptions = [3, 5, 10];
function Index() {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k;
    const [games, setGames] = (0, react_1.useState)([]);
    const [merchants, setMerchants] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [feedFilter, setFeedFilter] = (0, react_1.useState)('all');
    const [scopeMode, setScopeMode] = (0, react_1.useState)('district');
    const [locationInfo, setLocationInfo] = (0, react_1.useState)(null);
    const [districtLocation, setDistrictLocation] = (0, react_1.useState)(null);
    const [radiusLocation, setRadiusLocation] = (0, react_1.useState)(null);
    const [showRegionPicker, setShowRegionPicker] = (0, react_1.useState)(false);
    const [radiusKm, setRadiusKm] = (0, react_1.useState)(5);
    const [locating, setLocating] = (0, react_1.useState)(false);
    const [showRandomMatch, setShowRandomMatch] = (0, react_1.useState)(false);
    const [showConditionMatch, setShowConditionMatch] = (0, react_1.useState)(false);
    const [matchedGames, setMatchedGames] = (0, react_1.useState)([]);
    const [matchingStatus, setMatchingStatus] = (0, react_1.useState)(null);
    const [showMatchingStatus, setShowMatchingStatus] = (0, react_1.useState)(false);
    (0, taro_1.useDidShow)(() => {
        const initialLocation = resolveInitialLocation();
        const initialScopeMode = readScopeMode();
        const initialRadius = readRadius();
        const initialRadiusLocation = readSquareRadiusLocation();
        const activeLocation = initialScopeMode === 'radius'
            ? (initialRadiusLocation || initialLocation)
            : initialLocation;
        setDistrictLocation(initialLocation);
        setRadiusLocation(initialRadiusLocation);
        setLocationInfo(activeLocation);
        setScopeMode(initialScopeMode);
        setRadiusKm(initialRadius);
        fetchData(activeLocation, initialScopeMode, initialRadius);
        fetchMatchedGames();
        fetchMatchingStatus();
    });
    (0, taro_1.usePullDownRefresh)(() => {
        const activeLocation = locationInfo || resolveInitialLocation();
        Promise.all([
            fetchData(activeLocation, scopeMode, radiusKm),
            fetchMatchedGames(),
            fetchMatchingStatus()
        ]).finally(() => {
            taro_1.default.stopPullDownRefresh();
        });
    });
    const scopedGames = (0, react_1.useMemo)(() => {
        if (scopeMode !== 'district' || !locationInfo) {
            return games;
        }
        const filterLocation = districtLocation || locationInfo;
        return games.filter(game => isGameInDistrict(game, filterLocation));
    }, [districtLocation, games, locationInfo, scopeMode]);
    const visibleGames = (0, react_1.useMemo)(() => {
        const today = new Date().toDateString();
        return scopedGames.filter(game => {
            if (feedFilter === 'needPlayers') {
                return game.currentPlayers < game.maxPlayers;
            }
            if (feedFilter === 'today') {
                return new Date(game.scheduledTime).toDateString() === today;
            }
            return true;
        });
    }, [feedFilter, scopedGames]);
    const openSeatCount = (0, react_1.useMemo)(() => scopedGames.reduce((total, game) => total + Math.max(game.maxPlayers - game.currentPlayers, 0), 0), [scopedGames]);
    const displayLocation = scopeMode === 'radius'
        ? (radiusLocation || locationInfo)
        : (districtLocation || locationInfo);
    const currentAreaName = ((_a = displayLocation === null || displayLocation === void 0 ? void 0 : displayLocation.district) === null || _a === void 0 ? void 0 : _a.name) || '选择区域';
    const currentGeoName = formatLocationName(displayLocation);
    const areaTitle = scopeMode === 'radius' ? `${currentAreaName}附近` : currentAreaName;
    const areaMeta = scopeMode === 'radius' ? `${currentGeoName} · ${radiusKm}km` : `${currentGeoName} · 区内`;
    const scopeSummary = scopeMode === 'radius' ? `${currentGeoName}附近${radiusKm}km` : '区内推荐';
    const matchRegion = displayLocation
        ? {
            provinceCode: (_b = displayLocation.province) === null || _b === void 0 ? void 0 : _b.code,
            cityCode: (_c = displayLocation.city) === null || _c === void 0 ? void 0 : _c.code,
            districtCode: (_d = displayLocation.district) === null || _d === void 0 ? void 0 : _d.code
        }
        : null;
    const fetchData = async (nextLocation = locationInfo, nextScopeMode = scopeMode, nextRadiusKm = radiusKm) => {
        var _a, _b, _c;
        try {
            setLoading(true);
            const hasRadius = nextScopeMode === 'radius' && hasValidCoordinate(nextLocation);
            const gameParams = hasRadius
                ? {
                    limit: 12,
                    lat: nextLocation === null || nextLocation === void 0 ? void 0 : nextLocation.latitude,
                    lng: nextLocation === null || nextLocation === void 0 ? void 0 : nextLocation.longitude,
                    distance: nextRadiusKm
                }
                : { limit: 30 };
            const merchantParams = hasValidCoordinate(nextLocation)
                ? {
                    limit: 6,
                    lat: nextLocation === null || nextLocation === void 0 ? void 0 : nextLocation.latitude,
                    lng: nextLocation === null || nextLocation === void 0 ? void 0 : nextLocation.longitude,
                    distance: nextRadiusKm
                }
                : {
                    limit: 6,
                    province: (_a = nextLocation === null || nextLocation === void 0 ? void 0 : nextLocation.province) === null || _a === void 0 ? void 0 : _a.code,
                    city: (_b = nextLocation === null || nextLocation === void 0 ? void 0 : nextLocation.city) === null || _b === void 0 ? void 0 : _b.code,
                    district: (_c = nextLocation === null || nextLocation === void 0 ? void 0 : nextLocation.district) === null || _c === void 0 ? void 0 : _c.code
                };
            const [gamesRes, merchantsRes] = await Promise.all([
                request_1.default.get('/api/games/nearby', gameParams),
                request_1.default.get('/api/merchants/nearby', merchantParams)
            ]);
            setGames(gamesRes.games || []);
            setMerchants(merchantsRes.merchants || []);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const fetchMatchedGames = async () => {
        try {
            const res = await request_1.default.get('/api/matching/my-matches', {}, { showError: false });
            setMatchedGames(res.games || []);
        }
        catch (error) {
            setMatchedGames([]);
        }
    };
    const fetchMatchingStatus = async () => {
        try {
            const res = await request_1.default.get('/api/matching/status', {}, { showError: false });
            setMatchingStatus(res || null);
        }
        catch (error) {
            setMatchingStatus(null);
        }
    };
    const handleRegionConfirm = (province, city, district) => {
        const nextLocation = {
            province,
            city,
            district,
            latitude: (locationInfo === null || locationInfo === void 0 ? void 0 : locationInfo.latitude) || 0,
            longitude: (locationInfo === null || locationInfo === void 0 ? void 0 : locationInfo.longitude) || 0
        };
        setLocationInfo(nextLocation);
        setDistrictLocation(nextLocation);
        setScopeMode('district');
        taro_1.default.setStorageSync(SCOPE_MODE_STORAGE_KEY, 'district');
        taro_1.default.setStorageSync(SQUARE_DISTRICT_LOCATION_STORAGE_KEY, JSON.stringify(nextLocation));
        taro_1.default.setStorageSync(SQUARE_LOCATION_STORAGE_KEY, JSON.stringify(nextLocation));
        (0, location_1.storeLocation)(nextLocation);
        fetchData(nextLocation, 'district', radiusKm);
    };
    const handleScopeChange = async (mode) => {
        if (mode === scopeMode)
            return;
        if (mode === 'radius') {
            const nextLocation = radiusLocation || locationInfo;
            if (hasValidCoordinate(nextLocation)) {
                setLocationInfo(nextLocation);
                setScopeMode('radius');
                taro_1.default.setStorageSync(SCOPE_MODE_STORAGE_KEY, 'radius');
                fetchData(nextLocation, 'radius', radiusKm);
                return;
            }
            await handleUseCurrentLocation();
            return;
        }
        const nextLocation = districtLocation || locationInfo || resolveInitialLocation();
        setLocationInfo(nextLocation);
        setScopeMode('district');
        taro_1.default.setStorageSync(SCOPE_MODE_STORAGE_KEY, 'district');
        fetchData(nextLocation, 'district', radiusKm);
    };
    const handleUseCurrentLocation = async () => {
        setLocating(true);
        const nextLocation = await (0, location_1.getCurrentLocation)();
        setLocating(false);
        if (!nextLocation) {
            return;
        }
        setLocationInfo(nextLocation);
        setRadiusLocation(nextLocation);
        setScopeMode('radius');
        taro_1.default.setStorageSync(SCOPE_MODE_STORAGE_KEY, 'radius');
        taro_1.default.setStorageSync(SQUARE_RADIUS_LOCATION_STORAGE_KEY, JSON.stringify(nextLocation));
        (0, location_1.storeLocation)(nextLocation);
        fetchData(nextLocation, 'radius', radiusKm);
    };
    const handleRadiusChange = (nextRadius) => {
        setRadiusKm(nextRadius);
        taro_1.default.setStorageSync(RADIUS_STORAGE_KEY, nextRadius);
        fetchData(radiusLocation || locationInfo, 'radius', nextRadius);
    };
    const goToGameDetail = (id) => {
        taro_1.default.navigateTo({ url: `/pages/games/detail?id=${id}` });
    };
    const goToCreateGame = () => {
        taro_1.default.navigateTo({ url: '/pages/games/create' });
    };
    const handleMatchSuccess = () => {
        setShowRandomMatch(false);
        setShowConditionMatch(false);
        fetchMatchedGames();
        fetchMatchingStatus();
        taro_1.default.showToast({ title: '匹配成功', icon: 'success' });
    };
    const handleMatchJoined = () => {
        setShowRandomMatch(false);
        setShowConditionMatch(false);
        fetchMatchingStatus();
    };
    const handleMatchingCancelled = () => {
        setShowMatchingStatus(false);
        setMatchingStatus(null);
        fetchMatchingStatus();
    };
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['index-page'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['hero-panel'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['scope-panel'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['area-button'], onClick: () => setShowRegionPicker(true), children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['area-pin'] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['area-main'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['area-name'], children: areaTitle }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['area-meta'], children: areaMeta })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['area-change'], children: "\u66F4\u6362" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['scope-switch'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['scope-option']} ${scopeMode === 'district' ? index_module_scss_1.default.active : ''}`, onClick: () => handleScopeChange('district'), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u533A\u5185" }) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['scope-option']} ${scopeMode === 'radius' ? index_module_scss_1.default.active : ''}`, onClick: () => handleScopeChange('radius'), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u9644\u8FD1" }) })] })] }), scopeMode === 'radius' && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['radius-row'], children: [radiusOptions.map(option => ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['radius-chip']} ${radiusKm === option ? index_module_scss_1.default.active : ''}`, onClick: () => handleRadiusChange(option), children: (0, jsx_runtime_1.jsxs)(components_1.Text, { children: [option, "km"] }) }, option))), (0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['locate-chip']} ${locating ? index_module_scss_1.default.loading : ''}`, onClick: handleUseCurrentLocation, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: locating ? '定位中' : '重新定位' }) })] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['hero-message-row'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['hero-copy'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.title, children: "\u4ECA\u665A\u51D1\u4E00\u684C" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['hero-desc'], children: "\u627E\u4EBA\u3001\u5F00\u5C40\u3001\u8BA2\u623F\u90FD\u4ECE\u8FD9\u91CC\u5F00\u59CB\u3002" })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['floating-note'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['note-title'], children: visibleGames.length > 0 ? `${visibleGames.length} 桌可加入` : '先开一桌' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['note-subtitle'], children: visibleGames.length > 0 ? `${currentAreaName}内推荐` : '同区麻友会看到' })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['table-scene'], children: (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['table-surface'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['tile-row'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.tile }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.tile }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.tile }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.tile })] }) }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['hero-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['primary-action'], onClick: () => setShowRandomMatch(true), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u5FEB\u901F\u51D1\u5C40" }) }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['secondary-action'], onClick: () => setShowConditionMatch(true), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: "\u6761\u4EF6\u627E\u5C40" }) })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['quick-strip'], children: [(0, jsx_runtime_1.jsx)(ActionItem, { label: '\u6211\u6765\u7EC4\u5C40', meta: `面向${currentAreaName}`, onClick: goToCreateGame }), (0, jsx_runtime_1.jsx)(ActionItem, { label: '\u5148\u8BA2\u623F', meta: `${merchants.length || 0} 家可选`, onClick: () => taro_1.default.switchTab({ url: '/pages/merchants/index' }) })] }), matchingStatus && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['notice-row'], onClick: () => setShowMatchingStatus(true), children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['notice-dot'] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['notice-main'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['notice-title'], children: matchingStatus.type === 'random' ? '正在随机匹配' : '正在条件匹配' }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['notice-desc'], children: matchingStatus.gameType ? (0, format_1.getGameTypeText)(matchingStatus.gameType) : '点击查看匹配状态' })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['row-arrow'], children: "\u203A" })] })), matchedGames.length > 0 && ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['section-header'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['section-title'], children: "\u5F85\u786E\u8BA4\u7EC4\u5C40" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['section-hint'], children: "\u5148\u5904\u7406\u8FD9\u4E9B" })] }), matchedGames.slice(0, 2).map(game => ((0, jsx_runtime_1.jsx)(CompactGameCard, { game: game, onClick: () => goToGameDetail(game.id) }, game.id)))] })), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default.section, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['section-header'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['section-title'], children: "\u6B63\u5728\u7B49\u4EBA" }), (0, jsx_runtime_1.jsxs)(components_1.Text, { className: index_module_scss_1.default['section-subtitle'], children: [scopeSummary, "\uFF0C\u53EA\u770B\u5F53\u524D\u8303\u56F4\u5185\u53EF\u52A0\u5165\u7684\u5C40"] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['filter-tabs'], children: feedFilters.map(item => ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['filter-tab']} ${feedFilter === item.key ? index_module_scss_1.default.active : ''}`, onClick: () => setFeedFilter(item.key), children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: item.label }) }, item.key))) })] }), loading ? ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." })) : visibleGames.length === 0 ? ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['empty-state'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['empty-title'], children: "\u5F53\u524D\u8303\u56F4\u6CA1\u6709\u5408\u9002\u7684\u5C40" }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['empty-desc'], children: "\u53EF\u4EE5\u6362\u4E2A\u533A\u57DF\uFF0C\u6216\u53D1\u8D77\u7EC4\u5C40\u8BA9\u9644\u8FD1\u9EBB\u53CB\u52A0\u5165\u3002" }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['empty-actions'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['empty-btn'], onClick: goToCreateGame, children: "\u53D1\u8D77\u7EC4\u5C40" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['empty-link'], onClick: () => setShowRegionPicker(true), children: "\u66F4\u6362\u533A\u57DF" })] })] })) : ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['game-feed'], children: visibleGames.map(game => ((0, jsx_runtime_1.jsx)(CompactGameCard, { game: game, onClick: () => goToGameDetail(game.id) }, game.id))) }))] }), (0, jsx_runtime_1.jsx)(RegionPicker_1.default, { visible: showRegionPicker, onClose: () => setShowRegionPicker(false), onConfirm: handleRegionConfirm, defaultProvinceCode: (_f = (_e = (districtLocation || locationInfo)) === null || _e === void 0 ? void 0 : _e.province) === null || _f === void 0 ? void 0 : _f.code, defaultCityCode: (_h = (_g = (districtLocation || locationInfo)) === null || _g === void 0 ? void 0 : _g.city) === null || _h === void 0 ? void 0 : _h.code, defaultDistrictCode: (_k = (_j = (districtLocation || locationInfo)) === null || _j === void 0 ? void 0 : _j.district) === null || _k === void 0 ? void 0 : _k.code }), (0, jsx_runtime_1.jsx)(RandomMatchModal_1.default, { visible: showRandomMatch, onClose: () => setShowRandomMatch(false), onSuccess: handleMatchSuccess, onJoined: handleMatchJoined, matchRegion: matchRegion }), (0, jsx_runtime_1.jsx)(ConditionMatchModal_1.default, { visible: showConditionMatch, onClose: () => setShowConditionMatch(false), onSuccess: handleMatchSuccess, onJoined: handleMatchJoined, matchRegion: matchRegion }), (0, jsx_runtime_1.jsx)(MatchingStatusModal_1.default, { visible: showMatchingStatus, matchingStatus: matchingStatus, onClose: () => setShowMatchingStatus(false), onCancelled: handleMatchingCancelled })] }));
}
function ActionItem({ label, meta, onClick }) {
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['action-item'], onClick: onClick, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['action-label'], children: label }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['action-meta'], children: meta })] }));
}
function CompactGameCard({ game, onClick }) {
    const seatsLeft = Math.max(game.maxPlayers - game.currentPlayers, 0);
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['game-card'], onClick: onClick, children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['game-main'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['game-title-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['game-title'], children: game.title }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: `${index_module_scss_1.default['status-pill']} ${index_module_scss_1.default[`status-${game.status.toLowerCase()}`]}`, children: (0, format_1.getGameStatusText)(game.status) })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['game-meta-row'], children: [(0, jsx_runtime_1.jsx)(components_1.Text, { children: (0, format_1.getGameTypeText)(game.gameType) }), (0, jsx_runtime_1.jsx)(components_1.Text, { children: formatShortTime(game.scheduledTime) })] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['game-location'], children: game.location || '地点待确认' }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['progress-track'], children: (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['progress-fill'], style: { width: `${Math.min((game.currentPlayers / game.maxPlayers) * 100, 100)}%` } }) }), (0, jsx_runtime_1.jsx)(ParticipantStack, { game: game })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['game-side'], children: [(0, jsx_runtime_1.jsxs)(components_1.Text, { className: index_module_scss_1.default['seat-count'], children: [game.currentPlayers, "/", game.maxPlayers] }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['seat-label'], children: seatsLeft > 0 ? `缺${seatsLeft}` : '满员' })] })] }));
}
function ParticipantStack({ game }) {
    const participants = game.participants || [];
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['participant-row'], children: [Array.from({ length: Math.min(game.maxPlayers, 4) }).map((_, index) => {
                var _a;
                const participant = participants[index];
                const user = participant === null || participant === void 0 ? void 0 : participant.user;
                return ((0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['participant-dot']} ${participant ? index_module_scss_1.default.filled : ''}`, children: (user === null || user === void 0 ? void 0 : user.avatar) ? ((0, jsx_runtime_1.jsx)(components_1.Image, { className: index_module_scss_1.default['participant-avatar'], src: getAssetUrl(user.avatar), mode: 'aspectFill' })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { children: participant ? (((_a = user === null || user === void 0 ? void 0 : user.nickname) === null || _a === void 0 ? void 0 : _a.charAt(0)) || '麻') : '' })) }, (participant === null || participant === void 0 ? void 0 : participant.id) || index));
            }), game.maxPlayers > 4 && (0, jsx_runtime_1.jsxs)(components_1.Text, { className: index_module_scss_1.default['participant-more'], children: ["+", game.maxPlayers - 4] })] }));
}
function formatShortTime(value) {
    const date = new Date(value);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const hour = date.getHours().toString().padStart(2, '0');
    const minute = date.getMinutes().toString().padStart(2, '0');
    if (isToday) {
        return `今天 ${hour}:${minute}`;
    }
    return (0, format_1.formatTime)(value).slice(5, 16);
}
function getAssetUrl(url) {
    if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
        return url;
    }
    return `${request_1.default.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}
function readScopeMode() {
    const stored = taro_1.default.getStorageSync(SCOPE_MODE_STORAGE_KEY);
    return stored === 'radius' ? 'radius' : 'district';
}
function readRadius() {
    const stored = Number(taro_1.default.getStorageSync(RADIUS_STORAGE_KEY));
    return radiusOptions.includes(stored) ? stored : 5;
}
function formatLocationName(location) {
    var _a, _b, _c;
    if (!location) {
        return '当前位置';
    }
    const cityName = ((_a = location.city) === null || _a === void 0 ? void 0 : _a.name) || ((_b = location.province) === null || _b === void 0 ? void 0 : _b.name) || '';
    const districtName = ((_c = location.district) === null || _c === void 0 ? void 0 : _c.name) || '';
    if (!cityName && !districtName) {
        return '当前位置';
    }
    if (!districtName || cityName === districtName) {
        return cityName || '当前位置';
    }
    return `${cityName} ${districtName}`;
}
function resolveInitialLocation() {
    const squareLocation = readSquareLocation();
    if (squareLocation) {
        return squareLocation;
    }
    const userInfo = taro_1.default.getStorageSync('userInfo');
    const userRegion = (userInfo === null || userInfo === void 0 ? void 0 : userInfo.region) ? findRegionPathByName(userInfo.region) : null;
    if (userRegion) {
        return createLocationInfo(userRegion);
    }
    const stored = (0, location_1.getStoredLocation)();
    if (stored) {
        return stored;
    }
    return createLocationInfo(getDefaultRegionPath());
}
function readSquareLocation() {
    try {
        const stored = taro_1.default.getStorageSync(SQUARE_DISTRICT_LOCATION_STORAGE_KEY) || taro_1.default.getStorageSync(SQUARE_LOCATION_STORAGE_KEY);
        return stored ? JSON.parse(stored) : null;
    }
    catch (error) {
        return null;
    }
}
function readSquareRadiusLocation() {
    try {
        const stored = taro_1.default.getStorageSync(SQUARE_RADIUS_LOCATION_STORAGE_KEY);
        return stored ? JSON.parse(stored) : null;
    }
    catch (error) {
        return null;
    }
}
function getDefaultRegionPath() {
    var _a, _b;
    const province = regions_1.regions[0];
    const city = ((_a = province.children) === null || _a === void 0 ? void 0 : _a[0]) || province;
    const district = ((_b = city.children) === null || _b === void 0 ? void 0 : _b[0]) || city;
    return { province, city, district };
}
function createLocationInfo(path, latitude = 0, longitude = 0) {
    return {
        province: path.province,
        city: path.city,
        district: path.district,
        latitude,
        longitude
    };
}
function findRegionPathByName(regionName) {
    const target = normalizeRegionText(regionName);
    for (const province of regions_1.regions) {
        for (const city of province.children || []) {
            for (const district of city.children || []) {
                const candidates = [
                    province.code,
                    city.code,
                    district.code,
                    province.name,
                    city.name,
                    district.name,
                    `${province.name}${city.name}${district.name}`,
                    `${city.name}${district.name}`
                ];
                if (candidates.some(candidate => normalizeRegionText(candidate).includes(target) || target.includes(normalizeRegionText(candidate)))) {
                    return { province, city, district };
                }
            }
        }
    }
    return null;
}
function isGameInDistrict(game, location) {
    var _a, _b;
    const sourceText = normalizeRegionText([
        game.location,
        (_a = game.merchant) === null || _a === void 0 ? void 0 : _a.address,
        (_b = game.merchant) === null || _b === void 0 ? void 0 : _b.name
    ].filter(Boolean).join(' '));
    if (!sourceText) {
        return false;
    }
    const district = normalizeRegionText(location.district.name);
    const city = normalizeRegionText(location.city.name);
    return Boolean(district && sourceText.includes(district)) || Boolean(city && sourceText.includes(city));
}
function normalizeRegionText(value) {
    return String(value || '').replace(/\s/g, '').replace(/[省市区县]/g, '');
}
function hasValidCoordinate(location) {
    if (!location)
        return false;
    return Number.isFinite(location.latitude) && Number.isFinite(location.longitude) && (location.latitude !== 0 || location.longitude !== 0);
}
//# sourceMappingURL=index.js.map