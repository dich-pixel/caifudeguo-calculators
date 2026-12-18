import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'

const htmlPath = path.resolve(
  import.meta.dirname,
  '../balkonkraftwerk-rechner.html',
)
const html = fs.readFileSync(htmlPath, 'utf8')

function loadCalculatorSandbox() {
  const scripts = []
    const re = /<script>([\s\S]*?)<\/script>/g
  let m = re.exec(html)
  while (m !== null) {
    scripts.push(m[1])
    m = re.exec(html)
  }
  const sandbox = {
    Math,
    Number,
    String,
    Object,
    Array,
    Boolean,
    URL,
    URLSearchParams,
    Date,
    isNaN: Number.isNaN,
    isFinite: Number.isFinite,
  }
  vm.createContext(sandbox)
  for (const s of scripts) {
    vm.runInContext(s, sandbox)
  }
  // Expose top-level const bindings via a quick eval in context
  return vm.runInContext(
    '({ CONFIG, I18N, EPS, compute, validateInputs, clipBase, autoSelfConsumption, computeStaticPayback, computePayback, computeIRR, stepEtfAccount, buildCsv, formatDe, parseLocaleNumber, parseUrlParams, buildShareUrl, renderSplitBarSvg, renderCashflowChartSvg, renderEtfChartSvg, renderAnnualBarChartSvg })',
    sandbox,
  )
}

const calc = loadCalculatorSandbox()

