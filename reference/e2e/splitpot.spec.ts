import { test, expect, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SHOTS_DIR = fileURLToPath(new URL('../../docs/screenshots/', import.meta.url))
mkdirSync(SHOTS_DIR, { recursive: true })

const GBP_TWO_DECIMALS = /^£\d{1,3}(,\d{3})*\.\d{2}$/
const HOUR_ERROR = '请输入 0–12 的小时数（0.5 为步进）'
const AMOUNT_ERROR = '请输入不小于 0 的金额'
const DEFAULT_SHARES = ['£371.37', '£340.42', '£309.47', '£123.79', '£232.11', '£92.84']
const FEE_OFF_SHARES = ['£378.95', '£347.37', '£315.79', '£126.31', '£236.84', '£94.74']
const BEA_TWO_HOURS_SHARES = ['£387.69', '£355.38', '£323.08', '£64.62', '£242.31', '£96.92']
const NELL_BARBACK_SHARES = ['£212.53', '£389.64', '£354.22', '£141.69', '£265.66', '£106.26']
const POOL_KEY = 'splitpot-night'

const pageErrors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push('console: ' + message.text())
  })
  page.on('requestfailed', (request) => errors.push('requestfailed: ' + request.url()))
  pageErrors.set(page, errors)
})

test.afterEach(async ({ page }) => {
  const errors = pageErrors.get(page) ?? []
  expect(errors, errors.join('\n')).toEqual([])
})

async function openHome(page: Page) {
  await page.goto('/')
  await expect(page.getByTestId('landing-page')).toBeVisible()
}

async function openPool(page: Page) {
  await page.goto('/#/pool')
  await expect(page.getByTestId('pool-page')).toBeVisible()
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
}

function row(page: Page, id: string) {
  return page.getByTestId('row-' + id)
}

function shareCells(page: Page) {
  return page.locator('tbody [data-testid="share"]')
}

async function expectShares(page: Page, values: string[]) {
  await expect(shareCells(page)).toHaveText(values)
}

function pence(text: string): number {
  return Math.round(Number(text.replace(/[£,]/g, '')) * 100)
}

async function readGrids(page: Page, names: string[]) {
  return page.evaluate((gridNames) => {
    const out: Record<string, { left: number; right: number; width: number } | null> = {}
    for (const name of gridNames) {
      const element = document.querySelector('[data-grid="' + name + '"]')
      if (!element) {
        out[name] = null
        continue
      }
      const rect = element.getBoundingClientRect()
      out[name] = { left: rect.left, right: rect.right, width: rect.width }
    }
    return out
  }, names)
}

function overlapMetrics(page: Page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
    innerWidth: window.innerWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
}

test('V1 layout grid: header, hero and footer share the same 1200px container on both pages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openHome(page)
  const home = await readGrids(page, ['header', 'hero', 'footer'])
  for (const name of ['header', 'hero', 'footer']) {
    expect(home[name], name + ' grid should exist on home').not.toBeNull()
    expect(home[name]!.width, name + ' width').toBeCloseTo(1200, 0)
    expect(home[name]!.left, name + ' left edge').toBeCloseTo(120, 0)
    expect(home[name]!.right, name + ' right edge').toBeCloseTo(1320, 0)
  }

  await openPool(page)
  const pool = await readGrids(page, ['header', 'pool-hero', 'pool', 'footer'])
  for (const name of ['header', 'pool-hero', 'pool', 'footer']) {
    expect(pool[name], name + ' grid should exist on the pool page').not.toBeNull()
    expect(pool[name]!.width, name + ' width').toBeCloseTo(1200, 0)
    expect(pool[name]!.left, name + ' left edge').toBeCloseTo(120, 0)
    expect(pool[name]!.right, name + ' right edge').toBeCloseTo(1320, 0)
  }
  expect(Math.abs(pool.header!.left - home.header!.left)).toBeLessThanOrEqual(1)
  expect(Math.abs(pool.footer!.right - home.footer!.right)).toBeLessThanOrEqual(1)
})

