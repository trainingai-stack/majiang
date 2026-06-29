import { View, Text, Input, Textarea, Button, Picker, Image } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useMemo, useState } from 'react'
import { Game, GameStatus, UserPost } from '../../types'
import api from '../../utils/request'
import { formatRelativeTime, getGameTypeText } from '../../utils/format'
import styles from './posts.module.scss'

const scopeOptions = [
  { value: 'public', label: '广场' },
  { value: 'friends', label: '牌友' },
  { value: 'mine', label: '我的' }
]

const visibilityOptions = [
  { value: 'PUBLIC', label: '公开' },
  { value: 'FRIENDS', label: '牌友可见' },
  { value: 'PRIVATE', label: '仅自己' }
]

export default function UserPostsPage() {
  const router = useRouter()
  const [scope, setScope] = useState('public')
  const [posts, setPosts] = useState<UserPost[]>([])
  const [finishedGames, setFinishedGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [publishing, setPublishing] = useState(false)
  const [content, setContent] = useState('')
  const [imageInput, setImageInput] = useState('')
  const [visibilityIndex, setVisibilityIndex] = useState(0)
  const [gameIndex, setGameIndex] = useState(0)
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({})

  const gameOptions = useMemo(() => [
    { id: '', title: '不分享战绩' },
    ...finishedGames.map(game => ({ id: game.id, title: game.title }))
  ], [finishedGames])

  useDidShow(() => {
    fetchPosts(scope)
    fetchFinishedGames()
  })

  const fetchPosts = async (nextScope = scope) => {
    try {
      setLoading(true)
      const res = await api.get<{ posts: UserPost[] }>('/api/posts/feed', {
        scope: nextScope,
        page: 1,
        limit: 30
      })
      setPosts(res.posts || [])
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const fetchFinishedGames = async () => {
    try {
      const res = await api.get<{ games: Game[] }>('/api/users/games', {
        status: GameStatus.FINISHED,
        page: 1,
        limit: 50
      }, { showError: false })
      const games = res.games || []
      setFinishedGames(games)
      if (router.params.gameId) {
        const index = games.findIndex(game => game.id === router.params.gameId)
        if (index >= 0) {
          setGameIndex(index + 1)
        }
      }
    } catch (error) {
      console.error(error)
    }
  }

  const handleScopeChange = (nextScope: string) => {
    setScope(nextScope)
    fetchPosts(nextScope)
  }

  const handlePublish = async () => {
    const images = imageInput
      .split(/[\n,，]/)
      .map(item => item.trim())
      .filter(Boolean)
      .slice(0, 9)

    const selectedGameId = gameOptions[gameIndex]?.id
    if (!content.trim() && images.length === 0 && !selectedGameId) {
      Taro.showToast({ title: '请输入动态内容', icon: 'none' })
      return
    }

    try {
      setPublishing(true)
      await api.post('/api/posts', {
        content: content.trim(),
        images,
        visibility: visibilityOptions[visibilityIndex].value,
        gameId: selectedGameId || undefined
      })
      setContent('')
      setImageInput('')
      setGameIndex(0)
      Taro.showToast({ title: '发布成功', icon: 'success' })
      fetchPosts(scope)
    } catch (error) {
      console.error(error)
    } finally {
      setPublishing(false)
    }
  }

  const handleToggleLike = async (post: UserPost) => {
    try {
      const updated = post.isLiked
        ? await api.delete<UserPost>(`/api/posts/${post.id}/like`)
        : await api.post<UserPost>(`/api/posts/${post.id}/like`)
      setPosts(prev => prev.map(item => item.id === post.id ? updated : item))
    } catch (error) {
      console.error(error)
    }
  }

  const handleComment = async (postId: string) => {
    const value = (commentInputs[postId] || '').trim()
    if (!value) {
      Taro.showToast({ title: '请输入评论', icon: 'none' })
      return
    }

    try {
      await api.post(`/api/posts/${postId}/comments`, { content: value })
      setCommentInputs(prev => ({ ...prev, [postId]: '' }))
      fetchPosts(scope)
    } catch (error) {
      console.error(error)
    }
  }

  return (
    <View className={styles['posts-page']}>
      <View className={styles['scope-tabs']}>
        {scopeOptions.map(option => (
          <View
            key={option.value}
            className={`${styles['scope-tab']} ${scope === option.value ? styles.active : ''}`}
            onClick={() => handleScopeChange(option.value)}
          >
            {option.label}
          </View>
        ))}
      </View>

      <View className={styles['publish-panel']}>
        <View className={styles['publish-row']}>
          <Picker
            mode='selector'
            range={visibilityOptions}
            rangeKey='label'
            value={visibilityIndex}
            onChange={event => setVisibilityIndex(Number(event.detail.value))}
          >
            <View className={styles['select-pill']}>{visibilityOptions[visibilityIndex].label}</View>
          </Picker>
          <Picker
            mode='selector'
            range={gameOptions}
            rangeKey='title'
            value={gameIndex}
            onChange={event => setGameIndex(Number(event.detail.value))}
          >
            <View className={styles['select-pill']}>{gameOptions[gameIndex]?.title || '不分享战绩'}</View>
          </Picker>
        </View>
        <Textarea
          className={styles['publish-input']}
          maxlength={2000}
          placeholder='聊聊今天的牌局、搭子体验或约局想法'
          value={content}
          onInput={event => setContent(event.detail.value)}
        />
        <Input
          className={styles['image-input']}
          placeholder='图片 URL，多个用逗号分隔'
          value={imageInput}
          onInput={event => setImageInput(event.detail.value)}
        />
        <Button className={styles['publish-btn']} loading={publishing} disabled={publishing} onClick={handlePublish}>
          发布动态
        </Button>
      </View>

      {loading ? (
        <View className={styles.loading}>加载中...</View>
      ) : posts.length === 0 ? (
        <View className={styles['empty-state']}>暂无动态</View>
      ) : (
        <View className={styles['post-list']}>
          {posts.map(post => (
            <View key={post.id} className={styles['post-card']}>
              <View className={styles['post-header']}>
                <View className={styles.avatar}>
                  <Text>{post.author?.nickname?.charAt(0) || '?'}</Text>
                </View>
                <View className={styles['post-author']}>
                  <Text className={styles['author-name']}>{post.author?.nickname || '麻友'}</Text>
                  <Text className={styles['post-time']}>{formatRelativeTime(post.createdAt)} · {visibilityText(post.visibility)}</Text>
                </View>
              </View>

              {!!post.content && <Text className={styles['post-content']}>{post.content}</Text>}

              {post.images.length > 0 && (
                <View className={styles['image-grid']}>
                  {post.images.map(url => (
                    <Image key={url} className={styles['post-image']} src={url} mode='aspectFill' />
                  ))}
                </View>
              )}

              {post.scoreSummary && (
                <View className={styles['score-card']}>
                  <Text className={styles['score-title']}>{post.scoreSummary.title}</Text>
                  <Text className={styles['score-meta']}>{getGameTypeText(post.scoreSummary.gameType)} · 战绩分享</Text>
                  <View className={styles['score-players']}>
                    {post.scoreSummary.players.slice(0, 4).map(player => (
                      <View key={player.userId} className={styles['score-player']}>
                        <Text className={styles['score-name']}>{player.nickname || '麻友'}</Text>
                        <Text className={`${styles['score-value']} ${player.isWinner ? styles.winner : ''}`}>
                          {player.score === null || player.score === undefined ? '--' : player.score}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <View className={styles['post-actions']}>
                <View className={`${styles['action-link']} ${post.isLiked ? styles.active : ''}`} onClick={() => handleToggleLike(post)}>
                  {post.isLiked ? '已赞' : '点赞'} {post.likeCount}
                </View>
                <Text className={styles['action-link']}>评论 {post.commentCount}</Text>
              </View>

              {post.comments && post.comments.length > 0 && (
                <View className={styles.comments}>
                  {post.comments.map(comment => (
                    <Text key={comment.id} className={styles.comment}>
                      {comment.user?.nickname || '麻友'}：{comment.content}
                    </Text>
                  ))}
                </View>
              )}

              <View className={styles['comment-box']}>
                <Input
                  className={styles['comment-input']}
                  placeholder='写评论'
                  value={commentInputs[post.id] || ''}
                  onInput={event => setCommentInputs(prev => ({ ...prev, [post.id]: event.detail.value }))}
                />
                <View className={styles['comment-btn']} onClick={() => handleComment(post.id)}>发送</View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

function visibilityText(visibility: string): string {
  const text: Record<string, string> = {
    PUBLIC: '公开',
    FRIENDS: '牌友可见',
    PRIVATE: '仅自己'
  }
  return text[visibility] || '公开'
}
