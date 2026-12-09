# -*- coding: utf-8 -*-
"""
单文件题库系统 · 构建脚本
========================================
把 src/ 下的引擎源码与 data/ 下的题库数据, 合并成一个可以双击打开的 HTML 文件。

用法:
    python build.py
    python build.py --data data --src src --out dist/my-quiz.html

数据契约见 data/README.md, 或仓库根目录的 template/换库指南.md。
"""
import os
import io
import sys
import json
import argparse


def rd(p):
    return io.open(p, encoding="utf-8").read()


TYPES = ("判断题", "单选题", "多选题")
DIFFS = ("基础", "进阶", "挑战")


def validate(bank, anchors):
    """返回错误列表; 空列表表示数据合法。"""
    errs = []
    if not isinstance(bank, list) or not bank:
        return ["bank.json 必须是非空数组"]
    ids = set()
    for i, q in enumerate(bank):
        tag = "第 %d 题" % (i + 1)
        if not isinstance(q, dict):
            errs.append(tag + " 不是对象")
            continue
        qid = q.get("id")
        if not qid:
            errs.append(tag + " 缺少 id")
        elif qid in ids:
            errs.append(tag + " id 重复: " + str(qid))
        else:
            ids.add(qid)
        t = q.get("t")
        if t not in TYPES:
            errs.append(tag + " 题型非法: " + str(t))
        if not q.get("q"):
            errs.append(tag + " 缺少题干 q")
        a = q.get("a")
        if a is None or a == "":
            errs.append(tag + " 缺少答案 a")
        opts = q.get("o") or {}
        if t == "判断题":
            if a not in ("√", "×"):
                errs.append(tag + " 判断题答案必须是 √ 或 ×, 实际 " + str(a))
            if opts:
                errs.append(tag + " 判断题不应带选项")
        else:
            if len(opts) < 2:
                errs.append(tag + " 选项少于 2 个")
            letters = "".join(sorted(a)) if isinstance(a, str) else ""
            if t == "单选题":
                if len(letters) != 1 or letters not in opts:
                    errs.append(tag + " 单选答案必须是单个选项字母, 实际 " + str(a))
            else:
                if len(letters) < 2:
                    errs.append(tag + " 多选答案至少 2 个字母, 实际 " + str(a))
                for ch in letters:
                    if ch not in opts:
                        errs.append(tag + " 多选答案字母 " + ch + " 不在选项内")
        d = q.get("d")
        if d is not None and d not in DIFFS:
            errs.append(tag + " 难度档非法: " + str(d))
        aid = q.get("a_id")
        if aid is not None and aid not in anchors:
            errs.append(tag + " 锚点不存在: " + str(aid))
    for k, v in anchors.items():
        if not isinstance(v, dict) or not v.get("n"):
            errs.append("锚点 " + str(k) + " 缺少名称 n")
    return errs


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(description="单文件题库系统构建器")
    ap.add_argument("--data", default=os.path.join(here, "data"))
    ap.add_argument("--src", default=os.path.join(here, "src"))
    ap.add_argument("--out", default=os.path.join(here, "dist", "quiz.html"))
    args = ap.parse_args()

    cfg = json.loads(rd(os.path.join(args.data, "config.json")))
    bank = json.loads(rd(os.path.join(args.data, "bank.json")))
    anchors = json.loads(rd(os.path.join(args.data, "anchors.json")))

    errs = validate(bank, anchors)
    if errs:
        print("[数据校验失败] 共 %d 处:" % len(errs))
        for e in errs[:40]:
            print("  - " + e)
        return 2

    cnt = {}
    for q in bank:
        aid = q.get("a_id")
        if aid:
            cnt[aid] = cnt.get(aid, 0) + 1
    amap = {}
    for k, v in anchors.items():
        amap[k] = {"n": v["n"], "m": v.get("m", ""), "p": v.get("p", 0), "c": cnt.get(k, 0)}
    order = cfg.get("anchorOrder")
    if not order:
        order = sorted(amap.keys(), key=lambda k: (-amap[k]["c"], k))
    order = [k for k in order if k in amap]
    anchor_payload = {"order": order, "map": amap}

    css = rd(os.path.join(args.src, "style.css"))
    body = rd(os.path.join(args.src, "body.html"))
    a1 = rd(os.path.join(args.src, "app1.js"))
    a2 = rd(os.path.join(args.src, "app2.js"))
    a3 = rd(os.path.join(args.src, "app3.js")).rstrip()
    a4 = rd(os.path.join(args.src, "app4.js"))

    TAIL = "})();"
    if not a3.endswith(TAIL):
        print("[错误] app3.js 必须以 " + TAIL + " 结尾")
        return 3
    a3 = a3[: -len(TAIL)].rstrip()
    if not a3.endswith("init();"):
        print("[错误] app3.js 去掉 " + TAIL + " 后必须以 init(); 结尾")
        return 3
    a3 = a3[: -len("init();")].rstrip()
    js = "\n".join([a1, a2, a3, a4, "", "init();", TAIL])

    def dump(obj):
        return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

    bank_s = dump(bank)
    anchor_s = dump(anchor_payload)
    cfg_s = dump(cfg)
    js = js.replace("</script", "<\\/script")

    title = cfg.get("docTitle") or cfg.get("title") or "题库系统"
    desc = cfg.get("description") or "单文件题库刷题系统"
    theme = cfg.get("themeColor") or "#4f46e5"

    head = (
        '<!DOCTYPE html>\n<html lang="zh-CN" data-theme="light">\n<head>\n'
        '<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<meta name="theme-color" content="' + theme + '">\n'
        '<title>' + title + '</title>\n'
        '<meta name="description" content="' + desc + '">\n'
        '<style>\n' + css + '\n</style>\n</head>\n<body>\n'
    )
    tail = (
        '\n<script type="application/json" id="app-config">' + cfg_s + '</script>\n'
        '<script type="application/json" id="bank-data">' + bank_s + '</script>\n'
        '<script type="application/json" id="anchor-data">' + anchor_s + '</script>\n'
        '<script>\n' + js + '\n</script>\n</body>\n</html>\n'
    )
    html = head + body + tail

    outdir = os.path.dirname(os.path.abspath(args.out))
    if outdir and not os.path.isdir(outdir):
        os.makedirs(outdir)
    io.open(args.out, "w", encoding="utf-8", newline="\n").write(html)

    n_type = {}
    for q in bank:
        n_type[q["t"]] = n_type.get(q["t"], 0) + 1
    print("构建完成:", args.out)
    print("  字符数 %d / 字节数 %d" % (len(html), os.path.getsize(args.out)))
    print("  题目 %d 道  %s" % (len(bank), n_type))
    print("  锚点 %d 个  卷型 %d 套" % (len(order), len(cfg.get("papers") or [])))
    return 0


if __name__ == "__main__":
    sys.exit(main())
