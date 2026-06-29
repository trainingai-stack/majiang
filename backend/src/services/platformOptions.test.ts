import assert from 'node:assert/strict'
import { test } from 'node:test'
import { groupPlatformOptions, normalizePlatformOption } from './platformOptions'

test('normalizePlatformOption converts database rows into public option fields', () => {
  const option = normalizePlatformOption({
    id: 'game_type-SICHUAN',
    category: 'game_type',
    value: 'SICHUAN',
    label: '四川麻将',
    sortOrder: '10',
    isEnabled: 1
  })

  assert.equal(option.category, 'game_type')
  assert.equal(option.value, 'SICHUAN')
  assert.equal(option.label, '四川麻将')
  assert.equal(option.sortOrder, 10)
  assert.equal(option.isEnabled, true)
})

test('groupPlatformOptions groups enabled options by category', () => {
  const grouped = groupPlatformOptions([
    normalizePlatformOption({ id: '1', category: 'game_type', value: 'SICHUAN', label: '四川麻将', sortOrder: 10, isEnabled: 1 }),
    normalizePlatformOption({ id: '2', category: 'personality_tag', value: 'friendly', label: '友善', sortOrder: 10, isEnabled: 1 })
  ])

  assert.equal(grouped.game_type[0].label, '四川麻将')
  assert.equal(grouped.personality_tag[0].value, 'friendly')
})
