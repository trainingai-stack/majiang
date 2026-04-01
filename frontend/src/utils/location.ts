import Taro from '@tarojs/taro'
import { Region, regions } from '../data/regions'

export interface LocationInfo {
  province: Region
  city: Region
  district: Region
  latitude: number
  longitude: number
}

export const getCurrentLocation = async (): Promise<LocationInfo | null> => {
  try {
    const hasPermission = await checkLocationPermission()
    if (!hasPermission) {
      const authorized = await requestLocationPermission()
      if (!authorized) {
        Taro.showToast({ title: '需要位置权限才能定位', icon: 'none' })
        return null
      }
    }

    Taro.showLoading({ title: '定位中...' })
    
    const location = await Taro.getLocation({
      type: 'gcj02'
    })
    
    const { latitude, longitude } = location
    
    const locationInfo = await reverseGeocode(latitude, longitude)
    
    Taro.hideLoading()
    
    return locationInfo
  } catch (error) {
    console.error('定位失败:', error)
    Taro.hideLoading()
    Taro.showToast({ title: '定位失败，请手动选择', icon: 'none' })
    return null
  }
}

const checkLocationPermission = async (): Promise<boolean> => {
  try {
    const setting = await Taro.getSetting()
    return setting.authSetting['scope.userLocation'] === true
  } catch (error) {
    return false
  }
}

const requestLocationPermission = async (): Promise<boolean> => {
  try {
    await Taro.authorize({ scope: 'scope.userLocation' })
    return true
  } catch (error) {
    try {
      await Taro.showModal({
        title: '位置权限',
        content: '需要获取您的位置信息以提供更好的服务，请在设置中开启位置权限',
        confirmText: '去设置'
      })
      await Taro.openSetting()
      const setting = await Taro.getSetting()
      return setting.authSetting['scope.userLocation'] === true
    } catch (e) {
      return false
    }
  }
}

const reverseGeocode = async (latitude: number, longitude: number): Promise<LocationInfo | null> => {
  try {
    const res = await Taro.request({
      url: 'https://restapi.amap.com/v3/geocode/regeo',
      data: {
        key: 'YOUR_AMAP_KEY',
        location: `${longitude},${latitude}`,
        extensions: 'base'
      }
    })
    
    if (res.data && res.data.regeocode) {
      const addressComponent = res.data.regeocode.addressComponent
      const provinceName = addressComponent.province
      const cityName = addressComponent.city || addressComponent.province
      const districtName = addressComponent.district
      
      const locationInfo = findRegionByName(provinceName, cityName, districtName)
      if (locationInfo) {
        return {
          ...locationInfo,
          latitude,
          longitude
        }
      }
    }
    
    return getDefaultLocation(latitude, longitude)
  } catch (error) {
    console.error('逆地理编码失败:', error)
    return getDefaultLocation(latitude, longitude)
  }
}

const findRegionByName = (provinceName: string, cityName: string, districtName: string): { province: Region; city: Region; district: Region } | null => {
  for (const province of regions) {
    if (provinceName.includes(province.name) || province.name.includes(provinceName.replace('省', '').replace('市', ''))) {
      if (province.children) {
        for (const city of province.children) {
          if (cityName.includes(city.name) || city.name.includes(cityName.replace('市', ''))) {
            if (city.children) {
              for (const district of city.children) {
                if (districtName.includes(district.name) || district.name.includes(districtName.replace('区', '').replace('县', ''))) {
                  return { province, city, district }
                }
              }
              if (city.children.length > 0) {
                return { province, city, district: city.children[0] }
              }
            }
          }
        }
      }
    }
  }
  return null
}

const getDefaultLocation = (latitude: number, longitude: number): LocationInfo => {
  const beijing = regions.find(r => r.code === '110000')!
  const beijingCity = beijing.children![0]
  const chaoyang = beijingCity.children!.find(d => d.code === '110105')!
  
  return {
    province: beijing,
    city: beijingCity,
    district: chaoyang,
    latitude,
    longitude
  }
}

export const getStoredLocation = (): LocationInfo | null => {
  try {
    const stored = Taro.getStorageSync('userLocation')
    if (stored) {
      return JSON.parse(stored)
    }
    return null
  } catch (error) {
    return null
  }
}

export const storeLocation = (location: LocationInfo) => {
  try {
    Taro.setStorageSync('userLocation', JSON.stringify(location))
  } catch (error) {
    console.error('存储位置失败:', error)
  }
}
