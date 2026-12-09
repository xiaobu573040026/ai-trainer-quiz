# 数据管线脚本

从官方 .doc 原件到最终成品，全部步骤可复现。这里只保留有复用价值的 12 个脚本，一次性调试脚本已剔除。

---

## 环境

- Python 3.9+
- 依赖：openpyxl（只用于读写 Excel）、标准库 zipfile / xml / json / statistics
- 无需 Word、无需 WPS、无需任何 COM 组件

所有脚本通过环境变量 **QUIZ_BASE** 定位项目根目录；不设置时默认取脚本所在目录的上一级。

~~~bash
export QUIZ_BASE=/path/to/project      # Linux / macOS
$env:QUIZ_BASE="C:\path\to\project"    # PowerShell
~~~

预期目录结构：

~~~
$QUIZ_BASE/
├── src/                中间产物与数据源（official/ 下放解压后的原件）
├── 输出文件...          最终成品写在这里
└── scripts/            本目录
~~~

---

## 流水线顺序

按编号执行。每一步的产物是下一步的输入。

| 步 | 脚本 | 输入 | 输出 |
|---|---|---|---|
| 1 | extract_official.py | src/4-04-05-05_3_20250701.zip | src/第3部分-*.txt、src/第5部分-*.txt |
| 2 | parse_all.py | 上述 txt + 开源题库 md + 答案 xlsx | 解析结果与三源匹配统计（打印） |
| 3 | doc_rows.py | src/official/第2部分_*.doc | src/细目表-rows.json（434 行表格） |
| 4 | score_difficulty.py | 题库 md | src/scored.json（难度打分 v1） |
| 5 | rescore.py | src/scored.json | src/scored.json（v2 修正版） |
| 6 | build_bank.py | 题库 md + 答案 + scored.json | src/bank.json（含题型/难度/模块） |
| 7 | assign_anchors.py | bank.json + anchors_a/b.json | src/assign_raw.json |
| 8 | smooth_assign.py | assign_raw.json + bank.json | src/assign_final.json |
| 9 | fill_exp.py | bank.json | bank.json（补多选题解析） |
| 10 | montecarlo.py | bank.json + assign_final.json | src/mc_result.json |
| 11 | gen_manual.py | 上述全部 | 知识点记忆手册.md |
| 12 | verify_all.py | 全部成品 | 19 项校验结果（打印） |

---

## 各脚本说明

### extract_official.py

从官方资料包 zip 中提取 docx 的正文文本。

用 zipfile 打开，注意中文文件名的编码是 GBK 而非 UTF-8（zip 里的 flag 位没设 UTF-8 标记，需要 cp437 解码后按 gbk 重编码）。然后解析 word/document.xml，按 w:p 分段、w:t 取文字。

只处理 .docx。同包的 .doc 是 OLE 复合文档，标准库解析不了，留给 doc_rows.py 用二进制启发式提取。

### parse_all.py

三方对齐的核心。

把官方第 3 部分（无答案）与开源 Markdown 题库（有答案）按题干归一化匹配。归一化必须做三件事：去括号占位（如「（    ）」）、去反斜杠转义（md 把 F$2 写成 F\$2）、去掉全部空白与标点。

同时解析官方第 5 部分模拟试卷的参考答案区。这里有个坑：单选题答案首行格式是「1-10）   ABDAAAADDD」，前缀不是标准题号，早期版本把它当无效行 continue 掉了，导致只解析出 130 个字母。

成功标志：判断 300/300、单选 300/300、多选 300/300 匹配。

### doc_rows.py

从 .doc（OLE 复合文档）里还原表格结构。

做法是按 UTF-16LE 双字节扫描，但**保留两个控制字符当结构标记**：0x07 记为单元格结束，0x0D 记为段落结束。这样能恢复单元格边界，再按「出现空单元格」判断行结束。

坑：如果无条件把空串也 append 进当前行，行切分会错乱，最后会把文件尾部的字体表乱码当数据输出（表现为满屏「伐儀帀漀」）。正确做法是只 append 非空串，并在读到「操作技能认定要素细目表」时 break。

产物用于还原考纲的层级结构与分值权重。

### score_difficulty.py / rescore.py

难度打分，两版。

v1 的问题：判断题基础分为 0 且额外扣 6 分，导致 300 道判断题全部落进「基础」档，核心精练池只剩 35 题。v2 把判断题基础分改为 4，去掉固定扣分，改为按长度分档加分。

打分维度见 about 文档。v2 的分数落在 0–70。

