import { View, Text, Input, Button, Image } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useState, useEffect } from 'react'
import api from '../../utils/request'
import styles from './room-edit.module.scss'

const facilityOptions = [
  { value: 'air_conditioner', label: '空调', icon: '❄️' },
  { value: 'toilet', label: '厕所', icon: '🚻' },
  { value: 'heating', label: '暖气', icon: '🔥' },
  { value: 'auto_mahjong', label: '自动麻将机', icon: '🀄' },
  { value: 'bed', label: '床', icon: '🛏️' },
  { value: 'computer', label: '电脑', icon: '💻' },
  { value: 'tv', label: '电视', icon: '📺' },
  { value: 'wifi', label: 'WiFi', icon: '📶' },
  { value: 'water', label: '饮用水', icon: '💧' },
  { value: 'tea', label: '茶水', icon: '🍵' },
  { value: 'snack', label: '零食', icon: '🍪' },
  { value: 'parking', label: '停车位', icon: '🅿️' }
]

export default function RoomEditPage() {
  const router = useRouter()
  const roomId = router.params.id
  
  const [form, setForm] = useState({
    name: '',
    capacity: 4,
    facilities: '',
    hourlyPrice: '',
    sessionPrice: '',
    description: '',
    images: ''
  })
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([])
  const [imageList, setImageList] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (roomId) {
      fetchRoom()
    }
  }, [roomId])

  const fetchRoom = async () => {
    try {
      const res = await api.get(`/api/rooms/${roomId}`)
      setForm({
        name: res.name || '',
        capacity: res.capacity || 4,
        facilities: res.facilities || '',
        hourlyPrice: res.hourlyPrice?.toString() || '',
        sessionPrice: res.sessionPrice?.toString() || '',
        description: res.description || '',
        images: res.images || ''
      })
      if (res.facilities) {
        setSelectedFacilities(res.facilities.split(',').filter((f: string) => f))
      }
      if (res.images) {
        setImageList(res.images.split(',').filter((img: string) => img))
      }
    } catch (error) {
      console.error(error)
    }
  }

  const toggleFacility = (value: string) => {
    setSelectedFacilities(prev => {
      if (prev.includes(value)) {
        return prev.filter(f => f !== value)
      } else {
        return [...prev, value]
      }
    })
  }

  const handleChooseImage = () => {
    if (imageList.length >= 5) {
      Taro.showToast({ title: '最多上传5张图片', icon: 'none' })
      return
    }
    
    Taro.chooseImage({
      count: 5 - imageList.length,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const tempFilePaths = res.tempFilePaths
        for (const filePath of tempFilePaths) {
          await uploadImage(filePath)
        }
      }
    })
  }

  const uploadImage = async (filePath: string) => {
    try {
      Taro.showLoading({ title: '上传中...' })
      
      const token = Taro.getStorageSync('token')
      const res = await Taro.uploadFile({
        url: `${api.getBaseUrl()}/api/upload`,
        filePath,
        name: 'file',
        header: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      const data = JSON.parse(res.data)
      if (data.url) {
        const newImageList = [...imageList, data.url]
        setImageList(newImageList)
        setForm({ ...form, images: newImageList.join(',') })
      }
    } catch (error) {
      console.error(error)
      Taro.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      Taro.hideLoading()
    }
  }

  const handleRemoveImage = (index: number) => {
    const newImageList = imageList.filter((_, i) => i !== index)
    setImageList(newImageList)
    setForm({ ...form, images: newImageList.join(',') })
  }

  const handleSubmit = async () => {
    if (!form.name) {
      Taro.showToast({ title: '请输入房间名称', icon: 'none' })
      return
    }
    if (!form.hourlyPrice) {
      Taro.showToast({ title: '请输入时价', icon: 'none' })
      return
    }

    setLoading(true)
    try {
      const data = {
        name: form.name,
        capacity: Number(form.capacity),
        facilities: selectedFacilities.join(','),
        hourlyPrice: Number(form.hourlyPrice),
        sessionPrice: form.sessionPrice ? Number(form.sessionPrice) : null,
        description: form.description,
        images: form.images
      }

      if (roomId) {
        await api.put(`/api/rooms/${roomId}`, data)
        Taro.showToast({ title: '修改成功', icon: 'success' })
      } else {
        await api.post('/api/rooms', data)
        Taro.showToast({ title: '创建成功', icon: 'success' })
      }
      
      setTimeout(() => {
        Taro.navigateBack()
      }, 1500)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className={styles['room-edit-page']}>
      <View className={styles.form}>
        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>房间名称 *</Text>
          <Input
            className={styles['form-input']}
            placeholder='请输入房间名称'
            value={form.name}
            onInput={(e) => setForm({ ...form, name: e.detail.value })}
          />
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>容纳人数</Text>
          <View className={styles['capacity-selector']}>
            {[2, 3, 4, 5, 6].map(num => (
              <View 
                key={num}
                className={`${styles['capacity-option']} ${form.capacity === num ? styles.active : ''}`}
                onClick={() => setForm({ ...form, capacity: num })}
              >
                {num}人
              </View>
            ))}
          </View>
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>房间照片</Text>
          <View className={styles['image-upload-section']}>
            <View className={styles['image-list']}>
              {imageList.map((img, index) => (
                <View key={index} className={styles['image-item']}>
                  <Image className={styles['room-image']} src={img} mode='aspectFill' />
                  <View className={styles['remove-btn']} onClick={() => handleRemoveImage(index)}>×</View>
                </View>
              ))}
              {imageList.length < 5 && (
                <View className={`${styles['image-item']} ${styles['add-btn']}`} onClick={handleChooseImage}>
                  <Text className={styles['add-icon']}>+</Text>
                  <Text className={styles['add-text']}>上传照片</Text>
                </View>
              )}
            </View>
            <Text className={styles['image-tip']}>最多上传5张，建议尺寸800x600</Text>
          </View>
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>时价 (元/小时) *</Text>
          <Input
            className={styles['form-input']}
            type='digit'
            placeholder='请输入每小时价格'
            value={form.hourlyPrice}
            onInput={(e) => setForm({ ...form, hourlyPrice: e.detail.value })}
          />
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>场价 (元/场)</Text>
          <Input
            className={styles['form-input']}
            type='digit'
            placeholder='请输入每场价格（选填）'
            value={form.sessionPrice}
            onInput={(e) => setForm({ ...form, sessionPrice: e.detail.value })}
          />
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>房间设施</Text>
          <View className={styles['facility-grid']}>
            {facilityOptions.map(facility => (
              <View
                key={facility.value}
                className={`${styles['facility-item']} ${selectedFacilities.includes(facility.value) ? styles.active : ''}`}
                onClick={() => toggleFacility(facility.value)}
              >
                <Text className={styles['facility-icon']}>{facility.icon}</Text>
                <Text className={styles['facility-label']}>{facility.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className={styles['form-item']}>
          <Text className={styles['form-label']}>描述</Text>
          <Input
            className={styles['form-input']}
            placeholder='房间描述（选填）'
            value={form.description}
            onInput={(e) => setForm({ ...form, description: e.detail.value })}
          />
        </View>
      </View>

      <View className={styles['form-actions']}>
        <Button 
          className={styles['submit-btn']} 
          onClick={handleSubmit}
          loading={loading}
          disabled={loading}
        >
          {roomId ? '保存修改' : '创建房间'}
        </Button>
      </View>
    </View>
  )
}
