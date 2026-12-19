import { describe, expect, it } from 'vitest'
import { growthStageForCount, seasonForDate, timeOfDayNow } from './gardenLogic'

describe('growthStageForCount', () => {
  it('starts as a seed with zero completions', () => {
    expect(growthStageForCount(0)).toBe('seed')
  })

  it('progresses through stages as completions accumulate', () => {
    expect(growthStageForCount(1)).toBe('sprout')
    expect(growthStageForCount(6)).toBe('small-plant')
    expect(growthStageForCount(13)).toBe('growing-plant')
    expect(growthStageForCount(20)).toBe('bud')
    expect(growthStageForCount(29)).toBe('blooming-flower')
    expect(growthStageForCount(30)).toBe('mature-flower')
    expect(growthStageForCount(500)).toBe('mature-flower')
  })

  it('never regresses for a higher count', () => {
    const counts = [0, 1, 2, 6, 13, 20, 29, 30, 100]
    const stages = counts.map(growthStageForCount)
    const order = ['seed', 'sprout', 'small-plant', 'growing-plant', 'bud', 'blooming-flower', 'mature-flower']
    let lastIndex = -1
    for (const stage of stages) {
      const idx = order.indexOf(stage)
      expect(idx).toBeGreaterThanOrEqual(lastIndex)
      lastIndex = idx
    }
  })
})

describe('seasonForDate', () => {
  it('maps months to the correct season', () => {
    expect(seasonForDate(new Date('2027-03-15'))).toBe('spring')
    expect(seasonForDate(new Date('2027-06-15'))).toBe('summer')
    expect(seasonForDate(new Date('2027-09-15'))).toBe('autumn')
    expect(seasonForDate(new Date('2027-12-15'))).toBe('winter')
  })
})

describe('timeOfDayNow', () => {
  it('buckets hours into the right part of day', () => {
    expect(timeOfDayNow(new Date('2027-01-01T06:00:00'))).toBe('dawn')
    expect(timeOfDayNow(new Date('2027-01-01T09:00:00'))).toBe('morning')
    expect(timeOfDayNow(new Date('2027-01-01T14:00:00'))).toBe('afternoon')
    expect(timeOfDayNow(new Date('2027-01-01T18:00:00'))).toBe('evening')
    expect(timeOfDayNow(new Date('2027-01-01T23:00:00'))).toBe('night')
  })
})
