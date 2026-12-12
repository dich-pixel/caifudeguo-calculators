// caifu 丐版财富自由计算器 — calculation core. Copyright (C) 2026 Rich Dr (caifudeguo.de). AGPL-3.0-only.
//
// Pure functions, no DOM. compute() reproduces berechneAlles() of the original calculator on
// caifudeguo.de (test/fixtures/original-inline.js) operation by operation, including the
// "parseFloat(value) || default" fallbacks, n = Frührente − Alter + 1 and the de-DE formatting.
// The only addition is the Rentenwert input (original: hard-coded 37.6); with "37.6" the result
// is identical. The golden test checks this for tens of thousands of inputs.

export const FIELD_IDS = [
  'monatliche_ausgaben',
  'fruehrente_alter',
  'renten_alter',
  'entgeltpunkte',
  'rentenwert',
  'ausgaben_b',
  'rente_b',
  'luecke_c',
  'entnahmerate',
  'fondsA_val',
  'fondsB_val',
  'rendite',
  'alter_jetzt',
  'fruehrente_alter2',
  'renten_alter2',
] as const

export type FieldId = (typeof FIELD_IDS)[number]
/** Raw input values exactly as an <input type="number"> reports them (`.value`, a string). */
export type RawInputs = Record<FieldId, string>

export interface FieldSpec {
  /** Default value shown in the field (original HTML value attribute). */
  value: string
  /** HTML min / max / step of the original field (advisory: the original never enforced them). */
  min?: number
  max?: number
  step: number
  /** Number the original used when parseFloat(value) was NaN or 0 (`|| x`). */
  fallback: number
  /** 1..5: the step the field belongs to. */
  step_no: 1 | 2 | 3 | 4 | 5
}

export const ORIGINAL_RENTENWERT = 37.6

export const FIELDS: Record<FieldId, FieldSpec> = {
  monatliche_ausgaben: { value: '2500', min: 0, step: 100, fallback: 0, step_no: 1 },
  fruehrente_alter: { value: '55', min: 40, max: 66, step: 1, fallback: 55, step_no: 1 },
  renten_alter: { value: '67', min: 60, max: 75, step: 1, fallback: 67, step_no: 1 },
  entgeltpunkte: { value: '50', min: 0, max: 150, step: 1, fallback: 0, step_no: 2 },
  // New field (Rich, 2026-12-13). Fallback 37.6 = the value the original hard-coded.
  rentenwert: { value: '37.6', min: 0, step: 0.01, fallback: ORIGINAL_RENTENWERT, step_no: 2 },
  ausgaben_b: { value: '2500', min: 0, step: 100, fallback: 0, step_no: 3 },
  rente_b: { value: '1880', min: 0, step: 10, fallback: 0, step_no: 3 },
  luecke_c: { value: '620', min: 0, step: 10, fallback: 0, step_no: 4 },
  entnahmerate: { value: '3', min: 1, max: 10, step: 0.1, fallback: 3, step_no: 4 },
  fondsA_val: { value: '360000', min: 0, step: 1000, fallback: 0, step_no: 5 },
  fondsB_val: { value: '248000', min: 0, step: 1000, fallback: 0, step_no: 5 },
  rendite: { value: '5', min: 0.1, max: 20, step: 0.1, fallback: 5, step_no: 5 },
  alter_jetzt: { value: '30', min: 18, max: 64, step: 1, fallback: 30, step_no: 5 },
  fruehrente_alter2: { value: '55', min: 40, max: 66, step: 1, fallback: 55, step_no: 5 },
  renten_alter2: { value: '67', min: 60, max: 75, step: 1, fallback: 67, step_no: 5 },
}

export function defaultInputs(): RawInputs {
  const out = {} as RawInputs
  for (const id of FIELD_IDS)
    out[id] = FIELDS[id].value
  return out
}

/** The original's `parseFloat(x) || d`. */
export function num(raw: string, d: number): number {
  return Number.parseFloat(raw) || d
}

export type Branch = 'annuity' | 'zero-return' | 'none'

export interface Result {
  // step 1
  ausgaben: number
  fruhAlter: number
  renteAlter: number
  fondsA: number
  // step 2
  ep: number
  rentenwert: number
  rente: number
  // step 3
  ausgaben_b: number
  rente_b: number
  luecke: number
  // step 4
  luecke_c: number
  entnahmerate: number
  fondsB: number
  // step 5
  fA: number
  fB: number
  rendite: number
  alterJetzt: number
  fruehAlter2: number
  renteAlter2: number
  n: number
  m: number
  branch: Branch
  jahrA: number
  jahrB: number
  monA: number
  monB: number
  total: number
}

