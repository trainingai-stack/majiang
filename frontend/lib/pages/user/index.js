"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = UserPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const components_1 = require("@tarojs/components");
const taro_1 = require("@tarojs/taro");
const react_1 = require("react");
const request_1 = require("../../utils/request");
const format_1 = require("../../utils/format");
const storage_1 = require("../../utils/storage");
const index_module_scss_1 = require("./index.module.scss");
function UserPage() {
    var _a, _b;
    const [user, setUser] = (0, react_1.useState)(null);
    const [isLoggedIn, setIsLoggedIn] = (0, react_1.useState)(false);
    const [loading, setLoading] = (0, react_1.useState)(true);
    (0, taro_1.useDidShow)(() => {
        checkLogin();
    });
    const checkLogin = async () => {
        const token = (0, storage_1.getToken)();
        const userInfo = (0, storage_1.getUserInfo)();
        if (token && userInfo) {
            setIsLoggedIn(true);
            setUser(userInfo);
            fetchUserInfo();
        }
        else {
            setIsLoggedIn(false);
            setLoading(false);
        }
    };
    const fetchUserInfo = async () => {
        try {
            setLoading(true);
            const res = await request_1.default.get('/api/auth/me');
            setUser(res);
            taro_1.default.setStorageSync('userInfo', res);
        }
        catch (error) {
            console.error(error);
        }
        finally {
            setLoading(false);
        }
    };
    const goToLogin = () => {
        taro_1.default.navigateTo({ url: '/pages/auth/login' });
    };
    const goToProfile = () => {
        taro_1.default.navigateTo({ url: '/pages/user/profile' });
    };
    const goToGames = () => {
        taro_1.default.navigateTo({ url: '/pages/user/games' });
    };
    const goToReviews = () => {
        taro_1.default.navigateTo({ url: '/pages/user/reviews' });
    };
    const goToCredit = () => {
        taro_1.default.navigateTo({ url: '/pages/user/credit' });
    };
    const goToPosts = () => {
        taro_1.default.navigateTo({ url: '/pages/user/posts' });
    };
    const goToFriends = () => {
        taro_1.default.navigateTo({ url: '/pages/user/friends' });
    };
    const goToClubs = () => {
        taro_1.default.navigateTo({ url: '/pages/user/clubs' });
    };
    const goToOrders = () => {
        taro_1.default.navigateTo({ url: '/pages/orders/index' });
    };
    const goToMerchant = () => {
        if (user === null || user === void 0 ? void 0 : user.merchant) {
            taro_1.default.navigateTo({ url: '/pages/merchant/index' });
        }
        else {
            taro_1.default.navigateTo({ url: '/pages/merchant/apply' });
        }
    };
    const handleLogout = () => {
        taro_1.default.showModal({
            title: '确认退出',
            content: '确定要退出登录吗？',
            success: (res) => {
                if (res.confirm) {
                    taro_1.default.removeStorageSync('token');
                    taro_1.default.removeStorageSync('userInfo');
                    setIsLoggedIn(false);
                    setUser(null);
                }
            }
        });
    };
    if (loading) {
        return (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.loading, children: "\u52A0\u8F7D\u4E2D..." });
    }
    if (!isLoggedIn || !user) {
        return ((0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['user-page'], children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['not-logged'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['avatar-placeholder'], children: (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['avatar-icon'], children: "\uD83D\uDC64" }) }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['login-tip'], children: "\u767B\u5F55\u540E\u67E5\u770B\u66F4\u591A\u529F\u80FD" }), (0, jsx_runtime_1.jsx)(components_1.Button, { className: index_module_scss_1.default['login-btn'], onClick: goToLogin, children: "\u7ACB\u5373\u767B\u5F55" })] }) }));
    }
    const creditInfo = (0, format_1.getCreditLevel)(user.creditScore);
    const displayName = user.nickname || `麻友${((_a = user.phone) === null || _a === void 0 ? void 0 : _a.slice(-4)) || ''}`;
    const avatarText = ((_b = user.nickname) === null || _b === void 0 ? void 0 : _b.charAt(0)) || '麻';
    const profileHint = user.nickname ? '查看并编辑个人资料' : '完善昵称、头像和基础资料';
    return ((0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['user-page'], children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.header, children: (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['user-info'], onClick: goToProfile, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.avatar, children: user.avatar ? ((0, jsx_runtime_1.jsx)(components_1.Image, { className: index_module_scss_1.default['avatar-image'], src: getAssetUrl(user.avatar), mode: 'aspectFill' })) : ((0, jsx_runtime_1.jsx)(components_1.Text, { children: avatarText })) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default.info, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default.nickname, children: displayName }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['profile-hint'], children: profileHint }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default.tags, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default.tag} ${user.isVerified ? index_module_scss_1.default['tag-verified'] : index_module_scss_1.default['tag-unverified']}`, children: user.isVerified ? '已实名' : '未实名' }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default.tag, children: ["\u4FE1\u7528", creditInfo.level] })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default.arrow, children: (0, jsx_runtime_1.jsx)(components_1.Text, { children: ">" }) })] }) }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['stats-card'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['stat-item'], onClick: goToGames, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-value'], children: user.totalGames || 0 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-label'], children: "\u5BF9\u5C40" })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['stat-divider'] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['stat-item'], onClick: goToReviews, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-value'], children: user.winCount || 0 }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-label'], children: "\u80DC\u573A" })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['stat-divider'] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['stat-item'], onClick: goToCredit, children: [(0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-value'], children: user.creditScore }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['stat-label'], children: "\u4FE1\u7528\u5206" })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToOrders, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['menu-icon']} ${index_module_scss_1.default['icon-game']}` }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u6211\u7684\u8BA2\u5355" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['menu-arrow'] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToGames, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['menu-icon']} ${index_module_scss_1.default['icon-game']}` }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u6211\u7684\u5BF9\u5C40" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['menu-arrow'] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToReviews, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['menu-icon']} ${index_module_scss_1.default['icon-review']}` }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u6211\u7684\u8BC4\u4EF7" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['menu-arrow'] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToCredit, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['menu-icon']} ${index_module_scss_1.default['icon-credit']}` }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u4FE1\u7528\u8BB0\u5F55" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['menu-arrow'] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToPosts, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['menu-icon']} ${index_module_scss_1.default['icon-posts']}` }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u9EBB\u53CB\u52A8\u6001" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['menu-arrow'] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToFriends, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['menu-icon']} ${index_module_scss_1.default['icon-friends']}` }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u6211\u7684\u597D\u53CB" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['menu-arrow'] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToClubs, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['menu-icon']} ${index_module_scss_1.default['icon-friends']}` }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u540C\u57CE\u4FF1\u4E50\u90E8" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['menu-arrow'] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: () => taro_1.default.navigateTo({ url: '/pages/user/blacklist' }), children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['menu-icon']} ${index_module_scss_1.default['icon-blacklist']}` }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u9ED1\u540D\u5355" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['menu-arrow'] })] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-section'], children: [(0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: goToMerchant, children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['menu-icon']} ${index_module_scss_1.default['icon-game']}` }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u5546\u5BB6\u4E2D\u5FC3" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['menu-arrow'] })] }), (0, jsx_runtime_1.jsxs)(components_1.View, { className: index_module_scss_1.default['menu-item'], onClick: () => taro_1.default.navigateTo({ url: '/pages/user/settings' }), children: [(0, jsx_runtime_1.jsx)(components_1.View, { className: `${index_module_scss_1.default['menu-icon']} ${index_module_scss_1.default['icon-setting']}` }), (0, jsx_runtime_1.jsx)(components_1.Text, { className: index_module_scss_1.default['menu-text'], children: "\u8BBE\u7F6E" }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['menu-arrow'] })] })] }), (0, jsx_runtime_1.jsx)(components_1.View, { className: index_module_scss_1.default['logout-section'], children: (0, jsx_runtime_1.jsx)(components_1.Button, { className: index_module_scss_1.default['logout-btn'], onClick: handleLogout, children: "\u9000\u51FA\u767B\u5F55" }) })] }));
}
function getAssetUrl(url) {
    if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
        return url;
    }
    return `${request_1.default.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}
//# sourceMappingURL=index.js.map