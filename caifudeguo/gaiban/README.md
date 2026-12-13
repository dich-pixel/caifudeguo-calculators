# caifu 丐版财富自由计算器

WordPress 插件 `caifu-gaiban`，短代码 `[caifu_gaiban]`。重做 caifudeguo.de 文章「德国丐版财富自由退休指南」里原有的计算器：**输入和计算逻辑与原计算器完全一致**，只改呈现。中文界面，可切换德语。许可证 AGPL-3.0。

## 和原计算器的关系

- 计算核心 `src/core/calc.ts` 是纯函数，逐步复刻原页面的 `berechneAlles()`，包括 `parseFloat(x) || 默认值` 的兜底、`n = 自愿退休年龄 − 目前年龄 + 1`、de-DE 取整格式。
- 唯一新增的输入：Rentenwert（原来写死 37.6）。默认 37,6，空白或 0 也按 37,6 算，结果与原计算器相同。
- `test/fixtures/original-inline.js` 是原页面脚本的逐字副本（2026-12-13 抓取），`test/golden.test.ts` 在假 DOM 里直接运行它，与新核心比对：
  - 30 000 组随机输入（含空白、0、负数、超范围、小数、极大值），13 个显示字段逐字比对；
  - 60 000 组随机输入，9 个数值用 `Object.is` 比对 `fixtures/orig_logic.js`；
  - 年龄全网格 18–64 × 40–66 × 5 个法定退休年龄。
- 新增的呈现（不改变结果）：步骤自动带入（可手动覆盖，「恢复自动」）、兜底提示、软警告、代入计算过程、逐年余额图和明细、情景对比、中文/德语切换、深色模式、读屏播报。

## 开发

```bash
pnpm run gb:test      # golden + extras tests
pnpm run gb:dev       # http://127.0.0.1:4179/
pnpm run gb:build && pnpm run gb:preview
pnpm run gb:zip -- --out /path/to/dir   # Node 22.14.0, clean tree
```

网页版（GitHub Pages，无需 WordPress）：<https://dich-pixel.github.io/caifudeguo-calculators/gaiban/>（随 `caifudeguo/main` 的推送更新）。

最新发布版 **0.1.2**（GitHub Release [caifu-gaiban-v0.1.2](https://github.com/dich-pixel/caifudeguo-calculators/releases/tag/caifu-gaiban-v0.1.2)，插件包 `caifu-gaiban-0.1.2-267d8aa.zip`）。

## 0.1.1

只改图表显示：文字至少 12px（按实际渲染尺寸），顶部阶段标注不再裁切。计算逻辑、输入、默认值和文字内容不变。

图表检查：`pnpm run gb:build && pnpm run gb:chart-check`（需要 Chrome，可用 CHROME= 指定）。

## 0.1.2

缓存修复：iframe 的 ?v= 为「插件版本-内容哈希」，构建时写入 app/asset-version.txt；iframe 内 app.js / index.css 的地址带同样的 ?v=。检查：`pnpm run gb:version-check`（CI 中运行）。计算逻辑、输入、默认值、文字和图表布局不变。

## 0.1.3

修复 P4-4：第 5 步手动修改基金A/基金B后，情景对比的「当前」格与结果总览一致。其他情景格、计算逻辑、输入、默认值和文字不变。

## 0.1.4

情景对比的其他格在手动修改基金后按比例换算；修复两位小数取出比例时不标记「当前」的问题。计算逻辑、输入、默认值和文字不变。
