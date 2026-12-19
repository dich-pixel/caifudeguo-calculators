import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'

const htmlPath = path.resolve(
  import.meta.dirname,
  '../photovoltaik-rechner.html',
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
    Set,
    URL,
    URLSearchParams,
    Date,
    Infinity,
    NaN: Number.NaN,
    isNaN: Number.isNaN,
    isFinite: Number.isFinite,
  }
  vm.createContext(sandbox)
  for (const s of scripts) {
    vm.runInContext(s, sandbox)
  }
  return vm.runInContext(
    '({ CONFIG, I18N, EPS, compute, validateInputs, computeEegRate, computeAutarkieAndSC, computeLoanSchedule, computeStaticPayback, computePayback, computeIRR, stepEtfAccount, buildCsv, formatDe, parseLocaleNumber, parseUrlParams, buildShareUrl, renderCashflowChartSvg, renderEtfChartSvg, renderAnnualBarChartSvg })',
    sandbox,
  )
}

const calc = loadCalculatorSandbox()

describe('rooftop PV calculator - PRD scenarios S01-S10', () => {
  it('scenario S01: default 10 kWp + 10 kWh, cash, KUR, 20y', () => {
    const r = calc.compute({})
    expect(r.valid).toBe(true)
    expect(r.main.autarkie * 100).toBeCloseTo(69.68, 2)
    expect(r.main.sc_rate * 100).toBeCloseTo(28.44, 2)
    expect(r.main.totals.bat_loss_kwh).toBeCloseTo(3236.16, 2)
    expect(r.main.dynamic_payback.sustained).toBeCloseTo(17.80, 2)
    expect(r.main.lifetime_net_profit_eur).toBeCloseTo(2996.99, 2)
    expect(r.main.irr.value * 100).toBeCloseTo(1.54, 2)
    expect(r.batteryAnalysis.applicable).toBe(true)
    expect(r.batteryAnalysis.storage_cost_ct_per_kwh).toBeCloseTo(31.56, 2)
    expect(r.batteryAnalysis.incremental_net_profit_eur).toBeCloseTo(2093.67, 2)
  })

  it('scenario S02: 10 kWp without battery, 13.000 EUR', () => {
    const r = calc.compute({ kwp: 10, battery_kwh: 0, total_cost_eur: 13000, battery_cost_eur: null })
    expect(r.valid).toBe(true)
    expect(r.main.autarkie * 100).toBeCloseTo(31.51, 2)
    expect(r.main.sc_rate * 100).toBeCloseTo(12.86, 2)
    expect(r.main.dynamic_payback.sustained).toBeCloseTo(17.38, 2)
    expect(r.main.lifetime_net_profit_eur).toBeCloseTo(2203.32, 2)
    expect(r.main.irr.value * 100).toBeCloseTo(1.58, 2)
    expect(r.batteryAnalysis.status).toBe('no_battery')
  })

  it('scenario S03: 15 kWp + 10 kWh + EV + Heatpump', () => {
    const r = calc.compute({
      kwp: 15,
      battery_kwh: 10,
      total_cost_eur: 23000,
      battery_cost_eur: 4200,
      base_consumption_kwh: 4000,
      has_ev: true,
      ev_consumption_kwh: 2500,
      has_heatpump: true,
      heatpump_consumption_kwh: 3500,
    })
    expect(r.valid).toBe(true)
    expect(r.main.eeg_rate_ct).toBeCloseTo(7.3533, 4)
    expect(r.main.autarkie * 100).toBeCloseTo(55.73, 2)
    expect(r.main.dynamic_payback.sustained).toBeCloseTo(9.89, 2)
    expect(r.main.lifetime_net_profit_eur).toBeCloseTo(21482.54, 2)
    expect(r.main.irr.value * 100).toBeCloseTo(7.35, 2)
    expect(r.batteryAnalysis.storage_cost_ct_per_kwh).toBeCloseTo(23.50, 2)
    expect(r.batteryAnalysis.incremental_net_profit_eur).toBeCloseTo(6666.12, 2)
  })

  it('scenario S04: 6 kWp + 5 kWh, north Germany, east-west', () => {
    const r = calc.compute({
      kwp: 6,
      battery_kwh: 5,
      total_cost_eur: 12500,
      battery_cost_eur: 2600,
      base_consumption_kwh: 3500,
      region: 'north',
      orientation: 'east_west',
    })
    expect(r.valid).toBe(true)
    expect(r.main.first_year_yield_kwh).toBeCloseTo(4590, 2)
    expect(r.main.dynamic_payback.sustained).toBeNull()
    expect(r.main.lifetime_net_profit_eur).toBeCloseTo(-4579.03, 2)
    expect(r.main.irr.value * 100).toBeCloseTo(-4.43, 2)
    expect(r.batteryAnalysis.storage_cost_ct_per_kwh).toBeCloseTo(37.49, 2)
  })

  it('scenario S05: loan mode (20% down, 4.0%, 10y)', () => {
    const r = calc.compute({ financing_mode: 'loan', down_payment_eur: null, loan_interest_pct: 4.0, loan_term_years: 10 })
    expect(r.valid).toBe(true)
    expect(r.main.loan_amount_eur).toBeCloseTo(14800, 2)
    expect(r.main.loan_total_interest_eur).toBeCloseTo(3181.14, 2)
    expect(r.main.dynamic_payback.sustained).toBeNull()
    expect(r.main.lifetime_net_profit_eur).toBeCloseTo(-184.15, 2)
    expect(r.main.irr.value * 100).toBeCloseTo(-0.15, 2)
  })

  it('scenario S06: full feed-in (Volleinspeisung) 10 kWp', () => {
    const r = calc.compute({ feed_in_mode: 'voll', battery_kwh: 0, total_cost_eur: 13000, battery_cost_eur: null })
    expect(r.valid).toBe(true)
    expect(r.main.autarkie).toBe(0)
    expect(r.main.sc_rate).toBe(0)
    expect(r.main.dynamic_payback.sustained).toBeCloseTo(16.08, 2)
    expect(r.main.lifetime_net_profit_eur).toBeCloseTo(3187.46, 2)
    expect(r.main.irr.value * 100).toBeCloseTo(2.34, 2)
    expect(r.sensitivity.applicable).toBe(false)
    expect(r.sensitivity.status).toBe('not_applicable_voll')
    expect(r.vatComparison.recommended_mode).toBe('regel_full')
  })

  it('scenario S07: 0% purchase VAT with 5y Regelbesteuerung', () => {
    const r = calc.compute({ purchase_vat_pct: 0, vat_mode: 'regel_5y_kur' })
    expect(r.valid).toBe(true)
    expect(r.main.total_ev_ust_eur).toBeCloseTo(0, 2)
    expect(r.main.lifetime_net_profit_eur).toBeCloseTo(3080.08, 2)
    expect(r.vatComparison.modes.regel_5y_kur.diff_vs_kur_eur).toBeCloseTo(83.09, 2)
    expect(r.vatComparison.modes.regel_full.diff_vs_kur_eur).toBeCloseTo(387.94, 2)
    expect(r.warnings).toContain('WARN-03')
  })

  it('scenario S08: 19% purchase VAT with 5y Regelbesteuerung', () => {
    const r = calc.compute({ purchase_vat_pct: 19, vat_mode: 'regel_5y_kur' })
    expect(r.valid).toBe(true)
    expect(r.main.purchase_vorsteuer_eur).toBeCloseTo(2953.78, 2)
    expect(r.main.lifetime_net_profit_eur).toBeCloseTo(5300.30, 2)
    expect(r.vatComparison.modes.regel_5y_kur.diff_vs_kur_eur).toBeCloseTo(2303.31, 2)
    expect(r.vatComparison.recommended_mode).toBe('regel_5y_kur')
  })

  it('scenario S09: 25-year horizon (Post-EEG 4.0 ct/kWh)', () => {
    const r = calc.compute({ horizon_years: 25 })
    expect(r.valid).toBe(true)
    expect(r.main.dynamic_payback.sustained).toBeCloseTo(17.80, 2)
    expect(r.main.lifetime_net_profit_eur).toBeCloseTo(8852.01, 2)
    expect(r.main.irr.value * 100).toBeCloseTo(3.33, 2)
    expect(r.batteryAnalysis.storage_cost_ct_per_kwh).toBeCloseTo(26.40, 2)
  })

  it('scenario S10: default scenario with ETF comparison', () => {
    const r = calc.compute({ compare_etf: true })
    expect(r.valid).toBe(true)
    expect(r.main.etf.pv_reinvest_net_eur).toBeCloseTo(39167.75, 2)
    expect(r.main.etf.etf_only_net_eur).toBeCloseTo(53092.80, 2)
    expect(r.main.etf.etf_diff_eur).toBeCloseTo(-13925.05, 2)
  })
})