test('V2 visual hierarchy: three pricing tiers are side by side, labelled and separately styled', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openHome(page)
  const cards = page.locator('[data-tier]')
  await expect(cards).toHaveCount(3)
  const info = await page.evaluate(() =>
    [...document.querySelectorAll('[data-tier]')].map((element) => {
      const rect = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      return {
        tier: element.getAttribute('data-tier'),
        name: element.querySelector('.tier-card__name')?.textContent?.trim() ?? '',
        price: element.querySelector('[data-testid="tier-price"]')?.textContent?.trim() ?? '',
        badge: element.querySelector('.tier-card__badge')?.textContent?.trim() ?? null,
        x: rect.x, y: rect.y, width: rect.width, height: rect.height,
        background: style.backgroundColor, border: style.borderTopColor, shadow: style.boxShadow,
      }
    }),
  )
  expect(info.map((card) => card.tier)).toEqual(['solo', 'venue', 'group'])
  expect(info.map((card) => card.name)).toEqual(['Solo', 'Venue', 'Group'])
  expect(info.map((card) => card.price)).toEqual(['£0', '£19', '£49'])
  for (const card of info) {
    expect(card.width).toBeGreaterThan(250)
    expect(card.height).toBeGreaterThan(250)
  }
  expect(info[0].x + info[0].width).toBeLessThanOrEqual(info[1].x)
  expect(info[1].x + info[1].width).toBeLessThanOrEqual(info[2].x)
  expect(Math.abs(info[0].y - info[1].y)).toBeLessThanOrEqual(1)
  expect(Math.abs(info[1].y - info[2].y)).toBeLessThanOrEqual(1)
  expect(info.map((card) => card.badge)).toEqual([null, 'Most popular', null])
  expect(info[1].background).not.toBe(info[0].background)
  expect(info[1].shadow).not.toBe(info[0].shadow)
  expect(info[1].border).not.toBe(info[0].border)
  const badge = page.locator('.tier-card__badge')
  await expect(badge).toHaveCount(1)
  await expect(badge).toHaveText('Most popular')
})

test('V3 money formatting: pound amounts use two decimals and the six share cells align right with tabular digits', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openHome(page)
  const ticketAmounts = await page.locator('.ticket__amount').allTextContents()
  expect(ticketAmounts).toHaveLength(6)
  for (const text of ticketAmounts) expect(text).toMatch(GBP_TWO_DECIMALS)
  await expect(page.getByTestId('hero-pool')).toHaveText(GBP_TWO_DECIMALS)

  await openPool(page)
  for (const id of ['pool-total', 'fee-amount', 'per-point', 'sum-shares']) {
    expect(await page.getByTestId(id).textContent()).toMatch(GBP_TWO_DECIMALS)
  }
  await expect(shareCells(page)).toHaveCount(6)
  const cells = await page.evaluate(() =>
    [...document.querySelectorAll('tbody [data-testid="share"]')].map((element) => {
      const rect = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      return {
        text: element.textContent?.trim() ?? '',
        right: rect.right,
        align: style.textAlign,
        variant: style.fontVariantNumeric,
      }
    }),
  )
  for (const cell of cells) {
    expect(cell.text).toMatch(GBP_TWO_DECIMALS)
    expect(cell.align).toBe('right')
    expect(cell.variant).toContain('tabular-nums')
  }
  const rights = cells.map((cell) => cell.right)
  expect(Math.max(...rights) - Math.min(...rights)).toBeLessThanOrEqual(1)
})

