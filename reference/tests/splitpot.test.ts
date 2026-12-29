import { describe, expect, it } from 'vitest'
import {
  AMOUNT_ERROR,
  HOUR_ERROR,
  ROLES,
  STORAGE_KEY,
  allocateShares,
  applyOverrides,
  buildShareText,
  computePool,
  createDefaultInput,
  formatPence,
  formatPoints,
  loadFromStorage,
  loadInput,
  normalizeInput,
  parseAmountPence,
  parseHours,
  saveInput,
  serializeInput,
} from '../src/lib/splitpot'
import { buildView } from '../src/lib/view'
import { parseRoute } from '../src/lib/routing'

describe('money and hour parsing', () => {
  it('parses pounds with zero, one or two decimals into integer pence', () => {
    expect(parseAmountPence('1200')).toBe(120000)
    expect(parseAmountPence('12.5')).toBe(1250)
    expect(parseAmountPence('0.01')).toBe(1)
    expect(parseAmountPence(' 7.25 ')).toBe(725)
    expect(parseAmountPence('0')).toBe(0)
  })
  it('rejects negative, over-precise and non-numeric amounts', () => {
    for (const raw of ['', 'abc', '-1', '12.345', '1,200', '1e3', '£12', '.5']) {
      expect(parseAmountPence(raw), raw).toBeNull()
    }
  })
  it('accepts 0 to 12 hours in half-hour steps only', () => {
    expect(parseHours('6')).toBe(6)
    expect(parseHours('5.5')).toBe(5.5)
    expect(parseHours('0')).toBe(0)
    expect(parseHours('12')).toBe(12)
    expect(parseHours(' 4 ')).toBe(4)
    for (const raw of ['', 'abc', '-1', '12.5', '6.25', '0.1', '1e1']) {
      expect(parseHours(raw), raw).toBeNull()
    }
  })
  it('formats pence as GBP with separators and two decimals', () => {
    expect(formatPence(0)).toBe('£0.00')
    expect(formatPence(5)).toBe('£0.05')
    expect(formatPence(147000)).toBe('£1,470.00')
    expect(formatPence(123456789)).toBe('£1,234,567.89')
    expect(formatPence(-250)).toBe('-£2.50')
  })
  it('formats point units with up to three decimals and no trailing zeros', () => {
    expect(formatPoints(1200)).toBe('6')
    expect(formatPoints(1100)).toBe('5.5')
    expect(formatPoints(750)).toBe('3.75')
    expect(formatPoints(1)).toBe('0.005')
    expect(formatPoints(0)).toBe('0')
  })
})

describe('largest-remainder allocation', () => {
  it('allocates default shares so the pence sum equals the pool', () => {
    const result = computePool(createDefaultInput())
    expect(result.cardPence).toBe(120000)
    expect(result.cashPence).toBe(30000)
    expect(result.feePence).toBe(3000)
    expect(result.poolPence).toBe(147000)
    expect(result.totalPointsUnits).toBe(4750)
    expect(result.perPointPence).toBe(6189)
    expect(result.perPointText).toBe('£61.89')
    expect(result.rows.map((row) => row.sharePence)).toEqual([37137, 34042, 30947, 12379, 23211, 9284])
    expect(result.sumSharesPence).toBe(147000)
    expect(result.sumSharesText).toBe('£1,470.00')
    expect(result.invalidRows).toBe(0)
  })
  it('does not invent or lose a penny on awkward pools', () => {
    for (const pool of [1, 7, 99, 101, 9999, 147001]) {
      const entries = [1200, 1100, 1000, 400, 750, 300].map((units, index) => ({ id: `s${index}`, units }))
      const shares = allocateShares(pool, entries)
      const total = [...shares.values()].reduce((sum, value) => sum + value, 0)
      expect(total, `pool ${pool}`).toBe(pool)
    }
  })
  it('breaks equal remainders by higher points, then by list order', () => {
    const tiedRemainders = allocateShares(2, [
      { id: 'low-first', units: 1 },
      { id: 'higher', units: 4 },
      { id: 'low-last', units: 1 },
    ])
    expect(tiedRemainders.get('higher')).toBe(2)
    expect(tiedRemainders.get('low-first')).toBe(0)
    expect(tiedRemainders.get('low-last')).toBe(0)

    const tiedUnits = allocateShares(100, [
      { id: 'first', units: 1 },
      { id: 'second', units: 1 },
      { id: 'third', units: 1 },
    ])
    expect([...tiedUnits.values()]).toEqual([34, 33, 33])
  })
  it('returns zeroed shares for an empty, zero-point or zero-pound pool', () => {
    const empty = allocateShares(100, [])
    expect([...empty.values()]).toEqual([])
    const noUnits = allocateShares(100, [{ id: 'a', units: 0 }])
    expect(noUnits.get('a')).toBe(0)
    const noPool = allocateShares(0, [{ id: 'a', units: 1200 }])
    expect(noPool.get('a')).toBe(0)
  })
})

