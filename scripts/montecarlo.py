# -*- coding: utf-8 -*-
import os, sys, json, collections, math
sys.stdout.reconfigure(encoding="utf-8")
import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
bank = json.load(open(os.path.join(BASE,"src","bank2.json"), encoding="utf-8"))
AN = json.load(open(os.path.join(BASE,"src","anchors.json"), encoding="utf-8"))
PAPERS = {
 "gd":   {"单选":100,"多选":40,"判断":60,"per":0.5,"name":"广东官方样题卷（120分钟）"},
 "org":  {"单选":80,"多选":10,"判断":10,"per":1.0,"name":"机构/批次常见卷（90分钟）"},
 "nat":  {"单选":140,"多选":10,"判断":40,"per":0.5,"name":"国家认定包模拟卷（90分钟）"},
 "quick":{"单选":15,"多选":5,"判断":10,"per":2.0,"name":"速测卷（20分钟）"},
}
TN = {"单选":"单选题","多选":"多选题","判断":"判断题"}
MODW = {"基本要求":15,"业务分析":20,"智能训练":30,"智能系统设计":30,"培训与指导":5}
GUESS = {"判断题":0.5,"单选题":0.25,"多选题":0.05}
byTypeMod = collections.defaultdict(list)
for it in bank: byTypeMod[(it["t"], it["m"])].append(it)
allAnchors = sorted({it["a_id"] for it in bank})
def build_paper_alloc(spec, mode):
    """返回 [(题目列表, n抽样, per)] 分层列表"""
    layers = []
    for short in ["单选","多选","判断"]:
        t = TN[short]; n = spec[short]
        if mode == "all":
            layers.append(([x for x in bank if x["t"] == t], n, spec["per"]))
        else:
            tot = 0; alloc = {}
            for m, w in MODW.items():
                cand = byTypeMod.get((t, m), [])
                k = min(len(cand), int(round(n * w / 100.0)))
                alloc[m] = k; tot += k
            # 余数补到题量最大的模块
            rest = n - tot
            while rest > 0:
                m = max(MODW, key=lambda x: len(byTypeMod.get((t, x), [])) - alloc[x])
                if alloc[m] < len(byTypeMod.get((t, m), [])):
                    alloc[m] += 1; rest -= 1
                else:
                    break
            for m, k in alloc.items():
                cand = byTypeMod.get((t, m), [])
                if k: layers.append((cand, k, spec["per"]))
    return layers
def eval_paper(spec, mastered, mode):
    layers = build_paper_alloc(spec, mode)
    full = sum(n * per for _, n, per in layers)
    th = 0.6 * full
    mu = 0.0; var = 0.0
    for pool, n, per in layers:
        Nt = len(pool)
        n2 = min(n, Nt)
        xs = []
        for x in pool:
            r = 1.0 if x["a_id"] in mastered else GUESS[x["t"]]
            xs.append(per * r)
        mean = sum(xs) / Nt
        varp = sum((v - mean) ** 2 for v in xs) / Nt
        mu += n2 * mean
        var += n2 * varp * (Nt - n2) / max(1, Nt - 1)
    sd = math.sqrt(max(var, 1e-9))
    z = (th - 0.5 * min(p for _, _, p in layers) - mu) / sd
    p = 0.5 * math.erfc(z / math.sqrt(2))
    return mu, sd, p * 100, full, th
# 最优掌握顺序：按「期望增益/锚点」降序（对 gd 卷）
def gain_order(spec):
    layers = build_paper_alloc(spec, "all")
    g = collections.Counter()
    for pool, n, per in layers:
        Nt = len(pool)
        for x in pool:
            g[x["a_id"]] += (n / Nt) * per * (1 - GUESS[x["t"]])
    return [a for a, _ in g.most_common()], g
order, gain = gain_order(PAPERS["gd"])
cnt = collections.Counter(it["a_id"] for it in bank)
res = {}
for pname, spec in PAPERS.items():
    for mode in ["all","mod"]:
        row = []
        for k in range(0, len(order) + 1):
            m, sd, p, full, th = eval_paper(spec, set(order[:k]), mode)
            row.append({"k": k, "avg": round(m, 1), "sd": round(sd, 1), "pass": round(p, 1)})
        def first(target):
            return next((r["k"] for r in row if r["pass"] >= target), None)
        res[pname + "_" + mode] = {"row": row, "n50": first(50), "n80": first(80), "n95": first(95), "full": row[0]["avg"] and 0}
        n50, n80, n95 = first(50), first(80), first(95)
        base0 = row[0]["avg"]
        print("== %s / %s  [%s]" % (pname, mode, spec["name"]))
        print("   满分%g 及格线%g 裸猜基线%.1f 分" % (round(sum(spec[s]*spec["per"] for s in ["单选","多选","判断"]),1), round(0.6*sum(spec[s]*spec["per"] for s in ["单选","多选","判断"]),1), base0))
        print("   掌握锚点数 -> 通过率50%%: %s | 80%%: %s | 95%%: %s" % (n50, n80, n95))
        print("   " + "  ".join("k%d:%.0f分/%.0f%%" % (r["k"], r["avg"], r["pass"]) for r in row if r["k"] % 10 == 0))
json.dump({"order": order, "gain": {k: round(v, 3) for k, v in gain.items()}, "counts": cnt, "results": res, "papers": PAPERS},
          open(os.path.join(BASE,"src","mc_result.json"),"w",encoding="utf-8"), ensure_ascii=False, indent=1)
print("\n最优掌握顺序前 40：")
for i, a in enumerate(order[:40]):
    print("  %2d %s %s (%d题, 增益%.2f)" % (i+1, a, AN[a]["n"], cnt[a], gain[a]))