test('V4 responsive 390: no horizontal overflow on either page and staff rows stack as cards', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openHome(page)
  const home = await overlapMetrics(page)
  expect(home.innerWidth).toBe(390)
  expect(home.scrollWidth).toBeLessThanOrEqual(home.innerWidth)
  expect(home.bodyScrollWidth).toBeLessThanOrEqual(home.innerWidth)

  await openPool(page)
  const pool = await overlapMetrics(page)
  expect(pool.innerWidth).toBe(390)
  expect(pool.scrollWidth).toBeLessThanOrEqual(pool.innerWidth)
  expect(pool.bodyScrollWidth).toBeLessThanOrEqual(pool.innerWidth)
  const stacked = await page.evaluate(() =>
    [...document.querySelectorAll('tbody tr.staff-row')].map((element) => {
      const rect = element.getBoundingClientRect()
      return { display: getComputedStyle(element).display, x: rect.x, y: rect.y, width: rect.width }
    }),
  )
  expect(stacked).toHaveLength(6)
  for (const card of stacked) {
    expect(card.display).toBe('block')
    expect(card.width).toBeGreaterThan(300)
    expect(card.x).toBeGreaterThanOrEqual(0)
    expect(card.x + card.width).toBeLessThanOrEqual(390)
  }
  for (let index = 1; index < stacked.length; index += 1) {
    expect(stacked[index].y).toBeGreaterThan(stacked[index - 1].y)
  }
})

test('V5 keyboard focus: the first six tab stops on each page show a visible focus ring', async ({ page }) => {
  for (const route of ['/', '/#/pool']) {
    await page.goto(route)
    await expect(route === '/' ? page.getByTestId('landing-page') : page.getByTestId('pool-page')).toBeVisible()
    for (let index = 0; index < 6; index += 1) {
      await page.keyboard.press('Tab')
      const focused = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null
        if (!element || element === document.body) return null
        const style = getComputedStyle(element)
        const rect = element.getBoundingClientRect()
        return {
          tag: element.tagName, label: element.getAttribute('aria-label') ?? element.textContent?.trim().slice(0, 40) ?? '',
          focusVisible: element.matches(':focus-visible'),
          outlineStyle: style.outlineStyle, outlineWidth: Number.parseFloat(style.outlineWidth),
          outlineColor: style.outlineColor, boxShadow: style.boxShadow,
          width: rect.width, height: rect.height,
        }
      })
      expect(focused, route + ' tab stop ' + (index + 1) + ' should focus an element').not.toBeNull()
      expect(focused!.focusVisible, focused!.label + ' should match :focus-visible').toBe(true)
      expect(focused!.outlineStyle, focused!.label + ' outline style').toBe('solid')
      expect(focused!.outlineWidth, focused!.label + ' outline width').toBeGreaterThanOrEqual(3)
      expect(focused!.outlineColor, focused!.label + ' outline colour').toBe('rgb(242, 180, 65)')
      expect(focused!.boxShadow, focused!.label + ' outer ink halo').not.toBe('none')
      expect(focused!.width).toBeGreaterThan(0)
      expect(focused!.height).toBeGreaterThan(0)
    }
  }
})

test('F1 fee switch: switching the card fee off and on recomputes pool, fee and shares', async ({ page }) => {
  await openPool(page)
  const fee = page.getByTestId('fee-toggle')
  await expect(fee).toBeChecked()
  await expect(page.getByTestId('fee-amount')).toHaveText('£30.00')
  await fee.uncheck()
  await expect(fee).not.toBeChecked()
  await expect(page.getByTestId('fee-amount')).toHaveText('£0.00')
  await expect(page.getByTestId('pool-total')).toHaveText('£1,500.00')
  await expect(page.getByTestId('per-point')).toHaveText('£63.16')
  await expectShares(page, FEE_OFF_SHARES)
  await expect(page.getByTestId('sum-shares')).toHaveText('£1,500.00')
  await fee.check()
  await expect(fee).toBeChecked()
  await expect(page.getByTestId('fee-amount')).toHaveText('£30.00')
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await expect(page.getByTestId('per-point')).toHaveText('£61.89')
  await expectShares(page, DEFAULT_SHARES)
})

