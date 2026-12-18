import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'

const htmlPath = path.resolve(
  import.meta.dirname,
  '../balkonkraftwerk-rechner.html',
)
const readmePath = path.resolve(
  import.meta.dirname,
  '../README.md',
)
const html = fs.readFileSync(htmlPath, 'utf8')
const readme = fs.readFileSync(readmePath, 'utf8')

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
  return vm.runInContext(
    '({ CONFIG, I18N, EPS, compute, validateInputs, clipBase, autoSelfConsumption, autoSelfConsumptionDetail, computeStaticPayback, computePayback, computeIRR, stepEtfAccount, buildCsv, formatDe, parseLocaleNumber, parseUrlParams, buildShareUrl, renderSplitBarSvg, renderCashflowChartSvg, renderEtfChartSvg, renderAnnualBarChartSvg })',
    sandbox,
  )
}

const calc = loadCalculatorSandbox()

describe('balkonkraftwerk v0.1.1 single-file deliverable & GDPR checks', () => {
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

  it('matches PRD v1.1 defaults and constants in CONFIG', () => {
    expect(calc.CONFIG.version).toBe('0.1.1')
    expect(calc.CONFIG.defaults.electricity_price_eur).toBe(0.32)
    expect(calc.CONFIG.defaults.electricity_inflation_pct).toBe(2.0)
    expect(calc.CONFIG.direct_sc_base.homeoffice).toBe(0.7)
    expect(calc.CONFIG.direct_sc_base.commuter).toBe(0.5)
    expect(calc.CONFIG.battery_surplus_capture.homeoffice).toBe(0.7)
    expect(calc.CONFIG.battery_surplus_capture.commuter).toBe(0.8)
    expect(calc.CONFIG.battery_cycles).toBe(220)
    expect(calc.CONFIG.co2_kg_per_kwh).toBe(0.344)
    expect(calc.CONFIG.defaults.inverter_replace_year).toBe(10)
    expect(calc.CONFIG.defaults.inverter_replace_cost_eur).toBe(150)
    expect(calc.CONFIG.defaults.battery_replace_year).toBe(10)
    expect(calc.CONFIG.defaults.battery_replace_cost_eur).toBe(400)
    expect(calc.CONFIG.share_base_url).toBe('')
  })

  it('has complete bilingual zh and de i18n dictionaries with v1.1 regulatory copy', () => {
    const zhKeys = Object.keys(calc.I18N.zh).sort()
    const deKeys = Object.keys(calc.I18N.de).sort()
    expect(deKeys).toEqual(zhKeys)
    for (const k of zhKeys) {
      expect(calc.I18N.zh[k]).toBeTruthy()
      expect(calc.I18N.de[k]).toBeTruthy()
    }
    const zhAll = JSON.stringify(calc.I18N.zh)
    const deAll = JSON.stringify(calc.I18N.de)
    for (const token of ['DIN VDE V 0126-95', '960 Wp', '800 VA', '0,344', 'MaStR', 'Ferraris', 'Solarspitzengesetz', 'WEG', 'Sparerpauschbetrag', '2.000 €', 'BMF']) {
      expect(zhAll).toContain(token)
      expect(deAll).toContain(token)
    }
  })

  it('includes CALC-xx annotations in code (NF-04)', () => {
    for (const tag of ['CALC-01', 'CALC-03', 'CALC-05', 'CALC-10', 'CALC-20', 'CALC-21', 'CALC-23', 'CALC-31', 'CALC-40', 'CALC-50', 'CALC-60']) {
      expect(html).toContain(tag)
    }
  })
})

