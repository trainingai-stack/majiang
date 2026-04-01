import { View, Text, Input, Button } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import api from '../../utils/request'
import styles from './shop-edit.module.scss'

export default function ShopEditPage() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    description: '',
    businessHours: '',
    contactName: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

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
          contactName: res.contactName || ''
        })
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
          disabled={saving}
        >
          保存修改
        </Button>
      </View>
    </View>
  )
}
