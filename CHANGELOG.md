# 🗓️ Changelog

本文件的格式遵循 [Keep a Changelog 1.1.0](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

变更类型：**✨ Added** · **🔄 Changed** · **🐛 Fixed** · **🗑️ Removed** · **⚡ Performance**

---

## 🔄 [Unreleased]

（暂无）

---

## 🚀 [1.1.0] - 2026-12-13

### ✨ Added（新增）

- **术语词典页**：关键词页从「第二个刷题页」改为纯学习页 —— 586 条术语、231 条精讲，每条四段（是什么 / 怎么记住 / 考·用在哪 / 别和它混）+ 题库位置 + 原题语境 + 对应知识点。
- **知识图谱**：外圈术语（半径按覆盖分值）× 内圈知识点（K 编号）× 加权连线，点术语直接展开词条。
- **站点模块化**：`index.html` 245KB + `data/{app,explain,know,kwterms,kwdefs,main}.js` 六个文件，全部 `defer` 并行下载且保序执行；数据用 `window.__D_*` 暴露，主程序优先读它、取不到回退内联 DOM —— 单文件版与模块版共用同一份代码。
- **构建与验证脚本**：`scripts/kw/split-site.mjs`（生成模块版）、`kw-build.mjs`（术语覆盖率与分档）、`kw-e2e.mjs` + `kw-assert.js`（端到端 74 项）。
- `package.json`（version `1.1.0`）、`CHANGELOG.md`、`docs/README-详细版.md`（原 25KB 详细版 README 归档）。
- 站点徽章（shields.io 静态徽章）与目录锚点。

### 🔄 Changed（变更）

- **README 按 [standard-readme](https://github.com/RichardLitt/standard-readme) 章节顺序重写**：Title → Badges → Description → TOC → Install → Usage → Features → Data → Maintenance → Verify → 参考与溯源 → 与同类项目区别 → 做到什么/还缺什么 → Contributing → License。
- **关于.md 改为小红书风格**：标题带数字、前 3 行说完、每段 ≤3 行。
- **全站可读性 v2**：正文 16px / 行高 1.85；段落标签从 `#5d718f`（对比度约 3.0:1）改为主色 `#1d4ed8` + 3px 竖条（8.6:1）；卡片改白底 + 18px 内边距 + 展开体浅底。
- **全站字号批量提升**：理论 style 块 225 处 font-size 中提升 221 处、实操 141 处中提升 83 处，正文层全部 ≥14.5px；角标/导航/图例/侧栏保留小号。
- **依据说明改编号步骤块**：知识点页 5 步 + 关键词页 4 步 + 2 个蓝色出手建议块（「怎么背 / 怎么用」）；长文 `max-width:84ch`。
- **手机版重做**：阅读 14.6px（≤380 屏 14px）与按钮 12.6px（≤380 屏 12.2px）分开定；档位卡 1 列→2 列、六格统计 2 列→3 列、页签条可横向滑动、知识点名不再定宽裁字。

### 🐛 Fixed（修复）

- **精讲错位 29 条**：第一版手写 `W` 编号，与术语表实际编号不符（`W002` 是「数据采集」却写成「数据处理」），导致解释张冠李戴。改为按词名查 id，并给每条精讲加 `n`（词名）字段。
- **JSON 块被 `$` 吃掉后当正文显示**：`h.replace(re,'$1'+json+'$2')` 中 `$2` 被当作第二个捕获组（`</script>`），精讲里 `$ 是绝对引用（F$2 锁行）` 变成 `F</script>`，脚本提前闭合、剩余 2 万字符 JSON 渲染成正文。改为函数式替换。
- **`.kw-basis>b{display:block}` 命中正文 `<b>`**：把「这个词是什么、怎么记住它、考试用在哪」拆成多行；改为只让 `:first-of-type`（小标题）成块。
- **手机 `#main` 被 grid `auto` 列撑到 450**（视口 390），右侧被 `overflow:hidden` 裁掉 —— 看起来「没滚动」其实正文一直被切。改 `grid-template-columns:minmax(0,1fr)`。
- 侧栏「全部题库」徽章被卡片边缘裁角。
- `**粗体**` 未渲染（`innerHTML=basis` 直接塞字符串，星号成可见文本）。
- 知识点名 `.nm` 定宽 96px 导致长名截断。

### 🗑️ Removed（移除）

- 词卡上的「练这 N 题 / 只练错过的」按钮 —— 与知识点页的 drill 功能重复，用户明确指出去掉。
- `scopeFilter` 的 `kw` 分支与 `kwDrillBack` 的 kw 跳转（页面已无入口，避免死代码）。

### ⚡ Performance（性能）

| 📏 项 | 改前 | 改后 |
|---|---|---|
| HTML 字符数 | 1,661,698 | **245,335** |
| 主文档传输（gzip） | 3244KB | **78KB** |
| 站点 Load（实测） | 用户体感约 60s | **2.5s** |

---

## 🎉 [1.0.0] - 2026-12-12

### Added

- 首版发布：理论系统 7 页签（练习 / 背题 / 模拟考 / 统计 / 知识点 / 关键词 / 错题本）、实操系统 6 页签（题库 / 训练 / 模考 / 记录 / 学习 / 攻略）。
- 900 题库（判断 300 / 单选 300 / 多选 300）+ 机构题库 610 题，来源可切换。
- 126 个知识锚点分档（≥60 / ≥80 / 满分），四段白话讲解。
- 错题本：答错自动入库、背题式直接刷。
- 实操 40 题 / 8 模块 650 分，三档答案（详细 / 专业 / 精炼得分）。
- GitHub Pages 试用站点。

---

## 📚 参考与溯源

| 🔗 参考 | 🎯 用途 |
|---|---|
| [Keep a Changelog 1.1.0](https://keepachangelog.com/zh-CN/1.1.0/) | 本文件结构（类型化 + 时间线） |
| [Semantic Versioning](https://semver.org/lang/zh-CN/) | `MAJOR.MINOR.PATCH` 版本规则 |
| [standard-readme](https://github.com/RichardLitt/standard-readme) | README 章节顺序 |
| [WCAG 2.1 AA 对比度](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html) | 可读性判据（正文对比度 ≥4.5:1） |
| 贪心集合覆盖（set cover 近似） | 术语分档算法 |

每一项变更都能在本仓库的 `docs/` 与交付说明里找到推导过程与实测数字（`关键词分档与知识图谱-交付说明.md` §1–§12）。
