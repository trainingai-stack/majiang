"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// tabBar图标
const homeIcon = './assets/images/home.png';
const homeSelected = './assets/images/home-active.png';
const gameIcon = './assets/images/game.png';
const gameSelected = './assets/images/game-active.png';
const venueIcon = './assets/images/venue.png';
const venueSelected = './assets/images/venue-active.png';
const userIcon = './assets/images/user.png';
const userSelected = './assets/images/user-active.png';
exports.default = {
    pages: [
        'pages/index/index',
        'pages/games/index',
        'pages/games/detail',
        'pages/games/chat',
        'pages/games/create',
        'pages/games/finish',
        'pages/games/review',
        'pages/merchants/index',
        'pages/merchants/detail',
        'pages/merchants/reviews',
        'pages/orders/create',
        'pages/orders/index',
        'pages/orders/detail',
        'pages/user/index',
        'pages/user/profile',
        'pages/user/detail',
        'pages/user/games',
        'pages/user/reviews',
        'pages/user/credit',
        'pages/user/posts',
        'pages/user/friends',
        'pages/user/clubs',
        'pages/user/club-detail',
        'pages/user/direct-chat',
        'pages/user/blacklist',
        'pages/user/settings',
        'pages/user/verify',
        'pages/games/settlement',
        'pages/games/replay',
        'pages/auth/login',
        'pages/auth/register',
        'pages/merchant/index',
        'pages/merchant/apply',
        'pages/merchant/rooms',
        'pages/merchant/room-edit',
        'pages/merchant/orders',
        'pages/merchant/stats',
        'pages/merchant/shop-edit',
        'pages/merchant/reviews'
    ],
    window: {
        backgroundTextStyle: 'light',
        navigationBarBackgroundColor: '#003030',
        navigationBarTitleText: '麻友圈',
        navigationBarTextStyle: 'white'
    },
    permission: {
        'scope.userLocation': {
            desc: '用于展示附近棋牌室和距离信息'
        }
    },
    requiredPrivateInfos: ['getLocation'],
    tabBar: {
        color: '#60909c',
        selectedColor: '#003030',
        backgroundColor: '#fcfcfc',
        borderStyle: 'white',
        list: [
            {
                pagePath: 'pages/index/index',
                text: '广场',
                iconPath: homeIcon,
                selectedIconPath: homeSelected
            },
            {
                pagePath: 'pages/games/index',
                text: '消息',
                iconPath: gameIcon,
                selectedIconPath: gameSelected
            },
            {
                pagePath: 'pages/merchants/index',
                text: '棋牌室',
                iconPath: venueIcon,
                selectedIconPath: venueSelected
            },
            {
                pagePath: 'pages/user/index',
                text: '我的',
                iconPath: userIcon,
                selectedIconPath: userSelected
            }
        ]
    }
};
//# sourceMappingURL=app.config.js.map