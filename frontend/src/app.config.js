// tabBar图标
const homeIcon = './assets/images/home.svg'
const homeSelected = './assets/images/home-active.svg'

const gameIcon = './assets/images/game.svg'
const gameSelected = './assets/images/game-active.svg'

const venueIcon = './assets/images/venue.svg'
const venueSelected = './assets/images/venue-active.svg'

const userIcon = './assets/images/user.svg'
const userSelected = './assets/images/user-active.svg'

export default {
  pages: [
    'pages/index/index',
    'pages/games/index',
    'pages/games/detail',
    'pages/games/create',
    'pages/games/finish',
    'pages/games/review',
    'pages/merchants/index',
    'pages/merchants/detail',
    'pages/merchants/reviews',
    'pages/orders/index',
    'pages/orders/detail',
    'pages/user/index',
    'pages/user/profile',
    'pages/user/games',
    'pages/user/reviews',
    'pages/user/blacklist',
    'pages/user/settings',
    'pages/user/verify',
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
    navigationBarBackgroundColor: '#1890ff',
    navigationBarTitleText: '麻友圈',
    navigationBarTextStyle: 'white'
  },
  tabBar: {
    color: '#999',
    selectedColor: '#1890ff',
    backgroundColor: '#fff',
    borderStyle: 'white',
    boxShadow: '0 -2rpx 20rpx rgba(0, 0, 0, 0.05)',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '首页',
        iconPath: homeIcon,
        selectedIconPath: homeSelected
      },
      {
        pagePath: 'pages/games/index',
        text: '组局',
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
}
