# -*- coding: utf-8 -*-
import os, json, sys
sys.stdout.reconfigure(encoding="utf-8")
import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
items = json.load(open(os.path.join(BASE,"src","scored.json"), encoding="utf-8"))

# 按题型内百分位分档：基础 40% / 进阶 35% / 挑战 25%
for t in ["判断题","单选题","多选题"]:
    sub = sorted([i for i in items if i["type"]==t], key=lambda x: x["score"])
    n = len(sub); a = int(n*0.40); b = int(n*0.75)
    for idx, it in enumerate(sub):
        it["diff"] = "基础" if idx < a else "进阶" if idx < b else "挑战"

out = []
for i, it in enumerate(items):
    opts = {k: v for k, v in it["opts"].items() if v}
    out.append({
        "id": i+1, "t": it["type"], "no": it["no"], "q": it["stem"],
        "o": opts, "a": it["ans"], "e": it["exp"], "s": it["src"],
        "m": it["module"], "d": it["diff"], "sc": int(it["score"]),
    })
json.dump(out, open(os.path.join(BASE,"src","bank.json"),"w",encoding="utf-8"), ensure_ascii=False, separators=(",",":"))

from collections import Counter
print("total", len(out))
print("diff", Counter(x["d"] for x in out))
print("diff x type", Counter((x["t"], x["d"]) for x in out))
print("module", Counter(x["m"] for x in out))
# 校验
bad = []
for x in out:
    if not x["q"] or not x["a"]: bad.append((x["id"], "empty"))
    if x["t"] == "判断题":
        if x["a"] not in ("√","×"): bad.append((x["id"], "judge ans", x["a"]))
        if x["o"]: bad.append((x["id"], "judge has opts"))
    elif x["t"] == "单选题":
        if len(x["a"]) != 1 or x["a"] not in x["o"]: bad.append((x["id"], "single ans", x["a"], list(x["o"])))
        if len(x["o"]) < 3: bad.append((x["id"], "single few opts", len(x["o"])))
    else:
        if len(x["a"]) < 2 or any(c not in x["o"] for c in x["a"]): bad.append((x["id"], "multi ans", x["a"]))
        if len(x["o"]) < 3: bad.append((x["id"], "multi few opts", len(x["o"])))
print("bad", len(bad), bad[:10])
print("size", os.path.getsize(os.path.join(BASE,"src","bank.json")))
