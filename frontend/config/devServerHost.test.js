const assert = require('node:assert/strict')
const test = require('node:test')

const {
  DEFAULT_DEV_SERVER_HOST,
  getAutoDevServerHost,
  getDevServerHost,
  isBenchmarkNetworkAddress
} = require('./devServerHost')

test('defaults to localhost so webpack-dev-server does not advertise a guessed network host', () => {
  assert.equal(getDevServerHost({}), DEFAULT_DEV_SERVER_HOST)
})

test('uses an explicit frontend dev host when provided', () => {
  assert.equal(getDevServerHost({ FRONTEND_DEV_HOST: '192.168.1.20' }), '192.168.1.20')
})

test('auto mode skips the 198.18.0.0/15 benchmark network range', () => {
  const networkInterfaces = {
    virtual: [
      {
        family: 'IPv4',
        internal: false,
        address: '198.18.0.1'
      }
    ],
    lan: [
      {
        family: 'IPv4',
        internal: false,
        address: '192.168.1.20'
      }
    ]
  }

  assert.equal(getDevServerHost({ FRONTEND_DEV_HOST: 'auto' }, networkInterfaces), '192.168.1.20')
})

test('auto mode falls back to localhost when no usable network address exists', () => {
  const networkInterfaces = {
    virtual: [
      {
        family: 'IPv4',
        internal: false,
        address: '198.19.0.1'
      }
    ]
  }

  assert.equal(getAutoDevServerHost(networkInterfaces), DEFAULT_DEV_SERVER_HOST)
})

test('detects benchmark network addresses', () => {
  assert.equal(isBenchmarkNetworkAddress('198.18.0.1'), true)
  assert.equal(isBenchmarkNetworkAddress('198.19.255.254'), true)
  assert.equal(isBenchmarkNetworkAddress('192.168.1.20'), false)
})
