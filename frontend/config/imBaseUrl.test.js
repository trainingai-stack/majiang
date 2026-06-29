const assert = require('node:assert/strict')
const test = require('node:test')

const {
  getDefaultImHttpBaseUrl,
  getDefaultImWsBaseUrl
} = require('./imBaseUrl')

test('weapp uses the local IM service instead of the H5 proxy even when a browser-like location exists', () => {
  const browserLocation = {
    protocol: 'http:',
    host: '127.0.0.1:24683'
  }

  assert.equal(getDefaultImHttpBaseUrl({ taroEnv: 'weapp', browserLocation }), 'http://localhost:3002')
  assert.equal(getDefaultImWsBaseUrl({ taroEnv: 'weapp', httpBaseUrl: 'http://localhost:3002', browserLocation }), 'ws://localhost:3002')
})

test('h5 uses the dev-server proxy paths', () => {
  const browserLocation = {
    protocol: 'http:',
    host: '127.0.0.1:24683'
  }

  assert.equal(getDefaultImHttpBaseUrl({ taroEnv: 'h5', browserLocation }), 'http://127.0.0.1:24683/im-api')
  assert.equal(getDefaultImWsBaseUrl({ taroEnv: 'h5', httpBaseUrl: 'http://localhost:3002', browserLocation }), 'ws://127.0.0.1:24683/im-realtime')
})
