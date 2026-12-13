// CI check (0.1.2, N1): builds the app, then fails if the stamped ?v= (asset-version.txt and the inner
// asset URLs in index.html) does not equal <plugin version>-<content hash of index.html + app.js + index.css>,
// and if the plugin does not use asset-version.txt for the iframe ?v=.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { check } from './asset-version.mjs'

const root = new URL('../../..', import.meta.url).pathname
const dir = new URL('../', import.meta.url).pathname
if (!process.argv.includes('--no-build'))
  execFileSync('npx', ['vite', 'build', '--config', 'caifudeguo/gaiban/vite.config.mjs'], { cwd: root, stdio: 'inherit' })

const { expected, problems } = check(join(dir, 'dist'))
const php = readFileSync(join(dir, 'plugin/caifu-gaiban.php'), 'utf8')
if (!/add_query_arg\('v', caifu_gaiban_asset_version\(\)/.test(php))
  problems.push('plugin: iframe src ?v= is not caifu_gaiban_asset_version()')
if (!php.includes("'/app/asset-version.txt'"))
  problems.push('plugin: caifu_gaiban_asset_version() does not read app/asset-version.txt')

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`asset version check ok: ?v=${expected}`)
