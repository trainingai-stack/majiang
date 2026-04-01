import { View, Text, Input } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import styles from './verify.module.scss'

export default function VerifyPage() {
  const [name, setName] = useState('')
  const [idCard, setIdCard] = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)

  const handleSubmit = () => {
    if (!name || !idCard) {
      Taro.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }
    
    if (!/^[\u4e00-\u9fa5]{2,10}$/.test(name)) {
      Taro.showToast({ title: '请输入真实姓名', icon: 'none' })
      return
    }
    
    if (!/^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/.test(idCard)) {
      Taro.showToast({ title: '请输入有效的身份证号', icon: 'none' })
      return
    }
    
    setStep(2)
  }

  const handleFaceVerify = () => {
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      setStep(3)
      setTimeout(() => {
        Taro.showToast({ title: '认证成功', icon: 'success' })
        setTimeout(() => {
          Taro.navigateBack()
        }, 1500)
      }, 1000)
    }, 2000)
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
                  maxlength={10}
                  value={name}
                  onInput={(e) => setName(e.detail.value)}
                />
              </View>
              <View className={styles['form-item']}>
                <Text className={styles.label}>身份证号</Text>
                <Input
                  className={styles.input}
                  placeholder='请输入您的身份证号码'
                  maxlength={18}
                  value={idCard}
                  onInput={(e) => setIdCard(e.detail.value)}
                />
              </View>
            </View>
            
            <View className={styles.tips}>
              <Text className={styles['tips-icon']}>🔒</Text>
              <Text className={styles['tips-text']}>
                您的信息仅用于实名认证验证，我们将严格保护您的隐私安全
              </Text>
            </View>
            
            <View className={styles['submit-btn']} onClick={handleSubmit}>
              <Text className={styles['submit-text']}>下一步</Text>
            </View>
          </View>
        )
      
      case 2:
        return (
          <View className={`${styles['step-content']} ${styles['face-step']}`}>
            <View className={styles['face-icon']}>
              <Text>📷</Text>
            </View>
            <Text className={styles['face-title']}>人脸识别验证</Text>
            <Text className={styles['face-desc']}>请将面部对准框内，保持光线充足</Text>
            
            <View className={styles['face-preview']}>
              <View className={styles['face-frame']}>
                <Text className={styles['face-placeholder']}>👤</Text>
              </View>
            </View>
            
            <View 
              className={`${styles['verify-btn']} ${loading ? styles.loading : ''}`} 
              onClick={handleFaceVerify}
            >
              <Text className={styles['verify-text']}>
                {loading ? '验证中...' : '开始识别'}
              </Text>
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
          <Text className={styles['step-text']}>人脸识别</Text>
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