语法坑：**Counter(min(100, int(x)) for x in items)** 少一层括号会报 SyntaxError: Generator expression must be parenthesized。

### build_bank.py

把题库、答案、难度分合成最终的 bank.json。

分档规则：**按题型内部百分位切**，基础 = 最低 40%、进阶 = 中间 35%、挑战 = 最高 25%。每题型 120/105/75，合计 360/315/225。

模块归类用关键词打分取最大，五个模块：基本要求、业务分析、智能训练、智能系统设计、培训与指导。分布实测 300/182/223/179/16。

### assign_anchors.py

把每题归到一个知识锚点。三次迭代的最后一版：

- 题干命中权重 ×2.0，选项与解析命中 ×1.0
- 关键词按 IDF 加权：w = len(kw)^0.75 × log(901/(df+1))
- 只取得分最高的 3 个关键词求和
- 除以 len(关键词数)^0.35 惩罚关键词多的锚点

两个必须注意的点：

1. **IDF 是必需的**。最初用 len(kw)^2 加权，K61「训练师职责」因为关键词「人工智能训练师」7 个字命中一切，一口吞掉 60 道题。加 IDF 后降到 16。
2. **ASCII 关键词必须加词边界**。AR、VR、UI、PCA、F1 这类短词不加边界会命中 artificial 里的 "ari"。

### smooth_assign.py

邻居投票平滑。前提是**题库按考纲顺序编排** —— 实测判断题、单选、多选三段的锚点序列高度一致，呈块状，所以可以用相邻题号投票纠偏。

公式：final = kw_score + 1.6 × Σ(窗口 ±4 内该锚点出现次数 / 距离)，迭代 2 轮。

实测第 1 轮改 20 题、第 2 轮改 2 题。修掉的典型错分：「职业守则的公平性」被「算法公平性测试」抢走。

### fill_exp.py

补多选题解析。

源题库的 300 道多选题只有答案没有解析（判断和单选 100% 有）。这里生成要点解析模板：列出正确选项文本 + 说明多选判分规则 + 标注模块与难度档。

### montecarlo.py

及格线反推。虽然名字叫蒙特卡洛，实际用的是**闭式解**（真抽样 31.2 万次会超时）。

模型是分层超几何：按「题型 × 模块」分层，未掌握题按猜对概率得分（判断 0.5、单选 0.25、多选 0.05），每层 Var = n·σ²·(N−n)/(N−1)，总分近似正态，通过率 = 1 − Φ(z)。

两个曾经的 bug：

- 通过率方向写反（用 Φ(z) 当通过率），导致「越背越难过」
- 卷型字典的键用了短名「单选/多选/判断」，而 bank 的 t 是「单选题/多选题/判断题」，查不到导致全为 0

### gen_manual.py

生成知识点记忆手册。读 mc_result.json 与 anchored bank，输出八节 markdown：及格线反推表、必背 30 锚点逐个口诀、剩余 96 锚点按模块分组、三轮复习法、必背数字清单、126 锚点全表。

坑：mc_result.json 的 results 键是下划线形式（gd_all / gd_mod / org_all / ...），每项是 {row: [{k, avg, sd, pass}]}，pass 是百分比数值。求「需要掌握多少锚点」要遍历 row 找第一个 pass ≥ 阈值的 k，不能直接查表。

### verify_all.py

19 项全量校验。题库题量、题型分布、难度分布、答案合法性、解析覆盖、Excel 行数与列数、答案非空、难度非空、Excel 与 bank 逐题一致、筛选范围、工作表数量、锚点列完整性、HTML 体积、零外链、自检存在、题目出现次数、锚点表行数。

写断言时的坑：字符串替换要精确到无空格的写法（**ws.max_column==14** 而不是 **ws.max_column == 14**），否则标签改了条件没改，会输出「FAIL xlsx 15 列 cols=15」这种自相矛盾的结果。

---

## 复现完整流程

~~~bash
export QUIZ_BASE=$PWD
cd scripts
python extract_official.py
python parse_all.py
python doc_rows.py
python score_difficulty.py
python rescore.py
python build_bank.py
python assign_anchors.py
python smooth_assign.py
python fill_exp.py
python montecarlo.py
python gen_manual.py
python verify_all.py        # 最后一步，19 项应全部 PASS
~~~

中间文件都写在 $QUIZ_BASE/src/ 下，可以随时删掉重跑。

注意 assign_anchors.py 需要一个锚点表（原项目里是 tools/anchors_a.json 与 anchors_b.json 合并成 src/anchors.json）。换题库时这份表要自己定义，格式见 docs/数据规范.md 第四节。
