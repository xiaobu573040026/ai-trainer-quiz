# Node 校验脚本（下载 html 后就能自己跑）

这些脚本直接读写 `人工智能训练师三级刷题系统-2026广东.html` 里的两个 JSON 数据块（`app-data`、`explain-v2`、`know-extra`），不需要浏览器、不需要装依赖（Node 18+ 自带）。

## 一条命令验解析

```bash
node scripts/node/check-explain-bank.mjs
# 输出两行统计 + 末行 SUMMARY OK 表示全部通过
```

检查内容：每个题库源的题量 / 已改写条数 / 空解析 / 短解析 / 模板残留 / 选项说明缺口 / 无锚点，以及知识点讲解（`know-extra`）的字段完整性。

## 改完解析后自检

```bash
node scripts/node/check-explain.mjs <patch.json> <group.json>
# 键必须与 group 的题号一一对应；e 60~260 字；w 覆盖全部选项且每条 ≥8 字；禁词：本题/这道题/该题/根据题库/见题干/解析原文/同上/略/非本题考点
node scripts/node/merge-explain.mjs <patch.json>
# 字段级合并进 explain-v2（只给 w 不给 e 的补丁不会把 e 清空）
```

## 改完知识点讲解后自检

```bash
node scripts/node/check-know.cjs <know.json>
node scripts/node/merge-know.cjs <know.json>
```

## 需要浏览器的回归（作者本地）

`tools/cdp_act.mjs` + `tools/wrc-e2e.mjs` 会启动 headless Chrome 跑 64 条端到端断言（错题本、分页、键盘、导出导入），依赖 Chrome 路径探测，未随仓库分发。

## 实操训练系统

| 脚本 | 作用 |
| --- | --- |
| `build-ops.mjs` | 把 `ops-build/` 五个分片 + `src-evidence-ops/` 三个 json 合并成单文件实操 html。产物含必检标志串（`var MODS` / `window.__opsApi` / `function hlCode` / `id="learn-data"`），缺一即非 0 退出 |
| `ops-assert.js` + `ops-e2e.mjs` | 实操系统 33 项浏览器断言（题库/筛选/训练/评分表/计时/记录/模考），需要本机 Chrome |
| `learn-assert.js` + `learn-e2e.mjs` | 学习页 38 项断言 × 两个宽度（1240 与 390），汇总 SUMMARY OK/FAIL |
| `cdp_act.mjs` | 上面三个 e2e 共用的无头 Chrome 驱动（本机或 https 均可，自动检测横向溢出） |

```
node scripts/node/build-ops.mjs
node scripts/node/ops-e2e.mjs
node scripts/node/learn-e2e.mjs
```
