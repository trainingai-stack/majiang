const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const rootDir = path.resolve(__dirname, '..')
const appConfigPath = path.join(rootDir, 'src', 'app.config.js')
const appConfig = fs.readFileSync(appConfigPath, 'utf8')

test('tabBar icon constants use WeChat-supported image formats', () => {
  const iconLines = appConfig
    .split(/\r?\n/)
    .filter((line) => /const .*Icon|const .*Selected/.test(line))

  assert.equal(iconLines.length, 8)

  for (const line of iconLines) {
    assert.match(line, /\.(png|jpe?g)'$/)
    assert.doesNotMatch(line, /\.svg'$/)
  }
})

test('tabBar PNG assets exist and have PNG signatures', () => {
  const iconPaths = [...appConfig.matchAll(/'(\.\/assets\/images\/[^']+\.(?:png|jpe?g))'/g)].map(
    ([, iconPath]) => iconPath
  )

  assert.equal(iconPaths.length, 8)

  for (const iconPath of iconPaths) {
    const absolutePath = path.join(rootDir, 'src', iconPath)
    const signature = fs.readFileSync(absolutePath).subarray(0, 8)

    assert.deepEqual([...signature], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  }
})
