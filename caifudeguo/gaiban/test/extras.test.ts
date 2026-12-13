import { describe, expect, it } from 'vitest'
import { compute, defaultInputs, display, fallbacksUsed } from '../src/core/calc'
import { applyLinks, LINKS, scenarios, softWarnings, yearlyBalances } from '../src/core/extras'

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
    // other cells are identical to the auto case
    for (const cell of sc.cells.filter(c => !c.current))
      expect(cell).toEqual(before.cells.find(c => c.age === cell.age && c.rate === cell.rate))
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
})
