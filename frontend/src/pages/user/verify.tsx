import { View, Text, Input } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import api from '../../utils/request'
import styles from './verify.module.scss'

interface VerifyResponse {
  isVerified: boolean
  message?: string
}

const REAL_NAME_PATTERN = /^[\u4e00-\u9fa5·]{2,20}$/
const ID_CARD_PATTERN = /^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/

function normalizeIdCard(value: string) {
  return value.trim().toUpperCase()
}

function maskIdCard(value: string) {
  const normalized = normalizeIdCard(value)
  if (normalized.length < 10) {
    return normalized
  }

  return `${normalized.slice(0, 6)}********${normalized.slice(-4)}`
}

export default function VerifyPage() {
  const [name, setName] = useState('')
  const [idCard, setIdCard] = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)
  const [statusText, setStatusText] = useState('')

  const handleSubmit = () => {
    const realName = name.trim()
    const normalizedIdCard = normalizeIdCard(idCard)

    if (!realName || !normalizedIdCard) {
      Taro.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }

    if (!REAL_NAME_PATTERN.test(realName)) {
      Taro.showToast({ title: '请输入真实姓名', icon: 'none' })
      return
    }

    if (!ID_CARD_PATTERN.test(normalizedIdCard)) {
      Taro.showToast({ title: '请输入有效的身份证号', icon: 'none' })
      return
    }

    setName(realName)
    setIdCard(normalizedIdCard)
    setStatusText('')
    setStep(2)
  }

  const handleVerify = async () => {
    if (loading) {
      return
    }

    setLoading(true)
    setStatusText('正在核验身份信息')

    try {
      const result = await api.post<VerifyResponse>('/api/users/realname-verifications/verify', {
        realName: name,
        idCard
      })

      if (!result.isVerified) {
        throw new Error(result.message || '实名认证未通过')
      }

      setStep(3)
      setStatusText('')
      Taro.showToast({ title: '认证成功', icon: 'success' })
      setTimeout(() => {
        Taro.navigateBack()
      }, 1500)
    } catch (error: any) {
      setStatusText(error?.message || '实名认证失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <View className={styles['step-content']}>
            <View className={styles['info-form']}>
              <View className={styles['form-item']}>
                <Text className={styles.label}>真实姓名</Text>
                <Input
                  className={styles.input}
                  placeholder='请输入您的真实姓名'
                  maxlength={20}
                  value={name}
                  onInput={(event) => setName(event.detail.value)}
                />
              </View>
              <View className={styles['form-item']}>
                <Text className={styles.label}>身份证号</Text>
                <Input
                  className={styles.input}
                  placeholder='请输入您的身份证号码'
                  maxlength={18}
                  type='idcard'
                  value={idCard}
                  onInput={(event) => setIdCard(event.detail.value)}
                />
              </View>
            </View>

            <View className={styles.tips}>
              <Text className={styles['tips-icon']}>安全</Text>
              <Text className={styles['tips-text']}>
                信息仅用于实名认证核验，认证通过后才会更新账号实名状态。
              </Text>
            </View>

            <View className={styles['submit-btn']} onClick={handleSubmit}>
              <Text className={styles['submit-text']}>下一步</Text>
            </View>
          </View>
        )

      case 2:
        return (
          <View className={`${styles['step-content']} ${styles['verify-step']}`}>
            <View className={styles['confirm-card']}>
              <Text className={styles['confirm-title']}>确认实名信息</Text>
              <Text className={styles['confirm-desc']}>
                将使用阿里云身份二要素核验姓名和身份证号是否一致。
              </Text>
              <View className={styles['identity-row']}>
                <Text className={styles['identity-label']}>姓名</Text>
                <Text className={styles['identity-value']}>{name}</Text>
              </View>
              <View className={styles['identity-row']}>
                <Text className={styles['identity-label']}>身份证号</Text>
                <Text className={styles['identity-value']}>{maskIdCard(idCard)}</Text>
              </View>
            </View>

            {statusText ? <Text className={styles['status-text']}>{statusText}</Text> : null}

            <View
              className={`${styles['verify-btn']} ${loading ? styles.loading : ''}`}
              onClick={handleVerify}
            >
              <Text className={styles['verify-text']}>
                {loading ? '核验中...' : '提交核验'}
              </Text>
            </View>

            <View className={styles['secondary-btn']} onClick={() => setStep(1)}>
              <Text className={styles['secondary-text']}>返回修改</Text>
            </View>
          </View>
        )

      case 3:
        return (
          <View className={`${styles['step-content']} ${styles['success-step']}`}>
            <View className={styles['success-icon']}>
              <Text>✓</Text>
            </View>
            <Text className={styles['success-title']}>实名认证成功</Text>
            <Text className={styles['success-desc']}>您的账号已完成实名认证</Text>
          </View>
        )

      default:
        return null
    }
  }

  return (
    <View className={styles['verify-page']}>
      <View className={styles['page-header']}>
        <Text className={styles['page-title']}>实名认证</Text>
        <Text className={styles['page-subtitle']}>完成实名认证，解锁全部功能</Text>
      </View>

      <View className={styles['step-indicator']}>
        <View className={`${styles.step} ${step >= 1 ? styles.active : ''}`}>
          <Text className={styles['step-number']}>1</Text>
          <Text className={styles['step-text']}>填写信息</Text>
        </View>
        <View className={`${styles['step-line']} ${step >= 2 ? styles.active : ''}`} />
        <View className={`${styles.step} ${step >= 2 ? styles.active : ''}`}>
          <Text className={styles['step-number']}>2</Text>
          <Text className={styles['step-text']}>身份核验</Text>
        </View>
        <View className={`${styles['step-line']} ${step >= 3 ? styles.active : ''}`} />
        <View className={`${styles.step} ${step >= 3 ? styles.active : ''}`}>
          <Text className={styles['step-number']}>3</Text>
          <Text className={styles['step-text']}>完成</Text>
        </View>
      </View>

      {renderStep()}
    </View>
  )
}
