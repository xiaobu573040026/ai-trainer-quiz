# -*- coding: utf-8 -*-
import os, sys, json, re, math, collections
sys.stdout.reconfigure(encoding="utf-8")
import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
A = json.load(open(os.path.join(BASE,"tools","anchors_a.json"), encoding="utf-8"))
B = json.load(open(os.path.join(BASE,"tools","anchors_b.json"), encoding="utf-8"))
AN = [{"id":x[0],"n":x[1],"m":x[2],"k":x[3],"p":x[4]} for x in A+B]
bank = json.load(open(os.path.join(BASE,"src","bank.json"), encoding="utf-8"))
N = len(bank)
Q = [it["q"] for it in bank]
def opt(it):
    o = it.get("o")
    return " ".join(o.values()) if isinstance(o, dict) else " ".join(o or [])
O = [opt(it) + " " + (it.get("e") or "") for it in bank]
ALL = [Q[i] + " " + O[i] for i in range(N)]
def hit(kw, text):
    if re.fullmatch(r"[A-Za-z0-9\u00b2\u00d7\.\-\+ ]+", kw):
        return re.search(r"(?<![A-Za-z0-9])" + re.escape(kw) + r"(?![A-Za-z0-9])", text, re.I) is not None
    return kw in text
kws = sorted({kw for an in AN for kw in an["k"]})
DF = {kw: sum(1 for t in ALL if hit(kw, t)) for kw in kws}
IDF = {kw: math.log((N + 1) / (DF[kw] + 1)) for kw in kws}
def ascore(an, q, o):
    parts = []; hs = []
    for kw in an["k"]:
        w = 0.0
        if hit(kw, q): w = (len(kw) ** 0.75) * IDF[kw] * 2.0
        elif hit(kw, o): w = (len(kw) ** 0.75) * IDF[kw] * 1.0
        if w > 0:
            parts.append(w); hs.append(kw)
    parts.sort(reverse=True)
    s = sum(parts[:3])
    return s / (len(an["k"]) ** 0.35), hs
res = []; tally = collections.Counter()
for i, it in enumerate(bank):
    best = None; bs = 0.0; bh = []
    for an in AN:
        s, h = ascore(an, Q[i], O[i])
        if s > bs + 1e-9:
            bs = s; best = an; bh = h
    res.append({"id": best["id"], "s": round(bs, 2), "h": bh}); tally[best["id"]] += 1
print("covered", len(tally), "/", len(AN), "zero:", [an["id"]+" "+an["n"] for an in AN if tally[an["id"]]==0])
d = sorted(tally.items(), key=lambda x: -x[1]); print("top12:", d[:12]); print("bottom10:", d[-10:])
json.dump(res, open(os.path.join(BASE,"src","assign_raw.json"),"w",encoding="utf-8"), ensure_ascii=False)
g = collections.defaultdict(list)
for it, r in zip(bank, res): g[r["id"]].append(it)
for aid in ["K86","K02","K34","K24","K15","K43"]:
    print("== %s %s 题数 %d" % (aid, {x["id"]:x["n"] for x in AN}[aid], len(g[aid])))
    for it in g[aid][:8]:
        print("   %s%d %s" % (it["t"][0], it["no"], it["q"][:50].replace("\n"," ")))
