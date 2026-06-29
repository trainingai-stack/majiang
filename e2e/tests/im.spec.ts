import { expect, test } from '@playwright/test'
import { uniqueName } from './helpers/env'
import { requireIm } from './helpers/health'
import { imRequest, openImSocket } from './helpers/im'

test.describe.serial('独立 IM 服务 REST 与实时通道', () => {
  let userA = ''
  let userB = ''
  let userC = ''

  test.beforeAll(async () => {
    await requireIm()
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`
    userA = `e2e-a-${suffix}`
    userB = `e2e-b-${suffix}`
    userC = `e2e-c-${suffix}`
  })

  test('房间创建、WebSocket 文本、已读、语音呼叫信令可用', async () => {
    const room = await imRequest<any>(userA, 'POST', '/api/im/rooms', {
      title: uniqueName('E2E IM 房间'),
      participantIds: [userB],
      maxParticipants: 4,
      metadata: { source: 'e2e' },
    })
    expect(room.participantIds).toEqual(expect.arrayContaining([userA, userB]))

    const socketA = await openImSocket(userA)
    const socketB = await openImSocket(userB)
    await socketA.waitFor('connection.ready')
    await socketB.waitFor('connection.ready')
    socketA.send('channel.join', { channelId: room.id })
    socketB.send('channel.join', { channelId: room.id })
    await socketA.waitFor('channel.joined')
    await socketB.waitFor('channel.joined')

    const clientMessageId = uniqueName('client-message')
    socketA.send('message.send', {
      channelId: room.id,
      content: 'E2E 房间消息',
      messageType: 'text',
      clientMessageId,
    })
    const created = await socketB.waitFor<any>('message.created')
    expect(created.data.content).toBe('E2E 房间消息')
    expect(created.data.clientMessageId).toBe(clientMessageId)

    socketB.send('message.read', { channelId: room.id, messageId: created.data.id })
    const read = await socketA.waitFor<any>('message.read')
    expect(read.data.messageId).toBe(created.data.id)

    const call = await imRequest<any>(userA, 'POST', `/api/im/channels/${room.id}/calls`)
    expect(call.status).toBe('ringing')
    const ended = await imRequest<any>(userA, 'POST', `/api/im/calls/${call.id}/end`)
    expect(ended.status).toBe('ended')

    socketA.close()
    socketB.close()
  })

  test('私聊必须打招呼，通过后可发消息，拉黑后阻断', async () => {
    const request = await imRequest<any>(userA, 'POST', '/api/im/direct-greetings', {
      peerId: userB,
      message: 'E2E 打招呼',
    })
    expect(request.status).toBe('pending')

    const incoming = await imRequest<any[]>(userB, 'GET', '/api/im/direct-greetings', { direction: 'incoming' })
    expect(incoming.some(item => item.id === request.id)).toBeTruthy()

    const rejectedSend = await imRequestWithFailure(userA, 'POST', `/api/im/channels/${request.channelId}/messages`, {
      content: '未通过前不能发',
    })
    expect(rejectedSend.status).toBeGreaterThanOrEqual(400)

    const accepted = await imRequest<any>(userB, 'POST', `/api/im/direct-greetings/${request.id}/respond`, {
      action: 'accept',
    })
    expect(accepted.status).toBe('accepted')

    const message = await imRequest<any>(userA, 'POST', `/api/im/channels/${request.channelId}/messages`, {
      content: '通过后可私聊',
      messageType: 'text',
    })
    expect(message.content).toBe('通过后可私聊')

    const privacy = await imRequest<any>(userB, 'POST', '/api/im/privacy', {
      allowStrangerMessages: false,
      blockNonFriendMessages: true,
    })
    expect(privacy.blockNonFriendMessages).toBeTruthy()

    const blockedGreeting = await imRequestWithFailure(userC, 'POST', '/api/im/direct-greetings', {
      peerId: userB,
      message: '陌生人申请',
    })
    expect(blockedGreeting.status).toBe(403)

    const blocked = await imRequest<any>(userA, 'POST', '/api/im/blocked-users', {
      targetUserId: userB,
      reason: 'E2E 拉黑',
    })
    expect(blocked.targetUserId).toBe(userB)

    const blockedSend = await imRequestWithFailure(userB, 'POST', `/api/im/channels/${request.channelId}/messages`, {
      content: '被拉黑后不能发',
    })
    expect(blockedSend.status).toBe(403)

    const unblocked = await imRequest<any>(userA, 'DELETE', `/api/im/blocked-users/${userB}`)
    expect(unblocked.targetUserId).toBe(userB)
  })
})

async function imRequestWithFailure(
  userId: string,
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  data?: unknown,
) {
  const { request } = await import('@playwright/test')
  const { env } = await import('./helpers/env')
  const api = await request.newContext({
    baseURL: env.imHttpUrl,
    extraHTTPHeaders: {
      'X-IM-Key': env.imKey,
      'X-IM-User-Id': userId,
      'Content-Type': 'application/json',
    },
  })
  const response = method === 'GET'
    ? await api.get(path, { params: data as Record<string, string> | undefined })
    : method === 'POST'
      ? await api.post(path, { data })
      : await api.delete(path)
  const body = await response.text()
  await api.dispose()
  return { status: response.status(), body }
}
