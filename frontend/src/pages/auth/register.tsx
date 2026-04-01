import { View, Text, Input, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import api from '../../utils/request'
import { setToken, setUserInfo } from '../../utils/storage'
import styles from './register.module.scss'

export default function RegisterPage() {
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [code, setCode] = useState('')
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

  const handleRegister = async () => {
    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      Taro.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    
    if (!code) {
      Taro.showToast({ title: '请输入验证码', icon: 'none' })
      return
    }
    
    if (!password || password.length < 6) {
      Taro.showToast({ title: '密码至少6位', icon: 'none' })
      return
    }
    
    if (password !== confirmPassword) {
      Taro.showToast({ title: '两次密码不一致', icon: 'none' })
      return
    }
    
    setLoading(true)
    try {
      const res = await api.post<{ token: string; user: any }>('/api/auth/register', {
        phone,
        password,
        nickname,
        code
      })
      
      setToken(res.token)
      setUserInfo(res.user)
      
      Taro.showToast({ title: '注册成功', icon: 'success' })
      setTimeout(() => {
        Taro.switchTab({ url: '/pages/user/index' })
      }, 1500)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className={styles['register-page']}>
      <View className={styles['header']}>
        <Text className={styles['title']}>注册账号</Text>
      </View>

      <View className={styles['form']}>
        <View className={styles['input-group']}>
          <Text className={styles['input-icon']}>📱</Text>
          <Input
            className={styles['input']}
            type='number'
            placeholder='请输入手机号'
            maxlength={11}
            value={phone}
            onInput={(e) => setPhone(e.detail.value)}
          />
        </View>

        <View className={styles['input-group']}>
          <Text className={styles['input-icon']}>🔐</Text>
          <Input
            className={styles['input']}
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

        <View className={styles['input-group']}>
          <Text className={styles['input-icon']}>👤</Text>
          <Input
            className={styles['input']}
            placeholder='请输入昵称（选填）'
            value={nickname}
            onInput={(e) => setNickname(e.detail.value)}
          />
        </View>

        <View className={styles['input-group']}>
          <Text className={styles['input-icon']}>🔑</Text>
          <Input
            className={styles['input']}
            type='text'
            password
            placeholder='请输入密码（至少6位）'
            value={password}
            onInput={(e) => setPassword(e.detail.value)}
          />
        </View>

        <View className={styles['input-group']}>
          <Text className={styles['input-icon']}>🔑</Text>
          <Input
            className={styles['input']}
            type='text'
            password
            placeholder='请确认密码'
            value={confirmPassword}
            onInput={(e) => setConfirmPassword(e.detail.value)}
          />
        </View>

        <Button 
          className={styles['register-btn']} 
          onClick={handleRegister}
          loading={loading}
          disabled={loading}
        >
          注册
        </Button>

        <View className={styles['login-link']} onClick={() => Taro.navigateBack()}>
          <Text>已有账号？立即登录</Text>
        </View>
      </View>

      <View className={styles['agreement']}>
        <Text className={styles['agreement-text']}>
          注册即表示同意
          <Text className={styles['link']}>《用户协议》</Text>
          和
          <Text className={styles['link']}>《隐私政策》</Text>
        </Text>
      </View>
    </View>
  )
}
