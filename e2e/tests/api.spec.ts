import { expect, test } from '@playwright/test'
import { authed, expectOk, login, TestUser } from './helpers/api'
import { env, uniqueName } from './helpers/env'
import { requireBackend } from './helpers/health'

test.describe.serial('业务后端新增功能链路', () => {
  let userA: TestUser
  let userB: TestUser
  let userC: TestUser
  let gameId = ''
  let invitationId = ''

  test.beforeAll(async () => {
    await requireBackend()
    userA = await login(env.userAPhone)
    userB = await login(env.userBPhone)
    userC = await login(env.userCPhone)
  })

  test('账号登录、资料标签、推荐麻友和信用记录可用', async () => {
    const api = await authed(userA)

    const me = await api.get('/api/auth/me')
    await expectOk(me)
    expect((await me.json()).id).toBe(userA.id)

    const profile = await api.put('/api/users/profile', {
      data: {
        nickname: userA.nickname || 'E2E 麻友 A',
        bio: 'E2E 自动化资料',
        playStyleTags: ['稳健', '不催牌'],
        activeTimeTags: ['周末', '晚上'],
        preferredGameTypes: ['SICHUAN'],
        lifestyleTags: ['不吸烟'],
      },
    })
    await expectOk(profile)
    const profileBody = await profile.json()
    expect(profileBody.playStyleTags).toContain('稳健')

    const recommendations = await api.get('/api/users/recommendations', {
      params: {
        minCreditScore: '80',
        skillLevel: 'EXPERT',
        preferredGameTypes: 'SICHUAN',
        limit: '10',
      },
    })
    await expectOk(recommendations)
    expect(Array.isArray((await recommendations.json()).users)).toBeTruthy()

    const credit = await api.get('/api/reports/credit-records')
    await expectOk(credit)
    expect(await credit.json()).toHaveProperty('creditScore')

    await api.dispose()
  })

  test('快速组局模板可创建、更新、删除', async () => {
    const api = await authed(userA)

    const list = await api.get('/api/game-templates')
    await expectOk(list)
    expect((await list.json()).templates.length).toBeGreaterThanOrEqual(4)

    const created = await api.post('/api/game-templates', {
      data: {
        name: uniqueName('E2E 模板'),
        title: 'E2E 模板局',
        gameType: 'SICHUAN',
        maxPlayers: 4,
        duration: 3,
        deposit: 10,
        fee: 5,
        isPrivate: false,
        description: '自动化模板',
      },
    })
    await expectOk(created)
    const template = await created.json()

    const updated = await api.put(`/api/game-templates/${template.id}`, {
      data: {
        ...template,
        name: `${template.name}-updated`,
        gameType: 'GUOBIAO',
        maxPlayers: 4,
      },
    })
    await expectOk(updated)
    expect((await updated.json()).gameType).toBe('GUOBIAO')

    const removed = await api.delete(`/api/game-templates/${template.id}`)
    await expectOk(removed)

    await api.dispose()
  })

  test('费用前置、创建组局、防作弊摘要、邀请和接受链路可用', async () => {
    const apiA = await authed(userA)
    const apiB = await authed(userB)

    const scheduledTime = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
    const payload = {
      title: uniqueName('E2E 组局'),
      gameType: 'SICHUAN',
      maxPlayers: 4,
      location: 'E2E 测试棋牌室',
      scheduledTime,
      duration: 3,
      deposit: 20,
      fee: 10,
      isPrivate: false,
      description: '自动化创建',
    }

    const fee = await apiA.post('/api/games/fee-preview', { data: payload })
    await expectOk(fee)
    expect(await fee.json()).toHaveProperty('payableAmount')

    const created = await apiA.post('/api/games', { data: payload })
    await expectOk(created)
    const game = await created.json()
    gameId = game.id
    expect(game.participants).toHaveLength(1)

    const detail = await apiA.get(`/api/games/${gameId}`)
    await expectOk(detail)
    const detailBody = await detail.json()
    expect(detailBody.security?.enabled).toBeTruthy()

    const candidates = await apiA.get(`/api/game-invitations/games/${gameId}/candidates`, {
      params: { minCreditScore: '80', limit: '20' },
    })
    await expectOk(candidates)
    expect((await candidates.json()).users.some((item: any) => item.id === userB.id)).toBeTruthy()

    const invited = await apiA.post(`/api/game-invitations/games/${gameId}`, {
      data: {
        inviteeIds: [userB.id],
        message: 'E2E 邀请',
        expiresInMinutes: 30,
      },
    })
    await expectOk(invited)
    invitationId = (await invited.json()).invitations[0].id

    const received = await apiB.get('/api/game-invitations/my')
    await expectOk(received)
    expect((await received.json()).invitations.some((item: any) => item.id === invitationId)).toBeTruthy()

    const accepted = await apiB.post(`/api/game-invitations/${invitationId}/respond`, {
      data: { action: 'ACCEPT' },
    })
    await expectOk(accepted)
    expect((await accepted.json()).status).toBe('ACCEPTED')

    const afterAccept = await apiA.get(`/api/games/${gameId}`)
    await expectOk(afterAccept)
    expect((await afterAccept.json()).participants.some((item: any) => item.userId === userB.id)).toBeTruthy()

    await apiA.dispose()
    await apiB.dispose()
  })

  test('业务 IM 房间绑定接口可用', async () => {
    const apiA = await authed(userA)
    const apiB = await authed(userB)

    const initial = await apiA.get(`/api/games/${gameId}/im-channel`)
    await expectOk(initial)

    const imChannelId = `e2e-im-channel-${Date.now()}`
    const bind = await apiA.post(`/api/games/${gameId}/im-channel`, {
      data: { imChannelId, replace: true },
    })
    await expectOk(bind)
    expect((await bind.json()).imChannelId).toBe(imChannelId)

    const fromParticipant = await apiB.get(`/api/games/${gameId}/im-channel`)
    await expectOk(fromParticipant)
    expect((await fromParticipant.json()).imChannelId).toBe(imChannelId)

    await apiA.dispose()
    await apiB.dispose()
  })

  test('动态、点赞、评论、黑名单和举报链路可用', async () => {
    const apiA = await authed(userA)
    const apiB = await authed(userB)

    const post = await apiA.post('/api/posts', {
      data: {
        content: uniqueName('E2E 动态'),
        images: ['https://example.com/e2e.png'],
        visibility: 'PUBLIC',
        gameId,
      },
    })
    await expectOk(post)
    const postBody = await post.json()

    const feed = await apiB.get('/api/posts/feed', { params: { scope: 'public', limit: '10' } })
    await expectOk(feed)
    expect((await feed.json()).posts.some((item: any) => item.id === postBody.id)).toBeTruthy()

    const like = await apiB.post(`/api/posts/${postBody.id}/like`)
    await expectOk(like)
    expect((await like.json()).isLiked).toBeTruthy()

    const comment = await apiB.post(`/api/posts/${postBody.id}/comments`, {
      data: { content: 'E2E 评论' },
    })
    await expectOk(comment)

    const blacklist = await apiA.post('/api/users/blacklist', {
      data: { targetId: userC.id, reason: 'E2E 黑名单' },
    })
    await expectOk(blacklist)

    const blacklistList = await apiA.get('/api/users/blacklist')
    await expectOk(blacklistList)
    expect((await blacklistList.json()).some((item: any) => item.targetId === userC.id)).toBeTruthy()

    const unblacklist = await apiA.delete(`/api/users/blacklist/${userC.id}`)
    await expectOk(unblacklist)

    const report = await apiA.post('/api/reports', {
      data: {
        targetId: userC.id,
        gameId,
        reason: 'OTHER',
        description: 'E2E 举报验证',
      },
    })
    await expectOk(report)
    expect((await report.json()).target.id).toBe(userC.id)

    await apiA.dispose()
    await apiB.dispose()
  })
})
