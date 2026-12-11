# src-evidence-ops

实操训练系统（`人工智能训练师三级实操训练系统-2026广东.html`）的数据来源与结构化产物。

| 文件 | 说明 |
| --- | --- |
| `第4部分_操作技能复习题.txt` | 官方认定资料包内 `第4部分_3级_操作技能复习题.doc` 的文本（tools/extract-doc.py 用 olefile 解析 Word97 piece table，1,870 行） |
| `第6部分_操作技能模拟试卷.txt` | 官方 `第6部分_3级_操作技能模拟试卷.doc` 的文本（723 行，含"操作技能考核通知单"与逐题评分表） |
| `ops-bank.json` | 40 道实操题的结构化还原：code/name/minutes/site/task/skills/quality/rubric[{no,score,desc}]/max/subs[{no,text}]/mod/modName/seq |
| `ops-mock.json` | 第 6 部分模拟卷 6 题（100 分 / 120 分钟），字段同上 |
| `learn.json` | 学习页内容：tips 18 条做题思路、kp 8 模块 49 条知识点、terms 68 条专业术语 |
| `inpei-aitrainer.txt` / `sg-2026-10.txt` | 机构与考期证据（盈培官网、韶关市人社局 2026 年 10 月评价计划） |
| `kaoshibao-37096671.*` / `renrendoc-534380124.html` | 二手流传件取证（考试宝问答版、人人文库文档——后者判定为 AI 编造，理由见交付说明第五节） |

重建方式：`node scripts/node/build-ops.mjs`（读 `ops-build/` 五个分片 + 上面三个 json，产物是可双击的单个 html）。

还原脚本：`node scripts/node/check-explain-bank.mjs` 用于理论题库解析自检；实操断言用 `node scripts/node/ops-e2e.mjs` 与 `node scripts/node/learn-e2e.mjs`（需本机 Chrome）。
