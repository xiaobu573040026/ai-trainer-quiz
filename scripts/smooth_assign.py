# -*- coding: utf-8 -*-
import os, sys, json, re, math, collections
sys.stdout.reconfigure(encoding="utf-8")
import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
A = json.load(open(os.path.join(BASE,"tools","anchors_a.json"), encoding="utf-8"))
B = json.load(open(os.path.join(BASE,"tools","anchors_b.json"), encoding="utf-8"))
AN = [{"id":x[0],"n":x[1],"m":x[2],"k":x[3],"p":x[4]} for x in A+B]
ID = {an["id"]: an for an in AN}
bank = json.load(open(os.path.join(BASE,"src","bank.json"), encoding="utf-8"))
prev = json.load(open(os.path.join(BASE,"src","assign_raw.json"), encoding="utf-8"))
N = len(bank)
def opt(it):
    o = it.get("o")
    return " ".join(o.values()) if isinstance(o, dict) else " ".join(o or [])
Q = [it["q"] for it in bank]; O = [opt(it) + " " + (it.get("e") or "") for it in bank]
ALL = [Q[i] + " " + O[i] for i in range(N)]
def hit(kw, text):
    if re.fullmatch(r"[A-Za-z0-9\u00b2\u00d7\.\-\+ ]+", kw):
        return re.search(r"(?<![A-Za-z0-9])" + re.escape(kw) + r"(?![A-Za-z0-9])", text, re.I) is not None
    return kw in text
kws = sorted({kw for an in AN for kw in an["k"]})
DF = {kw: sum(1 for t in ALL if hit(kw, t)) for kw in kws}
IDF = {kw: math.log((N + 1) / (DF[kw] + 1)) for kw in kws}
def allscores(q, o):
    sc = {}
    for an in AN:
        parts = []; hs = []
        for kw in an["k"]:
            w = 0.0
            if hit(kw, q): w = (len(kw) ** 0.75) * IDF[kw] * 2.0
            elif hit(kw, o): w = (len(kw) ** 0.75) * IDF[kw] * 1.0
            if w > 0: parts.append(w); hs.append(kw)
        parts.sort(reverse=True)
        sc[an["id"]] = (sum(parts[:3]) / (len(an["k"]) ** 0.35), hs)
    return sc
SC = [allscores(Q[i], O[i]) for i in range(N)]
# 建立三个题型的序列（各自独立）
groups = collections.defaultdict(list)
for i, it in enumerate(bank): groups[it["t"]].append(i)
cur = [prev[i]["id"] for i in range(N)]
ALPHA = 1.6; WIN = 4
for rnd in range(2):
    new = list(cur)
    for t, idxs in groups.items():
        idxs = sorted(idxs, key=lambda i: bank[i]["no"])
        for pos, i in enumerate(idxs):
            nb = collections.Counter()
            for d in range(1, WIN + 1):
                for j in (pos - d, pos + d):
                    if 0 <= j < len(idxs):
                        nb[cur[idxs[j]]] += 1.0 / d
            best = cur[i]; bs = -1
            for aid, (s, h) in SC[i].items():
                bonus = ALPHA * nb.get(aid, 0.0)
                tot = s + bonus
                if tot > bs:
                    bs = tot; best = aid
            new[i] = best
    ch = sum(1 for a, b in zip(cur, new) if a != b)
    cur = new
    print("round", rnd, "changed", ch)
tally = collections.Counter(cur)
print("covered", len(tally), "/", len(AN))
print("zero:", [an["id"]+" "+an["n"] for an in AN if tally[an["id"]]==0])
d = sorted(tally.items(), key=lambda x: -x[1]); print("top10:", d[:10]); print("bottom8:", d[-8:])
out = [{"id": cur[i], "h": SC[i][cur[i]][1]} for i in range(N)]
json.dump(out, open(os.path.join(BASE,"src","assign_final.json"),"w",encoding="utf-8"), ensure_ascii=False)
g = collections.defaultdict(list)
for i, it in enumerate(bank): g[cur[i]].append(it)
for aid in ["K86","K02","K15","K13"]:
    print("== %s %s 题数 %d" % (aid, ID[aid]["n"], len(g[aid])))
    for it in g[aid][:7]:
        print("   %s%d %s" % (it["t"][0], it["no"], it["q"][:48].replace("\n"," ")))