export function compute(raw: RawInputs): Result {
  // Step 1: Fonds A
  const ausgaben = num(raw.monatliche_ausgaben, 0)
  const fruhAlter = num(raw.fruehrente_alter, 55)
  const renteAlter = num(raw.renten_alter, 67)
  const fondsA = ausgaben * 12 * (renteAlter - fruhAlter)

  // Step 2: Gesetzliche Rente (original: ep * 37.6)
  const ep = num(raw.entgeltpunkte, 0)
  const rentenwert = num(raw.rentenwert, ORIGINAL_RENTENWERT)
  const rente = ep * rentenwert

  // Step 3: Rentenlücke
  const ausgaben_b = num(raw.ausgaben_b, 0)
  const rente_b = num(raw.rente_b, 0)
  const luecke = ausgaben_b - rente_b

  // Step 4: Fonds B
  const luecke_c = num(raw.luecke_c, 0)
  const entnahmerate = num(raw.entnahmerate, 3) / 100
  const fondsB = entnahmerate > 0 ? (luecke_c * 12) / entnahmerate : 0

  // Step 5: Sparraten
  const fA = num(raw.fondsA_val, 0)
  const fB = num(raw.fondsB_val, 0)
  const rendite = num(raw.rendite, 5) / 100
  const alterJetzt = num(raw.alter_jetzt, 30)
  const fruehAlter2 = num(raw.fruehrente_alter2, 55)
  const renteAlter2 = num(raw.renten_alter2, 67)

  const n = fruehAlter2 - alterJetzt + 1 // Sparjahre bis Frührente (inklusive)
  const m = renteAlter2 - fruehAlter2 // Jahre Frührente -> gesetzl. Rente

  let jahrA = 0
  let jahrB = 0
  let branch: Branch = 'none'
  if (n > 0 && rendite > 0) {
    // eslint-disable-next-line prefer-exponentiation-operator -- keep Math.pow exactly as the original
    const sinkingFundFactor = Math.pow(1 + rendite, n) - 1
    jahrA = fA * rendite / sinkingFundFactor
    // eslint-disable-next-line prefer-exponentiation-operator -- keep Math.pow exactly as the original
    jahrB = fB * rendite / (sinkingFundFactor * Math.pow(1 + rendite, m))
    branch = 'annuity'
  }
  else if (n > 0) {
    jahrA = fA / n
    jahrB = fB / (n + m)
    branch = 'zero-return'
  }

  const monA = jahrA / 12
  const monB = jahrB / 12
  const total = monA + monB

  return {
    ausgaben,
    fruhAlter,
    renteAlter,
    fondsA,
    ep,
    rentenwert,
    rente,
    ausgaben_b,
    rente_b,
    luecke,
    luecke_c,
    entnahmerate,
    fondsB,
    fA,
    fB,
    rendite,
    alterJetzt,
    fruehAlter2,
    renteAlter2,
    n,
    m,
    branch,
    jahrA,
    jahrB,
    monA,
    monB,
    total,
  }
}

/** The original's fmt(): de-DE grouping, fixed decimals, "—" for NaN / ±Infinity. */
export function fmt(val: number, decimals = 0): string {
  if (!Number.isFinite(val))
    return '—'
  return val.toLocaleString('de-DE', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

/** Display strings, keyed by the element ids of the original (sum_total without its unit suffix). */
export interface Display {
  res_fondsA: string
  res_rente: string
  res_luecke: string
  res_fondsB: string
  res_jahrA: string
  res_monA: string
  res_jahrB: string
  res_monB: string
  sum_fondsA: string
  sum_fondsB: string
  sum_monA: string
  sum_monB: string
  sum_total: string
}

export function display(r: Result): Display {
  return {
    res_fondsA: fmt(r.fondsA),
    res_rente: fmt(r.rente, 2),
    res_luecke: fmt(r.luecke, 2),
    res_fondsB: fmt(r.fondsB),
    res_jahrA: fmt(r.jahrA, 0),
    res_monA: fmt(r.monA, 0),
    res_jahrB: fmt(r.jahrB, 0),
    res_monB: fmt(r.monB, 0),
    sum_fondsA: fmt(r.fA),
    sum_fondsB: fmt(r.fB),
    sum_monA: fmt(r.monA, 0),
    sum_monB: fmt(r.monB, 0),
    sum_total: fmt(r.total, 0),
  }
}

/** Fields whose value was replaced by the original's default (`|| x` with x ≠ 0): empty, 0 or unparsable. */
export function fallbacksUsed(raw: RawInputs): FieldId[] {
  return FIELD_IDS.filter(id => FIELDS[id].fallback !== 0 && !Number.parseFloat(raw[id]))
}
