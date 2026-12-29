import { computePool, type PoolInput, type PoolResult } from './splitpot'

export type ViewRow = PoolResult['rows'][number] & {
  hoursRaw: string
}

export interface PoolView extends Omit<PoolResult, 'rows'> {
  rows: ViewRow[]
}

/** Combine computed values with the raw input strings the form controls bind to. */
export function buildView(input: PoolInput): PoolView {
  const result = computePool(input)
  return {
    ...result,
    rows: result.rows.map((row, index) => ({
      ...row,
      hoursRaw: input.staff[index]?.hours ?? '',
    })),
  }
}