describe('rooftop PV calculator - PRD unit tests U-01 to U-08', () => {
  it('unit U-01: EEG tiered feed-in rates', () => {
    expect(calc.computeEegRate(10, 'ueberschuss', null) * 100).toBeCloseTo(7.70, 4)
    expect(calc.computeEegRate(15, 'ueberschuss', null) * 100).toBeCloseTo(7.3533, 4)
    expect(calc.computeEegRate(10, 'voll', null) * 100).toBeCloseTo(12.22, 4)
    expect(calc.computeEegRate(25, 'voll', null) * 100).toBeCloseTo(11.032, 4)
  })

  it('unit U-02: auto autarkie & SC rate', () => {
    const a1 = calc.computeAutarkieAndSC({ feed_in_mode: 'ueberschuss', self_consumption_mode: 'auto', battery_kwh: 0, has_ev: false, has_heatpump: false }, 9800, 4000)
    expect(a1.autarkie * 100).toBeCloseTo(31.51, 2)
    expect(a1.sc_rate * 100).toBeCloseTo(12.86, 2)

    const a2 = calc.computeAutarkieAndSC({ feed_in_mode: 'ueberschuss', self_consumption_mode: 'auto', battery_kwh: 10, has_ev: false, has_heatpump: false }, 9800, 4000)
    expect(a2.autarkie * 100).toBeCloseTo(69.68, 2)
    expect(a2.sc_rate * 100).toBeCloseTo(28.44, 2)

    const a3 = calc.computeAutarkieAndSC({ feed_in_mode: 'ueberschuss', self_consumption_mode: 'auto', battery_kwh: 10, has_ev: true, has_heatpump: true }, 14700, 10000)
    expect(a3.autarkie * 100).toBeCloseTo(55.73, 2)
  })

  it('unit U-03: loan schedule & remaining loan balance when term > horizon', () => {
    const sched = calc.computeLoanSchedule(14800, 4.0, 10, 10)
    expect(sched.years[9].loan_balance).toBeCloseTo(0, 2)
    expect(sched.total_interest).toBeCloseTo(3181.14, 2)

    const r = calc.compute({ financing_mode: 'loan', loan_term_years: 15, horizon_years: 10, compare_etf: true })
    expect(r.valid).toBe(true)
    expect(r.main.remaining_loan_balance_eur).toBeCloseTo(5944.33, 2)
    expect(r.warnings).toContain('WARN-05')
  })

  it('unit U-04: VAT 0%, 19%, KUR switch, and BMF Entnahme', () => {
    const r0 = calc.compute({ purchase_vat_pct: 0, vat_mode: 'regel_5y_kur' })
    expect(r0.main.total_ev_ust_eur).toBe(0)

    const r19 = calc.compute({ purchase_vat_pct: 19, vat_mode: 'regel_5y_kur', vat_entnahme_private: false })
    expect(r19.main.purchase_vorsteuer_eur).toBeCloseTo(2953.78, 2)
    expect(r19.main.rows[1].vorsteuer).toBeCloseTo(15.97, 2)
    expect(r19.main.rows[1].ev_ust).toBeCloseTo(142.41, 2)
    expect(r19.main.rows[6].vat_net).toBe(0)

    const rEnt = calc.compute({ purchase_vat_pct: 19, vat_mode: 'regel_5y_kur', vat_entnahme_private: true })
    expect(rEnt.main.rows[1].ev_ust).toBe(0)
    expect(rEnt.main.rows[1].vorsteuer).toBeCloseTo(11.43, 2)
    expect(rEnt.warnings).toContain('WARN-04')
  })

  it('unit U-05: battery round-trip loss & manual SC disabled', () => {
    const r = calc.compute({})
    expect(r.main.rows[1].bat_loss_kwh).toBeCloseTo(169.63, 2)
    expect(r.main.totals.bat_loss_kwh).toBeCloseTo(3236.16, 2)
    expect(r.batteryAnalysis.storage_cost_ct_per_kwh).toBeCloseTo(31.56, 2)
    expect(r.batteryAnalysis.incremental_net_profit_eur).toBeCloseTo(2093.67, 2)

    const rMan = calc.compute({ self_consumption_mode: 'manual', manual_self_consumption_pct: 30 })
    expect(rMan.batteryAnalysis.applicable).toBe(false)
    expect(rMan.batteryAnalysis.status).toBe('disabled_manual_sc')
  })

  it('unit U-06: dynamic payback edge cases', () => {
    // Replacement dips cumulative back below zero
    const pb1 = calc.computePayback([-1000, -400, 200, -100, 500])
    expect(pb1.first).toBeCloseTo(1.67, 2)
    expect(pb1.sustained).toBeCloseTo(3.17, 2)

    // 100% subsidy -> 0 years
    const pb2 = calc.computePayback([0, 500, 1000])
    expect(pb2.first).toBe(0)
    expect(pb2.sustained).toBe(0)

    // 100% loan zero equity: negative then positive
    const pb3 = calc.computePayback([0, -500, -800, -400, 600])
    expect(pb3.first).toBeCloseTo(3.40, 2)
    expect(pb3.sustained).toBeCloseTo(3.40, 2)
  })

  it('unit U-07: IRR solver and static payback edge cases', () => {
    const irrStd = calc.computeIRR([-10000, 1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500])
    expect(irrStd.status).toBe('ok')
    expect(irrStd.value * 100).toBeCloseTo(8.14, 2)

    expect(calc.computeIRR([0, 100, 200]).status).toBe('undefined_no_outflow')
    expect(calc.computeIRR([-100, -200, -300]).status).toBe('no_sign_change')

    // Zero equity loan: cf0 = 0, negative then positive
    const irrZeroEq = calc.computeIRR([0, -500, -300, 400, 1000])
    expect(irrZeroEq.status).toBe('ok')
    expect(irrZeroEq.value).toBeGreaterThan(0.2)
    // Real 100% loan zero-equity scenario via compute()
    const zeroEqLoan = calc.compute({ financing_mode: 'loan', down_payment_eur: 0, kwp: 15, battery_kwh: 10, total_cost_eur: 23000, has_ev: true, has_heatpump: true })
    expect(zeroEqLoan.valid).toBe(true)
    expect(zeroEqLoan.main.static_payback.status).toBe('not_applicable_zero_equity')
    expect(zeroEqLoan.main.irr.status).toBe('ok')

    const spZeroEq = calc.computeStaticPayback(0, -500, [0, -500, -800, -400, 600])
    expect(spZeroEq.value).toBeNull()
    expect(spZeroEq.status).toBe('not_applicable_zero_equity')

    const spSub = calc.computeStaticPayback(0, 500, [0, 500, 1000])
    expect(spSub.value).toBe(0)
    expect(spSub.status).toBe('ok')
  })

  it('unit U-08: ETF single-year Vorabpauschale and tax', () => {
    const step = calc.stepEtfAccount(10000, 10000, 0.06, 0.032)
    expect(step.vorabpauschale).toBeCloseTo(224.00, 2)
    expect(step.tax).toBeCloseTo(41.36, 2)
  })
})

