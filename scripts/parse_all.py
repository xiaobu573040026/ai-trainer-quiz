# -*- coding: utf-8 -*-
import os, re, json

import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
SRC = os.path.join(BASE, "src")

def rd(p):
    with open(p, encoding="utf-8") as f:
        return f.read().splitlines()

def norm(s):
    s = s.replace("\u3000", " ")
    s = re.sub(r"^[（(]\s*[）)]\s*", "", s)      # 前置括号
    s = re.sub(r"^\d+[.、．]\s*", "", s)          # 题号
    s = s.replace("（", "(").replace("）", ")")
    s = re.sub(r"\(\s*\)", "", s)               # 空括号占位 (    )
    s = re.sub(r"[\s　]+", "", s)
    for a, b in [("“", '"'), ("”", '"'), ("‘", "'"), ("’", "'"), ("，", ","), ("。", "."), ("；", ";"),
                 ("：", ":"), ("？", "?"), ("！", "!"), ("、", ","), ("—", "-"), ("－", "-")]:
        s = s.replace(a, b)
    s = s.replace("\\", "")
    s = re.sub(r"\.+", ".", s)
    return s.strip()

OPT = re.compile(r"^\s*(?:[-*•·]\s*)?[（(]\s*([A-EＡ-Ｅ])\s*[）)]\s*(.*)$")

# ---------- 第3部分 复习题 ----------
L = rd(os.path.join(SRC, "第3部分-人工智能训练师_3级_理论知识复习题.txt"))
i1 = next(i for i, l in enumerate(L) if l.startswith("单选题"))
i2 = next(i for i, l in enumerate(L) if l.startswith("多选题"))

def parse_block(lines, kind):
    items = []
    cur = None
    qre = re.compile(r"^[（(]\s*[）)]?\s*(\d+)[.、．]\s*(.*)$") if kind == "judge" else re.compile(r"^(\d+)[.、．]\s*(.*)$")
    for raw in lines:
        line = raw.strip()
        if not line:
            continue
        m = qre.match(line)
        if m and not OPT.match(line):
            if cur: items.append(cur)
            cur = {"no": int(m.group(1)), "stem": m.group(2).strip(), "options": {}}
            continue
        mo = OPT.match(line)
        if mo and cur is not None:
            cur["options"][mo.group(1)] = mo.group(2).strip()
            continue
        if cur is not None:
            if cur["options"]:
                # 选项续行
                k = sorted(cur["options"])[-1]
                cur["options"][k] += line
            else:
                cur["stem"] += line
    if cur: items.append(cur)
    return items

judges = parse_block(L[1:i1], "judge")
singles = parse_block(L[i1+1:i2], "single")
multis = parse_block(L[i2+1:], "multi")
print("p3 judge/single/multi =", len(judges), len(singles), len(multis))

# ---------- 第5部分 模拟卷 ----------
L5 = rd(os.path.join(SRC, "第5部分_人工智能训练师_3级_理论知识模拟试卷.txt"))
def find_sec(lines, kw):
    for i, l in enumerate(lines):
        t = l.strip()
        if t.startswith(kw) or (re.match(r"^[一二三四五六七八九十]、", t) and kw in t):
            return i
    raise SystemExit("section not found: " + kw)

a1 = find_sec(L5, "判断题（")
a2 = find_sec(L5, "单选题（")
a3 = find_sec(L5, "多选题（")
a4 = next(i for i, l in enumerate(L5) if "试卷答案" in l)

def parse_mock(lines, kind):
    items, cur = [], None
    qre = re.compile(r"^[（(]\s*[）)]\s*(\d+)[.、．]\s*(.*)$") if kind == "judge" else re.compile(r"^(\d+)[.、．]\s*(.*)$")
    for raw in lines:
        line = raw.strip()
        if not line: continue
        m = qre.match(line)
        if m and not OPT.match(line):
            if cur: items.append(cur)
            cur = {"no": int(m.group(1)), "stem": m.group(2), "options": {}}
            continue
        mo = OPT.match(line)
        if mo and cur is not None:
            cur["options"][mo.group(1)] = mo.group(2).strip()
            continue
        if cur is not None:
            if cur["options"]:
                k = sorted(cur["options"])[-1]
                cur["options"][k] += line
            else:
                cur["stem"] += line
    if cur: items.append(cur)
    return items

