# caifudeguo-calculators

> **Modified version / 修改版.** This repository is a fork of
> [finanzfluss/calculators](https://github.com/finanzfluss/calculators), based on commit
> [`dcc29a69bdd8a3943d092e4c86ad42bff2767e1a`](https://github.com/finanzfluss/calculators/tree/dcc29a69bdd8a3943d092e4c86ad42bff2767e1a)
> (2026-10-09). It is used for the calculators on [caifudeguo.de](https://www.caifudeguo.de/).
> It is not affiliated with or endorsed by Finanzfluss / Finflow GmbH.
>
> 本仓库是 finanzfluss/calculators 的 fork，基于上面的 commit，用于 caifudeguo.de 上的计算器，与 Finanzfluss / Finflow GmbH 没有合作或背书关系。

## License / 许可证

GNU Affero General Public License v3.0 (AGPL-3.0), same as upstream. See [LICENSE](./LICENSE).
Copyright of the original code: Finflow GmbH and the upstream contributors.

## Changes from upstream / 相对原版的改动

Branch `caifudeguo/main` holds all changes; `main` mirrors upstream.

This fork currently ships five calculators for [caifudeguo.de](https://www.caifudeguo.de/). 本 fork 目前提供下面五个计算器。GitHub Pages 首页：<https://dich-pixel.github.io/caifudeguo-calculators/>

### AV-Depot calculator / 养老投资账户计算器（0.4.0）

WordPress plugin `caifudeguo-av-depot`, shortcode `[caifudeguo_av_depot]`. It is also published as a static page on GitHub Pages (no WordPress required):

<https://dich-pixel.github.io/caifudeguo-calculators/av-depot/>

The UI has a **中文 | Deutsch** toggle (pure German in Deutsch mode). `?lang=de` or `?lang=zh` in the URL wins; otherwise the page defaults to Chinese. The shortcode accepts `lang="de"` or `lang="zh"` (other values are ignored and the calculator stays in Chinese). The calculator does not use cookies, `localStorage`, or `sessionStorage`.

计算核心是 vendored 的 finanzfluss AV-Depot core，固定在 commit [`dcc29a6`](https://github.com/finanzfluss/calculators/tree/dcc29a69bdd8a3943d092e4c86ad42bff2767e1a)，由 `caifudeguo/check-core.mjs`（`pnpm run check:core`）校验。静态页面：`pnpm run av:build`（Node 22.14.0，见 `.nvmrc`）。插件 ZIP 推荐用：

```bash
COREPACK_HOME=$HOME/.cache/corepack npx -y -p node@22.14.0 node caifudeguo/wp-plugin/build-zip.mjs
```

GitHub Release: [av-depot-v0.4.0](https://github.com/dich-pixel/caifudeguo-calculators/releases/tag/av-depot-v0.4.0)，插件包 `caifudeguo-av-depot-0.4.0-893bdba.zip`。插件说明见 [`caifudeguo/wp-plugin/caifudeguo-av-depot/readme.txt`](./caifudeguo/wp-plugin/caifudeguo-av-depot/readme.txt)。

### 买房 vs 租房计算器（1.0.0）

WordPress plugin `caifu-buy-vs-rent`，短代码 `[caifu_buy_vs_rent]`，也提供 Gutenberg 区块。中文界面，可切换德语。这是为 caifudeguo.de 新写的计算器，**不是** finanzfluss/calculators 的派生作品。目前只以 WordPress 插件发布，没有网页版（不在 GitHub Pages 上提供）。

开发、打包和测试接口见 [`caifudeguo/buy-vs-rent/README.md`](./caifudeguo/buy-vs-rent/README.md)。GitHub Release: [buy-vs-rent-v1.0.0](https://github.com/dich-pixel/caifudeguo-calculators/releases/tag/buy-vs-rent-v1.0.0)，插件包 `caifu-buy-vs-rent-1.0.0-7708bd2.zip`。

### 丐版财富自由计算器（0.1.4）

WordPress 插件 `caifu-gaiban`，短代码 `[caifu_gaiban]`。重做文章「德国丐版财富自由退休指南」里的计算器，输入和计算逻辑与原计算器一致（golden test 在 CI 中比对原页面脚本），新增可填写的 Rentenwert（默认 37,6）、步骤自动带入、代入过程、逐年余额图、情景对比和中文/德语切换。网页版（GitHub Pages，无需 WordPress）：

<https://dich-pixel.github.io/caifudeguo-calculators/gaiban/>

最新发布版 **0.1.4**（GitHub Release [caifu-gaiban-v0.1.4](https://github.com/dich-pixel/caifudeguo-calculators/releases/tag/caifu-gaiban-v0.1.4)，插件包 `caifu-gaiban-0.1.4-2e03429.zip`）。详见 [`caifudeguo/gaiban/README.md`](./caifudeguo/gaiban/README.md)。

### 阳台光伏（Balkonkraftwerk）回本计算器（0.1.1）

单文件静态 HTML 计算器（`caifudeguo/balkonkraftwerk/balkonkraftwerk-rechner.html`，零外部 CDN，支持 WordPress `<iframe>` 自动高度嵌入、顶部 `CONFIG` 配置、中德双语、储能增量对比、ETF 机会成本对比、敏感性矩阵、分享链接与 CSV 导出）。原创实现，**不是** finanzfluss/calculators 的派生作品。网页版（GitHub Pages，无需 WordPress）：

<https://dich-pixel.github.io/caifudeguo-calculators/balkonkraftwerk/>

嵌入方式与 `CONFIG` 说明见 [`caifudeguo/balkonkraftwerk/README.md`](./caifudeguo/balkonkraftwerk/README.md)。

### 屋顶太阳能（Photovoltaik）回本计算器（0.1.0）

单文件静态 HTML 计算器（`caifudeguo/rooftop-pv/photovoltaik-rechner.html`，零外部 CDN，支持 WordPress `<iframe>` 自动高度嵌入、顶部 `CONFIG` 配置、中德双语、2026 EEG 阶梯上网电价、全款/贷款、增值税 KUR vs Regelbesteuerung 三方案对比、储能经济性分析、ETF 同口径对比、3×4 敏感性矩阵、分享链接与 CSV 导出）。原创实现，**不是** finanzfluss/calculators 的派生作品。网页版（GitHub Pages，无需 WordPress）：

<https://dich-pixel.github.io/caifudeguo-calculators/rooftop-pv/>

嵌入方式与 `CONFIG` 说明见 [`caifudeguo/rooftop-pv/README.md`](./caifudeguo/rooftop-pv/README.md)。

### Change log

| Date       | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-10-11 | Added this notice to the README. No code changes yet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 2026-10-11 | Added `caifudeguo/check-core.mjs` + `core-manifest.json`: CI fails if the AV-Depot core (`av-depot.ts`, `income-tax.ts`, `constants/av-depot.ts`, `src/utils/**`) differs from upstream, except files listed in `allowedChanges`. Run `pnpm run check:core`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 2026-10-11 | `package.json`: renamed to `caifudeguo-calculators`, description marks it as a modified version of finanzfluss/calculators, homepage/repository/bugs point to this repo, removed `finanzfluss`/`finflow` keywords. `author: Finflow GmbH` and `license: AGPL-3.0` kept.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 2026-10-17 | Stage 2: Chinese AV-Depot page `caifudeguo/av-ui/` (Vite, validates with the unchanged core's schema from `src/` and calculates with a machine-generated precise copy of it (`caifudeguo/av-ui/src/generated/av-depot-precise.ts`, see next row); rules in `RULES.md`, copy deck `COPY.md`), WordPress plugin `caifudeguo/wp-plugin/` (`pnpm run wp:zip`), lint fixes, lint/tsc/build in CI, removed unused `.github/calculators-icon.svg`. `src/` unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-10-17 | The AV page runs `caifudeguo/av-ui/src/generated/av-depot-precise.ts`, a mechanically generated copy of the dcc29a6 core `src/calculators/av-depot.ts` in which only `depotPair()` returns raw numbers instead of formatted strings (generator `caifudeguo/av-ui/scripts/precise-core.mjs`; `pnpm run check:core` fails if the copy is stale).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-10-18 | Stage 3 (chore): Node pinned to 22.14.0 (`.nvmrc`, `engines` as a hint only, CI `node-version-file: .nvmrc`). `wp:zip` stops unless the running Node is v22.14.0 (`--allow-node-mismatch` overrides; SOURCE.txt records the actual Node/pnpm version). **Recommended** zip build (verified): `COREPACK_HOME=$HOME/.cache/corepack npx -y -p node@22.14.0 node caifudeguo/wp-plugin/build-zip.mjs`. Alternative: `nvm use && pnpm run wp:zip`. Do not rely on `/exec-daemon/node`: it is not guaranteed to be 22.14.0 (after a box restart it was v22.23.3), and build-zip stops on such a mismatch by design. `src/` unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-10-18 | Stage 3: comparison of savings amounts in `caifudeguo/av-ui/` (`src/compare.ts`, `src/cmp3.ts`, `src/chart.ts`): table + inline-SVG chart for 12 fixed amounts plus the user's amount, one full core run each; Förderung row in the main result; untouched kid rows are not calculated; narrow-screen error banner. Rules with line numbers in `caifudeguo/av-ui/RULES.md` („Stage 3“). `src/` unchanged. **Build box:** build the release zip only with the command in the row above (`COREPACK_HOME=$HOME/.cache/corepack npx -y -p node@22.14.0 node caifudeguo/wp-plugin/build-zip.mjs`). For tests and lint use the same Node: `COREPACK_HOME=$HOME/.cache/corepack npx -y -p node@22.14.0 bash -c 'pnpm install --frozen-lockfile && pnpm vitest run'`. |
| 2026-10-22 | Stage 4 (AV-Depot 0.2.0): single filing only (no Zusammenveranlagung); footnotes and spouse-eligibility (mittelbar zulageberechtigt) notes; comparison layout fixes. `src/` unchanged. |
| 2026-10-22 | Stage 5 (AV-Depot 0.3.0): relative difference line on the chart (right axis, %); early-withdrawal (schädliche Verwendung) comparison layer (not part of the Finanzfluss core). `src/` unchanged. |
| 2026-10-24 | AV-Depot 0.3.1: version bump only. |
| 2026-10-29 | AV-Depot 0.3.2: chart always visible; details collapsed; iframe height still updates when scripts are delayed (for example WP Rocket Delay JavaScript). |
| 2026-10-31 | AV-Depot 0.3.3: default Basiszins 3,2 %; retirement taxable income defaults to 50 % of savings-phase income and can be restored. |
| 2026-11-26 | 买房 vs 租房 calculator 1.0.0 (`caifudeguo/buy-vs-rent/`): new WordPress plugin `caifu-buy-vs-rent` (shortcode `[caifu_buy_vs_rent]`). Deterministic model, scenario matrix, Monte Carlo, Chinese/German UI, admin defaults, Gutenberg block. Original work, not derived from finanzfluss/calculators. Upstream `src/` unchanged. |
| 2026-11-28 | Publish the AV-Depot UI on GitHub Pages: <https://dich-pixel.github.io/caifudeguo-calculators/av-depot/> (workflow `.github/workflows/pages.yml`, `pnpm run av:build`). |
| 2026-11-28 | AV-Depot: Chinese / pure-German language toggle. `?lang=de` or `?lang=zh` wins; otherwise Chinese. No browser storage. Shortcode `[caifudeguo_av_depot]` accepts `lang`. |
| 2026-12-03 | AV-Depot 0.4.0: version bump recording the language toggle and GitHub Pages deployment. Plugin zip `caifudeguo-av-depot-0.4.0-893bdba.zip`. Calculation core unchanged. |
| 2026-12-18 | 阳台光伏（Balkonkraftwerk）回本计算器 0.1.1 (`caifudeguo/balkonkraftwerk/`): PRD v1.1 upgrade — new CALC-05 surplus-capture battery model, round-trip battery loss deducted from export (20-col CSV with `battery_loss_kwh`), CALC-21 `C_0 = 0` dip-and-recover payback, CALC-23 `multiple_roots` & `> 1.000 %` IRR guards, unified CALC-40/VAL-21 `W-BATCOST` & capped manual baseline, full VAL-28 range warnings, sensitivity `capped` markers & Euclidean highlight tolerance, updated DIN VDE V 0126-95 / UBA 2025 (0.344 kg/kWh) / MaStR / WEG / Solarspitzengesetz zh/de copy, and UI-08 `?v=` embed snippet. |
| 2026-12-18 | 阳台光伏（Balkonkraftwerk）回本计算器 0.1.0 (`caifudeguo/balkonkraftwerk/`): single-file static HTML calculator with inline SVG charts, zh/de UI, storage & ETF comparison, sensitivity matrix, CSV export, share link, `postMessage` auto-height, and GitHub Pages deployment (<https://dich-pixel.github.io/caifudeguo-calculators/balkonkraftwerk/>). Original work; upstream `src/` unchanged. |

---

_Original README follows / 以下为原版 README：_

**@finanzfluss/calculators** (original title)

A selection of financial calculators used on the Finanzfluss Website: [https://www.finanzfluss.de/rechner/](https://www.finanzfluss.de/rechner/)

🎯 **Type-safe**: built with TypeScript and Zod validation

🔍 **Real-world tested**: used by millions of Finanzfluss users

🏛️ **German tax system support**: Correct tax and insurance calculation

<br />

## Installation

```bash
# pnpm
pnpm add -D @finanzfluss/calculators

# npm
npm install -D @finanzfluss/calculators

# yarn
yarn add -D @finanzfluss/calculators
```

<br />

## Calculators

### Compound Interest Calculator

The Zinseszinsrechner ([https://finanzfluss.de/rechner/zinseszinsrechner](https://www.finanzfluss.de/rechner/zinseszinsrechner/)) demonstrates the power of compound interest for long-term wealth building. It calculates how investments grow over time when returns are reinvested, helping users visualize the compound effect on their savings.

#### Key Features:

- **Flexible starting capital** support for both lump-sum investments and zero initial capital scenarios
- **Regular savings plans** with configurable monthly payment amounts to model systematic investing
- **Multiple compounding intervals** supporting monthly, quarterly, and yearly compounding periods
- **Long-term projections** with duration support from short-term to multi-decade investment horizons
- **Interest rate sensitivity analysis** showing how small changes in returns dramatically impact final wealth
- **Visual data output** providing detailed breakdowns of capital growth vs. compound interest accumulation
- **Realistic return modeling** with validation for reasonable interest rate ranges (-10000% to 10000%)

```ts
import { compoundInterest } from '@finanzfluss/calculators'

const input = {
  startCapital: 5000,
  monthlyPayment: 100,
  durationYears: 10,
  yearlyInterest: 7,
  type: 'monthly', // 'monthly', 'quarterly', or 'yearly'
}

// Validate input and calculate compound interest result
const result = compoundInterest.validateAndCalculate(input)

console.log(result.finalCapital) // Total capital after compound growth
console.log(result.totalPayments) // Sum of all payments made
console.log(result.totalInterest) // Total interest earned through compounding
console.log(result.diagramData) // Detailed growth data for visualization
```

<br />

### Savings Calculator

The Sparrechner ([https://finanzfluss.de/rechner/sparrechner](https://www.finanzfluss.de/rechner/sparrechner/)) is a versatile financial planning tool that calculates any unknown variable in a savings plan when all other variables are provided. It helps users plan their savings goals by solving for end value, starting capital, interest rate, duration, or payment amount.

#### Key Features:

- **Flexible calculation modes** solving for any of five variables: end value, start capital, interest rate, duration, or payment amount
- **Tax-optimized calculations** supporting both distributing and accumulating investment types with capital gains tax considerations
- **Partial tax exemption** modeling the German partial exemption (Teilfreistellung) for funds
- **Multiple saving intervals** supporting both monthly and yearly payment schedules
- **Visual growth tracking** providing detailed capital and interest accumulation data for charts

```ts
import { savings } from '@finanzfluss/calculators'

const input = {
  output: 'endValue', // What to calculate: 'endValue', 'startValue', 'yearlyInterest', 'monthlyDuration', or 'savingRate'
  startValue: 10000,
  savingRate: 200,
  saveIntervalType: 'monthly', // 'monthly' or 'yearly'
  savingType: 'inAdvance', // 'inAdvance' or 'inArrear'
  yearlyInterest: 7,
  interestIntervalType: 'monthly', // 'monthly', 'quarterly', or 'yearly'
  yearlyDuration: 20,
  considerCapitalGainsTax: true,
  capitalGainsTax: 26.375,
  distributionType: 'accumulating', // 'accumulating' or 'distributing'
  partialExemption: 30,
  useCompoundInterest: true,
}

// Validate input and calculate savings result
const result = savings.validateAndCalculate(input)

console.log(result.endValue) // Final portfolio value
console.log(result.deposits) // Total amount deposited
console.log(result.interestAfterTax) // Net interest earned after tax
console.log(result.yearlyDuration) // Duration in years
console.log(result.monthlyDuration) // Duration in months
console.log(result.diagramData) // Detailed capital and interest growth data
```

<br />

### Gross-to-Net Calculator

The Brutto-Netto-Rechner ([https://finanzfluss.de/rechner/brutto-netto-rechner](https://www.finanzfluss.de/rechner/brutto-netto-rechner/)) calculates a net salary from gross income, accounting for all German tax and social insurance deductions. It is based on the official pseudo code for tax calculation provided by the German ministry of finance: [https://www.bmf-steuerrechner.de/interface/pseudocodes.xhtml](https://www.bmf-steuerrechner.de/interface/pseudocodes.xhtml).

#### Key Features:

- **All 6 German tax classes** (I-VI) with specific calculations for single, married, and divorced individuals
- **State-specific calculations** for all 16 German states including varying church tax rates (8% in Bavaria/Baden-Württemberg, 9% elsewhere)
- **Age-based adjustments** including senior citizen tax relief (Altersentlastungsbetrag) for 64+ years
- **Child allowances** with support for partial children (e.g., 0.5 children for blended families)
- **Flexible insurance options** supporting both public (GKV) and private (PKV) health insurance
- **Comprehensive social insurance** including pension, unemployment, and care insurance calculations

```ts
import { grossToNet } from '@finanzfluss/calculators'

const input = {
  inputAccountingYear: '2025',
  inputTaxClass: 1,
  inputTaxAllowance: 0,
  inputChurchTax: 0,
  inputState: 'Hamburg',
  inputYearOfBirth: 1990,
  inputChildren: 0,
  inputChildTaxAllowance: 0,
  inputPkvContribution: 0,
  inputPpvContribution: 0,
  inputEmployerSubsidy: 0,
  inputPensionInsurance: 0,
  inputLevyOne: 0,
  inputLevyTwo: 0,
  inputActivateLevy: 0,
  inputHealthInsurance: 0,
  inputAdditionalContribution: 1.7,
  inputGrossWage: 5000,
  inputPeriod: 2, // 2 = monthly, 1 = yearly
}

// Validate input and calculate gross to net result
const result = grossToNet.validateAndCalculate(input)

console.log(result.outputResNetWageMonth) // Net monthly wage
console.log(result.outputResNetWageYear) // Net yearly wage
```

<br />

### Net Policy Calculator

The Rentenversicherung-Rechner ([https://finanzfluss.de/rechner/rentenversicherung](https://www.finanzfluss.de/rechner/rentenversicherung/)) compares ETF-based pension insurance policies (Nettopolice) with traditional ETF savings plans for retirement planning.

#### Key Features:

- **ETF pension insurance analysis** comparing net policies vs. direct ETF investments
- **Tax optimization calculations** including different taxation rules for insurance vs. investment gains
- **Cost structure analysis** factoring in management fees, placement commissions, and ongoing charges
- **Long-term projections** with realistic return assumptions (typically 7% for diversified equity portfolios)
- **Flexible withdrawal scenarios** supporting both lump-sum and gradual withdrawal strategies
- **Real-world cost modeling** using actual insurance product data and fee structures

```ts
import { netPolicy } from '@finanzfluss/calculators'

const input = {
  // General inputs
  savingRate: 250,
  duration: 35, // in years
  taxAllowance: 1000,
  additionalIncome: 0,
  capitalGainsTax: 26.375,

  // Policy inputs
  placementCommission: 299,
  savingRateCosts: 4,
  balanceCosts: 0.22,
  fixedCosts: 10,
  minimumCosts: 30,

  // ETF inputs
  ter: 0.2,
  expectedInterest: 7,
  partialExemption: 30,

  // Reallocation inputs
  reallocationOccurrence: 10,
  reallocationRate: 40,
}

// Validate input and calculate net policy result
const result = netPolicy.validateAndCalculate(input)

console.log(result.tableData.netWorth) // Projected net worth over time
```

<br />

### Disability Insurance Calculator

The Berufsunfähigkeitsversicherung-Rechner ([https://finanzfluss.de/rechner/berufsunfaehigkeitsversicherung](https://www.finanzfluss.de/rechner/berufsunfaehigkeitsversicherung/)) helps users determine how much disability insurance coverage they need. It compares three standard coverage levels against their current income and models the income gap during different stages of disability.

#### Key Features:

- **Three DIN 77230 coverage levels** based on the German standard for private household financial analysis: securing basic existence (avoiding social welfare), maintaining your current standard of living, and enabling an improved standard of living that covers additional goals like property, family, or wealth building
- **Income timeline modeling** showing actual take-home at each stage: working, short-term sick leave, prolonged illness (Krankengeld), and full disability (Erwerbsminderungsrente)
- **Custom coverage input** supporting a user-defined target pension amount alongside the three standard levels
- **Visual data output** providing both tabular level comparisons and interval-based coverage data for charts

```ts
import { disabilityInsurance } from '@finanzfluss/calculators'

const input = {
  grossIncome: 4000,
  netIncome: 2600,
  useCustomHalfDisabilityPension: false, // set to true to override the estimated value
  customHalfDisabilityPension: 0,
  numberOfChildren: 1, // affects care insurance contribution rate (0–4)
  useCustomPensionAmount: false,
  customPensionAmount: 0,
}

// Validate input and calculate disability insurance result
const result = disabilityInsurance.validateAndCalculate(input)

result.tableData.level1 // Level 1: basic existence security (DIN 77230 Stufe 1)
result.tableData.level2 // Level 2: maintaining current standard of living (DIN 77230 Stufe 2)
result.tableData.level3 // Level 3: improved standard of living (DIN 77230 Stufe 3)
```

<br />

### AV-Depot Calculator

The Altersvorsorgedepot-Rechner ([https://finanzfluss.de/rechner/altersvorsorgedepot](https://www.finanzfluss.de/rechner/altersvorsorgedepot/)) compares saving into a subsidized AV-Depot (Altersvorsorgedepot) against a regular ETF brokerage depot for retirement. It models the full savings and payout phases for both accounts, accounting for state subsidies (Grundzulage, Kinderzulage, Berufseinsteigerbonus), Vorabpauschale taxation, and the tax treatment of withdrawals (Günstigerprüfung, Halbeinkünfteverfahren).

#### Key Features:

- **Side-by-side depot comparison** projecting year-by-year capital growth for both an AV-Depot and a normal depot under the same contributions and returns
- **State subsidies** including Grundzulage, Kinderzulage per eligible child, and the Berufseinsteigerbonus for savers under 25
- **Configurable tax-savings handling** letting the income-tax refund from AV contributions flow back into the AV-Depot, into a separate secondary depot, or be consumed
- **Payout-phase modeling** covering the optional one-time lump-sum payout and the taxation of subsequent annual withdrawals for both depots

```ts
import { avDepot } from '@finanzfluss/calculators'

const input = {
  age: 35,
  retirementAge: 67,
  zveSavingsPhase: 50_000,
  zveRetirement: 20_000,
  savingsRate: 1_800,
  etfReturnRate: 6, // percent
  avDepotCosts: 0.2, // percent, annual AV-Depot cost drag
  exemptionOrder: 1_000,
  taxSavingsMode: 'avDepot', // 'avDepot' | 'secondaryDepot' | 'consume'
  baseRate: 0, // percent, Basiszins for Vorabpauschale
  oneTimePayout: 0, // percent taken as a lump sum at retirement
  payoutReturnRate: 3, // percent
  payoutUntilAge: 85,
  childBirthYears: [], // enables Kinderzulage while children are under 18
}

// Validate input and calculate AV-Depot result
const result = avDepot.validateAndCalculate(input)

result.finalCapital.avDepot // Capital in the AV-Depot at retirement
result.finalCapital.normalDepot // Capital in a comparable normal depot at retirement
result.payoutTotal.net.avDepot // Total net payout from the AV-Depot
```

<br />

## Testing

Run the test suite:

```bash
pnpm test
```

Run type checking:

```bash
pnpm test:types
```

Run tests with coverage report:

```bash
pnpm test:coverage
```

<br />

## License

[AGPL-3.0](./LICENSE) License © 2025-PRESENT [Finflow GmbH](https://www.finanzfluss.de/impressum/)