describe('fee switch and role factors', () => {
  it('switching the card fee off adds the full 2.5% back to the pool', () => {
    const withFee = computePool(createDefaultInput())
    const withoutFee = computePool(applyOverrides(createDefaultInput(), { feeEnabled: false }))
    expect(withFee.feePence).toBe(3000)
    expect(withoutFee.feePence).toBe(0)
    expect(withoutFee.poolPence).toBe(150000)
    expect(withoutFee.sumSharesPence).toBe(150000)
    expect(withoutFee.rows.map((row) => row.sharePence)).toEqual([37895, 34737, 31579, 12631, 23684, 9474])
    expect(withoutFee.rows.map((row) => row.sharePence)).not.toEqual(withFee.rows.map((row) => row.sharePence))
  })
  it('rounds the fee to the nearest penny with halves up', () => {
    const result = computePool(applyOverrides(createDefaultInput(), { cardTips: '1', cashTips: '0' }))
    expect(result.feePence).toBe(3)
    expect(result.poolPence).toBe(97)
  })
  it('recomputes points and shares when a role factor changes', () => {
    const base = computePool(createDefaultInput())
    const changed = computePool(applyOverrides(createDefaultInput(), { staff: { bea: { role: 'barback' } } }))
    expect(changed.rows[3].factor).toBe(0.5)
    expect(changed.rows[3].pointsUnits).toBe(400)
    const promoted = computePool(applyOverrides(createDefaultInput(), { staff: { bea: { role: 'server' } } }))
    expect(promoted.rows[3].factor).toBe(1)
    expect(promoted.rows[3].pointsUnits).toBe(800)
    expect(promoted.totalPointsUnits).toBe(5150)
    expect(promoted.totalPointsText).toBe('25.75')
    expect(promoted.rows.map((row) => row.sharePence)).not.toEqual(base.rows.map((row) => row.sharePence))
    expect(promoted.sumSharesPence).toBe(promoted.poolPence)
  })
  it('exposes the five roles with their fixed factors', () => {
    expect(ROLES.map((role) => [role.key, role.factor])).toEqual([
      ['bartender', 1],
      ['server', 1],
      ['kitchen', 0.75],
      ['barback', 0.5],
      ['host', 0.5],
    ])
  })
})

describe('invalid rows and invalid amounts', () => {
  it('flags an invalid hours cell, excludes it, and still allocates the full pool', () => {
    const input = applyOverrides(createDefaultInput(), { staff: { nell: { hours: 'abc' } } })
    const result = computePool(input)
    const nell = result.rows[0]
    expect(result.invalidRows).toBe(1)
    expect(nell.hoursValid).toBe(false)
    expect(nell.hoursError).toBe(HOUR_ERROR)
    expect(nell.hoursText).toBe('—')
    expect(nell.pointsUnits).toBeNull()
    expect(nell.pointsText).toBe('—')
    expect(nell.sharePence).toBeNull()
    expect(nell.shareText).toBe('—')
    expect(result.totalPointsUnits).toBe(3550)
    expect(result.totalPointsText).toBe('17.75')
    expect(result.sumSharesPence).toBe(147000)
    expect(result.rows.slice(1).every((row) => row.sharePence !== null)).toBe(true)
    expect(result.rows.reduce((sum, row) => sum + (row.sharePence ?? 0), 0)).toBe(147000)
  })
  it('keeps an untouched example unchanged after the invalid row is fixed', () => {
    const fixed = applyOverrides(createDefaultInput(), { staff: { nell: { hours: '6' } } })
    const result = computePool(fixed)
    expect(result.invalidRows).toBe(0)
    expect(result.rows.map((row) => row.sharePence)).toEqual([37137, 34042, 30947, 12379, 23211, 9284])
  })
  it('reports invalid money fields and allocates nothing until both are valid', () => {
    const cardBad = computePool(applyOverrides(createDefaultInput(), { cardTips: 'oops' }))
    expect(cardBad.cardError).toBe(AMOUNT_ERROR)
    expect(cardBad.cashError).toBeNull()
    expect(cardBad.feePence).toBeNull()
    expect(cardBad.feeText).toBe('—')
    expect(cardBad.poolPence).toBeNull()
    expect(cardBad.poolText).toBe('—')
    expect(cardBad.perPointPence).toBeNull()
    expect(cardBad.sumSharesPence).toBeNull()
    expect(cardBad.rows.every((row) => row.shareText === '—')).toBe(true)
    const cashBad = computePool(applyOverrides(createDefaultInput(), { cashTips: '-5' }))
    expect(cashBad.cardError).toBeNull()
    expect(cashBad.cashError).toBe(AMOUNT_ERROR)
    expect(cashBad.poolPence).toBeNull()
    expect(cashBad.rows.every((row) => row.shareText === '—')).toBe(true)
  })
  it('handles a zero-point night without dividing by zero', () => {
    const input = createDefaultInput()
    input.staff = input.staff.map((member) => ({ ...member, hours: '0' }))
    const result = computePool(input)
    expect(result.invalidRows).toBe(0)
    expect(result.totalPointsUnits).toBe(0)
    expect(result.totalPointsText).toBe('0')
    expect(result.poolPence).toBe(147000)
    expect(result.perPointPence).toBeNull()
    expect(result.perPointText).toBe('—')
    expect(result.sumSharesPence).toBeNull()
    expect(result.sumSharesText).toBe('—')
    expect(result.rows.every((row) => row.shareText === '—')).toBe(true)
  })
  it('allocates £0.00 to everyone when the net pool is zero', () => {
    const result = computePool(applyOverrides(createDefaultInput(), { cardTips: '0', cashTips: '0' }))
    expect(result.poolPence).toBe(0)
    expect(result.sumSharesPence).toBe(0)
    expect(result.rows.every((row) => row.shareText === '£0.00')).toBe(true)
  })
})