describe('rooftop PV calculator - validations ERR-01..ERR-29 & WARN-01..WARN-06', () => {
  const errCases = [
    ['ERR-01', { kwp: 0.5 }],
    ['ERR-02', { battery_kwh: 50 }],
    ['ERR-03', { total_cost_eur: -10 }],
    ['ERR-04', { subsidy_eur: -1 }],
    ['ERR-05', { yield_mode: 'bad' }],
    ['ERR-06', { yield_mode: 'manual', manual_yield_kwh: null }],
    ['ERR-07', { base_consumption_kwh: 0 }],
    ['ERR-08', { electricity_price_eur: 2.5 }],
    ['ERR-09', { electricity_growth_pct: 20 }],
    ['ERR-10', { horizon_years: 9 }],
    ['ERR-11', { financing_mode: 'lease' }],
    ['ERR-12', { loan_interest_pct: 25 }],
    ['ERR-13', { loan_term_years: 26 }],
    ['ERR-14', { financing_mode: 'loan', down_payment_eur: -100 }],
    ['ERR-15', { vat_mode: 'invalid' }],
    ['ERR-16', { purchase_vat_pct: 30 }],
    ['ERR-17', { opex_vat_eligible_pct: 120 }],
    ['ERR-18', { replace_vat_pct: -1 }],
    ['ERR-19', { self_consumption_mode: 'manual', manual_self_consumption_pct: null }],
    ['ERR-20', { battery_kwh: 10, total_cost_eur: 10000, battery_cost_eur: 12000 }],
    ['ERR-21', { ev_consumption_kwh: 25000 }],
    ['ERR-22', { eeg_rate_override_ct: 60 }],
    ['ERR-23', { post_eeg_feed_in_eur: 0.6 }],
    ['ERR-24', { degradation_pct: 6 }],
    ['ERR-25', { annual_opex_eur: 6000 }],
    ['ERR-26', { opex_growth_pct: -10 }],
    ['ERR-27', { inverter_replace_year: 35 }],
    ['ERR-28', { battery_replace_eur: 40000 }],
    ['ERR-29', { etf_return_pct: 25 }],
  ]

  for (const [code, override] of errCases) {
    it(`triggers ${code}`, () => {
      const r = calc.compute(override)
      expect(r.valid).toBe(false)
      expect(r.errors.map(e => e.code)).toContain(code)
    })
  }

  it('triggers all warnings WARN-01..WARN-06', () => {
    expect(calc.compute({ kwp: 35 }).warnings).toContain('WARN-01')
    expect(calc.compute({ subsidy_eur: 20000 }).warnings).toContain('WARN-02')
    expect(calc.compute({ purchase_vat_pct: 0, vat_mode: 'regel_full' }).warnings).toContain('WARN-03')
    expect(calc.compute({ vat_mode: 'regel_5y_kur', vat_entnahme_private: true }).warnings).toContain('WARN-04')
    expect(calc.compute({ financing_mode: 'loan', loan_term_years: 25, horizon_years: 20 }).warnings).toContain('WARN-05')
    expect(calc.compute({ feed_in_mode: 'voll', battery_kwh: 10 }).warnings).toContain('WARN-06')
  })
})

