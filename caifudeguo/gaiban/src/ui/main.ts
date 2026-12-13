// caifu 丐版财富自由计算器 — UI. Copyright (C) 2026 Rich Dr (caifudeguo.de). AGPL-3.0-only.
// No cookies, no localStorage/sessionStorage, no network requests: everything is computed in the browser.
import type { FieldId, RawInputs, Result } from '../core/calc'
import type { Dict, Lang } from '../i18n/messages'
import { compute, defaultInputs, display, fallbacksUsed, FIELD_IDS, FIELDS, fmt } from '../core/calc'
import { applyLinks, LINKS, scenarios, softWarnings, yearlyBalances } from '../core/extras'
import { dicts, tpl } from '../i18n/messages'
import { startHeightReporting } from './height'
import './style.css'

const SVG = 'http://www.w3.org/2000/svg'
const STEP_FIELDS: FieldId[][] = [
  ['monatliche_ausgaben', 'fruehrente_alter', 'renten_alter'],
  ['entgeltpunkte', 'rentenwert'],
  ['ausgaben_b', 'rente_b'],
  ['luecke_c', 'entnahmerate'],
  ['fondsA_val', 'fondsB_val', 'rendite', 'alter_jetzt', 'fruehrente_alter2', 'renten_alter2'],
]

const params = new URLSearchParams(location.search)
let lang: Lang = params.get('lang') === 'de' ? 'de' : 'zh'
let raw: RawInputs = defaultInputs()
const linked = new Set(Object.keys(LINKS))
let theme: 'light' | 'dark' = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

type Attrs = Record<string, string | number | boolean | undefined>
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: (Node | string | null)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false)
      continue
    if (k === 'class')
      el.className = String(v)
    else if (k === 'text')
      el.textContent = String(v)
    else el.setAttribute(k, v === true ? '' : String(v))
  }
  for (const kid of kids) {
    if (kid !== null)
      el.append(kid)
  }
  return el
}
function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, text?: string): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined)
      el.setAttribute(k, String(v))
  }
  if (text !== undefined)
    el.textContent = text
  return el
}

let d: Dict = dicts[lang]
const root = h('div', { class: 'gb' })
document.body.append(root)
const refs = {
  inputs: {} as Record<FieldId, HTMLInputElement>,
  notes: {} as Record<FieldId, HTMLElement>,
  linkTags: {} as Record<string, HTMLElement>,
  out: {} as Record<string, HTMLElement>,
  worked: {} as Record<string, HTMLElement>,
  chart: h('div', { class: 'gb-chart' }),
  scen: h('div', { class: 'gb-scen' }),
  live: h('div', { 'class': 'gb-sr', 'aria-live': 'polite', 'role': 'status' }),
}

function field(id: FieldId): HTMLElement {
  const f = FIELDS[id]
  const lab = d.fields[id]
  const input = h('input', { 'type': 'number', 'id': id, 'inputmode': 'decimal', 'step': f.step, 'min': f.min, 'max': f.max, 'aria-describedby': `${id}-note` })
  input.value = raw[id]
  input.addEventListener('input', () => {
    raw[id] = input.value
    if (linked.has(id))
      linked.delete(id)
    update()
  })
  refs.inputs[id] = input
  const labelRow = h('div', { class: 'gb-label-row' }, h('label', { for: id }, lab.label, ' ', h('span', { class: 'gb-unit', text: lab.unit })))
  const wrap = h('div', { class: 'gb-field' }, labelRow, input)
  if (id === 'rentenwert') {
    const infoId = 'rentenwert-info'
    const btn = h('button', { 'type': 'button', 'class': 'gb-info', 'aria-expanded': 'false', 'aria-controls': infoId, 'aria-label': d.rentenwertInfoLabel, 'text': 'i' })
    const box = h('p', { class: 'gb-infobox', id: infoId, hidden: true, text: d.rentenwertInfo })
    btn.addEventListener('click', () => {
      const open = box.hidden
      box.hidden = !open
      btn.setAttribute('aria-expanded', String(open))
    })
    labelRow.append(btn)
    wrap.append(box)
  }
  if (id in LINKS) {
    const tag = h('span', { class: 'gb-link' })
    refs.linkTags[id] = tag
    labelRow.append(tag)
  }
  const note = h('div', { class: 'gb-note', id: `${id}-note` })
  refs.notes[id] = note
  wrap.append(note)
  return wrap
}

function resultLine(key: keyof Dict['results'], cls = ''): HTMLElement {
  const r = d.results[key]
  const v = h('span', { class: 'gb-value', id: `res_${key}` })
  refs.out[`res_${key}`] = v
  const w = h('pre', { class: 'gb-worked-body' })
  refs.worked[key] = w
  return h('div', { class: `gb-result ${cls}` }, h('div', { class: 'gb-result-label', text: r.label }), h('div', {}, v, h('span', { class: 'gb-result-unit', text: ` ${r.unit}` })), h('details', { class: 'gb-worked' }, h('summary', { text: d.worked }), w))
}

