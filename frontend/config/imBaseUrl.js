function getDefaultImHttpBaseUrl({ taroEnv, browserLocation } = {}) {
  if (taroEnv === 'h5') {
    return getBrowserProxyBaseUrl('im-api', 'http', browserLocation)
  }

  return 'http://localhost:3002'
}

function getDefaultImWsBaseUrl({ taroEnv, httpBaseUrl, browserLocation } = {}) {
  if (taroEnv === 'h5') {
    return getBrowserProxyBaseUrl('im-realtime', 'ws', browserLocation)
  }

  return String(httpBaseUrl || 'http://localhost:3002').replace(/^http/, 'ws')
}

function getBrowserProxyBaseUrl(path, protocol, browserLocation) {
  if (!browserLocation) {
    return ''
  }

  const baseProtocol = protocol === 'ws'
    ? browserLocation.protocol.replace(/^http/, 'ws')
    : browserLocation.protocol
  return `${baseProtocol}//${browserLocation.host}/${path}`
}

module.exports = {
  getDefaultImHttpBaseUrl,
  getDefaultImWsBaseUrl,
  getBrowserProxyBaseUrl
}
