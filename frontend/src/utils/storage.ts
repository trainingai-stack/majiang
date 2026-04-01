import Taro from '@tarojs/taro'

export const setStorage = (key: string, value: any): void => {
  Taro.setStorageSync(key, value)
}

export const getStorage = <T = any>(key: string): T | null => {
  try {
    return Taro.getStorageSync(key) as T
  } catch {
    return null
  }
}

export const removeStorage = (key: string): void => {
  Taro.removeStorageSync(key)
}

export const clearStorage = (): void => {
  Taro.clearStorageSync()
}

export const getToken = (): string | null => {
  return getStorage<string>('token')
}

export const setToken = (token: string): void => {
  setStorage('token', token)
}

export const removeToken = (): void => {
  removeStorage('token')
}

export const getUserInfo = <T = any>(): T | null => {
  return getStorage<T>('userInfo')
}

export const setUserInfo = (userInfo: any): void => {
  setStorage('userInfo', userInfo)
}

export const removeUserInfo = (): void => {
  removeStorage('userInfo')
}

export const isLoggedIn = (): boolean => {
  return !!getToken()
}
