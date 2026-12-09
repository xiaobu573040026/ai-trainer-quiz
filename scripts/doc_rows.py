# -*- coding: utf-8 -*-
import os, json
import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
def extract(path):
    d = open(path, "rb").read()
    def scan(off):
        out, buf, i = [], [], off
        def flush():
            s = "".join(buf).strip(); out.append(s); buf.clear()
        while i < len(d) - 1:
            ch = d[i] | (d[i+1] << 8)
            if ch == 0x07:
                flush(); out.append("\x07"); i += 2; continue
            if ch == 0x0D:
                flush(); out.append("\x0D"); i += 2; continue
            ok = (0x4E00 <= ch <= 0x9FFF) or (0x3000 <= ch <= 0x303F) or (0xFF00 <= ch <= 0xFF65) or (32 <= ch < 127) or ch in (0x2018,0x2019,0x201C,0x201D,0x2014,0x2026,0x00B7)
            if ok: buf.append(chr(ch)); i += 2
            else: flush(); i += 2
        flush()
        return [t for t in out if t]
    best = None
    for off in (0,1):
        segs = scan(off)
        try: segs = segs[segs.index("理论知识认定要素细目表"):]
        except ValueError: pass
        if best is None or len(segs) > len(best): best = segs
    # 组织成行
    rows, row, cur = [], [], ""
    for t in best:
        if t == "\x07":
            row.append(cur); cur = ""
            if row and row[-1] == "":
                r = [c for c in row[:-1]]
                if any(c for c in r): rows.append(r)
                row = []
        elif t == "\x0D":
            if cur: row.append(cur); cur = ""
            if row:
                if any(c for c in row): rows.append(row)
                row = []
        else:
            cur += t
    if row and any(row): rows.append(row)
    return rows

rows = extract(os.path.join(BASE, "src", "official", "第2部分_人工智能训练师_3级_认定要素细目表.doc"))
json.dump(rows, open(os.path.join(BASE, "src", "细目表-rows.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("rows", len(rows))
from collections import Counter
print(Counter(len(r) for r in rows))
for r in rows[:30]:
    print(len(r), r)
print("...")
for r in rows[30:60]:
    print(len(r), r)
