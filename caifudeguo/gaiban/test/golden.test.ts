import type { RawInputs } from '../src/core/calc'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { compute, defaultInputs, display, FIELD_IDS, FIELDS } from '../src/core/calc'
import { original } from './fixtures/orig_logic.js'

const ORIGINAL_IDS = FIELD_IDS.filter(id => id !== 'rentenwert')
const OUT_IDS = ['res_fondsA', 'res_rente', 'res_luecke', 'res_fondsB', 'res_jahrA', 'res_monA', 'res_jahrB', 'res_monB', 'sum_fondsA', 'sum_fondsB', 'sum_monA', 'sum_monB', 'sum_total'] as const

interface FakeEl { value: string, textContent: string, innerHTML: string }

/** Runs the verbatim original inline script against a minimal fake DOM; returns a runner. */
function loadOriginal(): (raw: RawInputs) => Record<string, string> {
  const src = readFileSync(new URL('./fixtures/original-inline.js', import.meta.url), 'utf8')
  const els: Record<string, FakeEl> = {}
  const get = (id: string): FakeEl => (els[id] ??= { value: '', textContent: '', innerHTML: '' })
  const fakeDocument = {
    getElementById: get,
    querySelector: () => null,
    documentElement: { setAttribute: () => {} },
  }
  const fakeMatchMedia = (): { matches: boolean } => ({ matches: false })
  for (const id of ORIGINAL_IDS)
    get(id).value = FIELDS[id].value
  // eslint-disable-next-line no-new-func -- test harness: execute the untouched original script
  const factory = new Function('document', 'matchMedia', `${src}\nreturn berechneAlles`) as (doc: unknown, mm: unknown) => () => void
  const berechneAlles = factory(fakeDocument, fakeMatchMedia)
  return (raw) => {
    for (const id of ORIGINAL_IDS)
      get(id).value = raw[id]
    berechneAlles()
    const out: Record<string, string> = {}
    for (const id of OUT_IDS)
      out[id] = id === 'sum_total' ? get(id).innerHTML : get(id).textContent
    return out
  }
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SPECIAL = ['', '0', '-0', '0.0', '-1', '1', '0.5', '1e3', '-0.001', '999999999', '1e21', '1e308', '0.1', '100', '33.333', '-55']

function randomValue(rnd: () => number, id: (typeof FIELD_IDS)[number]): string {
  const f = FIELDS[id]
  const k = rnd()
  if (k < 0.12)
    return SPECIAL[Math.floor(rnd() * SPECIAL.length)]!
  if (k < 0.3)
    return f.value
  const lo = f.min ?? 0
  const hi = f.max ?? (lo + 1) * 200000
  if (k < 0.6)
    return String(Math.round(lo + rnd() * (hi - lo)))
  if (k < 0.8)
    return (lo + rnd() * (hi - lo)).toFixed(Math.floor(rnd() * 4))
  // out of range / negative
  const span = Math.max(10, hi - lo)
  return (lo - span + rnd() * span * 3).toFixed(Math.floor(rnd() * 3))
}

function randomInputs(rnd: () => number): RawInputs {
  const raw = defaultInputs()
  // Ages are often close to each other: draw them from a narrow band to hit n <= 1 and m <= 0 often.
  for (const id of FIELD_IDS)
    raw[id] = randomValue(rnd, id)
  if (rnd() < 0.3) {
    const a = 18 + Math.floor(rnd() * 60)
    raw.alter_jetzt = String(a)
    raw.fruehrente_alter2 = String(a + Math.floor(rnd() * 6) - 2)
    raw.renten_alter2 = String(a + Math.floor(rnd() * 8) - 2)
  }
  raw.rentenwert = '37.6'
  return raw
}

describe('golden: new core reproduces the original calculator (Rentenwert 37.6)', () => {
  const run = loadOriginal()

  it('default inputs match the article numbers', () => {
    const raw = defaultInputs()
    const want = run(raw)
    const got = display(compute(raw))
    expect(got.res_fondsA).toBe('360.000')
    expect(got.res_rente).toBe('1.880,00')
    expect(got.res_jahrA).toBe('7.043')
    expect(got.res_jahrB).toBe('2.702')
    expect(got.sum_total).toBe('812')
    for (const id of OUT_IDS)
      expect(id === 'sum_total' ? `${got.sum_total} €<span class="s-monthly"> / Monat</span>` : (id.startsWith('sum_') ? `${got[id]} €` : got[id])).toBe(want[id])
  })

  it('30 000 random inputs: every displayed string identical to the verbatim original script', () => {
    const rnd = mulberry32(20261213)
    let checked = 0
    for (let i = 0; i < 30000; i++) {
      const raw = randomInputs(rnd)
      const want = run(raw)
      const got = display(compute(raw))
      for (const id of OUT_IDS) {
        const g = id === 'sum_total' ? `${got.sum_total} €<span class="s-monthly"> / Monat</span>` : (id.startsWith('sum_') ? `${got[id]} €` : got[id])
        if (g !== want[id])
          expect({ i, id, raw, got: g }).toEqual({ i, id, raw, got: want[id] })
        checked++
      }
    }
    expect(checked).toBe(30000 * OUT_IDS.length)
  }, 300_000)

  it('60 000 random inputs: every raw number Object.is-identical to orig_logic.js', () => {
    const rnd = mulberry32(42)
    const pairs = [['fondsA_step1', 'fondsA'], ['rente', 'rente'], ['luecke', 'luecke'], ['fondsB_step4', 'fondsB'], ['jahrA', 'jahrA'], ['monA', 'monA'], ['jahrB', 'jahrB'], ['monB', 'monB'], ['total', 'total']] as const
    for (let i = 0; i < 60000; i++) {
      const raw = randomInputs(rnd)
      const o = original(raw)
      const c = compute(raw)
      for (const [ok, ck] of pairs) {
        if (!Object.is(o[ok], c[ck]))
          expect({ i, ok, raw, v: c[ck] }).toEqual({ i, ok, raw, v: o[ok] })
      }
    }
  }, 300_000)

  it('exhaustive age grid (current 18–64 × voluntary 40–66 × legal 60–75) at default money inputs', () => {
    let count = 0
    for (let a = 18; a <= 64; a++) {
      for (let f = 40; f <= 66; f++) {
        for (const l of [60, 63, 67, 70, 75]) {
          const raw = { ...defaultInputs(), alter_jetzt: String(a), fruehrente_alter: String(f), fruehrente_alter2: String(f), renten_alter: String(l), renten_alter2: String(l) }
          const o = original(raw)
          const c = compute(raw)
          expect(Object.is(o.total, c.total) && Object.is(o.fondsA_step1, c.fondsA)).toBe(true)
          count++
        }
      }
    }
    expect(count).toBe(47 * 27 * 5)
  })

  it('empty or 0 Rentenwert falls back to 37.6 (same as original)', () => {
    for (const rw of ['', '0']) {
      const raw = { ...defaultInputs(), rentenwert: rw }
      expect(display(compute(raw))).toEqual(display(compute(defaultInputs())))
    }
    expect(compute({ ...defaultInputs(), rentenwert: '40.79' }).rente).toBe(50 * 40.79)
  })
})