describe('rooftop PV calculator - CSV, URL share, i18n, SVG & GDPR/F1/F2', () => {
  it('exports valid UTF-8 BOM semicolon CSV with Jahr=0 (21 / 24 columns)', () => {
    const rNoEtf = calc.compute({})
    const csv1 = calc.buildCsv(rNoEtf)
    expect(csv1.startsWith('\uFEFF')).toBe(true)
    const lines1 = csv1.slice(1).trim().split('\r\n')
    expect(lines1.length).toBe(22) // header + Jahr 0..20
    expect(lines1[0].split(';').length).toBe(21)
    expect(lines1[1].startsWith('0;')).toBe(true)

    const rEtf = calc.compute({ compare_etf: true })
    const csv2 = calc.buildCsv(rEtf)
    const lines2 = csv2.slice(1).trim().split('\r\n')
    expect(lines2[0].split(';').length).toBe(24)
    expect(lines2[0]).toContain('ETF_Nur_Netto_EUR;PV_Reinvest_Netto_EUR;ETF_Differenz_EUR')
  })

  it('round-trips share URL params and silently ignores invalid params', () => {
    const custom = Object.assign({}, calc.CONFIG.defaults, {
      kwp: 15,
      battery_kwh: 8,
      has_ev: true,
      financing_mode: 'loan',
      loan_term_years: 12,
      vat_mode: 'regel_5y_kur',
      purchase_vat_pct: 19,
      compare_etf: true,
      horizon_years: 25,
    })
    const url = calc.buildShareUrl(custom, 'de', 'https://caifudeguo.de/pv/')
    const parsed = calc.parseUrlParams(new URL(url).search)
    expect(parsed.lang).toBe('de')
    expect(parsed.params.kwp).toBe(15)
    expect(parsed.params.battery_kwh).toBe(8)
    expect(parsed.params.has_ev).toBe(true)
    expect(parsed.params.financing_mode).toBe('loan')
    expect(parsed.params.loan_term_years).toBe(12)
    expect(parsed.params.vat_mode).toBe('regel_5y_kur')
    expect(parsed.params.purchase_vat_pct).toBe(19)
    expect(parsed.params.compare_etf).toBe(true)
    expect(parsed.params.horizon_years).toBe(25)

    // Invalid params silently fall back without throwing
    const bad = calc.parseUrlParams('?kwp=999&bat=abc&unknown=123&ym=manual&fin=invalid&hor=99')
    expect(bad.params.kwp).toBe(calc.CONFIG.defaults.kwp)
    expect(bad.params.battery_kwh).toBe(calc.CONFIG.defaults.battery_kwh)
    expect(bad.params.yield_mode).toBe('auto')
    expect(bad.params.financing_mode).toBe('cash')
    expect(bad.params.horizon_years).toBe(20)
  })

  it('has complete zh and de i18n dictionaries', () => {
    expect(Object.keys(calc.I18N.zh).sort()).toEqual(Object.keys(calc.I18N.de).sort())
    expect(Object.keys(calc.I18N.zh.errors).length).toBe(29)
    expect(Object.keys(calc.I18N.de.errors).length).toBe(29)
    expect(Object.keys(calc.I18N.zh.warnings).length).toBe(6)
    expect(Object.keys(calc.I18N.de.warnings).length).toBe(6)
    expect(calc.I18N.zh.policy.items.length).toBe(6)
    expect(calc.I18N.de.policy.items.length).toBe(6)
  })

  it('renders pure SVG charts cleanly', () => {
    const r = calc.compute({ compare_etf: true })
    expect(calc.renderCashflowChartSvg(r.main, 'zh')).toContain('<svg ')
    expect(calc.renderEtfChartSvg(r.main, 'de')).toContain('<svg ')
    expect(calc.renderAnnualBarChartSvg(r.main, 'zh')).toContain('<svg ')
  })

  it('meets GDPR, zero-storage, size <= 180 KB, F1 (clip) and F2 (root height) rules', () => {
    const bytes = Buffer.byteLength(html, 'utf8')
    expect(bytes).toBeLessThanOrEqual(180 * 1024)
    expect(html).not.toMatch(/<script[^>]+src=/i)
    expect(html).not.toMatch(/<link[^>]+stylesheet/i)
    expect(html).not.toMatch(/fonts\.googleapis|cdn\.jsdelivr|unpkg\.com|cdnjs/i)
    expect(html).not.toMatch(/\blocalStorage\b|\bsessionStorage\b|document\.cookie|\bindexedDB\b/)
    expect(html).toContain('overflow-x: clip')
    expect(html).not.toContain('overflow-x: hidden')
    expect(html).toContain('caifu-pv-height')
    expect(html).not.toContain('documentElement.scrollHeight')
  })

  it('matches v0.1.1 battery defaults, unchanged totals, and bilingual EEG 2026/2027 notice', () => {
    expect(calc.CONFIG.version).toBe('0.1.1')
    expect(calc.CONFIG.battery_default_eur_per_kwh).toBe(420)
    expect(calc.CONFIG.defaults.battery_cost_eur).toBe(4200)
    expect(calc.CONFIG.presets.P2.total_cost_eur).toBe(18500)
    expect(calc.CONFIG.presets.P2.battery_cost_eur).toBe(4200)
    expect(calc.CONFIG.presets.P3.total_cost_eur).toBe(23000)
    expect(calc.CONFIG.presets.P3.battery_cost_eur).toBe(4200)
    expect(calc.CONFIG.presets.P4.total_cost_eur).toBe(12500)
    expect(calc.CONFIG.presets.P4.battery_cost_eur).toBe(2600)
    expect(calc.I18N.zh.eegNotice).toContain('2026-08-01')
    expect(calc.I18N.zh.eegNotice).toContain('2026-12-31')
    expect(calc.I18N.zh.eegNotice).toContain('2027')
    expect(calc.I18N.de.eegNotice).toContain('01.08.2026')
    expect(calc.I18N.de.eegNotice).toContain('31.12.2026')
    expect(calc.I18N.de.eegNotice).toContain('2027')
    expect(html).toContain('id="eeg-validity-notice"')
  })
})
