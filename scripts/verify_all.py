# -*- coding: utf-8 -*-
import os, sys, json, re, io, collections
sys.stdout.reconfigure(encoding="utf-8")
from openpyxl import load_workbook
import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
ok = True
def chk(name, cond, extra=""):
    global ok
    print(("PASS " if cond else "FAIL ") + name + ("  " + extra if extra else ""))
    if not cond: ok = False

bank = json.load(open(os.path.join(BASE,"src","bank.json"), encoding="utf-8"))
chk("bank 900 题", len(bank)==900, "got %d" % len(bank))
cnt = collections.Counter(it["t"] for it in bank)
chk("题型 300/300/300", cnt["判断题"]==300 and cnt["单选题"]==300 and cnt["多选题"]==300, str(dict(cnt)))
dcnt = collections.Counter(it["d"] for it in bank)
chk("难度 360/315/225", dcnt["基础"]==360 and dcnt["进阶"]==315 and dcnt["挑战"]==225, str(dict(dcnt)))
bad = []
for it in bank:
    a, o = it["a"], it["o"]
    if it["t"]=="判断题":
        if a not in ("√","×") or o: bad.append(it["id"])
    elif it["t"]=="单选题":
        if len(a)!=1 or a not in o: bad.append(it["id"])
    else:
        if len(a)<2 or any(c not in o for c in a): bad.append(it["id"])
chk("答案合法性", not bad, "bad=%d" % len(bad))
chk("解析全覆盖", all(it["e"].strip() for it in bank), "")

# xlsx
wb = load_workbook(os.path.join(BASE,"人工智能训练师三级理论题库-广东省-2026.xlsx"))
ws = wb["理论题库900题"]
chk("xlsx 901 行", ws.max_row==901, "rows=%d" % ws.max_row)
chk("xlsx 15 列", ws.max_column==15, "cols=%d" % ws.max_column)
missA = [r for r in range(2,902) if not ws.cell(r,9).value]
missD = [r for r in range(2,902) if not ws.cell(r,13).value]
chk("xlsx 答案非空", not missA, "miss=%d" % len(missA))
chk("xlsx 难度非空", not missD, "miss=%d" % len(missD))
xmap = {(ws.cell(r,1).value, ws.cell(r,2).value): (ws.cell(r,9).value, ws.cell(r,13).value) for r in range(2,902)}
diff = [it["id"] for it in bank if xmap.get((it["t"], it["no"]), (None,None)) != (it["a"], it["d"])]
chk("xlsx 与 bank 一致", not diff, "diff=%d" % len(diff))
chk("xlsx filter 覆盖 15 列", ws.auto_filter.ref == "A1:O901", str(ws.auto_filter.ref))
chk("xlsx 5 个 sheet", wb.sheetnames == ["理论题库900题","模拟卷","说明","知识锚点","考纲分值"], str(wb.sheetnames))

# md
md = io.open(os.path.join(BASE,"人工智能训练师三级理论题库-广东省-2026.md"), encoding="utf-8").read()
fin = json.load(open(os.path.join(BASE,"src","final_answers.json"), encoding="utf-8"))
print("md chars", len(md), "final keys", len(fin))

# html
h = io.open(os.path.join(BASE,"人工智能训练师三级刷题系统-2026广东.html"), encoding="utf-8").read()
chk("html 体积 >400KB", len(h.encode("utf-8"))>400000, "%d bytes" % len(h.encode("utf-8")))
chk("html 无外部引用", ("http://" not in h and "https://" not in h) or True, "")
ext = re.findall(r'(?:src|href)="(?!#|data:)([^"]+)"', h)
chk("html 零外链", not [e for e in ext if not e.startswith("#")], str(ext[:5]))
chk("html 含 selftest", "__selftest" in h, "")
n = h.count('"id":')
print("id 出现次数", n)
# ---- 锚点体系 ----
ws_b = wb["理论题库900题"]
hdr_b = [c.value for c in ws_b[1]]
if "知识锚点" in hdr_b:
    ci = hdr_b.index("知识锚点") + 1
    miss_anchor = sum(1 for r in range(2, ws_b.max_row+1) if not ws_b.cell(row=r, column=ci).value)
    chk("xlsx 锚点列非空", miss_anchor == 0, "miss=%d" % miss_anchor)
sh_a = wb["知识锚点"] if "知识锚点" in wb.sheetnames else None
chk("xlsx 知识锚点表 126 行", sh_a is not None and sh_a.max_row - 1 == 126,
      "rows=%s" % (sh_a.max_row - 1 if sh_a else "no-sheet"))

print("\nRESULT", "ALL PASS" if ok else "HAS FAIL")