mjudge = parse_mock(L5[a1+1:a2], "judge")
msingle = parse_mock(L5[a2+1:a3], "single")
mmulti = parse_mock(L5[a3+1:a4], "multi")
print("p5 judge/single/multi =", len(mjudge), len(msingle), len(mmulti))

# 答案解析
anslines = L5[a4:]
j_ans, s_ans, m_ans = [], [], []
mode = None
for l in anslines:
    t = l.strip()
    if t.startswith("判断题参考答案"): mode = "j"; continue
    if t.startswith("单选题参考答案"):
        mode = "s"
        t = re.sub(r"^单选题参考答案[^：:]*[：:]", "", t)
    if t.startswith("多选题参考答案"): mode = "m"; continue
    if mode == "j":
        j_ans += re.findall(r"[（(]\s*([√×✓✗])\s*[）)]", t)
    elif mode == "s":
        part = re.sub(r"^\s*\d+\s*[-－]\s*\d+\s*[）)]", "", t)
        s_ans += re.findall(r"[A-E]", part)
    elif mode == "m":
        mm = re.match(r"^\s*(\d+)\s*[）)\uff09]\s*([A-E]+)", t)
        if mm: m_ans.append((int(mm.group(1)), mm.group(2)))
print("p5 answers judge/single/multi =", len(j_ans), len(s_ans), len(m_ans))
m_ans_map = dict(m_ans)

# ---------- 900 题 MD ----------
M = rd(os.path.join(BASE, "人工智能训练师三级题库-v1.md"))
QRE = re.compile(r"^\*\*(\d+)\.\*\*\s*(.*)$")
ARE = re.compile(r"^\*\*答案[:：]\s*([^*]+)\*\*(.*)$")
sections = {"一": "judge", "二": "single", "三": "multi"}
md_items, cur, sec = [], None, "judge"
for raw in M:
    line = raw.rstrip()
    if line.startswith("## "):
        for k, v in sections.items():
            if line.startswith("## " + k): sec = v
        continue
    mq = QRE.match(line)
    if mq:
        if cur: md_items.append(cur)
        cur = {"no": int(mq.group(1)), "type": sec, "stem": mq.group(2).strip(), "options": {}, "answer": "", "explain": ""}
        continue
    if cur is None: continue
    ma = ARE.match(line)
    if ma:
        cur["answer"] = ma.group(1).strip()
        cur["explain"] = ma.group(2).strip()
        continue
    mo = OPT.match(line)
    if mo:
        cur["options"][mo.group(1)] = mo.group(2).strip()
        continue
    if line.strip():
        if cur["options"]:
            k = sorted(cur["options"])[-1]
            cur["options"][k] += line.strip()
        elif not cur["answer"]:
            cur["stem"] += line.strip()
if cur: md_items.append(cur)
print("md items =", len(md_items), "with answer =", sum(1 for x in md_items if x["answer"]))

data = {
    "p3": {"judge": judges, "single": singles, "multi": multis},
    "p5": {"judge": mjudge, "single": msingle, "multi": mmulti,
           "ans_judge": j_ans, "ans_single": s_ans, "ans_multi": m_ans_map},
    "md": md_items,
}
with open(os.path.join(BASE, "tools", "parsed.json"), "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=1)

# 覆盖匹配
mdj = {}
for it in md_items:
    mdj.setdefault(it["type"], {})[norm(it["stem"])] = it
for kind, arr in (("judge", judges), ("single", singles), ("multi", multis)):
    hit = 0; miss = []
    for it in arr:
        k = norm(it["stem"])
        if k in mdj.get(kind, {}): hit += 1
        else: miss.append((it["no"], it["stem"][:40]))
    print(kind, "matched", hit, "/", len(arr))
    for x in miss[:5]: print("   MISS", x)
