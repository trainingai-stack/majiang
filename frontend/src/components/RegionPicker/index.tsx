import { View, Text, Picker } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect, useMemo } from 'react'
import { regions, Region } from '../../data/regions'
import styles from './RegionPicker.module.scss'

interface RegionPickerProps {
  visible: boolean
  onClose: () => void
  onConfirm: (province: Region, city: Region, district: Region) => void
  defaultProvinceCode?: string
  defaultCityCode?: string
  defaultDistrictCode?: string
}

export default function RegionPicker({
  visible,
  onClose,
  onConfirm,
  defaultProvinceCode,
  defaultCityCode,
  defaultDistrictCode
}: RegionPickerProps) {
  const [provinceList] = useState<Region[]>(regions)
  
  const getInitialIndexes = useMemo(() => {
    let pIndex = 0
    let cIndex = 0
    let dIndex = 0
    
    if (defaultProvinceCode) {
      const pIdx = provinceList.findIndex(p => p.code === defaultProvinceCode)
      if (pIdx >= 0) {
        pIndex = pIdx
        const province = provinceList[pIdx]
        if (province.children && defaultCityCode) {
          const cIdx = province.children.findIndex(c => c.code === defaultCityCode)
          if (cIdx >= 0) {
            cIndex = cIdx
            const city = province.children[cIdx]
            if (city.children && defaultDistrictCode) {
              const dIdx = city.children.findIndex(d => d.code === defaultDistrictCode)
              if (dIdx >= 0) {
                dIndex = dIdx
              }
            }
          }
        }
      }
    }
    
    return { pIndex, cIndex, dIndex }
  }, [defaultProvinceCode, defaultCityCode, defaultDistrictCode, provinceList])

  const [selectedIndex, setSelectedIndex] = useState([0, 0, 0])

  useEffect(() => {
    if (visible) {
      setSelectedIndex([getInitialIndexes.pIndex, getInitialIndexes.cIndex, getInitialIndexes.dIndex])
    }
  }, [visible, getInitialIndexes])

  const getCityList = (provinceIndex: number): Region[] => {
    const province = provinceList[provinceIndex]
    return province?.children || []
  }

  const getDistrictList = (provinceIndex: number, cityIndex: number): Region[] => {
    const city = getCityList(provinceIndex)[cityIndex]
    return city?.children || []
  }

  const getRange = () => {
    const cities = getCityList(selectedIndex[0])
    const districts = getDistrictList(selectedIndex[0], selectedIndex[1])
    
    return [
      provinceList.map(p => p.name),
      cities.map(c => c.name),
      districts.map(d => d.name)
    ]
  }

  const handleChange = (e) => {
    const [pIdx, cIdx, dIdx] = e.detail.value
    const oldPIdx = selectedIndex[0]
    const oldCIdx = selectedIndex[1]
    
    let newCIdx = cIdx
    let newDIdx = dIdx
    
    if (pIdx !== oldPIdx) {
      newCIdx = 0
      newDIdx = 0
    } else if (cIdx !== oldCIdx) {
      newDIdx = 0
    }
    
    const cities = getCityList(pIdx)
    if (newCIdx >= cities.length) {
      newCIdx = Math.max(0, cities.length - 1)
    }
    
    const districts = getDistrictList(pIdx, newCIdx)
    if (newDIdx >= districts.length) {
      newDIdx = Math.max(0, districts.length - 1)
    }
    
    setSelectedIndex([pIdx, newCIdx, newDIdx])
  }

  const handleConfirm = () => {
    const [pIdx, cIdx, dIdx] = selectedIndex
    const province = provinceList[pIdx]
    const cities = getCityList(pIdx)
    const city = cities[cIdx]
    const districts = getDistrictList(pIdx, cIdx)
    const district = districts[dIdx]
    
    if (province && city && district) {
      onConfirm(province, city, district)
      onClose()
    } else {
      Taro.showToast({ title: '请选择完整地区', icon: 'none' })
    }
  }

  if (!visible) return null

  return (
    <View className={styles['region-picker-overlay']} onClick={onClose}>
      <View className={styles['region-picker-container']} onClick={(e) => e.stopPropagation()}>
        <View className={styles['region-picker-header']}>
          <Text className={styles['region-picker-cancel']} onClick={onClose}>取消</Text>
          <Text className={styles['region-picker-title']}>选择地区</Text>
          <Text className={styles['region-picker-confirm']} onClick={handleConfirm}>确定</Text>
        </View>
        
        <View className={styles['region-picker-body']}>
          <Picker
            mode='multiSelector'
            range={getRange()}
            value={selectedIndex}
            onChange={handleChange}
          >
            <View className={styles['picker-trigger']}>
              <Text className={styles['picker-text']}>
                {provinceList[selectedIndex[0]]?.name || '请选择'} 
                {getCityList(selectedIndex[0])[selectedIndex[1]]?.name || ''} 
                {getDistrictList(selectedIndex[0], selectedIndex[1])[selectedIndex[2]]?.name || ''}
              </Text>
            </View>
          </Picker>
          
          <View className={styles['region-display']}>
            <View className={styles['region-column']}>
              {provinceList.map((province, idx) => (
                <Text 
                  key={province.code} 
                  className={`${styles['region-item']} ${idx === selectedIndex[0] ? styles.active : ''}`}
                  onClick={() => handleChange({ detail: { value: [idx, 0, 0] } })}
                >
                  {province.name}
                </Text>
              ))}
            </View>
            
            <View className={styles['region-column']}>
              {getCityList(selectedIndex[0]).map((city, idx) => (
                <Text 
                  key={city.code} 
                  className={`${styles['region-item']} ${idx === selectedIndex[1] ? styles.active : ''}`}
                  onClick={() => handleChange({ detail: { value: [selectedIndex[0], idx, 0] } })}
                >
                  {city.name}
                </Text>
              ))}
            </View>
            
            <View className={styles['region-column']}>
              {getDistrictList(selectedIndex[0], selectedIndex[1]).map((district, idx) => (
                <Text 
                  key={district.code} 
                  className={`${styles['region-item']} ${idx === selectedIndex[2] ? styles.active : ''}`}
                  onClick={() => handleChange({ detail: { value: [selectedIndex[0], selectedIndex[1], idx] } })}
                >
                  {district.name}
                </Text>
              ))}
            </View>
          </View>
        </View>
      </View>
    </View>
  )
}