describe('unit tests (AT-U v1.1)', () => {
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

  it('u-02: CALC-05 surplus-capture battery model, commuter > homeoffice delta_E, conservation, C/G cap, manual 99% cap', () => {
    const s01 = calc.compute({}, calc.CONFIG)
    expect(s01.generation_y1).toBeCloseTo(1803.2, 2)
    expect(s01.self_consumption).toBeCloseTo(0.7, 4)

    // S03: homeoffice, 2 kWh, eff 85% -> q = 87.85%, q_bat = 17.85%, delta_E = 321.87 kWh
    const s03 = calc.compute({ battery_kwh: 2.0, total_cost_eur: 1350 }, calc.CONFIG)
    expect(s03.self_consumption).toBeCloseTo(0.8785, 4)
    expect(s03.q_bat).toBeCloseTo(0.1785, 4)
    const homeDeltaE = s03.q_bat * s03.generation_y1
    expect(homeDeltaE).toBeCloseTo(321.87, 2)

    // Commuter, 2 kWh, eff 85% -> q = 70.74%, delta_E = 374.00 kWh > homeoffice
    const comm = calc.compute({ battery_kwh: 2.0, total_cost_eur: 1350, usage_profile: 'commuter' }, calc.CONFIG)
    expect(comm.self_consumption).toBeCloseTo(0.7074, 4)
    const commDeltaE = comm.q_bat * comm.generation_y1
    expect(commDeltaE).toBeCloseTo(374.0, 2)
    expect(commDeltaE).toBeGreaterThan(homeDeltaE)

    // Physical conservation: self_t + battery_loss_t + export_t === G_t every year
    for (let t = 1; t <= s03.inputs.horizon_years; t++) {
      const row = s03.yearly[t]
      expect(row.self_consumed_kwh + row.battery_loss_kwh + row.exported_kwh).toBeCloseTo(row.generation_kwh, 6)
      expect(row.battery_loss_kwh).toBeGreaterThan(0)
    }

    // C/G cap & 15% floor
    const lowCons = calc.autoSelfConsumption(2000, 300, 'homeoffice', 0, 0.85, calc.CONFIG)
    expect(lowCons).toBeCloseTo(0.15, 6)

    // Manual 99% capped to 98% with W-SC-CAPPED
    const man99 = calc.compute({ self_consumption_mode: 'manual', self_consumption_pct: 99 }, calc.CONFIG)
    expect(man99.self_consumption).toBeCloseTo(0.98, 6)
    expect(man99.warnings.some(w => w.code === 'W-SC-CAPPED')).toBe(true)
  })

  it('u-03: CALC-21 dynamic payback interpolation including C_0 = 0 dip-and-recover', () => {
    const p1 = calc.computePayback([-700, -296.0832, 113.85196])
    expect(p1.first).toBeCloseTo(1.7223, 3)
    expect(p1.sustained).toBeCloseTo(1.7223, 3)

    const p2 = calc.computePayback([-100, 50, -30, 60])
    expect(p2.first).toBeCloseTo(100 / 150, 4)
    expect(p2.sustained).toBeCloseTo(2 + 30 / 90, 4)

    const p3 = calc.computePayback([-100, 50, -30, -10])
    expect(p3.first).toBeCloseTo(100 / 150, 4)
    expect(p3.sustained).toBeNull()

    const p4 = calc.computePayback([-500, -400, -300])
    expect(p4.first).toBeNull()
    expect(p4.sustained).toBeNull()

    // C0 = 0, never dips
    const p5 = calc.computePayback([0, 100, 200])
    expect(p5.first).toBe(0)
    expect(p5.sustained).toBe(0)

    // C0 = 0, dips negative then recovers before end -> sustained interpolated
    const p6 = calc.computePayback([0, 100, -50, 200])
    expect(p6.first).toBe(0)
    expect(p6.sustained).toBeCloseTo(2.2, 6)

    // C0 = 0, dips negative and ends negative -> sustained null
    const p7 = calc.computePayback([0, 100, -50, -10])
    expect(p7.first).toBe(0)
    expect(p7.sustained).toBeNull()

    // Exact zero crossing
    const p8 = calc.computePayback([-100, 0, 100])
    expect(p8.first).toBeCloseTo(1, 6)
    expect(p8.sustained).toBeCloseTo(1, 6)
  })

  it('u-04: CALC-23 IRR statuses including multiple_roots and out_of_range_high', () => {
    const r1 = calc.computeIRR([-1000, 1100])
    expect(r1.status).toBe('ok')
    expect(r1.value).toBeCloseTo(0.1, 4)

    // Loss with 2 positive roots (0.1 & 0.2): net = -2 < 0 -> must return multiple_roots
    const rMultiLoss = calc.computeIRR([-100, 230, -132])
    expect(rMultiLoss.status).toBe('multiple_roots')
    expect(rMultiLoss.value).toBeNull()

    // Ultra-high IRR > 1000% (e.g. -1, +100 -> r = 99 > 10)
    const rHigh = calc.computeIRR([-1, 100])
    expect(rHigh.status).toBe('out_of_range_high')
    expect(rHigh.value).toBeNull()

    const r2 = calc.computeIRR([0, 200, 200])
    expect(r2.status).toBe('undefined_c0_zero')
    expect(r2.value).toBeNull()

    const r3 = calc.computeIRR([-100, -50, 0])
    expect(r3.status).toBe('no_sign_change')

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

    const st2 = calc.stepEtfAccount(st, 0, 0.06, 0.032, taxCfg)
    expect(st2.V).toBeGreaterThan(st.V)
    expect(st2.liq).toBeLessThan(st2.V)
  })

  it('u-06: CALC-40 storage comparison in addon/installed & manual capped baseline', () => {
    const s01 = calc.compute({}, calc.CONFIG)
    expect(s01.storage.mode).toBe('addon')
    expect(s01.storage.available).toBe(true)
    expect(s01.storage.inc_outlay).toBeCloseTo(650, 2)

    const s03 = calc.compute({ battery_kwh: 2.0, total_cost_eur: 1350, battery_cost_eur: 650 }, calc.CONFIG)
    expect(s03.storage.mode).toBe('installed')
    expect(s03.storage.available).toBe(true)
    expect(s03.storage.inc_outlay).toBeCloseTo(650, 2)
    expect(s03.storage.inc_net_profit).toBeCloseTo(s01.storage.inc_net_profit, 2)

    // Manual mode scaling uses capped q (baseRes.self_consumption), not uncapped raw self_consumption_pct
    const lowConsMan = calc.compute({
      annual_consumption_kwh: 900,
      battery_kwh: 2.0,
      total_cost_eur: 1350,
      self_consumption_mode: 'manual',
      self_consumption_pct: 95,
    }, calc.CONFIG)
    expect(lowConsMan.self_consumption).toBeCloseTo(900 / lowConsMan.generation_y1, 4)
    expect(lowConsMan.storage.sc_with).toBeCloseTo(lowConsMan.self_consumption, 6)
    expect(lowConsMan.storage.sc_without).toBeLessThan(lowConsMan.storage.sc_with)
  })

  it('u-07: VAL-04/05/06/17 upper bounds, unified VAL-21 W-BATCOST, and sensitivity capped + warning isolation', () => {
    expect(calc.compute({ total_cost_eur: 20001 }, calc.CONFIG).errors.some(e => e.code === 'E-COST')).toBe(true)
    expect(calc.compute({ subsidy_eur: 20001 }, calc.CONFIG).errors.some(e => e.code === 'E-SUB')).toBe(true)
    expect(calc.compute({ battery_kwh: 2, battery_cost_eur: 20001 }, calc.CONFIG).errors.some(e => e.code === 'E-BATCOST')).toBe(true)
    expect(calc.compute({ inverter_replace_cost_eur: 5001 }, calc.CONFIG).errors.some(e => e.code === 'E-REPL-COST')).toBe(true)
    expect(calc.compute({ battery_replace_cost_eur: 5001 }, calc.CONFIG).errors.some(e => e.code === 'E-REPL-COST')).toBe(true)

    // VAL-21: batCost <= total_cost_eur (even if > total_cost_eur - subsidy_eur) is AVAILABLE (no W-BATCOST)
    const subCovers = calc.compute({ battery_kwh: 2, total_cost_eur: 700, subsidy_eur: 200, battery_cost_eur: 600 }, calc.CONFIG)
    expect(subCovers.ok).toBe(true)
    expect(subCovers.storage.available).toBe(true)
    expect(subCovers.warnings.some(w => w.code === 'W-BATCOST')).toBe(false)

    // VAL-21: batCost > total_cost_eur triggers W-BATCOST
    const tooHigh = calc.compute({ battery_kwh: 2, total_cost_eur: 700, subsidy_eur: 0, battery_cost_eur: 750 }, calc.CONFIG)
    expect(tooHigh.ok).toBe(true)
    expect(tooHigh.storage.available).toBe(false)
    expect(tooHigh.warnings.some(w => w.code === 'W-BATCOST')).toBe(true)

    // Low consumption 900 kWh: sensitivity matrix marks capped cells WITHOUT triggering main W-SC-CAPPED
    const lowCons = calc.compute({ annual_consumption_kwh: 900 }, calc.CONFIG)
    expect(lowCons.ok).toBe(true)
    expect(lowCons.warnings.some(w => w.code === 'W-SC-CAPPED')).toBe(false)
    const cappedCells = lowCons.sensitivity.cells.filter(c => c.capped)
    expect(cappedCells.length).toBe(9) // 60%, 80%, 95% across 3 prices
    for (const c of cappedCells) {
      expect(c.effective_sc_pct).toBeCloseTo((900 / lowCons.generation_y1) * 100, 2)
    }
  })
})

