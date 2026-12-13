// Presentation helpers on top of the core. They never change compute() results. AGPL-3.0-only.
import type { FieldId, RawInputs, Result } from './calc'
import { compute, FIELD_IDS, FIELDS } from './calc'

export type WarningId = 'frueh-ge-rente' | 'n-nonpos' | 'n-one' | 'luecke-neg' | 'rendite-neg' | 'range' | 'mismatch'
export interface SoftWarning { id: WarningId, field?: FieldId, params?: Record<string, number> }

/** Linked fields: target field <- value derived from an earlier step. */
export const LINKS: Record<string, { from: number, get: (raw: RawInputs, r: Result) => string }> = {
  ausgaben_b: { from: 1, get: raw => raw.monatliche_ausgaben },
  rente_b: { from: 2, get: (_raw, r) => round2(r.rente) },
  luecke_c: { from: 3, get: (_raw, r) => round2(r.luecke) },
  fondsA_val: { from: 1, get: (_raw, r) => round2(r.fondsA) },
  fondsB_val: { from: 4, get: (_raw, r) => round2(r.fondsB) },
  fruehrente_alter2: { from: 1, get: raw => raw.fruehrente_alter },
  renten_alter2: { from: 1, get: raw => raw.renten_alter },
}

export function round2(x: number): string {
  if (!Number.isFinite(x))
    return ''
  const v = Math.round(x * 100) / 100
  return String(Object.is(v, -0) ? 0 : v)
}

/** Fills linked fields (those in `linked`) from upstream results. Pure. */
export function applyLinks(raw: RawInputs, linked: ReadonlySet<string>): RawInputs {
  const out = { ...raw }
  for (let i = 0; i < 4; i++) {
    const r = compute(out)
    for (const [id, link] of Object.entries(LINKS)) {
      if (linked.has(id))
        out[id as FieldId] = link.get(out, r)
    }
  }
  return out
}

export function softWarnings(raw: RawInputs, r: Result, linked: ReadonlySet<string>): SoftWarning[] {
  const w: SoftWarning[] = []
  if (r.renteAlter - r.fruhAlter <= 0)
    w.push({ id: 'frueh-ge-rente', field: 'fruehrente_alter' })
  if (r.n <= 0)
    w.push({ id: 'n-nonpos', field: 'alter_jetzt' })
  else if (r.n === 1)
    w.push({ id: 'n-one', field: 'alter_jetzt' })
  if (r.luecke < 0)
    w.push({ id: 'luecke-neg', field: 'rente_b' })
  if (r.rendite < 0)
    w.push({ id: 'rendite-neg', field: 'rendite' })
  for (const id of FIELD_IDS) {
    const v = Number.parseFloat(raw[id])
    const f = FIELDS[id]
    if (!Number.isFinite(v))
      continue
    if ((f.min !== undefined && v < f.min) || (f.max !== undefined && v > f.max))
      w.push({ id: 'range', field: id, params: { min: f.min ?? Number.NaN, max: f.max ?? Number.NaN } })
  }
  for (const [id, link] of Object.entries(LINKS)) {
    if (linked.has(id))
      continue
    const want = Number.parseFloat(link.get(raw, r))
    const have = Number.parseFloat(raw[id as FieldId])
    if (Number.isFinite(want) && !(Math.abs(want - (have || 0)) < 0.005))
      w.push({ id: 'mismatch', field: id as FieldId, params: { step: link.from, value: want } })
  }
  return w
}

export interface YearRow { age: number, a: number, b: number, phase: 'save' | 'gap' }

/** Year-end balances implied by the step-5 numbers. Only for whole-year ages; otherwise null. */
export function yearlyBalances(r: Result): YearRow[] | null {
  const { n, m, rendite: q0, jahrA, jahrB, alterJetzt, branch } = r
  if (branch === 'none' || !Number.isInteger(n) || !Number.isInteger(m) || !Number.isInteger(alterJetzt))
    return null
  if (n < 1 || n > 100 || m < 0 || m > 100)
    return null
  const rows: YearRow[] = []
  const q = 1 + q0
  let a = 0
  let b = 0
  for (let k = 0; k < n; k++) {
    if (branch === 'annuity') {
      a = a * q + jahrA
      b = b * q + jahrB
    }
    else {
      a += jahrA
      b += jahrB
    }
    rows.push({ age: alterJetzt + k, a, b, phase: 'save' })
  }
  const a0 = a
  for (let j = 1; j <= m; j++) {
    a = a0 * (1 - j / m)
    b = branch === 'annuity' ? b * q : b + jahrB
    rows.push({ age: alterJetzt + n - 1 + j, a: Math.abs(a) < 1e-9 ? 0 : a, b, phase: 'gap' })
  }
  return rows
}

export interface ScenarioCell { age: number, rate: number, fondsA: number, fondsB: number, total: number, current: boolean }

/**
 * Scenario grid: voluntary-retirement age x withdrawal rate. Each cell re-runs the original chain:
 * step 1 (Fonds A from step-1 expenses), step 4 (Fonds B from the step-4 Rentenlücke) and step 5
 * (current age, legal age and return from step 5). Uses compute() only.
 */
export function scenarios(raw: RawInputs): { ages: number[], rates: number[], cells: ScenarioCell[] } {
  const base = compute(raw)
  const age0 = base.fruehAlter2
  const alt = age0 + 5 < base.renteAlter2 ? age0 + 5 : age0 - 5
  const ages = [...new Set([age0, alt])].sort((x, y) => x - y)
  const rate0 = base.entnahmerate * 100
  const rates = [...new Set([3, 4, Math.round(rate0 * 10) / 10])].sort((x, y) => x - y)
  const cells: ScenarioCell[] = []
  for (const age of ages) {
    for (const rate of rates) {
      const r1 = compute({ ...raw, fruehrente_alter: String(age), renten_alter: String(base.renteAlter2), entnahmerate: String(rate) })
      const r2 = compute({ ...raw, fruehrente_alter2: String(age), fondsA_val: String(r1.fondsA), fondsB_val: String(r1.fondsB), entnahmerate: String(rate) })
      const current = age === age0 && Math.abs(rate - rate0) < 1e-9
      // P4-4: the current cell shows what the overview shows, i.e. the step-5 values actually used
      // (manual edits of Fonds A/B included). With auto-filled values these equal r1/r2. Other cells unchanged.
      if (current)
        cells.push({ age, rate, fondsA: base.fA, fondsB: base.fB, total: base.total, current })
      else
        cells.push({ age, rate, fondsA: r1.fondsA, fondsB: r1.fondsB, total: r2.total, current })
    }
  }
  return { ages, rates, cells }
}
