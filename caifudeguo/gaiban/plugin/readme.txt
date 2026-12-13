=== caifu 丐版财富自由计算器 ===
Contributors: caifudeguo
Tags: calculator, retirement, chinese
Requires at least: 5.8
Tested up to: 6.8
Requires PHP: 7.4
Stable tag: 0.1.4
License: AGPL-3.0-only
License URI: https://www.gnu.org/licenses/agpl-3.0.html

丐版财富自由（提前退休）计算器，中文界面，可切换德语。

== Description ==

* 短代码：`[caifu_gaiban]`，可选属性 `height`（初始高度，像素，默认 3600）、`title`（iframe 的无障碍标题）、`lang`（`zh` 或 `de`）。
* 计算器以 iframe 显示（插件目录 `app/index.html`），全部在浏览器里计算：不上传数据、不用 cookie、不写 localStorage/sessionStorage、不加载第三方资源。
* 计算逻辑与 caifudeguo.de 文章「德国丐版财富自由退休指南」里原来的计算器完全一致（golden test：数万组输入逐字段比对）。唯一新增的输入是 Rentenwert（默认 37,6，与原计算器相同）。
* 高度自适应：embed.js 只接受来自本插件 iframe、且 origin 与 iframe 地址一致的高度消息。embed.js 自动排除在 WP Rocket「延迟 JavaScript」之外。
* 不建数据表、不存任何选项。

== License ==

GNU Affero General Public License v3.0 (AGPL-3.0-only)。对应源代码见 SOURCE.txt 和插件内 source/ 文件夹。

== Changelog ==

= 0.1.4 =
* 情景对比：第 5 步手动修改基金后，其他情景格按手动值等比例换算；自动带入时结果与 0.1.3 相同。
* 修复：每年取出的比例有两位小数（如 7,16）时，没有格子被标为「当前」。

= 0.1.3 =
* 修复：第 5 步手动修改基金A/基金B后，情景对比表中「当前」格与结果总览不一致。现在「当前」格使用第 5 步实际使用的值；其他情景格不变。

= 0.1.2 =
* 缓存：iframe 的 ?v= 改为「插件版本 + index.html、app.js、index.css 的内容哈希」（构建时写入 app/asset-version.txt），资源一变 ?v= 就变；iframe 内的 app.js / index.css 地址也带同样的 ?v=。0.1.0 与 0.1.1 的 ?v= 相同，缓存过的站点可能仍显示旧图表。

= 0.1.1 =
* 图表：坐标轴和阶段标注的文字在任何屏幕宽度下都至少 12px（按实际渲染尺寸）。
* 图表：顶部阶段标注不再被右侧裁切（中文、德语，包括 18/66/75 等边界情况）；空间不够时分两行显示，文字内容不变。

= 0.1.0 =
* 第一版：重做原文章里的计算器（输入和逻辑不变）；Rentenwert 可填写；步骤自动带入（可手动覆盖）；代入计算过程；逐年余额图和明细；情景对比；中文/德语切换；深色模式；读屏播报。