describe('end-to-end scenarios (S01–S10) & 20-col CSV', () => {
  it('s01 default matches PRD v1.1 worked numbers and UBA 2025 CO2', () => {
    const r = calc.compute({}, calc.CONFIG)
    expect(r.ok).toBe(true)
    expect(r.c0).toBe(700)
    expect(r.generation_y1).toBeCloseTo(1803.2, 2)
    expect(r.benefit_y1).toBeCloseTo(403.92, 2)
    expect(r.dynamic_payback).toBeCloseTo(1.72, 2)
    expect(r.net_profit).toBeCloseTo(5883, 0)
    expect(r.co2_saved_kg).toBeCloseTo(r.total_generation_kwh * 0.344, 4)
    expect(r.yearly[0].electricity_price).toBeCloseTo(0.32, 6)
    expect(r.sensitivity.cells).toHaveLength(12)
    expect(r.yearly).toHaveLength(16)
  })

  it('s02 commuter 900Wp triggers W-EXPORT', () => {
    const r = calc.compute({ panel_wp: 900, total_cost_eur: 400, usage_profile: 'commuter' }, calc.CONFIG)
    expect(r.ok).toBe(true)
    expect(r.export_share_y1).toBeGreaterThan(0.4)
    expect(r.warnings.some(w => w.code === 'W-EXPORT')).toBe(true)
  })

  it('s08 manual yield + manual sc + feed-in with battery deducts round-trip loss from export', () => {
    const r = calc.compute({
      yield_mode: 'manual',
      manual_yield_kwh: 1500,
      self_consumption_mode: 'manual',
      self_consumption_pct: 70,
      feed_in_tariff_eur: 0.08,
      battery_kwh: 2.0,
      total_cost_eur: 1350,
    }, calc.CONFIG)
    expect(r.ok).toBe(true)
    expect(r.battery_loss_y1).toBeGreaterThan(0)
    expect(r.self_consumed_y1 + r.battery_loss_y1 + r.exported_y1).toBeCloseTo(1500, 6)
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

  it('csv export has BOM, 20 columns including battery_loss_kwh, CRLF, semicolon, decimal comma, year 0 price = p_0', () => {
    const r = calc.compute({ battery_kwh: 2.0, total_cost_eur: 1350 }, calc.CONFIG)
    const csv = calc.buildCsv(r)
    expect(csv.startsWith('\uFEFF')).toBe(true)
    const lines = csv.slice(1).split('\r\n').filter(Boolean)
    expect(lines).toHaveLength(17) // header + year 0..15
    const header = lines[0].split(';')
    expect(header).toHaveLength(20)
    expect(header[0]).toBe('year')
    expect(header[3]).toBe('battery_loss_kwh')
    expect(header[4]).toBe('exported_kwh')
    expect(header[5]).toBe('electricity_price')
    expect(header[19]).toBe('etf_diff_liq')
    // Year 0 row: electricity_price === p_0
    const y0Cols = lines[1].split(';')
    expect(y0Cols[0]).toBe('0')
    expect(y0Cols[5]).toBe('0,3200')
    // Year 1 row: battery_loss_kwh > 0 and electricity_price 0,3200
    const y1Cols = lines[2].split(';')
    expect(Number(y1Cols[3].replace(',', '.'))).toBeGreaterThan(0)
    expect(y1Cols[5]).toBe('0,3200')
  })
})

describe('validation (AT-V), VAL-28 W-RANGE, & URL share round-trip', () => {
  it('rejects out-of-range inputs and allows boundary values', () => {
    expect(calc.compute({ panel_wp: 399 }, calc.CONFIG).ok).toBe(false)
    expect(calc.compute({ panel_wp: 400 }, calc.CONFIG).ok).toBe(true)
    expect(calc.compute({ panel_wp: 2000 }, calc.CONFIG).ok).toBe(true)
    expect(calc.compute({ panel_wp: 2001 }, calc.CONFIG).ok).toBe(false)
    expect(calc.compute({ inverter_w: 700 }, calc.CONFIG).ok).toBe(false)
    expect(calc.compute({ horizon_years: 10.5 }, calc.CONFIG).ok).toBe(false)
    expect(calc.compute({ yield_mode: 'manual', manual_yield_kwh: null }, calc.CONFIG).ok).toBe(false)
    expect(calc.compute({ region: 'mars' }, calc.CONFIG).errors.some(e => e.code === 'E-REGION')).toBe(true)
  })

  it('triggers all 7 VAL-28 W-RANGE rules without blocking calculation', () => {
    expect(calc.compute({ total_cost_eur: 6000 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'total_cost_eur')).toBe(true)
    expect(calc.compute({ electricity_price_eur: 0.70 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'electricity_price_eur')).toBe(true)
    expect(calc.compute({ electricity_price_eur: 0.10 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'electricity_price_eur')).toBe(true)
    expect(calc.compute({ electricity_price_eur: 0 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'electricity_price_eur')).toBe(false)
    expect(calc.compute({ electricity_inflation_pct: -3 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'electricity_inflation_pct')).toBe(true)
    expect(calc.compute({ electricity_inflation_pct: 7 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'electricity_inflation_pct')).toBe(true)
    expect(calc.compute({ feed_in_tariff_eur: 0.25 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'feed_in_tariff_eur')).toBe(true)
    expect(calc.compute({ degradation_pct: 2.0 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'degradation_pct')).toBe(true)
    expect(calc.compute({ annual_consumption_kwh: 400 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'annual_consumption_kwh')).toBe(true)
    expect(calc.compute({ annual_consumption_kwh: 20000 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'annual_consumption_kwh')).toBe(true)
    expect(calc.compute({ compare_etf: false, etf_return_pct: 15 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'etf_return_pct')).toBe(false)
    expect(calc.compute({ compare_etf: true, etf_return_pct: 15 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'etf_return_pct')).toBe(true)
    expect(calc.compute({ compare_etf: true, etf_return_pct: -5 }, calc.CONFIG).warnings.some(w => w.code === 'W-RANGE' && w.params.field === 'etf_return_pct')).toBe(true)
  })

  it('parses URL params, emits W-URL-INVALID for invalid enums (VAL-08), and round-trips share URL', () => {
    const p = calc.parseUrlParams('?lang=de&preset=P4&region=mars&electricity_price_eur=0,35&utm_source=test&v=1.1.0', calc.CONFIG)
    expect(p.lang).toBe('de')
    expect(p.inputs.panel_wp).toBe(900)
    expect(p.inputs.tilt).toBe(90)
    expect(p.inputs.region).toBe('central')
    expect(p.inputs.electricity_price_eur).toBe(0.35)
    expect(p.ignoredWarnings).toHaveLength(1)
    expect(p.ignoredWarnings[0].code).toBe('W-URL-INVALID')

    const share = calc.buildShareUrl(p.inputs, p.lang, calc.CONFIG, 'https://example.com/bkw.html')
    expect(share).toContain('https://example.com/bkw.html?')
    const p2 = calc.parseUrlParams(new URL(share).search, calc.CONFIG)
    expect(p2.lang).toBe('de')
    expect(p2.inputs.panel_wp).toBe(900)
    expect(p2.inputs.tilt).toBe(90)
    expect(p2.inputs.electricity_price_eur).toBe(0.35)
  })
})

describe('qa P3 fixes F1 (mobile sticky bar), F2 (iframe height shrink), & UI-08 README embed script', () => {
  it('f1: html/body use overflow-x: clip instead of hidden so position: sticky works', () => {
    const rule = html.match(/html,body\{[^}]*\}/)
    expect(rule).not.toBeNull()
    expect(rule[0]).toContain('overflow-x:clip')
    expect(html).not.toMatch(/overflow-x:\s*hidden/)
    expect(html).toMatch(/\.bkw-sticky-bar\{[^}]*position:sticky/)
    const rootRule = html.match(/\.bkw-app\{[^}]*\}/)
    expect(rootRule[0]).not.toMatch(/overflow/)
  })

  it('f2: reported iframe height depends on #bkw-root content height, not documentElement.scrollHeight', () => {
    expect(html).not.toContain('documentElement.scrollHeight')
    expect(html).toContain('getBoundingClientRect().height')
    expect(html).toContain('caifu-bkw-height')
    expect(html).toContain('ResizeObserver')
  })

  it('ui-08: README embed script has no undefined CALC_PARAMS, preserves ?v= cache-buster, and guards frame', () => {
    expect(readme).not.toContain('CALC_PARAMS')
    expect(readme).toContain('?v=1.1.0')
    expect(readme).toContain('if (!frame) return;')
    expect(readme).toContain('if (k !== "v") src.searchParams.set(k, v);')
  })
})
