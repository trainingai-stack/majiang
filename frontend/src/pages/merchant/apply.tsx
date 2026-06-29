import { View, Text, Input, Button, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import api from '../../utils/request'
import styles from './apply.module.scss'

export default function MerchantApplyPage() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    description: '',
    legalPersonName: '',
    legalPersonId: '',
    licenseUrl: ''
  })
  const [loading, setLoading] = useState(false)
  const [uploadingLicense, setUploadingLicense] = useState(false)

  const handleInputChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const getAssetUrl = (url: string) => {
    if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) {
      return url
    }

    return `${api.getBaseUrl()}${url.startsWith('/') ? url : `/${url}`}`
  }

  const handleChooseLicense = () => {
    if (uploadingLicense) return

    Taro.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const filePath = res.tempFilePaths[0]
        if (filePath) {
          await uploadLicense(filePath)
        }
      }
    })
  }

  const uploadLicense = async (filePath: string) => {
    try {
      setUploadingLicense(true)
      Taro.showLoading({ title: '上传中...' })

      const token = Taro.getStorageSync('token')
      const res = await Taro.uploadFile({
        url: `${api.getBaseUrl()}/api/upload?type=merchant-license`,
        filePath,
        name: 'file',
        header: token ? { Authorization: `Bearer ${token}` } : {}
      })

      const data = JSON.parse(res.data || '{}')
      if (res.statusCode >= 400 || !data.url) {
        throw new Error(data.error || data.message || '上传失败')
      }

      setForm(prev => ({ ...prev, licenseUrl: data.url }))
      Taro.showToast({ title: '营业执照已上传', icon: 'success' })
    } catch (error: any) {
      Taro.showToast({ title: error.message || '上传失败', icon: 'none' })
    } finally {
      Taro.hideLoading()
      setUploadingLicense(false)
    }
  }

  const handleSubmit = async () => {
    if (!form.name || !form.phone || !form.address) {
      Taro.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }
    
    if (!/^1[3-9]\d{9}$/.test(form.phone)) {
      Taro.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }

    if (!form.licenseUrl) {
      Taro.showToast({ title: '请上传营业执照', icon: 'none' })
      return
    }
    
    setLoading(true)
    try {
      await api.post('/api/merchants/apply', form)
      Taro.showToast({ title: '申请已提交', icon: 'success' })
      setTimeout(() => {
        Taro.navigateBack()
      }, 1500)
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '提交失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className={styles['apply-page']}>
      <View className={styles['page-header']}>
        <Text className={styles['page-title']}>商家入驻申请</Text>
        <Text className={styles['page-subtitle']}>加入麻友圈，拓展您的客源</Text>
      </View>
      
      <View className={styles['form-section']}>
        <View className={styles['section-title']}>店铺信息</View>
        <View className={styles['form-group']}>
          <View className={styles['form-item']}>
            <Text className={styles.label}>店铺名称</Text>
            <Input
              className={styles.input}
              placeholder='请输入店铺名称'
              maxlength={50}
              value={form.name}
              onInput={(e) => handleInputChange('name', e.detail.value)}
            />
          </View>
          <View className={styles['form-item']}>
            <Text className={styles.label}>联系电话</Text>
            <Input
              className={styles.input}
              placeholder='请输入联系电话'
              maxlength={11}
              type='number'
              value={form.phone}
              onInput={(e) => handleInputChange('phone', e.detail.value)}
            />
          </View>
          <View className={styles['form-item']}>
            <Text className={styles.label}>详细地址</Text>
            <Input
              className={styles.input}
              placeholder='请输入店铺详细地址'
              maxlength={100}
              value={form.address}
              onInput={(e) => handleInputChange('address', e.detail.value)}
            />
          </View>
          <View className={styles['form-item']}>
            <Text className={styles.label}>店铺简介</Text>
            <Input
              className={`${styles.input} ${styles.textarea}`}
              placeholder='请简单介绍您的店铺（可选）'
              maxlength={200}
              value={form.description}
              onInput={(e) => handleInputChange('description', e.detail.value)}
            />
          </View>
        </View>
      </View>

      <View className={styles['form-section']}>
        <View className={styles['section-title']}>经营资质</View>
        <View className={styles['form-group']}>
          <View className={`${styles['form-item']} ${styles['license-item']}`}>
            <View className={styles['license-header']}>
              <Text className={styles.label}>营业执照</Text>
              <Text className={styles['required-text']}>必传</Text>
            </View>
            {form.licenseUrl ? (
              <View className={styles['license-preview']}>
                <Image className={styles['license-image']} src={getAssetUrl(form.licenseUrl)} mode='aspectFill' />
                <View className={styles['license-actions']}>
                  <Text className={styles['license-status']}>已上传，审核时将同步给后台</Text>
                  <View className={styles['license-change-btn']} onClick={handleChooseLicense}>
                    {uploadingLicense ? '上传中' : '重新上传'}
                  </View>
                </View>
              </View>
            ) : (
              <View className={styles['license-uploader']} onClick={handleChooseLicense}>
                <Text className={styles['upload-icon']}>+</Text>
                <Text className={styles['upload-title']}>{uploadingLicense ? '上传中...' : '上传营业执照'}</Text>
                <Text className={styles['upload-tip']}>支持拍照或从相册选择，图片需清晰完整</Text>
              </View>
            )}
          </View>
        </View>
      </View>
      
      <View className={styles['form-section']}>
        <View className={styles['section-title']}>法人信息</View>
        <View className={styles['form-group']}>
          <View className={styles['form-item']}>
            <Text className={styles.label}>法人姓名</Text>
            <Input
              className={styles.input}
              placeholder='请输入法人姓名'
              maxlength={20}
              value={form.legalPersonName}
              onInput={(e) => handleInputChange('legalPersonName', e.detail.value)}
            />
          </View>
          <View className={styles['form-item']}>
            <Text className={styles.label}>身份证号</Text>
            <Input
              className={styles.input}
              placeholder='请输入法人身份证号'
              maxlength={18}
              value={form.legalPersonId}
              onInput={(e) => handleInputChange('legalPersonId', e.detail.value)}
            />
          </View>
        </View>
      </View>
      
      <View className={styles['tips-section']}>
        <Text className={styles['tips-text']}>
          提交申请后，我们将在1-3个工作日内完成审核，审核结果将通过短信通知您。
        </Text>
      </View>
      
      <View className={styles['submit-section']}>
        <Button 
          className={styles['submit-btn']}
          onClick={handleSubmit}
          loading={loading}
          disabled={loading || uploadingLicense}
        >
          {uploadingLicense ? '营业执照上传中' : '提交申请'}
        </Button>
      </View>
    </View>
  )
}
