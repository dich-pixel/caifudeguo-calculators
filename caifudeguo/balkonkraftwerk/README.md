# 阳台光伏（Balkonkraftwerk）回本计算器（v0.1.1）

为 [caifudeguo.de](https://www.caifudeguo.de/) 开发的单文件静态计算器（原创实现，非 finanzfluss/calculators 派生作品）。

- **交付文件**：`caifudeguo/balkonkraftwerk/balkonkraftwerk-rechner.html`（单个自包含 HTML，未压缩 ≤ 120 KB，纯原生 HTML/CSS/JS + 内联 SVG，零外部 CDN，不写 Cookie / localStorage，满足 DSGVO）。
- **网页版（GitHub Pages，合并到 `caifudeguo/main` 后自动发布）**：
  <https://dich-pixel.github.io/caifudeguo-calculators/balkonkraftwerk/>
- **假设与数学算法说明**：[ASSUMPTIONS_AND_ALGORITHMS.md](./ASSUMPTIONS_AND_ALGORITHMS.md)（完整数学/物理/财税公式、内置常数表、德国法规假设与分步数值算例）。

## WordPress 嵌入方式（`<iframe>` + 自动高度 + `?v=` 防缓存）

1. 将 `balkonkraftwerk-rechner.html` 上传到服务器（例如 `/wp-content/uploads/calc/balkonkraftwerk-rechner.html`），或直接使用 GitHub Pages 地址。
2. 在 WordPress 文章或页面中添加「自定义 HTML」区块。**每次升级版本时，请在 `src` 末尾递增 `?v=` 版本号参数（例如 `?v=1.1.0` → `?v=1.1.1`）**，以防止 WP Rocket、CDN 或浏览器缓存旧版 HTML：

```html
<div class="caifu-bkw-wrap" style="position:relative;width:100%;max-width:1100px;margin:0 auto;">
  <iframe id="caifu-bkw"
          src="https://caifudeguo.de/wp-content/uploads/calc/balkonkraftwerk-rechner.html?v=1.1.0"
          title="阳台光伏回本计算器"
          loading="lazy"
          style="width:100%;border:0;display:block;min-height:900px;"></iframe>
</div>
<script>
(function () {
  var CALC_ORIGIN = "https://caifudeguo.de";
  var frame = document.getElementById("caifu-bkw");
  if (!frame) return;
  // 直接转发父页面 URL 的全部查询参数给 iframe（计算器会自动忽略不认识的如 utm_* 参数）
  var src = new URL(frame.src);
  new URLSearchParams(location.search).forEach(function (v, k) {
    if (k !== "v") src.searchParams.set(k, v);
  });
  if (src.toString() !== frame.src) frame.src = src.toString();
  window.addEventListener("message", function (e) {
    if (e.origin !== CALC_ORIGIN || e.source !== frame.contentWindow) return;
    var d = e.data;
    if (d && d.type === "caifu-bkw-height" && typeof d.height === "number") {
      frame.style.height = Math.ceil(d.height) + "px";
    }
  });
})();
</script>
```

说明：
- 嵌入脚本不依赖任何外部白名单变量，直接转发父页 URL 参数（保留 `v` 缓存版本号），避免父页带 `?utm_source=...` 等参数时报错导致高度监听失效；计算器内部只读取支持的输入参数并静默忽略未知参数。
- 如果直接引用 GitHub Pages，把 `src` 改为 `https://dich-pixel.github.io/caifudeguo-calculators/balkonkraftwerk/?v=1.1.0`，并把 `CALC_ORIGIN` 改为 `"https://dich-pixel.github.io"`。

## 修改顶部 `CONFIG` 配置

打开 `balkonkraftwerk-rechner.html`，在 `<head>` 第一个 `<script>` 块中修改 `const CONFIG = { ... }`（标准 JSON 风格字面量），无需改动任何计算代码：

- `version`：当前版本号（`"0.1.1"`）。
- `default_lang`：默认界面语言（`"zh"` 或 `"de"`；URL 参数 `?lang=de` 优先）。
- `share_base_url`：分享链接使用的 WordPress 文章地址（例如 `"https://caifudeguo.de/balkonkraftwerk-rechner/"`）；留空 `""` 时默认使用当前页面地址。
- `parent_origins`：允许接收 `postMessage` 自动高度消息的父页面来源列表。
- `defaults`：全部输入项默认值（如 `electricity_price_eur: 0.32`、`electricity_inflation_pct: 2.0`、`etf_basiszins_pct: 3.2`、更换逆变器/电池年份与费用等）。
- `presets`：顶部 4 个快捷预设（`P1`–`P4`）。
- 常量：地区基准发电量（`region_base_yield`）、朝向/倾角/遮挡/削峰系数、直接自用基准（`direct_sc_base`）、储能余电捕获系数（`battery_surplus_capture`）、储能年等效满循环上限（`battery_cycles: 220`）、储能默认单价（`battery_cost_per_kwh: 325`）、ETF 税率、敏感性矩阵刻度与 UBA 2025 电网排放因子（`co2_kg_per_kwh: 0.344`）等。

## 运行测试

```bash
pnpm vitest run caifudeguo/balkonkraftwerk/test/balkonkraftwerk.test.mjs
```