describe('balkonkraftwerk single-file deliverable & GDPR checks', () => {
  it('stays within 120 KB uncompressed (UI-04 / AT-UI-06)', () => {
    const bytes = Buffer.byteLength(html, 'utf8')
    expect(bytes).toBeLessThanOrEqual(120 * 1024)
  })

  it('has zero external resource requests and zero browser storage (UI-02)', () => {
        expect(html).not.toMatch(/<(?:script|img|iframe)\s[^>]*\bsrc\s*=/i)
    expect(html).not.toMatch(/<link\s[^>]*\bhref\s*=\s*["']https?:/i)
    expect(html).not.toMatch(/\b(?:localStorage|sessionStorage|indexedDB)\b/)
    expect(html).not.toMatch(/\bdocument\.cookie\b/)
    expect(html).not.toMatch(/fonts\.googleapis\.com|cdn\.jsdelivr|unpkg\.com|cdnjs\.cloudflare/)
  })

  it('matches PRD 13.2 defaults in CONFIG', () => {
    expect(calc.CONFIG.defaults.electricity_price_eur).toBe(0.32)
    expect(calc.CONFIG.defaults.electricity_inflation_pct).toBe(2.0)
    expect(calc.CONFIG.direct_sc_base.homeoffice).toBe(0.7)
    expect(calc.CONFIG.direct_sc_base.commuter).toBe(0.5)
    expect(calc.CONFIG.defaults.inverter_replace_year).toBe(10)
    expect(calc.CONFIG.defaults.inverter_replace_cost_eur).toBe(150)
    expect(calc.CONFIG.defaults.battery_replace_year).toBe(10)
    expect(calc.CONFIG.defaults.battery_replace_cost_eur).toBe(400)
    expect(calc.CONFIG.share_base_url).toBe('')
  })

  it('has complete bilingual zh and de i18n dictionaries', () => {
    const zhKeys = Object.keys(calc.I18N.zh).sort()
    const deKeys = Object.keys(calc.I18N.de).sort()
    expect(deKeys).toEqual(zhKeys)
    for (const k of zhKeys) {
      expect(calc.I18N.zh[k]).toBeTruthy()
      expect(calc.I18N.de[k]).toBeTruthy()
    }
  })

  it('includes CALC-xx annotations in code (NF-04)', () => {
    for (const tag of ['CALC-01', 'CALC-03', 'CALC-05', 'CALC-10', 'CALC-20', 'CALC-21', 'CALC-23', 'CALC-31', 'CALC-40', 'CALC-50']) {
      expect(html).toContain(tag)
    }
  })
})

describe('unit tests (AT-U)', () => {
  it('u-01: clipping piecewise curve and east-west split factor', () => {
    expect(calc.clipBase(0.8, calc.CONFIG)).toBeCloseTo(0, 6)
    expect(calc.clipBase(1.0, calc.CONFIG)).toBeCloseTo(0, 6)
    expect(calc.clipBase(1.125, calc.CONFIG)).toBeCloseTo(0.0025, 6)
    expect(calc.clipBase(1.5, calc.CONFIG)).toBeCloseTo(0.01, 6)
    expect(calc.clipBase(2.0, calc.CONFIG)).toBeCloseTo(0.04, 6)
    expect(calc.clipBase(2.5, calc.CONFIG)).toBeCloseTo(0.08, 6)
    expect(calc.clipBase(3.0, calc.CONFIG)).toBeCloseTo(0.12, 6)
    expect(calc.clipBase(4.0, calc.CONFIG)).toBeCloseTo(0.20, 6)
    expect(calc.clipBase(5.0, calc.CONFIG)).toBeCloseTo(0.20, 6)

    const ewRes = calc.compute({ panel_wp: 2000, inverter_w: 800, orientation: 'east_west_split' }, calc.CONFIG)
    expect(ewRes.clip_loss).toBeCloseTo(0.06, 6)
  })

  it('u-02: auto self-consumption, floor, C/G cap, and manual 99% cap', () => {
    const s01 = calc.compute({}, calc.CONFIG)
    expect(s01.generation_y1).toBeCloseTo(1803.2, 2)
    expect(s01.self_consumption).toBeCloseTo(0.7, 4)

    const s03 = calc.compute({ battery_kwh: 2.0, total_cost_eur: 1350 }, calc.CONFIG)
    expect(s03.self_consumption).toBeCloseTo(0.741246, 4)

    // C/G cap
    const lowCons = calc.autoSelfConsumption(2000, 300, 'homeoffice', 0, 0.85, calc.CONFIG)
    expect(lowCons).toBeCloseTo(0.15, 6)

    // Manual 99% capped to 98% with W-SC-CAPPED
    const man99 = calc.compute({ self_consumption_mode: 'manual', self_consumption_pct: 99 }, calc.CONFIG)
    expect(man99.self_consumption).toBeCloseTo(0.98, 6)
    expect(man99.warnings.some(w => w.code === 'W-SC-CAPPED')).toBe(true)
  })

  it('u-03: dynamic payback interpolation edge cases', () => {
    // Normal
    const p1 = calc.computePayback([-700, -296.0832, 113.85196])
    expect(p1.first).toBeCloseTo(1.7223, 3)
    expect(p1.sustained).toBeCloseTo(1.7223, 3)

    // Dip and recover
    const p2 = calc.computePayback([-100, 50, -30, 60])
    expect(p2.first).toBeCloseTo(100 / 150, 4)
    expect(p2.sustained).toBeCloseTo(2 + 30 / 90, 4)

    // Dip and never recover
    const p3 = calc.computePayback([-100, 50, -30, -10])
    expect(p3.first).toBeCloseTo(100 / 150, 4)
    expect(p3.sustained).toBeNull()

    // Never pays back
    const p4 = calc.computePayback([-500, -400, -300])
    expect(p4.first).toBeNull()
    expect(p4.sustained).toBeNull()

    // C0 = 0
    const p5 = calc.computePayback([0, 100, 200])
    expect(p5.first).toBe(0)
    expect(p5.sustained).toBe(0)
  })

  it('u-04: IRR calculations and statuses', () => {
    // Simple 10% annuity: -1000, +1100
    const r1 = calc.computeIRR([-1000, 1100])
    expect(r1.status).toBe('ok')
    expect(r1.value).toBeCloseTo(0.1, 4)

    // C0 = 0 with positive inflows
    const r2 = calc.computeIRR([0, 200, 200])
    expect(r2.status).toBe('undefined_c0_zero')
    expect(r2.value).toBeNull()

    // No sign change
    const r3 = calc.computeIRR([-100, -50, 0])
    expect(r3.status).toBe('no_sign_change')

    // Negative IRR: -1000, +800
    const r4 = calc.computeIRR([-1000, 800])
    expect(r4.status).toBe('ok')
    expect(r4.value).toBeCloseTo(-0.2, 4)
  })

  it('u-05: ETF account Vorabpauschale matches PRD example (100.000 €, 6%, 3,20%)', () => {
    const taxCfg = calc.CONFIG.etf_tax
    let st = { V: 100000, B: 100000 }
    st = calc.stepEtfAccount(st, 0, 0.06, 0.032, taxCfg)
    expect(st.vp).toBeCloseTo(2240, 2)
    expect(st.taxVp).toBeCloseTo(413.56, 2)
    expect(st.V).toBeCloseTo(105586.44, 2)
    expect(st.B).toBeCloseTo(102240, 2)

    // Year 2 & 3 continue cleanly
    const st2 = calc.stepEtfAccount(st, 0, 0.06, 0.032, taxCfg)
    expect(st2.V).toBeGreaterThan(st.V)
    expect(st2.liq).toBeLessThan(st2.V)
  })

  it('u-06: Storage incremental comparison in addon (S01) and installed (S03) modes', () => {
    const s01 = calc.compute({}, calc.CONFIG)
    expect(s01.storage.mode).toBe('addon')
    expect(s01.storage.available).toBe(true)
    expect(s01.storage.inc_outlay).toBeCloseTo(650, 2)

    const s03 = calc.compute({ battery_kwh: 2.0, total_cost_eur: 1350, battery_cost_eur: 650 }, calc.CONFIG)
    expect(s03.storage.mode).toBe('installed')
    expect(s03.storage.available).toBe(true)
    expect(s03.storage.inc_outlay).toBeCloseTo(650, 2)
    expect(s03.storage.inc_net_profit).toBeCloseTo(s01.storage.inc_net_profit, 2)
  })
})

describe('end-to-end scenarios (S01–S10) & CSV', () => {
  it('s01 default matches PRD worked numbers', () => {
    const r = calc.compute({}, calc.CONFIG)
    expect(r.ok).toBe(true)
    expect(r.c0).toBe(700)
    expect(r.generation_y1).toBeCloseTo(1803.2, 2)
    expect(r.benefit_y1).toBeCloseTo(403.92, 2)
    expect(r.dynamic_payback).toBeCloseTo(1.72, 2)
    expect(r.net_profit).toBeCloseTo(5883, 0)
    expect(r.sensitivity.cells).toHaveLength(12)
    expect(r.yearly).toHaveLength(16)
  })

  it('s02 commuter 900Wp triggers W-EXPORT', () => {
    const r = calc.compute({ panel_wp: 900, total_cost_eur: 400, usage_profile: 'commuter' }, calc.CONFIG)
    expect(r.ok).toBe(true)
    expect(r.export_share_y1).toBeGreaterThan(0.4)
    expect(r.warnings.some(w => w.code === 'W-EXPORT')).toBe(true)
  })

  it('s09 heavy replacement dip gives first_payback != dynamic_payback', () => {
    const r = calc.compute({
      horizon_years: 25,
      battery_kwh: 2.0,
      total_cost_eur: 1350,
      inverter_replace_year: 5,
      inverter_replace_cost_eur: 600,
      battery_replace_year: 5,
      battery_replace_cost_eur: 900,
    }, calc.CONFIG)
    expect(r.ok).toBe(true)
    expect(r.first_payback).not.toBeNull()
    expect(r.dynamic_payback).not.toBeNull()
    expect(r.dynamic_payback).toBeGreaterThan(r.first_payback)
  })

  it('s10 subsidy = total_cost -> C0 = 0, payback = 0, IRR undefined_c0_zero', () => {
    const r = calc.compute({ total_cost_eur: 700, subsidy_eur: 700 }, calc.CONFIG)
    expect(r.ok).toBe(true)
    expect(r.c0).toBe(0)
    expect(r.static_payback).toBe(0)
    expect(r.dynamic_payback).toBe(0)
    expect(r.irr.status).toBe('undefined_c0_zero')
  })

  it('csv export has BOM, 19 columns, CRLF, semicolon, decimal comma', () => {
    const r = calc.compute({}, calc.CONFIG)
    const csv = calc.buildCsv(r)
    expect(csv.startsWith('\uFEFF')).toBe(true)
    const lines = csv.slice(1).split('\r\n').filter(Boolean)
    expect(lines).toHaveLength(17) // header + year 0..15
    const header = lines[0].split(';')
    expect(header).toHaveLength(19)
    expect(header[0]).toBe('year')
    expect(header[18]).toBe('etf_diff_liq')
    // Year 1 row: electricity_price has 4 decimals with comma
    const y1Cols = lines[2].split(';')
    expect(y1Cols[4]).toBe('0,3200')
  })
})

describe('validation (AT-V) & URL share round-trip', () => {
  it('rejects out-of-range inputs and allows boundary values', () => {
    expect(calc.compute({ panel_wp: 399 }, calc.CONFIG).ok).toBe(false)
    expect(calc.compute({ panel_wp: 400 }, calc.CONFIG).ok).toBe(true)
    expect(calc.compute({ panel_wp: 2000 }, calc.CONFIG).ok).toBe(true)
    expect(calc.compute({ panel_wp: 2001 }, calc.CONFIG).ok).toBe(false)
    expect(calc.compute({ inverter_w: 700 }, calc.CONFIG).ok).toBe(false)
    expect(calc.compute({ horizon_years: 10.5 }, calc.CONFIG).ok).toBe(false)
    expect(calc.compute({ yield_mode: 'manual', manual_yield_kwh: null }, calc.CONFIG).ok).toBe(false)
  })

  it('emits warnings without blocking calculation', () => {
    const wSub = calc.compute({ total_cost_eur: 500, subsidy_eur: 700 }, calc.CONFIG)
    expect(wSub.ok).toBe(true)
    expect(wSub.warnings.some(w => w.code === 'W-SUBSIDY')).toBe(true)

    const wBatCost = calc.compute({ battery_kwh: 2, total_cost_eur: 700, subsidy_eur: 200, battery_cost_eur: 600 }, calc.CONFIG)
    expect(wBatCost.ok).toBe(true)
    expect(wBatCost.storage.available).toBe(false)
    expect(wBatCost.warnings.some(w => w.code === 'W-BATCOST')).toBe(true)

    const wBatIgn = calc.compute({ battery_kwh: 0, battery_cost_eur: 300 }, calc.CONFIG)
    expect(wBatIgn.warnings.some(w => w.code === 'W-BATCOST-IGNORED')).toBe(true)

    const wRepl = calc.compute({ horizon_years: 8, inverter_replace_year: 10 }, calc.CONFIG)
    expect(wRepl.warnings.some(w => w.code === 'W-REPL-AFTER-HORIZON')).toBe(true)
  })

  it('parses URL params, ignores invalid enums (VAL-08), and round-trips share URL', () => {
    const p = calc.parseUrlParams('?lang=de&preset=P4&region=mars&electricity_price_eur=0,35', calc.CONFIG)
    expect(p.lang).toBe('de')
    expect(p.inputs.panel_wp).toBe(900)
    expect(p.inputs.tilt).toBe(90)
    expect(p.inputs.region).toBe('central')
    expect(p.inputs.electricity_price_eur).toBe(0.35)
    expect(p.ignoredWarnings).toHaveLength(1)

    const share = calc.buildShareUrl(p.inputs, p.lang, calc.CONFIG, 'https://example.com/bkw.html')
    expect(share).toContain('https://example.com/bkw.html?')
    const p2 = calc.parseUrlParams(new URL(share).search, calc.CONFIG)
    expect(p2.lang).toBe('de')
    expect(p2.inputs.panel_wp).toBe(900)
    expect(p2.inputs.tilt).toBe(90)
    expect(p2.inputs.electricity_price_eur).toBe(0.35)
  })
})

describe('qa P3 fixes F1 (mobile sticky bar) & F2 (iframe height shrinks back)', () => {
  it('f1: html/body use overflow-x: clip instead of hidden so position: sticky works', () => {
    const rule = html.match(/html,body\{[^}]*\}/)
    expect(rule).not.toBeNull()
    expect(rule[0]).toContain('overflow-x:clip')
    expect(html).not.toMatch(/overflow-x:\s*hidden/)
    expect(html).toMatch(/\.bkw-sticky-bar\{[^}]*position:sticky/)
    // no ancestor of #sticky-bar (html, body, #bkw-root) may create a scroll container
    const rootRule = html.match(/\.bkw-app\{[^}]*\}/)
    expect(rootRule[0]).not.toMatch(/overflow/)
  })

  it('f2: reported iframe height depends on #bkw-root content height, not documentElement.scrollHeight', () => {
    expect(html).not.toContain('documentElement.scrollHeight')
    const fn = html.match(/function p\(e\)\{[\s\S]*?postMessage\([^)]*\)[\s\S]*?\}\}/)
    expect(fn).not.toBeNull()
    expect(fn[0]).toContain('getBoundingClientRect().height')
    expect(fn[0]).not.toMatch(/innerHeight|clientHeight/)
    expect(html).toContain("type:'caifu-bkw-height'".replace(/'/g, '"'))
  })

  it('f2: expand and collapse both trigger height reporting (details toggle + ResizeObserver on root)', () => {
    expect(html).toMatch(/\["details-advanced","details-table","details-policy"\]\.forEach/)
    expect(html).toMatch(/addEventListener\("toggle"/)
    expect(html).toMatch(/new ResizeObserver\(function\(\)\{\w+\(\)\}\)\.observe\(\w+\("bkw-root"\)\)/)
  })
})