test('F2 invalid row: a non-0.5 or out-of-range hour shows the hint, badge and is excluded from the split', async ({ page }) => {
  await openPool(page)
  const bea = row(page, 'bea')
  const hours = bea.getByTestId('hours-input')
  await hours.fill('4.25')
  await expect(bea.getByTestId('hour-error')).toHaveText(HOUR_ERROR)
  await expect(bea.getByTestId('row-badge')).toHaveText('待修正')
  await expect(bea).toHaveClass(/is-invalid/)
  await expect(hours).toHaveAttribute('aria-invalid', 'true')
  await expect(bea.getByTestId('points')).toHaveText('—')
  await expect(bea.getByTestId('share')).toHaveText('—')
  await expect(page.getByTestId('invalid-count')).toHaveText('待修正 1 行')
  await expect(page.getByTestId('total-points')).toHaveText('21.75')
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await expect(page.getByTestId('sum-shares')).toHaveText('£1,470.00')
  const shares = await shareCells(page).allTextContents()
  expect(shares[3]).toBe('—')
  const allocated = shares.filter((text) => text.startsWith('£')).map(pence).reduce((sum, value) => sum + value, 0)
  expect(allocated).toBe(147000)
  await hours.fill('13')
  await expect(bea.getByTestId('hour-error')).toHaveText(HOUR_ERROR)
  await expect(page.getByTestId('invalid-count')).toHaveText('待修正 1 行')
  await expect(bea.getByTestId('share')).toHaveText('—')
  await hours.fill('0.3')
  await expect(bea.getByTestId('hour-error')).toHaveText(HOUR_ERROR)
  await expect(page.getByTestId('invalid-count')).toHaveText('待修正 1 行')
})

test('F3 correction: fixing an invalid hour clears the warning and restores the exact default split', async ({ page }) => {
  await openPool(page)
  const bea = row(page, 'bea')
  const hours = bea.getByTestId('hours-input')
  await hours.fill('13')
  await expect(bea.getByTestId('hour-error')).toHaveText(HOUR_ERROR)
  await expect(page.getByTestId('invalid-count')).toHaveText('待修正 1 行')
  await hours.fill('4')
  await expect(bea.getByTestId('hour-error')).toHaveCount(0)
  await expect(bea.getByTestId('row-badge')).toHaveCount(0)
  await expect(bea).not.toHaveClass(/is-invalid/)
  await expect(hours).toHaveAttribute('aria-invalid', 'false')
  await expect(page.getByTestId('invalid-count')).toHaveText('待修正 0 行')
  await expect(bea.getByTestId('points')).toHaveText('2')
  await expect(bea.getByTestId('share')).toHaveText('£123.79')
  await expect(page.getByTestId('total-points')).toHaveText('23.75')
  await expectShares(page, DEFAULT_SHARES)
  await expect(page.getByTestId('sum-shares')).toHaveText('£1,470.00')
})

test('F4 persistence: edited amounts, fee switch and staff hours survive a full reload', async ({ page }) => {
  await openPool(page)
  await page.getByTestId('card-input').fill('600')
  await page.getByTestId('cash-input').fill('100')
  await page.getByTestId('fee-toggle').uncheck()
  await row(page, 'bea').getByTestId('hours-input').fill('2')
  await expect(page.getByTestId('pool-total')).toHaveText('£700.00')
  await expect(page.getByTestId('total-points')).toHaveText('22.75')
  await page.reload()
  await expect(page.getByTestId('pool-page')).toBeVisible()
  await expect(page.getByTestId('card-input')).toHaveValue('600')
  await expect(page.getByTestId('cash-input')).toHaveValue('100')
  await expect(page.getByTestId('fee-toggle')).not.toBeChecked()
  await expect(row(page, 'bea').getByTestId('hours-input')).toHaveValue('2')
  await expect(row(page, 'nell').getByTestId('hours-input')).toHaveValue('6')
  await expect(page.getByTestId('pool-total')).toHaveText('£700.00')
  await expect(page.getByTestId('fee-amount')).toHaveText('£0.00')
  await expect(page.getByTestId('total-points')).toHaveText('22.75')
  const stored = await page.evaluate((key) => localStorage.getItem(key), POOL_KEY)
  expect(stored).not.toBeNull()
  const parsed = JSON.parse(stored!) as { cardTips: string; cashTips: string; feeEnabled: boolean; staff: { id: string; role: string; hours: string }[] }
  expect(parsed.cardTips).toBe('600')
  expect(parsed.cashTips).toBe('100')
  expect(parsed.feeEnabled).toBe(false)
  expect(parsed.staff.find((member) => member.id === 'bea')).toEqual({ id: 'bea', role: 'barback', hours: '2' })
  expect(parsed.staff.find((member) => member.id === 'nell')).toEqual({ id: 'nell', role: 'bartender', hours: '6' })
})