describe('persistence, view model and copy text', () => {
  it('round-trips edited input through serialize and load', () => {
    const input = applyOverrides(createDefaultInput(), {
      cardTips: '50',
      cashTips: '10.5',
      feeEnabled: false,
      staff: { bea: { role: 'host', hours: '3.5' }, nell: { hours: 'oops' } },
    })
    const back = loadInput(serializeInput(input))
    expect(back).toEqual(input)
    expect(JSON.parse(serializeInput(input)).staff[0]).toEqual({ id: 'nell', role: 'bartender', hours: 'oops' })
  })
  it('falls back to the default example for missing, broken or stale storage', () => {
    const defaults = createDefaultInput()
    expect(loadInput(null)).toEqual(defaults)
    expect(loadInput('not json')).toEqual(defaults)
    expect(loadInput(JSON.stringify({ version: 99 }))).toEqual(defaults)
    expect(normalizeInput(null)).toBeNull()
    const valid = JSON.parse(serializeInput(defaults))
    expect(normalizeInput({ ...valid, cardTips: 1200 })).toBeNull()
    expect(normalizeInput({ ...valid, version: 2 })).toBeNull()
    expect(normalizeInput({ ...valid, staff: valid.staff.slice(1) })).toBeNull()
    expect(normalizeInput({ ...valid, staff: [...valid.staff.slice(0, 5), { id: 'nell', role: 'server', hours: '1' }] })).toBeNull()
    expect(normalizeInput({ ...valid, staff: valid.staff.map((row: Record<string, unknown>, index: number) => index === 0 ? { ...row, role: 'chef' } : row) })).toBeNull()
    expect(normalizeInput({ ...valid, feeEnabled: 'yes' })).toBeNull()
  })
  it('saves and loads through a Storage-like object', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value) },
    }
    const input = applyOverrides(createDefaultInput(), { staff: { kit: { hours: '4.5' } } })
    saveInput(storage, input)
    expect(store.has(STORAGE_KEY)).toBe(true)
    expect(loadFromStorage(storage)).toEqual(input)
  })
  it('keeps raw hours strings in the view model for the form controls', () => {
    const input = applyOverrides(createDefaultInput(), { staff: { hugo: { hours: '6.25' } } })
    const view = buildView(input)
    expect(view.rows[4].hoursRaw).toBe('6.25')
    expect(view.rows[4].hoursText).toBe('—')
    expect(view.rows[4].hoursError).toBe(HOUR_ERROR)
    expect(view.rows[0].hoursRaw).toBe('6')
    expect(view.rows[0].shareText).toBe('£441.00')
  })
  it('builds a copyable plain-text split table that matches the screen', () => {
    const result = computePool(createDefaultInput())
    const text = buildShareText(result)
    const lines = text.split('\n')
    expect(lines[0]).toBe('Splitpot — night split')
    expect(lines[1]).toBe('Pool: £1,470.00 | Card fee: £30.00 | Total points: 23.75')
    expect(lines.length).toBe(11)
    expect(text).toContain('Nell Abara | Bartender | 6h | 6 pts | £371.37')
    expect(text).toContain('Ines Duarte | Host | 3h | 1.5 pts | £92.84')
    expect(text).toContain('Total allocated: £1,470.00')
    const broken = computePool(applyOverrides(createDefaultInput(), { staff: { nell: { hours: 'abc' } } }))
    expect(buildShareText(broken)).toContain('Nell Abara | Bartender | — | — pts | —')
  })
  it('maps the two hash routes and falls back to home for anything else', () => {
    expect(parseRoute('')).toBe('home')
    expect(parseRoute('#/')).toBe('home')
    expect(parseRoute('#/pool')).toBe('pool')
    expect(parseRoute('#/pool/')).toBe('pool')
    expect(parseRoute('#/pricing')).toBe('home')
  })
})
