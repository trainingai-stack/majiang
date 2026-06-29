import { View, Text, Input, Button, Image } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import api from '../../utils/request'
import styles from './shop-edit.module.scss'

const maxShopImages = 6

const parseImageList = (images?: string) => {
  return (images || '').split(',').map(image => image.trim()).filter(Boolean)
}

export default function ShopEditPage() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    description: '',
    businessHours: '',
    contactName: '',
    images: '',
    logo: ''
  })
  const [imageList, setImageList] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  useDidShow(() => {
    fetchShopInfo()
  })

  const fetchShopInfo = async () => {
    try {
      setLoading(true)
      const res = await api.get('/api/merchants/my', undefined, { showError: false })
      if (res) {
        setForm({
          name: res.name || '',
          phone: res.phone || '',
          address: res.address || '',
          description: res.description || '',
          businessHours: res.businessHours || '',
          contactName: res.contactName || '',
          images: res.images || '',
          logo: res.logo || ''
        })
        setImageList(parseImageList(res.images || res.logo))
      }
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '加载店铺信息失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const syncImages = (nextImages: string[]) => {
    setImageList(nextImages)
    setForm(prev => ({
      ...prev,
      images: nextImages.join(','),
      logo: nextImages[0] || ''
    }))
  }

  const handleChooseImage = () => {
    if (uploading) return
    if (imageList.length >= maxShopImages) {
      Taro.showToast({ title: `最多上传${maxShopImages}张`, icon: 'none' })
      return
    }

    Taro.chooseImage({
      count: maxShopImages - imageList.length,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        for (const filePath of res.tempFilePaths) {
          await uploadImage(filePath)
        }
      }
    })
  }

  const uploadImage = async (filePath: string) => {
    setUploading(true)
    try {
      Taro.showLoading({ title: '上传中...' })
      const token = Taro.getStorageSync('token')
      const res = await Taro.uploadFile({
        url: `${api.getBaseUrl()}/api/upload?type=merchant-shop`,
        filePath,
        name: 'file',
        header: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = JSON.parse(res.data)
      if (data.url) {
        setImageList(prev => {
          const nextImages = [...prev, data.url].slice(0, maxShopImages)
          setForm(current => ({
            ...current,
            images: nextImages.join(','),
            logo: nextImages[0] || ''
          }))
          return nextImages
        })
      }
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      setUploading(false)
      Taro.hideLoading()
    }
  }

  const handleRemoveImage = (index: number) => {
    syncImages(imageList.filter((_, currentIndex) => currentIndex !== index))
  }

  const handleSave = async () => {
    if (!form.name) {
      Taro.showToast({ title: '请输入店铺名称', icon: 'none' })
      return
    }
    if (!form.phone) {
      Taro.showToast({ title: '请输入联系电话', icon: 'none' })
      return
    }
    if (!form.address) {
      Taro.showToast({ title: '请输入店铺地址', icon: 'none' })
      return
    }

    setSaving(true)
    try {
      await api.put('/api/merchants/my', form)
      Taro.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(() => {
        Taro.navigateBack()
      }, 1500)
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '保存失败，请重试', icon: 'none' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <View className={styles.loading}>加载中...</View>
  }

  return (
    <View className={styles['shop-edit-page']}>
      <View className={styles['page-header']}>
        <Text className={styles['page-title']}>店铺信息</Text>
      </View>

      <View className={styles['form-section']}>
        <View className={styles['form-group']}>
          <View className={styles['form-item']}>
            <Text className={styles.label}>店铺照片</Text>
            <View className={styles['image-upload-section']}>
              <View className={styles['image-list']}>
                {imageList.map((img, index) => (
                  <View key={img} className={styles['image-item']}>
                    <Image className={styles['shop-image']} src={img} mode='aspectFill' />
                    {index === 0 ? <Text className={styles['cover-badge']}>门头</Text> : null}
                    <View className={styles['remove-btn']} onClick={() => handleRemoveImage(index)}>×</View>
                  </View>
                ))}
                {imageList.length < maxShopImages && (
                  <View className={`${styles['image-item']} ${styles['add-btn']}`} onClick={handleChooseImage}>
                    <Text className={styles['add-icon']}>+</Text>
                    <Text className={styles['add-text']}>{uploading ? '上传中' : '上传照片'}</Text>
                  </View>
                )}
              </View>
              <Text className={styles['image-tip']}>最多上传{maxShopImages}张，第一张作为门头/列表封面</Text>
            </View>
          </View>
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
            <Text className={styles.label}>联系人</Text>
            <Input
              className={styles.input}
              placeholder='请输入联系人姓名'
              maxlength={20}
              value={form.contactName}
              onInput={(e) => handleInputChange('contactName', e.detail.value)}
            />
          </View>
          <View className={styles['form-item']}>
            <Text className={styles.label}>联系电话</Text>
            <Input
              className={styles.input}
              placeholder='请输入联系电话'
              maxlength={20}
              value={form.phone}
              onInput={(e) => handleInputChange('phone', e.detail.value)}
            />
          </View>
          <View className={styles['form-item']}>
            <Text className={styles.label}>店铺地址</Text>
            <Input
              className={styles.input}
              placeholder='请输入详细地址'
              maxlength={100}
              value={form.address}
              onInput={(e) => handleInputChange('address', e.detail.value)}
            />
          </View>
          <View className={styles['form-item']}>
            <Text className={styles.label}>营业时间</Text>
            <Input
              className={styles.input}
              placeholder='如：09:00-24:00'
              maxlength={50}
              value={form.businessHours}
              onInput={(e) => handleInputChange('businessHours', e.detail.value)}
            />
          </View>
          <View className={styles['form-item']}>
            <Text className={styles.label}>店铺简介</Text>
            <Input
              className={`${styles.input} ${styles.textarea}`}
              placeholder='请简单介绍您的店铺'
              maxlength={200}
              value={form.description}
              onInput={(e) => handleInputChange('description', e.detail.value)}
            />
          </View>
        </View>
      </View>

      <View className={styles['action-section']}>
        <Button 
          className={styles['save-btn']}
          onClick={handleSave}
          loading={saving}
          disabled={saving || uploading}
        >
          {uploading ? '照片上传中' : '保存修改'}
        </Button>
      </View>
    </View>
  )
}