test('F5 reset: the reset button restores the sample night, the form and the stored state', async ({ page }) => {
  await openPool(page)
  await page.getByTestId('card-input').fill('600')
  await page.getByTestId('fee-toggle').uncheck()
  await row(page, 'bea').getByTestId('hours-input').fill('2')
  await row(page, 'nell').getByTestId('role-select').selectOption('host')
  await expect(page.getByTestId('pool-total')).toHaveText('£900.00')
  await page.getByTestId('reset-btn').click()
  await expect(page.getByTestId('card-input')).toHaveValue('1200')
  await expect(page.getByTestId('cash-input')).toHaveValue('300')
  await expect(page.getByTestId('fee-toggle')).toBeChecked()
  for (const [id, hours] of [['nell', '6'], ['kit', '5.5'], ['ravi', '5'], ['bea', '4'], ['hugo', '5'], ['ines', '3']]) {
    await expect(row(page, id).getByTestId('hours-input')).toHaveValue(hours)
  }
  await expect(row(page, 'nell').getByTestId('role-select')).toHaveValue('bartender')
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await expect(page.getByTestId('fee-amount')).toHaveText('£30.00')
  await expect(page.getByTestId('total-points')).toHaveText('23.75')
  await expect(page.getByTestId('per-point')).toHaveText('£61.89')
  await expect(page.getByTestId('invalid-count')).toHaveText('待修正 0 行')
  await expectShares(page, DEFAULT_SHARES)
  const parsed = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), POOL_KEY)
  expect(parsed).not.toBeNull()
  expect(parsed.cardTips).toBe('1200')
  expect(parsed.cashTips).toBe('300')
  expect(parsed.feeEnabled).toBe(true)
  expect(parsed.staff).toEqual([
    { id: 'nell', role: 'bartender', hours: '6' },
    { id: 'kit', role: 'server', hours: '5.5' },
    { id: 'ravi', role: 'server', hours: '5' },
    { id: 'bea', role: 'barback', hours: '4' },
    { id: 'hugo', role: 'kitchen', hours: '5' },
    { id: 'ines', role: 'host', hours: '3' },
  ])
})

test('Q1 default pool: £1,470.00, fee £30.00, 23.75 points and £61.89 per point', async ({ page }) => {
  await openPool(page)
  await expect(page.getByTestId('card-input')).toHaveValue('1200')
  await expect(page.getByTestId('cash-input')).toHaveValue('300')
  await expect(page.getByTestId('fee-toggle')).toBeChecked()
  await expect(page.getByTestId('fee-amount')).toHaveText('£30.00')
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await expect(page.getByTestId('total-points')).toHaveText('23.75')
  await expect(page.getByTestId('per-point')).toHaveText('£61.89')
})

test('Q2 default shares: six exact amounts in list order and they sum to £1,470.00', async ({ page }) => {
  await openPool(page)
  await expectShares(page, DEFAULT_SHARES)
  await expect(page.getByTestId('sum-shares')).toHaveText('£1,470.00')
  await expect(page.getByTestId('sum-shares-foot')).toHaveText('£1,470.00')
  await expect(page.getByTestId('total-points-foot')).toHaveText('23.75')
  const shares = await shareCells(page).allTextContents()
  const total = shares.map(pence).reduce((sum, value) => sum + value, 0)
  expect(total).toBe(147000)
})

test('Q3 fee off: pool £1,500.00, £63.16 per point and the six largest-remainder shares total exactly', async ({ page }) => {
  await openPool(page)
  await page.getByTestId('fee-toggle').uncheck()
  await expect(page.getByTestId('fee-amount')).toHaveText('£0.00')
  await expect(page.getByTestId('pool-total')).toHaveText('£1,500.00')
  await expect(page.getByTestId('total-points')).toHaveText('23.75')
  await expect(page.getByTestId('per-point')).toHaveText('£63.16')
  await expectShares(page, FEE_OFF_SHARES)
  await expect(page.getByTestId('sum-shares')).toHaveText('£1,500.00')
  const shares = await shareCells(page).allTextContents()
  expect(shares.map(pence).reduce((sum, value) => sum + value, 0)).toBe(150000)
})

