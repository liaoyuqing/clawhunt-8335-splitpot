// Splitpot domain logic. All money is handled in integer pence, and points in
// units of 1/200 of a point, so no rounding drift can enter the split.

export type RoleKey = 'bartender' | 'server' | 'kitchen' | 'barback' | 'host'

export interface Role {
  key: RoleKey
  label: string
  factor: number
  factorHundredths: number
}

export const ROLES: readonly Role[] = [
  { key: 'bartender', label: 'Bartender', factor: 1, factorHundredths: 100 },
  { key: 'server', label: 'Server', factor: 1, factorHundredths: 100 },
  { key: 'kitchen', label: 'Kitchen', factor: 0.75, factorHundredths: 75 },
  { key: 'barback', label: 'Barback', factor: 0.5, factorHundredths: 50 },
  { key: 'host', label: 'Host', factor: 0.5, factorHundredths: 50 },
]

export const ROLE_KEYS: readonly RoleKey[] = ROLES.map((role) => role.key)

export const STORAGE_KEY = 'splitpot-night'
export const STORAGE_VERSION = 1
export const CARD_FEE_RATE = 0.025
export const MAX_HOURS = 12
export const HOURS_STEP = 0.5
export const HOUR_ERROR = '请输入 0–12 的小时数（0.5 为步进）'
export const AMOUNT_ERROR = '请输入不小于 0 的金额'
export const EMPTY_VALUE = '—'

export interface StaffSeed { id: string; name: string; role: RoleKey; hours: number }
export interface StaffMember { id: string; name: string; role: RoleKey; hours: string }

export interface PoolInput {
  version: number
  cardTips: string
  cashTips: string
  feeEnabled: boolean
  staff: StaffMember[]
}

export const STAFF_SEEDS: readonly StaffSeed[] = [
  { id: 'nell', name: 'Nell Abara', role: 'bartender', hours: 6 },
  { id: 'kit', name: 'Kit Sorensen', role: 'server', hours: 5.5 },
  { id: 'ravi', name: 'Ravi Menon', role: 'server', hours: 5 },
  { id: 'bea', name: 'Bea Lindqvist', role: 'barback', hours: 4 },
  { id: 'hugo', name: 'Hugo Traoré', role: 'kitchen', hours: 5 },
  { id: 'ines', name: 'Ines Duarte', role: 'host', hours: 3 },
]

export function roleByKey(key: RoleKey): Role {
  return ROLES.find((role) => role.key === key) ?? ROLES[0]
}

export function createDefaultInput(): PoolInput {
  return {
    version: STORAGE_VERSION,
    cardTips: '1200',
    cashTips: '300',
    feeEnabled: true,
    staff: STAFF_SEEDS.map((seed) => ({
      id: seed.id,
      name: seed.name,
      role: seed.role,
      hours: String(seed.hours),
    })),
  }
}

/** Parse a money field into integer pence. Only non-negative values with at most two decimals are valid. */
export function parseAmountPence(raw: string): number | null {
  const value = String(raw).trim()
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null
  const [whole, fraction = ''] = value.split('.')
  const pence = Number(whole) * 100 + Number((fraction + '00').slice(0, 2))
  return Number.isSafeInteger(pence) ? pence : null
}

/** Parse hours: 0 to 12 inclusive, in steps of 0.5. Returns hours or null. */
export function parseHours(raw: string): number | null {
  const value = String(raw).trim()
  if (!/^\d+(\.\d+)?$/.test(value)) return null
  const hours = Number(value)
  if (!Number.isFinite(hours) || hours < 0 || hours > MAX_HOURS) return null
  const steps = hours / HOURS_STEP
  if (Math.abs(steps - Math.round(steps)) > 1e-9) return null
  return Math.round(steps) * HOURS_STEP
}

export function formatPence(pence: number): string {
  const negative = pence < 0
  const abs = Math.abs(pence)
  const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const fraction = String(abs % 100).padStart(2, '0')
  return `${negative ? '-' : ''}£${whole}.${fraction}`
}

export function formatHours(hours: number): string {
  return String(hours)
}

/** Format point units (1/200 point) with at most three decimals and no trailing zeros. */
export function formatPoints(units: number): string {
  const text = (units / 200).toFixed(3)
  return text.replace(/\.?0+$/, '') || '0'
}

export interface AllocationEntry { id: string; units: number }

/**
 * Largest-remainder allocation in integer pence.
 * Every share is floored first; leftover pennies go to the largest fractional
 * remainders. Ties break by higher points, then by original list order.
 * The returned pence always sum exactly to poolPence when total units > 0.
 */
