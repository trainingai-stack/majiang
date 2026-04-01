# 麻友圈 APP

一个专注于麻将爱好者"凑局"的社交应用，帮助用户快速找到附近或感兴趣的麻友，组织线下或线上麻将局。

## 项目结构

```
majiang/
├── backend/          # 后端服务 (Express + Prisma + SQLite)
└── frontend/         # 前端应用 (Taro + React + TypeScript)
```

## 技术栈

### 后端
- Node.js + Express
- Prisma ORM
- SQLite 数据库
- TypeScript
- JWT 认证

### 前端
- Taro 3.x
- React 18
- TypeScript
- Sass

## 快速开始

### 后端启动

```bash
cd backend
npm install
npm run db:generate
npm run db:push
npm run dev
```

后端服务运行在 http://localhost:3000

### 前端启动

```bash
cd frontend
npm install
```

H5 开发模式：
```bash
npm run dev:h5
```

微信小程序开发模式：
```bash
npm run dev:weapp
```

## 功能模块

### C端用户功能
- 用户注册/登录（手机号验证码、密码登录）
- 实名认证
- 个人资料管理
- 组局功能（发起、加入、退出对局）
- 附近对局/商家
- 棋牌室预约
- 订单管理
- 评价系统
- 黑名单管理

### B端商家功能
- 商家入驻申请
- 房间管理
- 订单管理（核销、完成）
- 经营数据统计
- 评价管理

## API 接口

### 认证相关
- POST /api/auth/send-code - 发送验证码
- POST /api/auth/login - 登录
- POST /api/auth/register - 注册
- GET /api/auth/me - 获取当前用户信息

### 用户相关
- GET /api/users/profile - 获取用户资料
- PUT /api/users/profile - 更新用户资料
- POST /api/users/verify-realname - 实名认证
- GET /api/users/stats - 获取用户统计
- GET /api/users/reviews - 获取用户评价
- GET /api/users/games - 获取用户对局
- GET/POST/DELETE /api/users/blacklist - 黑名单管理

### 组局相关
- GET /api/games/nearby - 获取附近对局
- GET /api/games/my - 获取我的对局
- GET /api/games/:id - 获取对局详情
- POST /api/games - 创建对局
- POST /api/games/:id/join - 加入对局
- POST /api/games/:id/leave - 退出对局
- POST /api/games/:id/ready - 准备
- PUT /api/games/:id - 更新对局
- DELETE /api/games/:id - 取消对局
- POST /api/games/:id/start - 开始对局
- POST /api/games/:id/finish - 结束对局
- POST /api/games/:id/review - 评价麻友
- GET/POST /api/games/:id/chat - 聊天消息

### 商家相关
- GET /api/merchants/nearby - 获取附近商家
- GET /api/merchants/my - 获取我的商家信息
- GET /api/merchants/:id - 获取商家详情
- POST /api/merchants/apply - 申请入驻
- PUT /api/merchants/my - 更新商家信息
- GET /api/merchants/my/stats - 获取经营数据
- GET /api/merchants/my/reviews - 获取评价列表

### 房间相关
- GET /api/rooms/merchant/my - 获取商家房间
- GET /api/rooms/merchant/:merchantId - 获取商家公开房间
- GET /api/rooms/:id - 获取房间详情
- POST /api/rooms - 创建房间
- PUT /api/rooms/:id - 更新房间
- DELETE /api/rooms/:id - 删除房间
- POST /api/rooms/:id/timeslots - 创建时间段
- PUT /api/rooms/:id/status - 更新房间状态

### 订单相关
- GET /api/orders/my - 获取我的订单
- GET /api/orders/merchant/my - 获取商家订单
- GET /api/orders/:id - 获取订单详情
- POST /api/orders - 创建订单
- POST /api/orders/:id/cancel - 取消订单
- POST /api/orders/:id/checkin - 核销订单
- POST /api/orders/:id/complete - 完成订单
- POST /api/orders/:id/review - 评价订单

### 支付相关
- POST /api/payments/create - 创建支付
- POST /api/payments/mock-pay - 模拟支付
- GET /api/payments/:id - 获取支付详情
- GET /api/payments/my/list - 获取支付列表

## 开发说明

- 前端代码兼容 H5 和微信小程序
- 后端使用 SQLite 数据库，数据存储在 `backend/prisma/dev.db`
- 支付功能为模拟支付，实际使用需接入微信支付
