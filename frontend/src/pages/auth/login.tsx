import { View, Text, Input, Button, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import api from '../../utils/request'
import { setToken, setUserInfo } from '../../utils/storage'
import styles from './login.module.scss'

export default function LoginPage() {
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [loginType, setLoginType] = useState<'code' | 'password'>('code')
  const [countdown, setCountdown] = useState(0)
  const [loading, setLoading] = useState(false)
  const [wechatLoading, setWechatLoading] = useState(false)
  const [wechatNickname, setWechatNickname] = useState('')
  const [wechatAvatar, setWechatAvatar] = useState('')
  const [wechatProfileOpen, setWechatProfileOpen] = useState(false)

  const sendCode = async () => {
    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      Taro.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    
    if (countdown > 0) return
    
    try {
      await api.post('/api/auth/send-code', { phone })
      Taro.showToast({ title: '验证码已发送', icon: 'success' })
      
      setCountdown(60)
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (error) {
      console.error(error)
    }
  }

  const handleLogin = async () => {
    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      Taro.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    
    if (loginType === 'code' && !code) {
      Taro.showToast({ title: '请输入验证码', icon: 'none' })
      return
    }
    
    if (loginType === 'password' && !password) {
      Taro.showToast({ title: '请输入密码', icon: 'none' })
      return
    }
    
    setLoading(true)
    try {
      const data = loginType === 'code' 
        ? { phone, code }
        : { phone, password }
      
      const res = await api.post<{ token: string; user: any }>('/api/auth/login', data)
      
      setToken(res.token)
      setUserInfo(res.user)
      
      Taro.showToast({ title: '登录成功', icon: 'success' })
      setTimeout(() => {
        Taro.switchTab({ url: '/pages/user/index' })
      }, 1500)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleWechatPhoneNumber = async (event: any) => {
    const detail = event?.detail || {}
    if (!String(detail.errMsg || '').includes('ok')) {
      Taro.showToast({ title: '需要授权手机号后才能登录', icon: 'none' })
      return
    }

    if (!wechatNickname.trim()) {
      Taro.showToast({ title: '请先填写微信昵称', icon: 'none' })
      return
    }

    if (!wechatAvatar) {
      Taro.showToast({ title: '请先选择微信头像', icon: 'none' })
      return
    }

    const phoneCode = String(detail.code || '').trim()
    if (!phoneCode && !(detail.encryptedData && detail.iv)) {
      Taro.showToast({ title: '未获取到手机号授权信息', icon: 'none' })
      return
    }

    setWechatLoading(true)
    try {
      const loginResult = await Taro.login()
      if (!loginResult.code) {
        throw new Error('微信登录凭证获取失败')
      }

      const res = await api.post<{ token: string; user: any }>('/api/auth/wechat-login', {
        code: loginResult.code,
        phoneCode,
        encryptedData: detail.encryptedData,
        iv: detail.iv,
        nickname: wechatNickname.trim()
      })

      setToken(res.token)
      let userInfo = res.user
      if (wechatAvatar) {
        try {
          const avatarUrl = await uploadWechatAvatar(wechatAvatar, res.token)
          const updatedUser = await api.put<any>('/api/users/profile', {
            nickname: wechatNickname.trim(),
            avatar: avatarUrl
          })
          userInfo = {
            ...userInfo,
            ...updatedUser,
            nickname: updatedUser.nickname || wechatNickname.trim(),
            avatar: avatarUrl
          }
        } catch (avatarError) {
          console.error(avatarError)
          userInfo = {
            ...userInfo,
            nickname: wechatNickname.trim()
          }
        }
      }
      setUserInfo(userInfo)

      Taro.showToast({ title: '登录成功', icon: 'success' })
      setTimeout(() => {
        Taro.switchTab({ url: '/pages/user/index' })
      }, 800)
    } catch (error: any) {
      console.error(error)
      Taro.showToast({ title: error.message || '微信登录失败', icon: 'none' })
    } finally {
      setWechatLoading(false)
    }
  }

  const handleWechatAvatar = (event: any) => {
    const avatarUrl = event?.detail?.avatarUrl
    if (avatarUrl) {
      setWechatAvatar(avatarUrl)
    }
  }

  const openWechatProfile = () => {
    if (!wechatLoading) {
      setWechatProfileOpen(true)
    }
  }

  return (
    <View className={styles['login-page']}>
      <View className={styles.header}>
        <Text className={styles.title}>麻友圈</Text>
        <Text className={styles.subtitle}>找麻友，上麻友圈</Text>
      </View>

      <View className={styles.form}>
        <View className={styles['input-group']}>
          <Text className={styles['input-icon']}>📱</Text>
          <Input
            className={styles.input}
            type='number'
            placeholder='请输入手机号'
            maxlength={11}
            value={phone}
            onInput={(e) => setPhone(e.detail.value)}
          />
        </View>

        {loginType === 'code' ? (
          <View className={styles['input-group']}>
            <Text className={styles['input-icon']}>🔐</Text>
            <Input
              className={styles.input}
              type='number'
              placeholder='请输入验证码'
              maxlength={6}
              value={code}
              onInput={(e) => setCode(e.detail.value)}
            />
            <View 
              className={`${styles['code-btn']} ${countdown > 0 ? styles.disabled : ''}`}
              onClick={sendCode}
            >
              {countdown > 0 ? `${countdown}s` : '获取验证码'}
            </View>
          </View>
        ) : (
          <View className={styles['input-group']}>
            <Text className={styles['input-icon']}>🔑</Text>
            <Input
              className={styles.input}
              type='text'
              password
              placeholder='请输入密码'
              value={password}
              onInput={(e) => setPassword(e.detail.value)}
            />
          </View>
        )}

        <View className={styles['switch-type']} onClick={() => setLoginType(loginType === 'code' ? 'password' : 'code')}>
          <Text>{loginType === 'code' ? '密码登录' : '验证码登录'}</Text>
        </View>

        <Button 
          className={styles['login-btn']} 
          onClick={handleLogin}
          loading={loading}
          disabled={loading}
        >
          登录
        </Button>

        <View className={styles['register-link']} onClick={() => Taro.navigateTo({ url: '/pages/auth/register' })}>
          <Text>没有账号？立即注册</Text>
        </View>
      </View>

      <View className={styles['third-party']}>
        <View className={styles.divider}>
          <View className={styles.line} />
          <Text className={styles.text}>其他登录方式</Text>
          <View className={styles.line} />
        </View>
        
        <View className={styles['third-icons']}>
          <Button
            className={`${styles['third-icon']} ${styles.wechat}`}
            onClick={openWechatProfile}
            loading={wechatLoading}
            disabled={wechatLoading}
          >
            <Text>微信登录</Text>
          </Button>
        </View>
      </View>

      {wechatProfileOpen ? (
        <View className={styles['wechat-sheet-mask']} onClick={() => setWechatProfileOpen(false)}>
          <View className={styles['wechat-sheet']} onClick={(event) => event.stopPropagation()}>
            <Text className={styles['wechat-sheet-title']}>微信登录</Text>
            <View className={styles['wechat-profile-list']}>
              <Button
                className={styles['wechat-profile-row']}
                openType='chooseAvatar'
                onChooseAvatar={handleWechatAvatar}
                disabled={wechatLoading}
              >
                <Text className={styles['profile-row-label']}>头像</Text>
                <View className={styles['profile-row-main']}>
                  <Text className={styles['profile-row-title']}>
                    {wechatAvatar ? '已获取微信头像' : '点击自动获取头像'}
                  </Text>
                  <Text className={styles['profile-row-tip']}>
                    {wechatAvatar ? '可修改' : '用于展示给麻友'}
                  </Text>
                </View>
                {wechatAvatar ? (
                  <Image className={styles['wechat-avatar-image']} src={wechatAvatar} mode='aspectFill' />
                ) : (
                  <View className={styles['wechat-avatar-empty']}>
                    <Text>+</Text>
                  </View>
                )}
              </Button>

              <View className={styles['wechat-profile-row']}>
                <Text className={styles['profile-row-label']}>昵称</Text>
                <View className={`${styles['profile-row-main']} ${styles['nickname-row-main']}`}>
                  <Input
                    className={styles['wechat-nickname']}
                    type='nickname'
                    placeholder='点击自动获取昵称'
                    value={wechatNickname}
                    disabled={wechatLoading}
                    onInput={(event) => setWechatNickname(event.detail.value)}
                  />
                  <Text className={styles['profile-row-tip']}>{wechatNickname.trim() ? '可修改' : '用于展示给麻友'}</Text>
                </View>
              </View>
            </View>
            <Button
              className={styles['wechat-phone-btn']}
              openType='getPhoneNumber'
              onGetPhoneNumber={handleWechatPhoneNumber}
              loading={wechatLoading}
              disabled={wechatLoading || !wechatNickname.trim() || !wechatAvatar}
            >
              授权手机号登录
            </Button>
            <Button
              className={styles['wechat-cancel-btn']}
              disabled={wechatLoading}
              onClick={() => setWechatProfileOpen(false)}
            >
              取消
            </Button>
          </View>
        </View>
      ) : null}

      <View className={styles.agreement}>
        <Text className={styles['agreement-text']}>
          登录即表示同意
          <Text className={styles.link}>《用户协议》</Text>
          和
          <Text className={styles.link}>《隐私政策》</Text>
        </Text>
      </View>
    </View>
  )
}

async function uploadWechatAvatar(filePath: string, token: string) {
  const res = await Taro.uploadFile({
    url: `${api.getBaseUrl()}/api/upload?type=avatar`,
    filePath,
    name: 'file',
    header: {
      Authorization: `Bearer ${token}`
    }
  })

  const data = JSON.parse(res.data || '{}')
  if (!data.url) {
    throw new Error(data.error || '头像上传失败')
  }
  return data.url as string
}