function build(): void {
  d = dicts[lang]
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'de'
  document.documentElement.dataset.theme = theme
  document.title = d.docTitle
  root.textContent = ''
  const langBtns = h('div', { 'class': 'gb-lang', 'role': 'group', 'aria-label': d.langLabel })
  for (const [code, label] of [['zh', '中文'], ['de', 'Deutsch']] as const) {
    const b = h('button', { 'type': 'button', 'aria-pressed': String(lang === code), 'lang': code === 'zh' ? 'zh-Hans' : 'de', 'text': label })
    b.addEventListener('click', () => {
      if (lang !== code) {
        lang = code
        build()
      }
    })
    langBtns.append(b)
  }
  const themeBtn = h('button', { 'type': 'button', 'class': 'gb-theme', 'aria-label': d.themeLabel, 'aria-pressed': String(theme === 'dark'), 'text': theme === 'dark' ? '☀' : '☾' })
  themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark'
    build()
  })
  root.append(h('div', { class: 'gb-top' }, langBtns, themeBtn))
  root.append(h('header', { class: 'gb-hero' }, h('h1', { text: d.heroTitle }), h('p', { text: d.heroText })))

  const resultKeys: (keyof Dict['results'])[][] = [['fondsA'], ['rente'], ['luecke'], ['fondsB'], ['jahrA', 'monA', 'jahrB', 'monB']]
  d.steps.forEach((st, i) => {
    const card = h('section', { 'class': 'gb-step', 'aria-labelledby': `step${i + 1}-h` })
    card.append(h('div', { class: 'gb-badge', text: tpl(d.stepBadge, { n: i + 1 }) }), h('h2', { id: `step${i + 1}-h`, text: st.title }), h('p', { class: 'gb-desc', text: st.desc }))
    if (i === 4)
      card.append(h('p', { class: 'gb-desc', text: d.fundBNote }))
    card.append(h('div', { class: 'gb-formula' }, h('code', { text: st.formula }), st.hint ? h('div', { class: 'gb-hint', text: st.hint }) : null))
    card.append(h('div', { class: 'gb-grid' }, ...STEP_FIELDS[i]!.map(field)))
    card.append(h('div', { class: `gb-results${i === 4 ? ' multi' : ''}` }, ...resultKeys[i]!.map(k => resultLine(k))))
    root.append(card)
  })

  const sum = h('section', { 'class': 'gb-summary', 'aria-labelledby': 'sum-h' }, h('h2', { id: 'sum-h', text: d.summaryTitle }))
  for (const [key, label] of [['sum_fondsA', d.summary.fondsA], ['sum_fondsB', d.summary.fondsB], ['sum_monA', d.summary.monA], ['sum_monB', d.summary.monB], ['sum_total', d.summary.total]] as const) {
    const v = h('span', { class: 'gb-s-value', id: key })
    refs.out[key] = v
    sum.append(h('div', { class: `gb-s-row${key === 'sum_total' ? ' total' : ''}` }, h('span', { text: label }), v))
  }
  root.append(sum)
  root.append(h('section', { 'class': 'gb-step', 'aria-labelledby': 'chart-h' }, h('h2', { id: 'chart-h', text: d.chartTitle }), refs.chart))
  root.append(h('section', { 'class': 'gb-step', 'aria-labelledby': 'scen-h' }, h('h2', { id: 'scen-h', text: d.scenTitle }), h('p', { class: 'gb-desc', text: d.scenDesc }), refs.scen))
  root.append(h('footer', { class: 'gb-footer', text: d.disclaimer }), refs.live)
  update(true)
}

function eur(x: number, dec = 2): string {
  return `${fmt(x, dec)} €`
}
function pct(x: number): string {
  return `${fmt(x * 100, 2)} %`
}

