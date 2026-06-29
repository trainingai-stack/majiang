# 麻友圈 IM 服务

独立 NestJS 服务，负责房间 IM、私聊通道、实时文本消息和语音通话信令。前端通过 REST API 创建房间或私聊通道，再通过 WebSocket 建立实时连接。

## 服务边界

- 原业务后端继续负责用户、组局、商家、订单等业务。
- IM 服务只认 IM key 和 userId，不解析业务 JWT，不直接读写原业务数据库。
- 房间、私聊、消息、通话都以 userId 作为 IM 身份 key；调用方负责保证 userId 的业务真实性。
- 文本消息和通话状态当前使用内存存储，后续可替换为 Redis、Postgres 或 Prisma。
- 语音通讯采用 WebRTC 信令模式，音频流由客户端点对点传输；IM 服务不转发音频媒体流。

## 环境变量

```bash
PORT=3002
IM_KEY=majiang-local-im-key
CORS_ORIGIN=*
```

`IM_KEY` 是接入方调用 IM 服务的 key。IM 服务本身不关心业务登录 token，只使用请求里传入的 userId 作为 IM 身份。

## REST API

所有接口都需要：

```http
X-IM-Key: <im-key>
X-IM-User-Id: <user-id>
```

### 创建房间 IM 通道

```http
POST /api/im/rooms
Content-Type: application/json

{
  "title": "今晚八点捉鸡局",
  "participantIds": ["user-2", "user-3"],
  "maxParticipants": 4,
  "metadata": {
    "gameId": "game-1",
    "rule": "贵阳捉鸡"
  }
}
```

### 创建或获取私聊通道

```http
POST /api/im/direct-channels
Content-Type: application/json

{
  "peerId": "user-2"
}
```

### 查询通道和消息

```http
GET /api/im/channels
GET /api/im/channels/:channelId
GET /api/im/channels/:channelId/messages?limit=50
```

### 加入或离开房间

```http
POST /api/im/rooms/:channelId/join
POST /api/im/rooms/:channelId/leave
```

### REST 发送文本消息

```http
POST /api/im/channels/:channelId/messages
Content-Type: application/json

{
  "content": "三缺一，来不来？",
  "clientMessageId": "local-uuid"
}
```

### 创建和结束语音通话

```http
POST /api/im/channels/:channelId/calls
POST /api/im/calls/:callId/end
```

## WebSocket

连接地址：

```text
ws://localhost:3002/realtime?key=<im-key>&userId=<user-id>
```

消息格式：

```json
{
  "event": "channel.join",
  "data": {
    "channelId": "channel-id"
  }
}
```

### 常用事件

- `channel.join`：订阅通道实时消息
- `channel.leave`：取消订阅通道
- `message.send`：发送文本消息
- `message.read`：发送已读回执
- `typing`：输入中状态
- `voice.call.start`：发起语音通话
- `voice.call.end`：结束语音通话
- `voice.signal`：WebRTC offer、answer、ice-candidate 等信令

### 文本消息示例

```json
{
  "event": "message.send",
  "data": {
    "channelId": "channel-id",
    "content": "马上到",
    "clientMessageId": "local-uuid"
  }
}
```

服务端会广播：

```json
{
  "event": "message.created",
  "data": {
    "id": "message-id",
    "channelId": "channel-id",
    "senderId": "user-1",
    "content": "马上到",
    "messageType": "text",
    "createdAt": "2026-06-09T08:00:00.000Z"
  }
}
```

### 语音信令示例

```json
{
  "event": "voice.signal",
  "data": {
    "channelId": "channel-id",
    "callId": "call-id",
    "targetUserId": "user-2",
    "signalType": "offer",
    "payload": {
      "sdp": "..."
    }
  }
}
```

服务端会转发给目标用户：

```json
{
  "event": "voice.signal",
  "data": {
    "channelId": "channel-id",
    "callId": "call-id",
    "fromUserId": "user-1",
    "targetUserId": "user-2",
    "signalType": "offer",
    "payload": {
      "sdp": "..."
    }
  }
}
```