export function allocateShares(poolPence: number, entries: AllocationEntry[]): Map<string, number> {
  const result = new Map<string, number>()
  const totalUnits = entries.reduce((sum, entry) => sum + entry.units, 0)
  for (const entry of entries) result.set(entry.id, 0)
  if (totalUnits <= 0 || poolPence <= 0) return result

  const total = BigInt(totalUnits)
  const pool = BigInt(poolPence)
  const rows = entries.map((entry, index) => {
    const numerator = pool * BigInt(entry.units)
    const floor = Number(numerator / total)
    const remainder = numerator % total
    result.set(entry.id, floor)
    return { id: entry.id, units: entry.units, index, remainder }
  })
  let centsLeft = poolPence - rows.reduce((sum, row) => sum + (result.get(row.id) ?? 0), 0)
  const ranked = [...rows].sort((a, b) => {
    if (a.remainder !== b.remainder) return a.remainder > b.remainder ? -1 : 1
    if (a.units !== b.units) return b.units - a.units
    return a.index - b.index
  })
  for (const row of ranked) {
    if (centsLeft <= 0) break
    result.set(row.id, (result.get(row.id) ?? 0) + 1)
    centsLeft -= 1
  }
  return result
}

export interface PoolRow {
  id: string
  name: string
  role: RoleKey
  roleLabel: string
  factor: number
  hours: number | null
  hoursText: string
  hoursValid: boolean
  hoursError: string | null
  pointsUnits: number | null
  pointsText: string
  sharePence: number | null
  shareText: string
}

export interface PoolResult {
  feeEnabled: boolean
  cardPence: number | null
  cashPence: number | null
  cardError: string | null
  cashError: string | null
  invalidRows: number
  feePence: number | null
  feeText: string
  poolPence: number | null
  poolText: string
  totalPointsUnits: number
  totalPointsText: string
  perPointPence: number | null
  perPointText: string
  sumSharesPence: number | null
  sumSharesText: string
  rows: PoolRow[]
}

function roundHalfUp(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator))
}

export function computePool(input: PoolInput): PoolResult {
  const cardPence = parseAmountPence(input.cardTips)
  const cashPence = parseAmountPence(input.cashTips)
  const cardError = cardPence === null ? AMOUNT_ERROR : null
  const cashError = cashPence === null ? AMOUNT_ERROR : null

  const rows: PoolRow[] = input.staff.map((member) => {
    const role = roleByKey(member.role)
    const hours = parseHours(member.hours)
    const hoursValid = hours !== null
    const pointsUnits = hoursValid ? Math.round(hours * 2) * role.factorHundredths : null
    return {
      id: member.id,
      name: member.name,
      role: role.key,
      roleLabel: role.label,
      factor: role.factor,
      hours,
      hoursText: hoursValid ? formatHours(hours) : EMPTY_VALUE,
      hoursValid,
      hoursError: hoursValid ? null : HOUR_ERROR,
      pointsUnits,
      pointsText: pointsUnits === null ? EMPTY_VALUE : formatPoints(pointsUnits),
      sharePence: null,
      shareText: EMPTY_VALUE,
    }
  })

  const invalidRows = rows.filter((row) => !row.hoursValid).length
  const totalPointsUnits = rows.reduce((sum, row) => sum + (row.pointsUnits ?? 0), 0)
  const amountsValid = cardPence !== null && cashPence !== null
  const feePence = input.feeEnabled
    ? (cardPence === null ? null : roundHalfUp(cardPence * 25, 1000))
    : 0
  const poolPence = amountsValid ? cashPence + cardPence - (feePence ?? 0) : null
  const feeText = feePence === null ? EMPTY_VALUE : formatPence(feePence)
  const poolText = poolPence === null ? EMPTY_VALUE : formatPence(poolPence)
  const totalPointsText = formatPoints(totalPointsUnits)
  const perPointPence = poolPence !== null && totalPointsUnits > 0
    ? roundHalfUp(poolPence * 200, totalPointsUnits)
    : null
  const perPointText = perPointPence === null ? EMPTY_VALUE : formatPence(perPointPence)

  let sumSharesPence: number | null = null
  if (poolPence !== null && totalPointsUnits > 0) {
    const entries = rows
      .filter((row) => row.hoursValid)
      .map((row) => ({ id: row.id, units: row.pointsUnits ?? 0 }))
    const allocation = allocateShares(poolPence, entries)
    for (const row of rows) {
      if (!row.hoursValid) continue
      const pence = allocation.get(row.id) ?? 0
      row.sharePence = pence
      row.shareText = formatPence(pence)
    }
    sumSharesPence = rows.reduce((sum, row) => sum + (row.sharePence ?? 0), 0)
  }
  const sumSharesText = sumSharesPence === null ? EMPTY_VALUE : formatPence(sumSharesPence)

  return {
    feeEnabled: input.feeEnabled,
    cardPence,
    cashPence,
    cardError,
    cashError,
    invalidRows,
    feePence,
    feeText,
    poolPence,
    poolText,
    totalPointsUnits,
    totalPointsText,
    perPointPence,
    perPointText,
    sumSharesPence,
    sumSharesText,
    rows,
  }
}

