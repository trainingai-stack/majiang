import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isSamePendingConditionMatch, isSamePendingRandomMatch, normalizeMatchCriteria } from './matching'

describe('matching request reuse', () => {
  it('treats repeated random matching requests for the same region as the same pending match', () => {
    const match = {
      matchType: 'RANDOM',
      gameType: 'SICHUAN',
      provinceCode: '330000',
      cityCode: '330100',
      districtCode: '330106',
      personalityTags: null
    }

    assert.equal(isSamePendingRandomMatch(match, {
      gameType: 'SICHUAN',
      provinceCode: '330000',
      cityCode: '330100',
      districtCode: '330106'
    }), true)

    assert.equal(isSamePendingRandomMatch(match, {
      gameType: 'SICHUAN',
      provinceCode: '330000',
      cityCode: '330100',
      districtCode: '330110'
    }), false)
  })

  it('treats repeated condition matching requests with reordered tags as the same pending match', () => {
    const storedCriteria = normalizeMatchCriteria({
      quickMode: 'familiar',
      gameType: 'SICHUAN',
      personalityTags: ['friendly', 'reliable'],
      playStyleTags: ['casual'],
      preferredGameTypes: ['SICHUAN']
    })
    const requestCriteria = normalizeMatchCriteria({
      quickMode: 'familiar',
      gameType: 'SICHUAN',
      personalityTags: ['reliable', 'friendly'],
      playStyleTags: ['casual'],
      preferredGameTypes: ['SICHUAN']
    })
    const match = {
      matchType: 'CONDITION',
      gameType: 'SICHUAN',
      provinceCode: '330000',
      cityCode: '330100',
      districtCode: '330106',
      gender: null,
      skillLevel: 'BEGINNER',
      personalityTags: JSON.stringify(storedCriteria)
    }

    assert.equal(isSamePendingConditionMatch(match, {
      gameType: 'SICHUAN',
      provinceCode: '330000',
      cityCode: '330100',
      districtCode: '330106',
      skillLevel: 'BEGINNER',
      criteria: requestCriteria
    }), true)

    assert.equal(isSamePendingConditionMatch(match, {
      gameType: 'SICHUAN',
      provinceCode: '330000',
      cityCode: '330100',
      districtCode: '330106',
      skillLevel: 'ADVANCED',
      criteria: requestCriteria
    }), false)
  })
})