function worked(r: Result): Record<string, string> {
  const yrs = (x: number): string => fmt(x, 2)
  const out: Record<string, string> = {
    fondsA: `= ${eur(r.ausgaben)} × 12 × (${yrs(r.renteAlter)} − ${yrs(r.fruhAlter)})\n= ${eur(r.fondsA)}`,
    rente: `= ${fmt(r.ep, 2)} × ${fmt(r.rentenwert, 2)} €\n= ${eur(r.rente)}`,
    luecke: `= ${eur(r.ausgaben_b)} − ${eur(r.rente_b)}\n= ${eur(r.luecke)}`,
    fondsB: r.entnahmerate > 0 ? `= ${eur(r.luecke_c)} × 12 ÷ ${pct(r.entnahmerate)}\n= ${eur(r.fondsB)}` : '= 0 €',
  }
  const nm = `n = ${yrs(r.fruehAlter2)} − ${yrs(r.alterJetzt)} + 1 = ${yrs(r.n)}\nm = ${yrs(r.renteAlter2)} − ${yrs(r.fruehAlter2)} = ${yrs(r.m)}\nr = ${pct(r.rendite)}\n`
  if (r.branch === 'annuity') {
    const q = 1 + r.rendite
    const f = q ** r.n - 1
    out.jahrA = `${nm}= ${eur(r.fA)} × ${pct(r.rendite)} ÷ (${fmt(q, 4)}^${yrs(r.n)} − 1)\n= ${eur(r.fA)} × ${pct(r.rendite)} ÷ ${fmt(f, 6)}\n= ${eur(r.jahrA)}`
    out.jahrB = `${nm}= ${eur(r.fB)} × ${pct(r.rendite)} ÷ ((${fmt(q, 4)}^${yrs(r.n)} − 1) × ${fmt(q, 4)}^${yrs(r.m)})\n= ${eur(r.fB)} × ${pct(r.rendite)} ÷ (${fmt(f, 6)} × ${fmt(q ** r.m, 6)})\n= ${eur(r.jahrB)}`
  }
  else if (r.branch === 'zero-return') {
    out.jahrA = `${nm}= ${eur(r.fA)} ÷ ${yrs(r.n)}\n= ${eur(r.jahrA)}`
    out.jahrB = `${nm}= ${eur(r.fB)} ÷ (${yrs(r.n)} + ${yrs(r.m)})\n= ${eur(r.jahrB)}`
  }
  else {
    out.jahrA = `${nm}${d.workedNone}`
    out.jahrB = out.jahrA
  }
  out.monA = `= ${eur(r.jahrA)} ÷ 12\n= ${eur(r.monA)}`
  out.monB = `= ${eur(r.jahrB)} ÷ 12\n= ${eur(r.monB)}`
  return out
}

function renderChart(r: Result): void {
  const c = refs.chart
  c.textContent = ''
  const rows = yearlyBalances(r)
  if (!rows || rows.length === 0) {
    c.append(h('p', { class: 'gb-desc', text: d.chartNA }))
    return
  }
  const W = 720
  const H = 300
  const L = 64
  const B = 36
  const T = 24
  const max = Math.max(1, ...rows.map(x => Math.max(0, x.a) + Math.max(0, x.b)))
  const step = (W - L - 8) / rows.length
  const bw = Math.max(1, step * 0.8)
  const y = (v: number): number => T + (H - T - B) * (1 - v / max)
  const svg = s('svg', { 'viewBox': `0 0 ${W} ${H}`, 'role': 'img', 'aria-label': tpl(d.chartAria, { from: rows[0]!.age, to: rows.at(-1)!.age, max: fmt(max) }), 'class': 'gb-svg' })
  for (let i = 0; i <= 4; i++) {
    const v = (max * i) / 4
    svg.append(s('line', { x1: L, x2: W - 4, y1: y(v), y2: y(v), class: 'gb-grid-line' }))
    svg.append(s('text', { 'x': L - 6, 'y': y(v) + 4, 'text-anchor': 'end', 'class': 'gb-axis' }, fmt(Math.round(v / 1000)) + (i ? 'k' : '')))
  }
  const labelEvery = Math.max(1, Math.ceil(rows.length / 10))
  rows.forEach((row, i) => {
    const x = L + i * step + (step - bw) / 2
    const a = Math.max(0, row.a)
    const b = Math.max(0, row.b)
    svg.append(s('rect', { x, width: bw, y: y(a), height: y(0) - y(a), class: 'gb-bar-a' }))
    svg.append(s('rect', { x, width: bw, y: y(a + b), height: y(a) - y(a + b), class: 'gb-bar-b' }))
    if (i % labelEvery === 0 || i === rows.length - 1)
      svg.append(s('text', { 'x': x + bw / 2, 'y': H - B + 16, 'text-anchor': 'middle', 'class': 'gb-axis' }, String(row.age)))
  })
  const gapStart = rows.findIndex(x => x.phase === 'gap')
  if (gapStart > 0) {
    const gx = L + gapStart * step
    svg.append(s('line', { x1: gx, x2: gx, y1: T - 8, y2: H - B, class: 'gb-phase-line' }))
    svg.append(s('text', { 'x': gx - 4, 'y': T - 10, 'text-anchor': 'end', 'class': 'gb-axis' }, d.chartSave))
    svg.append(s('text', { x: gx + 4, y: T - 10, class: 'gb-axis' }, d.chartGap))
  }
  svg.append(s('text', { 'x': W - 4, 'y': H - 4, 'text-anchor': 'end', 'class': 'gb-axis' }, d.chartAge))
  const legend = h('div', { class: 'gb-legend' }, h('span', { class: 'gb-key a' }), d.chartA, h('span', { class: 'gb-key b' }), d.chartB)
  const table = h('table', { class: 'gb-table' }, h('thead', {}, h('tr', {}, ...d.tableCols.map(t => h('th', { scope: 'col', text: t })))))
  const tb = h('tbody')
  for (const row of rows)
    tb.append(h('tr', { class: row.phase }, h('td', { text: String(row.age) }), h('td', { text: fmt(row.a) }), h('td', { text: fmt(row.b) }), h('td', { text: fmt(row.a + row.b) })))
  table.append(tb)
  c.append(legend, svg, h('p', { class: 'gb-hint', text: r.branch === 'annuity' ? d.chartNote : d.chartNoteZero }), h('details', { class: 'gb-worked' }, h('summary', { text: d.tableToggle }), h('div', { class: 'gb-table-wrap' }, table)))
}

