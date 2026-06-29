import { expect, Page, test } from '@playwright/test'
import { authed, login, TestUser } from './helpers/api'
import { env, uniqueName } from './helpers/env'
import { requireServices } from './helpers/health'
import { imRequest } from './helpers/im'

async function setLoggedIn(page: Page, user: TestUser) {
  await page.addInitScript((input: { token: string; userInfo: TestUser }) => {
    window.localStorage.setItem('token', JSON.stringify({ data: input.token }))
    window.localStorage.setItem('userInfo', JSON.stringify({ data: input.userInfo }))
  }, { token: user.token, userInfo: user })
}

function h5Route(path: string): string {
  return `/#${path}`
}

test.describe('H5 entry smoke', () => {
  test.beforeAll(async () => {
    await requireServices()
  })

  test('main authenticated pages are reachable and non-empty', async ({ page }) => {
    const user = await login(env.userAPhone)
    await setLoggedIn(page, user)

    const consoleErrors: string[] = []
    page.on('pageerror', error => consoleErrors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text())
      }
    })

    for (const path of [
      '/pages/index/index',
      '/pages/games/index',
      '/pages/games/create',
      '/pages/user/index',
      '/pages/user/friends',
      '/pages/user/posts',
      '/pages/user/credit',
      '/pages/user/blacklist',
    ]) {
      await page.goto(h5Route(path))
      await page.waitForLoadState('networkidle').catch(() => undefined)
      await expect(page.locator('body')).not.toHaveText('')
      await expect(page.locator('body')).not.toContainText('process is not defined')
    }

    expect(consoleErrors.filter(item =>
      !item.includes('favicon')
      && !item.includes('Chrome')
      && !item.includes('LanguageDetector')
      && !item.includes('Failed to fetch')
    )).toEqual([])
  })

  test('password login page can submit credentials', async ({ page }) => {
    await page.goto(h5Route('/pages/auth/login'))
    await expect(page.locator('body')).not.toHaveText('')
    await page.locator('[class*="switch-type"]').filter({ visible: true }).last().dispatchEvent('click')
    await page.locator('input').first().fill(env.userAPhone)
    await page.locator('input').nth(1).fill(env.password)
    await page.locator('[class*="login-btn"]').filter({ visible: true }).last().dispatchEvent('click')

    await expect.poll(async () => page.evaluate(() => {
      const raw = window.localStorage.getItem('token')
      return raw ? JSON.parse(raw).data : ''
    })).toBeTruthy()
  })

  test('create game page can submit a real game after fee confirmation', async ({ page }) => {
    const user = await login(env.userAPhone)
    await setLoggedIn(page, user)

    const title = uniqueName('ui-create-game')
    await page.goto(h5Route('/pages/games/create'))
    await expect(page.locator('[class*="create-page"]')).toBeVisible()
    await expect(page.locator('[class*="fee-preview"]')).toBeVisible()

    const visibleInputs = page.locator('input:visible')
    await visibleInputs.nth(0).fill(title)
    await visibleInputs.nth(2).fill('E2E H5 create room')

    await page.locator('[class*="submit-btn"]').filter({ visible: true }).last().dispatchEvent('click')
    const confirmButton = page.locator('.taro-model__confirm:visible').last()
    await expect(confirmButton).toBeVisible()
    const [response] = await Promise.all([
      page.waitForResponse(item =>
        item.url().includes('/api/games')
        && item.request().method() === 'POST'
        && !item.url().includes('/fee-preview')
      ),
      confirmButton.dispatchEvent('click'),
    ])
    expect(response.ok(), await response.text()).toBeTruthy()
    const body = await response.json()
    expect(body.title).toBe(title)
  })

  test('posts page can publish, like and comment from H5', async ({ page }) => {
    const user = await login(env.userAPhone)
    await setLoggedIn(page, user)

    const content = uniqueName('ui-post-content')
    const comment = uniqueName('ui-post-comment')
    await page.goto(h5Route('/pages/user/posts'))
    await expect(page.locator('[class*="posts-page"]')).toBeVisible()

    await page.locator('textarea:visible').first().fill(content)
    await page.locator('input:visible').first().fill('https://example.com/ui-post.png')
    await page.locator('[class*="publish-btn"]').filter({ visible: true }).last().dispatchEvent('click')

    const postCard = page.locator('[class*="post-card"]').filter({ hasText: content }).first()
    await expect(postCard).toBeVisible()
    await postCard.locator('[class*="action-link"]').first().dispatchEvent('click')
    await expect(postCard.locator('[class*="action-link"]').first()).toContainText(/1|Liked|like|赞|已/)

    await postCard.locator('input:visible').last().fill(comment)
    await postCard.locator('[class*="comment-btn"]').last().dispatchEvent('click')
    await expect(page.locator('body')).toContainText(comment)
  })

  test('game chat page can send realtime text from H5', async ({ page }) => {
    const user = await login(env.userAPhone)
    await setLoggedIn(page, user)
    const api = await authed(user)

    const game = await api.post('/api/games', {
      data: {
        title: uniqueName('E2E UI game chat'),
        gameType: 'SICHUAN',
        maxPlayers: 4,
        location: 'E2E UI room',
        scheduledTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        duration: 3,
        isPrivate: false,
        description: 'UI chat e2e',
      },
    })
    expect(game.ok(), await game.text()).toBeTruthy()
    const gameBody = await game.json()

    const room = await imRequest<any>(user.id, 'POST', '/api/im/rooms', {
      title: gameBody.title,
      participantIds: [user.id],
      maxParticipants: 4,
      metadata: { gameId: gameBody.id, source: 'ui-e2e' },
    })

    const bind = await api.post(`/api/games/${gameBody.id}/im-channel`, {
      data: { imChannelId: room.id, replace: true },
    })
    expect(bind.ok(), await bind.text()).toBeTruthy()
    await api.dispose()

    const message = uniqueName('ui-game-chat-message')
    await page.goto(h5Route(`/pages/games/chat?id=${gameBody.id}`))
    await expect(page.locator('body')).not.toContainText('process is not defined')
    await page.locator('input').last().fill(message)
    await page.locator('[class*="send-btn"]').filter({ visible: true }).last().dispatchEvent('click')
    await expect(page.locator('body')).toContainText(message)

    const videoUrl = `https://example.com/${uniqueName('game-chat-video')}.mp4`
    await page.locator('[class*="media-btn"]').filter({ visible: true }).last().dispatchEvent('click')
    await page.locator('[class*="media-tab"]').filter({ hasText: '视频' }).last().dispatchEvent('click')
    await page.locator('input[class*="media-input"], [class*="media-input"] input').last().fill(videoUrl)
    await page.locator('[class*="media-send"]').filter({ visible: true }).last().dispatchEvent('click')
    await expect(page.locator('body')).toContainText(videoUrl)
  })

  test('direct chat page can send text after greeting is accepted', async ({ page }) => {
    const userA = await login(env.userAPhone)
    const peerId = uniqueName('ui-peer')
    const peerName = 'UI Peer'
    await setLoggedIn(page, userA)

    const greeting = await imRequest<any>(userA.id, 'POST', '/api/im/direct-greetings', {
      peerId,
      message: 'UI e2e greeting',
    })
    const accepted = await imRequest<any>(peerId, 'POST', `/api/im/direct-greetings/${greeting.id}/respond`, {
      action: 'accept',
    })
    expect(accepted.status).toBe('accepted')

    const message = uniqueName('ui-direct-chat-message')
    await page.goto(h5Route(`/pages/user/direct-chat?channelId=${greeting.channelId}&peerId=${peerId}&name=${encodeURIComponent(peerName)}`))
    await expect(page.locator('body')).not.toContainText('process is not defined')
    await expect(page.locator('[class*="more-btn"]').filter({ visible: true })).toHaveCount(2)
    await page.locator('input').last().fill(message)
    await page.locator('[class*="send-btn"]').filter({ visible: true }).last().dispatchEvent('click')
    await expect(page.locator('body')).toContainText(message)

    const videoUrl = `https://example.com/${uniqueName('direct-chat-video')}.mp4`
    await page.locator('[class*="media-btn"]').filter({ visible: true }).last().dispatchEvent('click')
    await page.locator('[class*="media-tab"]').filter({ hasText: '视频' }).last().dispatchEvent('click')
    await page.locator('input[class*="media-input"], [class*="media-input"] input').last().fill(videoUrl)
    await page.locator('[class*="media-send"]').filter({ visible: true }).last().dispatchEvent('click')
    await expect(page.locator('body')).toContainText(videoUrl)
  })
})
