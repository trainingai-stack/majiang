import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import styles from './settings.module.scss'

export default function SettingsPage() {
  const handleClearCache = () => {
    Taro.showModal({
      title: '清除缓存',
      content: '确定要清除缓存吗？',
      success: (res) => {
        if (res.confirm) {
          Taro.clearStorageSync()
          Taro.showToast({ title: '缓存已清除', icon: 'success' })
        }
      }
    })
  }

  const handleAbout = () => {
    Taro.showModal({
      title: '关于',
      content: '麻友圈 v1.0.0\n\n专注于麻将爱好者"凑局"的社交应用',
      showCancel: false
    })
  }

  const handleFeedback = () => {
    Taro.showToast({ title: '反馈功能开发中', icon: 'none' })
  }

  const handlePrivacy = () => {
    Taro.showToast({ title: '隐私政策开发中', icon: 'none' })
  }

  return (
    <View className={styles['settings-page']}>
      <View className={styles['page-header']}>
        <Text className={styles['page-title']}>设置</Text>
      </View>
      
      <View className={styles['settings-list']}>
        <View className={styles['setting-section']}>
          <View className={styles['setting-item']} onClick={handleClearCache}>
            <Text className={styles['setting-text']}>清除缓存</Text>
            <Text className={styles['setting-arrow']}>›</Text>
          </View>
          <View className={styles['setting-item']} onClick={handleFeedback}>
            <Text className={styles['setting-text']}>意见反馈</Text>
            <Text className={styles['setting-arrow']}>›</Text>
          </View>
        </View>
        
        <View className={styles['setting-section']}>
          <View className={styles['setting-item']} onClick={handlePrivacy}>
            <Text className={styles['setting-text']}>隐私政策</Text>
            <Text className={styles['setting-arrow']}>›</Text>
          </View>
          <View className={styles['setting-item']} onClick={handleAbout}>
            <Text className={styles['setting-text']}>关于我们</Text>
            <Text className={styles['setting-arrow']}>›</Text>
          </View>
        </View>
        
        <View className={styles['version-info']}>
          <Text className={styles['version-text']}>版本 v1.0.0</Text>
        </View>
      </View>
    </View>
  )
}