test('Q4 Bea at 2h: 22.75 points, £64.62 per point and exact shares [387.69, 355.38, 323.08, 64.62, 242.31, 96.92]', async ({ page }) => {
  await openPool(page)
  await row(page, 'bea').getByTestId('hours-input').fill('2')
  await expect(page.getByTestId('total-points')).toHaveText('22.75')
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await expect(page.getByTestId('per-point')).toHaveText('£64.62')
  await expect(row(page, 'bea').getByTestId('points')).toHaveText('1')
  await expectShares(page, BEA_TWO_HOURS_SHARES)
  await expect(page.getByTestId('sum-shares')).toHaveText('£1,470.00')
  const shares = await shareCells(page).allTextContents()
  expect(shares.map(pence).reduce((sum, value) => sum + value, 0)).toBe(147000)
})

test('Q5 Nell as Barback: 20.75 points, £70.84 per point and exact shares [212.53, 389.64, 354.22, 141.69, 265.66, 106.26]', async ({ page }) => {
  await openPool(page)
  await row(page, 'nell').getByTestId('role-select').selectOption('barback')
  await expect(row(page, 'nell').getByTestId('role-select')).toHaveValue('barback')
  await expect(row(page, 'nell').getByTestId('points')).toHaveText('3')
  await expect(page.getByTestId('total-points')).toHaveText('20.75')
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await expect(page.getByTestId('per-point')).toHaveText('£70.84')
  await expectShares(page, NELL_BARBACK_SHARES)
  await expect(page.getByTestId('sum-shares')).toHaveText('£1,470.00')
  const shares = await shareCells(page).allTextContents()
  expect(shares.map(pence).reduce((sum, value) => sum + value, 0)).toBe(147000)
})

test('Extras: copy button writes the full 11-line split table and announces success', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          ;(window as unknown as { __splitpotCopied?: string }).__splitpotCopied = text
        },
      },
    })
  })
  await openPool(page)
  await page.getByTestId('copy-btn').click()
  await expect(page.getByTestId('copy-status')).toHaveText('已复制分摊表')
  await expect(page.getByTestId('copy-status')).toHaveAttribute('data-state', 'ok')
  const copied = await page.evaluate(() => (window as unknown as { __splitpotCopied?: string }).__splitpotCopied)
  const expected = [
    'Splitpot — night split',
    'Pool: £1,470.00 | Card fee: £30.00 | Total points: 23.75',
    '',
    'Nell Abara | Bartender | 6h | 6 pts | £371.37',
    'Kit Sorensen | Server | 5.5h | 5.5 pts | £340.42',
    'Ravi Menon | Server | 5h | 5 pts | £309.47',
    'Bea Lindqvist | Barback | 4h | 2 pts | £123.79',
    'Hugo Traoré | Kitchen | 5h | 3.75 pts | £232.11',
    'Ines Duarte | Host | 3h | 1.5 pts | £92.84',
    '',
    'Total allocated: £1,470.00',
  ].join('\n')
  expect(copied).toBe(expected)
})

test('Extras: an empty or negative amount shows the Chinese hint, dashes the pool and recovers on fix', async ({ page }) => {
  await openPool(page)
  const card = page.getByTestId('card-input')
  const cardError = page.locator('[data-testid="amount-error"][data-field="card"]')
  await card.fill('-5')
  await expect(cardError).toHaveText(AMOUNT_ERROR)
  await expect(card).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByTestId('fee-amount')).toHaveText('—')
  await expect(page.getByTestId('pool-total')).toHaveText('—')
  await expect(page.getByTestId('per-point')).toHaveText('—')
  await expect(page.getByTestId('sum-shares')).toHaveText('—')
  await expectShares(page, ['—', '—', '—', '—', '—', '—'])
  await card.fill('')
  await expect(cardError).toHaveText(AMOUNT_ERROR)
  await expect(page.getByTestId('pool-total')).toHaveText('—')
  await card.fill('1200')
  await expect(cardError).toHaveCount(0)
  await expect(card).toHaveAttribute('aria-invalid', 'false')
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await expect(page.getByTestId('fee-amount')).toHaveText('£30.00')
  await expect(page.getByTestId('per-point')).toHaveText('£61.89')
  await expect(page.getByTestId('sum-shares')).toHaveText('£1,470.00')
  await expectShares(page, DEFAULT_SHARES)
})

