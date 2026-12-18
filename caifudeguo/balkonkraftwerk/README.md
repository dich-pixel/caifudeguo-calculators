# 阳台光伏（Balkonkraftwerk）回本计算器（v0.1.0）

为 [caifudeguo.de](https://www.caifudeguo.de/) 开发的单文件静态计算器（原创实现，非 finanzfluss/calculators 派生作品）。

- **交付文件**：`caifudeguo/balkonkraftwerk/balkonkraftwerk-rechner.html`（单个自包含 HTML，未压缩 < 120 KB，纯原生 HTML/CSS/JS + 内联 SVG，零外部 CDN，不写 Cookie / localStorage，满足 DSGVO）。
- **网页版（GitHub Pages，合并到 `caifudeguo/main` 后自动发布）**：
  <https://dich-pixel.github.io/caifudeguo-calculators/balkonkraftwerk/>

## WordPress 嵌入方式（`<iframe>` + 自动高度）

1. 将 `balkonkraftwerk-rechner.html` 上传到服务器（例如 `/wp-content/uploads/calc/balkonkraftwerk-rechner.html`），或直接使用 GitHub Pages 地址。
2. 在 WordPress 文章或页面中添加「自定义 HTML」区块：

```html
<div class="caifu-bkw-wrap" style="position:relative;width:100%;max-width:1100px;margin:0 auto;">
  <iframe id="caifu-bkw"
          src="https://caifudeguo.de/wp-content/uploads/calc/balkonkraftwerk-rechner.html"
          title="阳台光伏回本计算器"
          loading="lazy"
          style="width:100%;border:0;display:block;min-height:900px;"></iframe>
</div>
<script>
(function () {
  var CALC_ORIGIN = "https://caifudeguo.de";
  var frame = document.getElementById("caifu-bkw");
  var src = new URL(frame.src);
  new URLSearchParams(location.search).forEach(function (v, k) {
    src.searchParams.set(k, v);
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

如果直接引用 GitHub Pages，把 `src` 改为 `https://dich-pixel.github.io/caifudeguo-calculators/balkonkraftwerk/`，并把 `CALC_ORIGIN` 改为 `"https://dich-pixel.github.io"`。

## 修改顶部 `CONFIG` 配置

打开 `balkonkraftwerk-rechner.html`，在 `<head>` 第一个 `<script>` 块中修改 `const CONFIG = { ... }`（标准 JSON 风格字面量），无需改动任何计算代码：

- `default_lang`：默认界面语言（`"zh"` 或 `"de"`；URL 参数 `?lang=de` 优先）。
- `share_base_url`：分享链接使用的 WordPress 文章地址（例如 `"https://caifudeguo.de/balkonkraftwerk-rechner/"`）；留空 `""` 时默认使用当前页面地址。
- `parent_origins`：允许接收 `postMessage` 自动高度消息的父页面来源列表。
- `defaults`：全部输入项默认值（如 `electricity_price_eur: 0.32`、`electricity_inflation_pct: 2.0`、`etf_basiszins_pct: 3.2`、更换逆变器/电池年份与费用等）。
- `presets`：顶部 4 个快捷预设（`P1`–`P4`）。
- 常量：地区基准发电量（`region_base_yield`）、朝向/倾角/遮挡/削峰系数、自用比例基准（`direct_sc_base`）、储能默认单价（`battery_cost_per_kwh`）、ETF 税率与敏感性矩阵刻度等。

## 运行测试

```bash
pnpm vitest run caifudeguo/balkonkraftwerk/test/balkonkraftwerk.test.mjs
```
