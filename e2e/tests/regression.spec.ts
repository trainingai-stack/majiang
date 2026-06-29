import { expect, request, test } from '@playwright/test'
import { authed, expectOk, expectStatus, login, TestUser } from './helpers/api'
import { env, uniqueName } from './helpers/env'
import { requireBackend, requireIm } from './helpers/health'
import { imRequest, openImSocket } from './helpers/im'

test.describe.serial('Professional regression coverage for new features', () => {
  let userA: TestUser
  let userB: TestUser
  let userC: TestUser

  test.beforeAll(async () => {
    await requireBackend()
    await requireIm()
    userA = await login(env.userAPhone)
    userB = await login(env.userBPhone)
    userC = await login(env.userCPhone)
  })

  test('profile tags, real-name verification and public privacy contract', async () => {
    const api = await authed(userA)
    const idCard = `11010119900307${String(Date.now()).slice(-4).padStart(4, '0')}`

    const invalid = await api.post('/api/users/verify-realname', {
      data: { realName: 'E2E User', idCard: 'bad-card' },
    })
    await expectStatus(invalid, 400)

    const verified = await api.post('/api/users/verify-realname', {
      data: { realName: 'E2E User', idCard },
    })
    await expectOk(verified)
    expect((await verified.json()).isVerified).toBeTruthy()

    const profile = await api.put('/api/users/profile', {
      data: {
        nickname: userA.nickname || 'E2E User A',
        playStyleTags: ['steady', 'no-rush'],
        activeTimeTags: ['weekend', 'night'],
        preferredGameTypes: ['SICHUAN', 'GUOBIAO'],
        lifestyleTags: ['no-smoking'],
        skillLevel: 'EXPERT',
      },
    })
    await expectOk(profile)

    const publicProfile = await api.get(`/api/users/${userA.id}`)
    await expectOk(publicProfile)
    const publicBody = await publicProfile.json()
    expect(publicBody.isVerified).toBeTruthy()
    expect(publicBody.preferredGameTypes).toEqual(expect.arrayContaining(['SICHUAN', 'GUOBIAO']))
    expect(publicBody.realName).toBeUndefined()
    expect(publicBody.idCard).toBeUndefined()

    await api.dispose()
  })

  test('private game permissions, lifecycle, settlement, review and legacy chat', async () => {
    const apiA = await authed(userA)
    const apiB = await authed(userB)
    const apiC = await authed(userC)

    const created = await apiA.post('/api/games', {
      data: {
        title: uniqueName('E2E lifecycle'),
        gameType: 'SICHUAN',
        maxPlayers: 2,
        location: 'E2E private room',
        scheduledTime: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
        duration: 3,
        isPrivate: true,
        password: '2468',
        description: 'private lifecycle regression',
      },
    })
    await expectOk(created)
    const game = await created.json()

    const outsiderChannel = await apiB.get(`/api/games/${game.id}/im-channel`)
    await expectStatus(outsiderChannel, 403)

    const wrongPassword = await apiB.post(`/api/games/${game.id}/join`, { data: { password: 'wrong' } })
    await expectStatus(wrongPassword, 400)

    const joined = await apiB.post(`/api/games/${game.id}/join`, { data: { password: '2468' } })
    await expectOk(joined)

    const duplicateJoin = await apiB.post(`/api/games/${game.id}/join`, { data: { password: '2468' } })
    await expectStatus(duplicateJoin, 400)

    const fullJoin = await apiC.post(`/api/games/${game.id}/join`, { data: { password: '2468' } })
    await expectStatus(fullJoin, 400)

    const outsiderChat = await apiC.post(`/api/games/${game.id}/chat`, { data: { content: 'outsider' } })
    await expectStatus(outsiderChat, 400)

    const chat = await apiB.post(`/api/games/${game.id}/chat`, { data: { content: 'legacy chat ok' } })
    await expectOk(chat)
    const chatList = await apiA.get(`/api/games/${game.id}/chat`)
    await expectOk(chatList)
    const chatMessages = await chatList.json()
    expect(chatMessages.some((item: any) => item.content === 'legacy chat ok')).toBeTruthy()

    const nonCreatorStart = await apiB.post(`/api/games/${game.id}/start`)
    await expectStatus(nonCreatorStart, 403)

    const notReadyStart = await apiA.post(`/api/games/${game.id}/start`)
    await expectStatus(notReadyStart, 400)

    const ready = await apiB.post(`/api/games/${game.id}/ready`)
    await expectOk(ready)
    expect((await ready.json()).isReady).toBeTruthy()

    const started = await apiA.post(`/api/games/${game.id}/start`)
    await expectOk(started)
    expect((await started.json()).status).toBe('ONGOING')

    const detail = await apiA.get(`/api/games/${game.id}`)
    await expectOk(detail)
    const participants = (await detail.json()).participants
    const scores = participants.map((participant: any, index: number) => ({
      participantId: participant.id,
      userId: participant.userId,
      score: index === 0 ? 64 : 12,
      baseScore: index === 0 ? 48 : 18,
      bonusScore: index === 0 ? 18 : 0,
      penaltyScore: index === 0 ? -2 : -6,
      detail: {
        hu: index === 0 ? 2 : 0,
        gang: index === 0 ? 1 : 0,
        note: index === 0 ? 'winner settlement' : 'loser settlement',
      },
    }))

    const finished = await apiA.post(`/api/games/${game.id}/finish`, {
      data: {
        scores,
        replayEvents: [{
          userId: userA.id,
          eventType: 'SCORE_CONFIRMED',
          title: 'score confirmed',
          detail: 'E2E score detail confirmed',
          payload: { round: 1, source: 'e2e' },
        }],
      },
    })
    await expectOk(finished)
    expect((await finished.json()).status).toBe('FINISHED')

    const settlement = await apiB.get(`/api/games/${game.id}/settlement`)
    await expectOk(settlement)
    const settlementBody = await settlement.json()
    expect(settlementBody.items).toHaveLength(2)
    expect(settlementBody.items[0].totalScore).toBeGreaterThanOrEqual(settlementBody.items[1].totalScore)
    expect(settlementBody.items.some((item: any) => item.isWinner && item.detail?.note === 'winner settlement')).toBeTruthy()

    const replay = await apiB.get(`/api/games/${game.id}/replay`)
    await expectOk(replay)
    const replayEvents = (await replay.json()).events
    expect(replayEvents.some((item: any) => item.eventType === 'SETTLEMENT_SUBMITTED')).toBeTruthy()
    expect(replayEvents.some((item: any) => item.eventType === 'SCORE_CONFIRMED')).toBeTruthy()

    const review = await apiB.post(`/api/games/${game.id}/review`, {
      data: {
        playerReviews: [{
          userId: userA.id,
          honesty: 5,
          personality: 5,
          skill: 5,
          comment: 'E2E good partner',
        }],
      },
    })
    await expectOk(review)

    const stats = await apiA.get('/api/users/stats')
    await expectOk(stats)
    expect(await stats.json()).toHaveProperty('finishedGames')

    await apiA.dispose()
    await apiB.dispose()
    await apiC.dispose()
  })

  test('invitation decline, cancel and unauthorized operations', async () => {
    const apiA = await authed(userA)
    const apiB = await authed(userB)
    const apiC = await authed(userC)

    const created = await apiA.post('/api/games', {
      data: {
        title: uniqueName('E2E invitations'),
        gameType: 'GUOBIAO',
        maxPlayers: 4,
        location: 'E2E invite room',
        scheduledTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        duration: 2,
        isPrivate: false,
      },
    })
    await expectOk(created)
    const game = await created.json()

    const forbiddenInvite = await apiB.post(`/api/game-invitations/games/${game.id}`, {
      data: { inviteeIds: [userC.id], message: 'not creator' },
    })
    await expectStatus(forbiddenInvite, 403)

    const sent = await apiA.post(`/api/game-invitations/games/${game.id}`, {
      data: { inviteeIds: [userB.id, userC.id], message: 'join?', expiresInMinutes: 10 },
    })
    await expectOk(sent)
    const invitations = (await sent.json()).invitations
    const inviteB = invitations.find((item: any) => item.invitee.id === userB.id)
    const inviteC = invitations.find((item: any) => item.invitee.id === userC.id)
    expect(inviteB).toBeTruthy()
    expect(inviteC).toBeTruthy()

    const unauthorizedRespond = await apiC.post(`/api/game-invitations/${inviteB.id}/respond`, {
      data: { action: 'ACCEPT' },
    })
    await expectStatus(unauthorizedRespond, 403)

    const declined = await apiB.post(`/api/game-invitations/${inviteB.id}/respond`, {
      data: { action: 'DECLINE' },
    })
    await expectOk(declined)
    expect((await declined.json()).status).toBe('DECLINED')

    const cancelled = await apiA.post(`/api/game-invitations/${inviteC.id}/cancel`)
    await expectOk(cancelled)
    expect((await cancelled.json()).status).toBe('CANCELLED')

    const repeatCancel = await apiA.post(`/api/game-invitations/${inviteC.id}/cancel`)
    await expectStatus(repeatCancel, 400)

    await apiA.dispose()
    await apiB.dispose()
    await apiC.dispose()
  })

  test('posts visibility, unlike and comment listing', async () => {
    const apiA = await authed(userA)
    const apiB = await authed(userB)

    const empty = await apiA.post('/api/posts', { data: { content: '', images: [] } })
    await expectStatus(empty, 400)

    const privatePost = await apiA.post('/api/posts', {
      data: { content: uniqueName('private post'), visibility: 'PRIVATE' },
    })
    await expectOk(privatePost)
    const privatePostId = (await privatePost.json()).id

    const publicPost = await apiA.post('/api/posts', {
      data: {
        content: uniqueName('public post'),
        images: ['https://example.com/a.png', 'https://example.com/b.png'],
        visibility: 'PUBLIC',
      },
    })
    await expectOk(publicPost)
    const publicPostBody = await publicPost.json()

    const bPublicFeed = await apiB.get('/api/posts/feed', { params: { scope: 'public', limit: '20' } })
    await expectOk(bPublicFeed)
    const publicIds = (await bPublicFeed.json()).posts.map((item: any) => item.id)
    expect(publicIds).toContain(publicPostBody.id)
    expect(publicIds).not.toContain(privatePostId)

    const liked = await apiB.post(`/api/posts/${publicPostBody.id}/like`)
    await expectOk(liked)
    expect((await liked.json()).isLiked).toBeTruthy()

    const unliked = await apiB.delete(`/api/posts/${publicPostBody.id}/like`)
    await expectOk(unliked)
    expect((await unliked.json()).isLiked).toBeFalsy()

    const comment = await apiB.post(`/api/posts/${publicPostBody.id}/comments`, {
      data: { content: 'E2E listed comment' },
    })
    await expectOk(comment)

    const comments = await apiB.get(`/api/posts/${publicPostBody.id}/comments`)
    await expectOk(comments)
    expect((await comments.json()).comments.some((item: any) => item.content === 'E2E listed comment')).toBeTruthy()

    await apiA.dispose()
    await apiB.dispose()
  })

  test('avatar audit approval updates public avatar trust state', async () => {
    const apiA = await authed(userA)
    const avatarUrl = `https://example.com/e2e-avatar-${Date.now()}.jpg`

    const submitted = await apiA.post('/api/users/avatar-verifications', {
      data: { avatarUrl },
    })
    await expectOk(submitted)
    const audit = await submitted.json()
    expect(audit.status).toBe('PENDING')
    expect(audit.avatarUrl).toBe(avatarUrl)

    const mine = await apiA.get('/api/users/avatar-verifications/my')
    await expectOk(mine)
    expect((await mine.json()).audits.some((item: any) => item.id === audit.id)).toBeTruthy()

    const forbidden = await apiA.post(`/api/users/avatar-verifications/${audit.id}/review`, {
      data: { decision: 'APPROVE', reviewKey: 'bad-key' },
    })
    await expectStatus(forbidden, 403)

    const approved = await apiA.post(`/api/users/avatar-verifications/${audit.id}/review`, {
      data: {
        decision: 'APPROVE',
        reviewKey: 'majiang-local-avatar-review-key',
      },
    })
    await expectOk(approved)
    expect((await approved.json()).status).toBe('APPROVED')

    const publicProfile = await apiA.get(`/api/users/${userA.id}`)
    await expectOk(publicProfile)
    const publicBody = await publicProfile.json()
    expect(publicBody.avatar).toBe(avatarUrl)
    expect(publicBody.isAvatarVerified).toBeTruthy()

    await apiA.dispose()
  })

  test('friend contact remarks, groups and tags are persisted and filterable', async () => {
    const apiA = await authed(userA)
    const groupName = uniqueName('E2E牌搭子')
    const tag = uniqueName('稳牌')

    const saved = await apiA.put(`/api/friend-contacts/${userB.id}`, {
      data: {
        remark: 'B号固定搭子',
        groupName,
        tags: [tag, '晚场'],
        source: 'e2e',
      },
    })
    await expectOk(saved)
    const contact = await saved.json()
    expect(contact.targetId).toBe(userB.id)
    expect(contact.groupName).toBe(groupName)
    expect(contact.tags).toEqual(expect.arrayContaining([tag, '晚场']))

    const filtered = await apiA.get('/api/friend-contacts', {
      params: { groupName, tag },
    })
    await expectOk(filtered)
    const filteredContacts = (await filtered.json()).contacts
    expect(filteredContacts.some((item: any) => item.targetId === userB.id)).toBeTruthy()

    const groups = await apiA.get('/api/friend-contacts/groups')
    await expectOk(groups)
    const groupBody = await groups.json()
    expect(groupBody.groups).toContain(groupName)
    expect(groupBody.tags).toContain(tag)

    const removed = await apiA.delete(`/api/friend-contacts/${userB.id}`)
    await expectOk(removed)

    const afterDelete = await apiA.get('/api/friend-contacts', {
      params: { groupName },
    })
    await expectOk(afterDelete)
    expect((await afterDelete.json()).contacts.some((item: any) => item.targetId === userB.id)).toBeFalsy()

    await apiA.dispose()
  })

  test('clubs support same-city circle, announcements, members and club games', async () => {
    const apiA = await authed(userA)
    const apiB = await authed(userB)
    const clubName = uniqueName('E2E同城俱乐部')

    const created = await apiA.post('/api/clubs', {
      data: {
        name: clubName,
        city: '成都',
        description: 'E2E same-city mahjong circle',
        gameTypes: ['SICHUAN', 'GUOBIAO'],
        defaultRule: {
          gameType: 'SICHUAN',
          maxPlayers: 4,
          duration: 3,
          fee: 0,
        },
        memberLimit: 20,
      },
    })
    await expectOk(created)
    const club = await created.json()
    expect(club.name).toBe(clubName)
    expect(club.isJoined).toBeTruthy()
    expect(club.myRole).toBe('OWNER')

    const joined = await apiB.post(`/api/clubs/${club.id}/join`, {
      data: { nickname: 'B号晚场牌友' },
    })
    await expectOk(joined)
    expect((await joined.json()).userId).toBe(userB.id)

    const announcement = await apiA.post(`/api/clubs/${club.id}/announcements`, {
      data: {
        title: '今晚固定局',
        content: '20:00 开局，提前十分钟进房',
      },
    })
    await expectOk(announcement)

    const members = await apiB.get(`/api/clubs/${club.id}/members`)
    await expectOk(members)
    expect((await members.json()).members.map((item: any) => item.userId)).toEqual(expect.arrayContaining([userA.id, userB.id]))

    const detail = await apiB.get(`/api/clubs/${club.id}`)
    await expectOk(detail)
    const detailBody = await detail.json()
    expect(detailBody.memberCount).toBeGreaterThanOrEqual(2)
    expect(detailBody.announcements.some((item: any) => item.title === '今晚固定局')).toBeTruthy()

    const clubGame = await apiB.post(`/api/clubs/${club.id}/games`, {
      data: {
        title: uniqueName('E2E俱乐部固定局'),
        scheduledTime: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
      },
    })
    await expectOk(clubGame)
    const clubGameBody = await clubGame.json()
    expect(clubGameBody.isPrivate).toBeTruthy()
    expect(clubGameBody.creatorId).toBe(userB.id)

    await apiA.dispose()
    await apiB.dispose()
  })

  test('IM auth, room limits, media tickets, revoke and direct-channel idempotency', async () => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`
    const imA = `reg-a-${suffix}`
    const imB = `reg-b-${suffix}`
    const imC = `reg-c-${suffix}`

    const invalidApi = await request.newContext({
      baseURL: env.imHttpUrl,
      extraHTTPHeaders: {
        'X-IM-Key': 'wrong',
        'X-IM-User-Id': imA,
        'Content-Type': 'application/json',
      },
    })
    const invalidKey = await invalidApi.get('/api/im/channels')
    await expectStatus(invalidKey, 401)
    await invalidApi.dispose()

    const overflow = await imRequestWithFailure(imA, 'POST', '/api/im/rooms', {
      title: 'overflow',
      participantIds: [imB, imC],
      maxParticipants: 2,
    })
    expect(overflow.status).toBe(400)

    const room = await imRequest<any>(imA, 'POST', '/api/im/rooms', {
      title: uniqueName('reg-room'),
      participantIds: [imB],
      maxParticipants: 2,
    })

    const nonParticipant = await imRequestWithFailure(imC, 'GET', `/api/im/channels/${room.id}`)
    expect(nonParticipant.status).toBe(403)

    const imageTicket = await imRequest<any>(imA, 'POST', `/api/im/channels/${room.id}/media-upload`, {
      fileName: 'table photo.png',
      mediaType: 'image',
    })
    expect(imageTicket.fileUrl).toContain('/uploads/im/')
    expect(imageTicket.thumbnailUrl).toBeUndefined()

    const videoTicket = await imRequest<any>(imA, 'POST', `/api/im/channels/${room.id}/media-upload`, {
      fileName: 'round.mp4',
      mediaType: 'video',
    })
    expect(videoTicket.thumbnailUrl).toContain('.thumb.jpg')

    const message = await imRequest<any>(imA, 'POST', `/api/im/channels/${room.id}/messages`, {
      messageType: 'image',
      content: imageTicket.fileUrl,
      attachments: [{ url: imageTicket.fileUrl, name: 'table photo.png' }],
    })
    expect(message.attachments[0].url).toBe(imageTicket.fileUrl)

    const badRevoke = await imRequestWithFailure(imB, 'DELETE', `/api/im/channels/${room.id}/messages/${message.id}`)
    expect(badRevoke.status).toBe(403)

    const revoked = await imRequest<any>(imA, 'DELETE', `/api/im/channels/${room.id}/messages/${message.id}`)
    expect(revoked.status).toBe('revoked')
    expect(revoked.revokedBy).toBe(imA)

    const socketA = await openImSocket(imA)
    await socketA.waitFor('connection.ready')
    socketA.send('connection.ping', { nonce: 'regression' })
    const pong = await socketA.waitFor<any>('connection.pong')
    expect(pong.data.nonce).toBe('regression')
    socketA.close()

    const directOne = await imRequest<any>(imA, 'POST', '/api/im/direct-channels', {
      peerId: imB,
      metadata: { greeting: 'hello' },
    })
    const directTwo = await imRequest<any>(imA, 'POST', '/api/im/direct-channels', {
      peerId: imB,
    })
    expect(directTwo.id).toBe(directOne.id)
  })
})

async function imRequestWithFailure(
  userId: string,
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  data?: unknown,
) {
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
