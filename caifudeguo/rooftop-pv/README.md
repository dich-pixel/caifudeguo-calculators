# 屋顶太阳能（Photovoltaik）回本计算器（v0.1.0）

为 [caifudeguo.de](https://www.caifudeguo.de/) 开发的单文件静态计算器（原创实现，非 finanzfluss/calculators 派生作品）。

- **交付文件**：`caifudeguo/rooftop-pv/photovoltaik-rechner.html`（单个自包含 HTML，未压缩 ≤ 180 KB，纯原生 HTML/CSS/JS + 内联 SVG，零外部 CDN，不写 Cookie / localStorage，满足 DSGVO）。
- **假设与数学算法说明**：[`ASSUMPTIONS_AND_ALGORITHMS.md`](./ASSUMPTIONS_AND_ALGORITHMS.md)（完整物理、财务、税务数学模型、内置常数表与逐步算例）。
- **网页版（GitHub Pages，合并到 `caifudeguo/main` 后自动发布）**：
  <https://dich-pixel.github.io/caifudeguo-calculators/rooftop-pv/>

## WordPress 嵌入方式（`<iframe>` + 自动高度）

1. 将 `photovoltaik-rechner.html` 上传到服务器（例如 `/wp-content/uploads/calc/photovoltaik-rechner.html`），或直接使用 GitHub Pages 地址。
2. 在 WordPress 文章或页面中添加「自定义 HTML」区块：

```html
<div class="caifu-pv-wrap" style="position:relative;width:100%;max-width:1180px;margin:0 auto;">
  <iframe id="caifu-pv"
          src="https://caifudeguo.de/wp-content/uploads/calc/photovoltaik-rechner.html"
          title="德国屋顶太阳能回本计算器"
          loading="lazy"
          style="width:100%;border:0;display:block;min-height:900px;"></iframe>
</div>
<script>
(function () {
  var CALC_ORIGIN = "https://caifudeguo.de";
  var frame = document.getElementById("caifu-pv");
  var src = new URL(frame.src);
  new URLSearchParams(location.search).forEach(function (v, k) {
    src.searchParams.set(k, v);
  });
  if (src.toString() !== frame.src) frame.src = src.toString();
  window.addEventListener("message", function (e) {
    if (e.origin !== CALC_ORIGIN || e.source !== frame.contentWindow) return;
    var d = e.data;
    if (d && d.type === "caifu-pv-height" && typeof d.height === "number") {
      frame.style.height = Math.ceil(d.height) + "px";
    }
  });
})();
</script>
```

如果直接引用 GitHub Pages，把 `src` 改为 `https://dich-pixel.github.io/caifudeguo-calculators/rooftop-pv/`，并把 `CALC_ORIGIN` 改为 `"https://dich-pixel.github.io"`。

## 修改顶部 `CONFIG` 配置

打开 `photovoltaik-rechner.html`，在 `<script>` 最顶部修改 `const CONFIG = { ... }`，无需改动任何计算代码：

- `default_lang`：默认界面语言（`"zh"` 或 `"de"`；URL 参数 `?lang=de` 优先）。
- `shareBaseUrl`：分享链接使用的 WordPress 文章地址（例如 `"https://caifudeguo.de/photovoltaik-rechner/"`）；留空 `""` 时默认回退到当前页面地址。
- `eeg_ueberschuss_le10` / `eeg_ueberschuss_10_40` / `eeg_voll_le10` / `eeg_voll_10_40`：2026 年 8–12 月联邦网络局阶梯上网电价，未来政策调整时直接改这 4 个数字即可。
- `defaults` 与 `presets`：全部输入默认值与顶部 4 个快捷预设（`P1`–`P4`）。
- 税率与模型常量：`region_yield`、`orientation_factor`、`tilt_factor`、`shading_factor`、`autarkie_*`、`battery_roundtrip_eff`、`ust_standard_rate`、`kur_bindungsfrist_years`、`abgeltung`、`teilfreistellung`、`basiszins_factor`、`sens_prices`、`sens_sc_pcts`。

## 运行测试

```bash
pnpm vitest run caifudeguo/rooftop-pv/test/rooftop-pv.test.mjs
```
