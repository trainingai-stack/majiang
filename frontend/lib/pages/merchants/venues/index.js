"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = VenuesPage;
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
function VenuesPage() {
    const [venues, setVenues] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [searchKeyword, setSearchKeyword] = (0, react_1.useState)('');
    const [activeFilter, setActiveFilter] = (0, react_1.useState)('all');
    const [page, setPage] = (0, react_1.useState)(1);
    const [hasMore, setHasMore] = (0, react_1.useState)(true);
    const filters = [
        { key: 'all', label: '全部' },
        { key: 'nearby', label: '附近' },
        { key: 'rating', label: '好评优先' },
        { key: 'price_low', label: '价格从低到高' },
        { key: 'price_high', label: '价格从高到低' }
    ];
    (0, taro_1.useDidShow)(() => {
        fetchVenues();
    });
    (0, taro_1.usePullDownRefresh)(() => {
        setPage(1);
        setHasMore(true);
        fetchVenues().then(() => {
            taro_1.default.stopPullDownRefresh();
        });
    });
    const fetchVenues = async (refresh = false) => {
        try {
            setLoading(refresh);
            const currentPage = refresh ? 1 : page;
            const res = await request_1.default.get('/api/venues', {
                params: {
                    keyword: searchKeyword,
                    filter: activeFilter,
                    page: currentPage,
                    pageSize: 10
                }
            });
            if (refresh) {
                setVenues(res.list);
            }
            else {
                setVenues(prev => [...prev, ...res.list]);
            }
            setHasMore(res.list.length > 0 && venues.length + res.list.length < res.total);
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
        fetchVenues(true);
    };
    const handleFilterChange = (key) => {
        setActiveFilter(key);
        setPage(1);
        setHasMore(true);
        fetchVenues(true);
    };
    const goToVenueDetail = (id) => {
        taro_1.default.navigateTo({ url: `/pages/venues/detail?id=${id}` });
    };
    const getStatusText = (status) => {
        return status === 1 ? '营业�? : ' : ;
        休息;
    };
}
//# sourceMappingURL=index.js.map