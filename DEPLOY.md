# 麻友圈 Docker 部署指南

## 服务器要求

- Docker 和 Docker Compose 已安装
- 至少 1GB 内存
- 开放端口: 8787 (前端), 8721 (后端API)

## 快速部署

### 1. 上传项目到服务器

```bash
# 在本地打包项目
tar -czvf majiang.tar.gz majiang/

# 上传到服务器
scp majiang.tar.gz user@your-server:/home/user/

# 在服务器上解压
ssh user@your-server
cd /home/user
tar -xzvf majiang.tar.gz
cd majiang
```

### 2. 配置环境变量

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑环境变量（重要！修改密钥）
nano .env
```

修改以下配置：
```
JWT_SECRET=你的JWT密钥（随机字符串）
```

### 3. 启动服务

```bash
# 构建并启动所有服务
docker-compose up -d --build

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 4. 初始化数据

```bash
# 进入后端容器执行数据初始化
docker-compose exec backend sh
npx tsx seed.ts
exit
```

## 常用命令

```bash
# 停止所有服务
docker-compose down

# 重启服务
docker-compose restart

# 重新构建并启动
docker-compose up -d --build

# 查看后端日志
docker-compose logs -f backend

# 查看前端日志
docker-compose logs -f frontend
```

## 访问应用

- 前端H5页面: http://服务器IP:8787
- 后端API: http://服务器IP:8721/api

## 测试账号

- C端用户: 13800138001 - 13800138015，密码: 123456
- 商家账号: 13900139001 - 13900139006，密码: 123456

## 数据备份

```bash
# 备份SQLite数据库
docker-compose exec backend cp /app/data/prod.db /app/data/backup_$(date +%Y%m%d).db

# 或者从容器复制到宿主机
docker cp majiang-backend:/app/data/prod.db ./backup_$(date +%Y%m%d).db

# 恢复数据
docker cp ./backup_20240101.db majiang-backend:/app/data/prod.db
docker-compose restart backend
```

## 更新部署

```bash
# 拉取最新代码后
docker-compose down
docker-compose up -d --build
```

## 注意事项

1. 生产环境请务必修改 `.env` 中的 JWT_SECRET
2. 建议配置 HTTPS（可使用 Nginx 反向代理 + Let's Encrypt）
3. 定期备份 SQLite 数据库文件
4. 服务器防火墙开放 8787 和 8721 端口
