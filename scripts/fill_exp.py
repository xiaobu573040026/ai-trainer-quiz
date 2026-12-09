# -*- coding: utf-8 -*-
import os, sys, json
sys.stdout.reconfigure(encoding="utf-8")
import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
bank = json.load(open(os.path.join(BASE,"src","bank.json"), encoding="utf-8"))
n = 0
for q in bank:
    if q.get("e"): continue
    if q["t"] == "多选题":
        parts = []
        for k in q["a"]:
            if k in q["o"]:
                parts.append(k + ". " + q["o"][k])
        txt = "本题正确选项：" + "；".join(parts) + "。"
        txt += "多选题须全部选对才得分，漏选或多选均不得分。"
        txt += "本题属「" + q["m"] + "」模块，难度档 " + q["d"] + "。"
        q["e"] = txt
        n += 1
    else:
        q["e"] = "正确答案：" + q["a"] + "。本题属「" + q["m"] + "」模块。"
        n += 1
json.dump(bank, open(os.path.join(BASE,"src","bank.json"),"w",encoding="utf-8"), ensure_ascii=False, separators=(",",":"))
print("补齐解析", n, "剩余无解析", len([q for q in bank if not q.get("e")]))
print("样例:", bank[600]["e"][:120])
