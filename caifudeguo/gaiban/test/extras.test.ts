import { describe, expect, it } from 'vitest'
import { compute, defaultInputs, display, fallbacksUsed } from '../src/core/calc'
import { applyLinks, LINKS, scenarios, softWarnings, yearlyBalances } from '../src/core/extras'
import { scenarios013 } from './scenario-013-reference'

const all = new Set(Object.keys(LINKS))

describe('extras (presentation only)', () => {
  it('linking with defaults reproduces the article chain', () => {
    const raw = applyLinks(defaultInputs(), all)
    expect(raw.rente_b).toBe('1880')
    expect(raw.luecke_c).toBe('620')
    expect(raw.fondsA_val).toBe('360000')
    expect(raw.fondsB_val).toBe('248000')
    expect(display(compute(raw)).sum_total).toBe('812')
  })
  it('linking propagates and manual override stays', () => {
    const raw = applyLinks({ ...defaultInputs(), monatliche_ausgaben: '3000' }, all)
    expect(raw.ausgaben_b).toBe('3000')
    expect(raw.luecke_c).toBe('1120')
    expect(raw.fondsA_val).toBe('432000')
    const manual = new Set(all)
    manual.delete('fondsA_val')
    const raw2 = applyLinks({ ...defaultInputs(), monatliche_ausgaben: '3000' }, manual)
    expect(raw2.fondsA_val).toBe('360000')
    expect(softWarnings(raw2, compute(raw2), manual).some(w => w.id === 'mismatch' && w.field === 'fondsA_val')).toBe(true)
  })
  it('fallback detection mirrors || default', () => {
    expect(fallbacksUsed({ ...defaultInputs(), rendite: '0', entnahmerate: '', alter_jetzt: '30' })).toEqual(['entnahmerate', 'rendite'])
  })
  it('soft warnings do not change results', () => {
    const raw = { ...defaultInputs(), alter_jetzt: '60' }
    const r = compute(raw)
    expect(r.total).toBe(0)
    expect(softWarnings(raw, r, all).map(w => w.id)).toContain('n-nonpos')
  })
  it('yearly balances end at Fonds A (voluntary) and Fonds B (legal age)', () => {
    const r = compute(defaultInputs())
    const rows = yearlyBalances(r)!
    expect(rows).toHaveLength(26 + 12)
    const atFrueh = rows.find(x => x.age === 55)!
    expect(atFrueh.a).toBeCloseTo(360000, 6)
    expect(rows.at(-1)!.age).toBe(67)
    expect(rows.at(-1)!.a).toBe(0)
    expect(rows.at(-1)!.b).toBeCloseTo(248000, 6)
    expect(yearlyBalances(compute({ ...defaultInputs(), alter_jetzt: '30.5' }))).toBeNull()
  })
  it('scenario grid: current cell equals the linked result', () => {
    const raw = applyLinks(defaultInputs(), all)
    const sc = scenarios(raw)
    expect(sc.ages).toEqual([55, 60])
    expect(sc.rates).toEqual([3, 4])
    const cur = sc.cells.find(c => c.current)!
    expect(cur.total).toBe(compute(raw).total)
    const late4 = sc.cells.find(c => c.age === 60 && c.rate === 4)!
    expect(late4.fondsA).toBe(2500 * 12 * 7)
    expect(late4.fondsB).toBeCloseTo(620 * 12 / 0.04, 6)
  })

  it('p4-4: manual step-5 Fonds A/B: current cell equals the overview, other cells unchanged', () => {
    const auto = applyLinks(defaultInputs(), all)
    const before = scenarios(auto)
    const manual = { ...auto, fondsA_val: '100000', fondsB_val: '50000' }
    const overview = compute(manual)
    const sc = scenarios(manual)
    const cur = sc.cells.find(c => c.current)!
    expect(cur.total).toBe(overview.total)
    expect(cur.fondsA).toBe(overview.fA)
    expect(cur.fondsB).toBe(overview.fB)
    expect(cur.fondsA).toBe(100000)
    expect(cur.fondsB).toBe(50000)
    // the overview differs from the value derived from steps 1 and 4 (the old bug)
    const derived = before.cells.find(c => c.current)!
    expect(cur.total).not.toBe(derived.total)
    // 0.1.4: other cells are scaled from the manual step-5 values
    for (const cell of sc.cells.filter(c => !c.current)) {
      const gap0 = 67 - 55
      expect(cell.fondsA).toBe(100000 * ((67 - cell.age) / gap0))
      expect(cell.fondsB).toBe(50000 * (3 / cell.rate))
    }
  })

  it('p4-4: manual edit of only Fonds B, and auto case still equals the overview', () => {
    const auto = applyLinks(defaultInputs(), all)
    const onlyB = { ...auto, fondsB_val: '300000' }
    const curB = scenarios(onlyB).cells.find(c => c.current)!
    expect(curB.total).toBe(compute(onlyB).total)
    expect(curB.fondsA).toBe(360000)
    expect(curB.fondsB).toBe(300000)
    const curAuto = scenarios(auto).cells.find(c => c.current)!
    expect(curAuto.total).toBe(compute(auto).total)
    expect(curAuto.fondsA).toBe(360000)
    expect(curAuto.fondsB).toBe(248000)
  })

  it('0.1.4: auto-fill mode is exactly identical to 0.1.3 for many inputs (rates with <= 1 decimal)', () => {
    let seed = 7
    const rnd = (): number => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed / 2147483648
    }
    let n = 0
    for (let i = 0; i < 5000; i++) {
      const raw = defaultInputs()
      raw.monatliche_ausgaben = String(Math.round(rnd() * 8000))
      raw.fruehrente_alter = String(40 + Math.floor(rnd() * 27))
      raw.renten_alter = String(60 + Math.floor(rnd() * 16))
      raw.entgeltpunkte = String(Math.round(rnd() * 1000) / 10)
      raw.entnahmerate = rnd() < 0.3 ? ['3', '4', '3.5'][Math.floor(rnd() * 3)]! : (Math.round((1 + rnd() * 9) * 10) / 10).toFixed(1)
      raw.rendite = (0.1 + rnd() * 10).toFixed(1)
      raw.alter_jetzt = String(18 + Math.floor(rnd() * 40))
      if (rnd() < 0.2)
        raw.rentenwert = (30 + rnd() * 15).toFixed(2)
      const linked = applyLinks(raw, all)
      // sometimes override unrelated step-5 ages but keep funds auto-filled
      expect(scenarios(linked)).toEqual(scenarios013(linked))
      n++
    }
    expect(n).toBe(5000)
  })

  it('0.1.4: manual Fonds A only scales Fonds A, Fonds B keeps the 0.1.3 chain', () => {
    const auto = applyLinks(defaultInputs(), all)
    const ref = scenarios013(auto)
    const manual = { ...auto, fondsA_val: '180000' }
    const sc = scenarios(manual)
    for (const cell of sc.cells.filter(c => !c.current)) {
      const r = ref.cells.find(c => c.age === cell.age && c.rate === cell.rate)!
      expect(cell.fondsA).toBe(180000 * ((67 - cell.age) / 12))
      expect(cell.fondsB).toBe(r.fondsB)
    }
    const cur = sc.cells.find(c => c.current)!
    expect(cur.total).toBe(compute(manual).total)
  })

  it('0.1.4: current gap 0 or negative falls back to the 0.1.3 chain for Fonds A', () => {
    const auto = applyLinks({ ...defaultInputs(), fruehrente_alter: '67', renten_alter: '67' }, all)
    const manual = { ...auto, fondsA_val: '123456' }
    expect(scenarios(manual).cells.filter(c => !c.current).map(c => c.fondsA))
      .toEqual(scenarios013(manual).cells.filter(c => !c.current).map(c => c.fondsA))
    for (const c of scenarios(manual).cells)
      expect(Number.isFinite(c.fondsA) && Number.isFinite(c.total)).toBe(true)
  })

  it('0.1.4: a withdrawal rate with two decimals (7.16) marks exactly one current cell', () => {
    for (const rate of ['7.16', '3.04', '3.96', '4.05']) {
      const raw = applyLinks({ ...defaultInputs(), entnahmerate: rate }, all)
      const sc = scenarios(raw)
      expect(sc.rates).toContain(Number(rate))
      const cur = sc.cells.filter(c => c.current)
      expect(cur).toHaveLength(1)
      expect(cur[0]!.rate).toBe(Number(rate))
      expect(cur[0]!.total).toBe(compute(raw).total)
    }
    // one-decimal rates: columns unchanged
    expect(scenarios(applyLinks({ ...defaultInputs(), entnahmerate: '3.5' }, all)).rates).toEqual([3, 3.5, 4])
  })

  it('0.1.4: manual scaling example', () => {
    const auto = applyLinks(defaultInputs(), all)
    const manual = { ...auto, fondsA_val: '100000', fondsB_val: '50000' }
    const sc = scenarios(manual)
    const c = (age: number, rate: number) => sc.cells.find(x => x.age === age && x.rate === rate)!
    expect(c(55, 4).fondsA).toBe(100000)
    expect(c(55, 4).fondsB).toBe(37500)
    expect(c(60, 3).fondsA).toBeCloseTo(100000 * 7 / 12, 9)
    expect(c(60, 3).fondsB).toBe(50000)
    expect(c(60, 4).fondsA).toBeCloseTo(100000 * 7 / 12, 9)
    expect(c(60, 4).fondsB).toBe(37500)
  })

  it('0.1.4: auto-fill with a two-decimal rate: only the current column moves to the exact rate; its values are the overview', () => {
    const raw = applyLinks({ ...defaultInputs(), entnahmerate: '7.16' }, all)
    const sc = scenarios(raw)
    const ref = scenarios013(raw)
    expect(sc.rates).toEqual([3, 4, 7.16])
    expect(ref.rates).toEqual([3, 4, 7.2])
    for (const cell of sc.cells.filter(c => c.rate !== 7.16))
      expect(cell).toEqual(ref.cells.find(c => c.age === cell.age && c.rate === cell.rate))
  })
})
