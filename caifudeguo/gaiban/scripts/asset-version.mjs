// Cache-busting version for the caifu-gaiban iframe (0.1.2, N1).
// ?v= = <plugin version>-<12 hex of sha256 over index.html (without ?v= queries) + app.js + index.css>.
// The same token is written into the inner asset URLs of index.html, into app/asset-version.txt
// (read by the plugin at request time, no hashing per page load) and is checked by asset-version-check.mjs.
// Usage: node caifudeguo/gaiban/scripts/asset-version.mjs <app dir> [--check]
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'

const root = new URL('../../..', import.meta.url).pathname

export function pluginVersion() {
  const php = readFileSync(join(root, 'caifudeguo/gaiban/plugin/caifu-gaiban.php'), 'utf8')
  return /^ \* Version:\s+(\S+)/m.exec(php)[1]
}

/** index.html with any ?v=… on the asset URLs removed, so the hash does not depend on stamping. */
export function stripQueries(html) {
  return html.replace(/((?:src|href)="\.?\/?assets\/(?:app\.js|index\.css))\?v=[^"]*"/g, '$1"')
}

export function computeVersion(appDir, version = pluginVersion()) {
  const html = stripQueries(readFileSync(join(appDir, 'index.html'), 'utf8'))
  const h = createHash('sha256')
  for (const part of [version, html, readFileSync(join(appDir, 'assets/app.js')), readFileSync(join(appDir, 'assets/index.css'))]) {
    h.update(part)
    h.update('\0')
  }
  return `${version}-${h.digest('hex').slice(0, 12)}`
}

export function stamp(appDir) {
  const v = computeVersion(appDir)
  const p = join(appDir, 'index.html')
  const html = stripQueries(readFileSync(p, 'utf8'))
    .replace(/((?:src|href)="\.?\/?assets\/(?:app\.js|index\.css))"/g, `$1?v=${v}"`)
  writeFileSync(p, html)
  writeFileSync(join(appDir, 'asset-version.txt'), `${v}\n`)
  return v
}

export function check(appDir) {
  const problems = []
  const expected = computeVersion(appDir)
  const file = join(appDir, 'asset-version.txt')
  const stored = existsSync(file) ? readFileSync(file, 'utf8').trim() : '(missing)'
  if (stored !== expected)
    problems.push(`asset-version.txt is ${stored}, expected ${expected}`)
  const html = readFileSync(join(appDir, 'index.html'), 'utf8')
  for (const asset of ['app.js', 'index.css']) {
    const m = html.split(`assets/${  asset  }?v=`)[1]?.split('"')[0]
    if (!m)
      problems.push(`index.html: assets/${asset} has no ?v=`)
    else if (m !== expected)
      problems.push(`index.html: assets/${asset}?v=${m}, expected ${expected}`)
  }
  return { expected, problems }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const args = process.argv.slice(2)
  const dir = args.find(a => !a.startsWith('--'))
  if (!dir) {
    console.error('usage: asset-version.mjs <app dir> [--check]')
    process.exit(2)
  }
  if (args.includes('--check')) {
    const { expected, problems } = check(dir)
    if (problems.length) {
      console.error(problems.join('\n'))
      process.exit(1)
    }
    console.log(`asset version ok: ${expected}`)
  }
  else {
    console.log(`stamped asset version ${stamp(dir)}`)
  }
}