test('Extras: corrupt or wrong-version saved data falls back to the sample night', async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('splitpot-night', '{broken json')
    } catch {
      // Storage may be unavailable before the first document; the reload below retries.
    }
  })
  await page.goto('/#/pool')
  await expect(page.getByTestId('pool-page')).toBeVisible()
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await expect(page.getByTestId('card-input')).toHaveValue('1200')
  await expect(page.getByTestId('fee-toggle')).toBeChecked()
  await expectShares(page, DEFAULT_SHARES)
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ version: 2, cardTips: '5' })), POOL_KEY)
  await page.reload()
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await expect(page.getByTestId('card-input')).toHaveValue('1200')
  await expectShares(page, DEFAULT_SHARES)
})

test('Extras: links use hash routing, deep links survive reload and the header CTA switches pages without a page load', async ({ page }) => {
  await openHome(page)
  await page.evaluate(() => { (window as unknown as { __routeMarker?: string }).__routeMarker = 'kept' })
  await page.getByTestId('hero-primary').click()
  await expect(page.getByTestId('pool-page')).toBeVisible()
  await expect(page.getByTestId('landing-page')).toHaveCount(0)
  expect(new URL(page.url()).hash).toBe('#/pool')
  expect(await page.evaluate(() => (window as unknown as { __routeMarker?: string }).__routeMarker)).toBe('kept')
  await expect(page.getByTestId('header-cta')).toHaveText('Back to overview')
  await page.getByTestId('header-cta').click()
  await expect(page.getByTestId('landing-page')).toBeVisible()
  await expect(page.getByTestId('pool-page')).toHaveCount(0)
  expect(new URL(page.url()).hash).toBe('#/')
  expect(await page.evaluate(() => (window as unknown as { __routeMarker?: string }).__routeMarker)).toBe('kept')
  await page.goBack()
  await expect(page.getByTestId('pool-page')).toBeVisible()
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await page.reload()
  await expect(page.getByTestId('pool-page')).toBeVisible()
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
})

test('Visual captures: screenshots for README and VERIFY', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openHome(page)
  await page.screenshot({ path: path.join(SHOTS_DIR, '01-home-1440.png'), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await expect(page.getByTestId('landing-page')).toBeVisible()
  await page.screenshot({ path: path.join(SHOTS_DIR, '02-home-390.png'), fullPage: true })
  await page.goto('/#/pool')
  await expect(page.getByTestId('pool-page')).toBeVisible()
  await page.screenshot({ path: path.join(SHOTS_DIR, '04-pool-390.png'), fullPage: true })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.reload()
  await expect(page.getByTestId('pool-page')).toBeVisible()
  await page.screenshot({ path: path.join(SHOTS_DIR, '03-pool-1440.png'), fullPage: true })
  const bea = row(page, 'bea')
  await bea.getByTestId('hours-input').fill('4.25')
  await expect(bea.getByTestId('hour-error')).toHaveText(HOUR_ERROR)
  await page.screenshot({ path: path.join(SHOTS_DIR, '05-pool-invalid-1440.png'), fullPage: true })
  await page.getByTestId('reset-btn').click()
  await expect(page.getByTestId('pool-total')).toHaveText('£1,470.00')
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => undefined,
      },
    })
  })
  await page.reload()
  await expect(page.getByTestId('pool-page')).toBeVisible()
  await page.getByTestId('copy-btn').click()
  await expect(page.getByTestId('copy-status')).toHaveText('已复制分摊表')
  await page.screenshot({ path: path.join(SHOTS_DIR, '06-pool-copied-1440.png') })
})
