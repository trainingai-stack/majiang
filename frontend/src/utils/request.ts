import Taro from '@tarojs/taro'

const isH5 = process.env.TARO_ENV === 'h5'
const API_BASE_URL = isH5 ? '' : 'http://localhost:3001'

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: any
  header?: Record<string, string>
  showLoading?: boolean
  showError?: boolean
}

interface ApiResponse<T = any> {
  data: T
  error?: string
  message?: string
}

function buildUrl(url: string, data?: any): string {
  if (!data || Object.keys(data).length === 0) {
    return `${API_BASE_URL}${url}`
  }
  
  const params = new URLSearchParams()
  Object.keys(data).forEach(key => {
    if (data[key] !== undefined && data[key] !== null) {
      params.append(key, data[key])
    }
  })
  
  const queryString = params.toString()
  return queryString ? `${API_BASE_URL}${url}?${queryString}` : `${API_BASE_URL}${url}`
}

async function request<T = any>(options: RequestOptions): Promise<T> {
  const { url, method = 'GET', data, header = {}, showLoading = false, showError = true } = options
  
  const token = Taro.getStorageSync('token')
  if (token) {
    header['Authorization'] = `Bearer ${token}`
  }
  header['Content-Type'] = 'application/json'
  
  if (showLoading) {
    Taro.showLoading({ title: '加载中...' })
  }
  
  try {
    const requestUrl = method === 'GET' ? buildUrl(url, data) : `${API_BASE_URL}${url}`
    
    const response = await Taro.request({
      url: requestUrl,
      method,
      data: method !== 'GET' ? data : undefined,
      header
    })
    
    if (showLoading) {
      Taro.hideLoading()
    }
    
    const result = response.data as ApiResponse<T>
    
    if (response.statusCode === 401) {
      Taro.removeStorageSync('token')
      Taro.removeStorageSync('userInfo')
      Taro.navigateTo({ url: '/pages/auth/login' })
      throw new Error('请先登录')
    }
    
    if (response.statusCode >= 400 || result.error) {
      const errorMsg = result.error || result.message || '请求失败'
      if (showError) {
        Taro.showToast({ title: errorMsg, icon: 'none' })
      }
      throw new Error(errorMsg)
    }
    
    return result.data || result as any
  } catch (error: any) {
    if (showLoading) {
      Taro.hideLoading()
    }
    if (showError && error.message) {
      Taro.showToast({ title: error.message, icon: 'none' })
    }
    throw error
  }
}

export const api = {
  get<T = any>(url: string, data?: any, options?: Partial<RequestOptions>) {
    return request<T>({ url, method: 'GET', data, ...options })
  },
  
  post<T = any>(url: string, data?: any, options?: Partial<RequestOptions>) {
    return request<T>({ url, method: 'POST', data, ...options })
  },
  
  put<T = any>(url: string, data?: any, options?: Partial<RequestOptions>) {
    return request<T>({ url, method: 'PUT', data, ...options })
  },
  
  delete<T = any>(url: string, data?: any, options?: Partial<RequestOptions>) {
    return request<T>({ url, method: 'DELETE', data, ...options })
  },
  
  getBaseUrl() {
    return API_BASE_URL || window.location.origin
  }
}

export default api