export interface ScenarioOverride {
  feeEnabled?: boolean
  cardTips?: string
  cashTips?: string
  staff?: Record<string, { hours?: string; role?: RoleKey }>
}

export function applyOverrides(base: PoolInput, overrides: ScenarioOverride): PoolInput {
  const next: PoolInput = { ...base, staff: base.staff.map((member) => ({ ...member })) }
  if (typeof overrides.feeEnabled === 'boolean') next.feeEnabled = overrides.feeEnabled
  if (typeof overrides.cardTips === 'string') next.cardTips = overrides.cardTips
  if (typeof overrides.cashTips === 'string') next.cashTips = overrides.cashTips
  for (const [id, patch] of Object.entries(overrides.staff ?? {})) {
    const member = next.staff.find((row) => row.id === id)
    if (!member) continue
    if (patch.hours !== undefined) member.hours = patch.hours
    if (patch.role !== undefined) member.role = patch.role
  }
  return next
}

export function normalizeInput(value: unknown): PoolInput | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  if (candidate.version !== STORAGE_VERSION) return null
  if (typeof candidate.cardTips !== 'string' || typeof candidate.cashTips !== 'string') return null
  if (typeof candidate.feeEnabled !== 'boolean') return null
  if (!Array.isArray(candidate.staff) || candidate.staff.length !== STAFF_SEEDS.length) return null
  const found = new Map<string, { role: RoleKey; hours: string }>()
  for (const raw of candidate.staff) {
    if (!raw || typeof raw !== 'object') return null
    const row = raw as Record<string, unknown>
    if (typeof row.id !== 'string' || typeof row.hours !== 'string' || typeof row.role !== 'string') return null
    if (!ROLE_KEYS.includes(row.role as RoleKey)) return null
    if (!STAFF_SEEDS.some((seed) => seed.id === row.id) || found.has(row.id)) return null
    found.set(row.id, { role: row.role as RoleKey, hours: row.hours })
  }
  if (found.size !== STAFF_SEEDS.length) return null
  return {
    version: STORAGE_VERSION,
    cardTips: candidate.cardTips,
    cashTips: candidate.cashTips,
    feeEnabled: candidate.feeEnabled,
    staff: STAFF_SEEDS.map((seed) => {
      const row = found.get(seed.id)
      return { id: seed.id, name: seed.name, role: row!.role, hours: row!.hours }
    }),
  }
}

export function serializeInput(input: PoolInput): string {
  return JSON.stringify({
    version: STORAGE_VERSION,
    cardTips: input.cardTips,
    cashTips: input.cashTips,
    feeEnabled: input.feeEnabled,
    staff: input.staff.map((member) => ({ id: member.id, role: member.role, hours: member.hours })),
  })
}

export function loadInput(raw: string | null): PoolInput {
  if (!raw) return createDefaultInput()
  try {
    const parsed = normalizeInput(JSON.parse(raw))
    return parsed ?? createDefaultInput()
  } catch {
    return createDefaultInput()
  }
}

export function saveInput(storage: Pick<Storage, 'setItem'>, input: PoolInput): void {
  storage.setItem(STORAGE_KEY, serializeInput(input))
}

export function loadFromStorage(storage: Pick<Storage, 'getItem'>): PoolInput {
  return loadInput(storage.getItem(STORAGE_KEY))
}

export function buildShareText(result: PoolResult): string {
  const lines = ['Splitpot — night split']
  lines.push(`Pool: ${result.poolText} | Card fee: ${result.feeText} | Total points: ${result.totalPointsText}`)
  lines.push('')
  for (const row of result.rows) {
    const hours = row.hoursValid ? `${row.hoursText}h` : EMPTY_VALUE
    lines.push(`${row.name} | ${row.roleLabel} | ${hours} | ${row.pointsText} pts | ${row.shareText}`)
  }
  lines.push('')
  lines.push(`Total allocated: ${result.sumSharesText}`)
  return lines.join('\n')
}
