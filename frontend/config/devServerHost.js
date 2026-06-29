const os = require('os')

const DEFAULT_DEV_SERVER_HOST = 'localhost'

function isBenchmarkNetworkAddress(address) {
  if (typeof address !== 'string') {
    return false
  }

  const parts = address.split('.').map(Number)

  return parts.length === 4 && parts[0] === 198 && (parts[1] === 18 || parts[1] === 19)
}

function isUsableNetworkAddress(address) {
  return (
    address &&
    !address.startsWith('127.') &&
    !address.startsWith('169.254.') &&
    !isBenchmarkNetworkAddress(address)
  )
}

function getAutoDevServerHost(networkInterfaces = os.networkInterfaces()) {
  for (const entries of Object.values(networkInterfaces)) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal && isUsableNetworkAddress(entry.address)) {
        return entry.address
      }
    }
  }

  return DEFAULT_DEV_SERVER_HOST
}

function getDevServerHost(env = process.env, networkInterfaces = os.networkInterfaces()) {
  const configuredHost = env.FRONTEND_DEV_HOST || env.TARO_DEV_HOST

  if (configuredHost === 'auto') {
    return getAutoDevServerHost(networkInterfaces)
  }

  return configuredHost || DEFAULT_DEV_SERVER_HOST
}

module.exports = {
  DEFAULT_DEV_SERVER_HOST,
  getAutoDevServerHost,
  getDevServerHost,
  isBenchmarkNetworkAddress,
  isUsableNetworkAddress
}