function renderScenarios(): void {
  const c = refs.scen
  c.textContent = ''
  const sc = scenarios(raw)
  const table = h('table', { class: 'gb-table gb-scen-table' })
  table.append(h('thead', {}, h('tr', {}, h('th', { scope: 'col' }), ...sc.rates.map(rt => h('th', { scope: 'col', text: tpl(d.scenRate, { v: fmt(rt, rt % 1 ? 1 : 0) }) })))))
  const tb = h('tbody')
  for (const age of sc.ages) {
    const tr = h('tr', {}, h('th', { scope: 'row', text: tpl(d.scenAge, { v: fmt(age, age % 1 ? 2 : 0) }) }))
    for (const rt of sc.rates) {
      const cell = sc.cells.find(x => x.age === age && x.rate === rt)!
      tr.append(h('td', { class: cell.current ? 'current' : '' }, h('strong', { text: tpl(d.scenTotal, { v: fmt(cell.total, 0) }) }), h('br'), h('span', { class: 'gb-hint', text: tpl(d.scenFunds, { a: fmt(cell.fondsA), b: fmt(cell.fondsB) }) }), cell.current ? h('span', { class: 'gb-current', text: d.scenCurrent }) : null))
    }
    tb.append(tr)
  }
  table.append(tb)
  c.append(h('div', { class: 'gb-table-wrap' }, table))
}

let liveTimer: number | undefined
function update(initial = false): void {
  raw = applyLinks(raw, linked)
  const r = compute(raw)
  const disp = display(r)
  for (const id of FIELD_IDS) {
    const el = refs.inputs[id]
    if (el && document.activeElement !== el && el.value !== raw[id])
      el.value = raw[id]
  }
  for (const [k, v] of Object.entries(disp)) {
    const el = refs.out[k]
    if (el)
      el.textContent = k.startsWith('sum_') ? `${v} €${k === 'sum_total' ? ` ${d.summary.perMonth}` : ''}` : v
  }
  const w = worked(r)
  for (const [k, el] of Object.entries(refs.worked))
    el.textContent = w[k] ?? ''
  const fb = new Set(fallbacksUsed(raw))
  const warns = softWarnings(raw, r, linked)
  for (const id of FIELD_IDS) {
    const note = refs.notes[id]
    if (!note)
      continue
    const lines: string[] = []
    if (fb.has(id))
      lines.push(tpl(d.fallback, { v: fmt(FIELDS[id].fallback, FIELDS[id].fallback % 1 ? 1 : 0) }))
    for (const wn of warns.filter(x => x.field === id)) {
      const p = wn.params ?? {}
      lines.push(tpl(d.warnings[wn.id], { min: fmt(p.min ?? 0, 2).replace(/,00$/, ''), max: Number.isNaN(p.max) ? '∞' : fmt(p.max ?? 0, 2).replace(/,00$/, ''), step: p.step ?? '', value: fmt(p.value ?? 0, 2) }))
    }
    note.textContent = lines.join(' ')
    note.hidden = lines.length === 0
    refs.inputs[id]?.setAttribute('aria-invalid', String(warns.some(x => x.field === id && x.id === 'range')))
  }
  for (const [id, tag] of Object.entries(refs.linkTags)) {
    tag.textContent = ''
    if (linked.has(id)) {
      tag.append(h('span', { class: 'gb-chip', title: tpl(d.linkedTitle, { n: LINKS[id]!.from }), text: `↳ ${d.linked}` }))
    }
    else {
      const b = h('button', { type: 'button', class: 'gb-relink', text: `↺ ${d.relink}` })
      b.addEventListener('click', () => {
        linked.add(id)
        update()
        refs.inputs[id as FieldId]?.focus()
      })
      tag.append(b)
    }
  }
  renderChart(r)
  renderScenarios()
  window.clearTimeout(liveTimer)
  if (!initial)
    liveTimer = window.setTimeout(() => { refs.live.textContent = tpl(d.live, { v: disp.sum_total }) }, 600)
}

build()
startHeightReporting()
