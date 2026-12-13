# caifu 买房 vs 租房计算器

WordPress 插件 `caifu-buy-vs-rent`，短代码 `[caifu_buy_vs_rent]`，也提供 Gutenberg 区块「买房 vs 租房」。计算核心是与界面无关的纯 TypeScript 模块，按 `PRD_WordPress_买房vs租房计算器.md`（v1.0）实现。中文界面，可切换德语。本计算器为 caifudeguo.de 新写，不是 finanzfluss/calculators 的派生作品，许可证 AGPL-3.0。

正式版 **1.0.0**（GitHub Release [buy-vs-rent-v1.0.0](https://github.com/dich-pixel/caifudeguo-calculators/releases/tag/buy-vs-rent-v1.0.0)，插件包 `caifu-buy-vs-rent-1.0.0-7708bd2.zip`）。功能包括确定性模型、情景矩阵、蒙特卡洛、后台默认值（设置 → 买房 vs 租房）和分享链接。目前只以 WordPress 插件发布，没有网页版（不在 GitHub Pages 上提供）。

安装：在 WordPress 后台「插件 → 安装插件 → 上传插件」上传上述 ZIP 并启用，然后在页面中放入短代码或区块。短代码可选属性见插件 [`plugin/readme.txt`](./plugin/readme.txt)。

## 开发

```bash
pnpm run bvr:test
pnpm run bvr:dev
pnpm run bvr:build
pnpm run bvr:zip -- --out /path/to/dir
```

需要 Node 22.14.0 才能打出与 CI 一致的 ZIP 字节（可用 `--allow-node-mismatch` 跳过）。工作区必须干净，否则加 `--allow-dirty`。

本地预览：`pnpm run bvr:build && pnpm run bvr:preview`，打开 `http://127.0.0.1:4177/host-wp-column.html`。`host-wp-column.html` 只用于测试，不会打进插件 ZIP。

## 测试专用 JS 接口

生产环境默认**关闭**。开启方式（满足任一即可）：

1. WordPress 的 `WP_DEBUG` 为 true；
2. 在 `wp-config.php` 中定义 `define('CAIFU_BVR_TEST', true)`；
3. 短代码 `[caifu_buy_vs_rent test="1"]`（不要用在正式页面）；
4. 本地静态预览给计算器页面加上 `?cbr_test=1`（在 caifudeguo.de 域名上会被忽略）。

开启后，计算器页面（iframe 内部）会出现：

```text
window.CaifuBuyVsRentTest.compute(inputs)
window.CaifuBuyVsRentTest.runMonteCarlo(inputs, config, onProgress)
window.CaifuBuyVsRentTest.scenarioMatrix(inputs)
window.CaifuBuyVsRentTest.createPrng(seed, initseq)
window.CaifuBuyVsRentTest.Pcg32
window.CaifuBuyVsRentTest.defaults
window.CaifuBuyVsRentTest.config
window.CaifuBuyVsRentTest.TAX_RATE
```

`compute` 的字段名与 PRD 第 4 章代码名一致（百分数用小数，如 3,5 % → `0.035`）。返回值含 `yearly`、`end`、`derived`、`warnings` 等。不要在生产站点留下 `test="1"`。
