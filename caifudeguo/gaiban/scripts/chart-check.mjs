import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const dist = fileURLToPath(new URL('../dist', import.meta.url))
// Checks (0.1.1): every SVG text renders at >= 12px, no text leaves the SVG / chart container, no two texts overlap.
// Usage: pnpm run gb:build && node caifudeguo/gaiban/scripts/chart-check.mjs   (CHROME=/path/to/chrome optional)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
const srv = createServer((q, s) => { let p = join(dist, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!existsSync(p)) { s.writeHead(404); return s.end() } s.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); s.end(readFileSync(p)) }).listen(0)
const b = await chromium.launch({ executablePath: process.env.CHROME || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined), args: ['--no-sandbox'] })
const widths = [320, 375, 414, 768, 1024, 1440]
const cases = [['default', {}], ['18/66/75', { alter_jetzt: '18', fruehrente_alter: '66', renten_alter: '75' }], ['64/65/66 short', { alter_jetzt: '64', fruehrente_alter: '65', renten_alter: '66' }], ['30/40/75 long gap', { alter_jetzt: '30', fruehrente_alter: '40', renten_alter: '75' }], ['55/56/57', { alter_jetzt: '20', fruehrente_alter: '56', renten_alter: '57' }], ['no gap 30/67/67', { fruehrente_alter: '67', renten_alter: '67' }], ['long save 18/66/67', { alter_jetzt: '18', fruehrente_alter: '66', renten_alter: '67' }]]
const results = []
let fails = 0
for (const lang of ['zh', 'de']) for (const w of widths) for (const [cname, vals] of cases) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } })
  const p = await ctx.newPage()
  await p.goto(`http://127.0.0.1:${  srv.address().port  }/?lang=${  lang}`)
  await p.waitForSelector('.gb-chart svg')
  for (const [id, v] of Object.entries(vals)) { await p.fill(`#${  id}`, v); await p.dispatchEvent(`#${  id}`, 'input') }
  await p.waitForTimeout(150)
  const m = await p.evaluate(() => {
    const svg = document.querySelector('.gb-chart svg')
    if (!svg) return { none: true }
    const sb = svg.getBoundingClientRect()
    const cont = document.querySelector('.gb-chart').getBoundingClientRect()
    const texts = [...svg.querySelectorAll('text')]
    let minFs = Infinity; const out = []
    for (const t of texts) {
      const cs = getComputedStyle(t)
      const scale = sb.width / svg.viewBox.baseVal.width
      const fs = Number.parseFloat(cs.fontSize) * scale
      minFs = Math.min(minFs, fs)
      const r = t.getBoundingClientRect()
      if (r.left < sb.left - 0.5 || r.right > sb.right + 0.5 || r.top < sb.top - 0.5 || r.bottom > sb.bottom + 0.5 || r.right > cont.right + 0.5 || r.left < cont.left - 0.5) out.push(`${t.textContent  } [${  r.left.toFixed(1)  },${  r.right.toFixed(1)  }] svg[${  sb.left.toFixed(1)  },${  sb.right.toFixed(1)  }]`)
    }
    // overlaps among text
    const rs = texts.map(t => [t.textContent, t.getBoundingClientRect()])
    const ov = []
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i][1]; const c = rs[j][1]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) ov.push(`${rs[i][0]  }/${  rs[j][0]}`) }
    return { n: texts.length, minFs, out, ov, svgW: sb.width }
  })
  if (m.none) { results.push([lang, w, cname, 'no chart']); continue }
  const bad = m.minFs < 11.99 || m.out.length || m.ov.length
  if (bad) fails++
  results.push([lang, w, cname, `n=${  m.n}`, `minFs=${  m.minFs.toFixed(2)}`, `svgW=${  m.svgW.toFixed(0)}`, m.out.length ? `CLIP ${  m.out.join(' ; ')}` : '', m.ov.length ? `OVERLAP ${  m.ov.join(',')}` : ''].join(' | '))
  await ctx.close()
}
for (const r of results) if (process.env.ALL || /CLIP|OVERLAP|minFs=(?:\d|1[01])\./.test(r)) console.log(r)
const per = {}
for (const r of results) { const [, w, , , f] = r.split(' | '); if (!f) continue; const v = +f.slice(6); per[w] = Math.min(per[w] ?? 99, v) }
console.log('min rendered font size per viewport width:', JSON.stringify(per))
console.log(fails ? `FAIL: ${  fails  } case(s)` : `OK: all ${  results.length  } cases pass`)
process.exitCode = fails ? 1 : 0
await b.close(); srv.close()
