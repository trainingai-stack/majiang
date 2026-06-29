# E2E 测试

这套测试使用 Playwright，覆盖 H5 入口、业务后端 API、独立 IM REST/WS。测试不会启动应用，运行前请手动启动前端、后端和 IM 服务。

## 安装

```bash
cd e2e
npm install
npm run install:browsers
```

## 配置

复制 `.env.example` 为 `.env`，按本机端口调整：

```bash
cp .env.example .env
```

默认假设 H5 入口是 `http://localhost:10086`，业务后端是 `http://localhost:3001`，IM 是 `http://localhost:3002`。如果你想通过 H5 代理跑全链路，也可以把 `E2E_API_URL` 改成 `http://localhost:10086`，`E2E_IM_HTTP_URL` 改成 `http://localhost:10086/im-api`，`E2E_IM_WS_URL` 改成 `ws://localhost:10086/im-realtime`。

业务 API 用例默认使用种子账号 `13800138001`、`13800138002`、`13800138003`，密码 `123456`。如果本地库没有这些账号，先在后端目录执行种子脚本。

## 运行

```bash
cd e2e
npm test
```

只测 API/IM：

```bash
npm run test:api
```

只测 UI 入口：

```bash
npm run test:ui
```
