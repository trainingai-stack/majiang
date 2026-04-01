import { View, Text, Input, Button } from '@tarojs/components'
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

  const handleWechatLogin = () => {
    Taro.showToast({ title: '微信登录功能开发中', icon: 'none' })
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
          <View className={`${styles['third-icon']} ${styles.wechat}`} onClick={handleWechatLogin}>
            <Text>微信</Text>
          </View>
        </View>
      </View>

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
