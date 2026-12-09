# -*- coding: utf-8 -*-
import os, sys, zipfile, io, re
from xml.etree import ElementTree as ET

import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
SRC  = os.path.join(BASE, "src")
ZIP  = os.path.join(SRC, "4-04-05-05_3_20250701.zip")
OUT  = os.path.join(SRC, "official")
os.makedirs(OUT, exist_ok=True)

# --- 1. 解压官方包（处理中文文件名） ---
with zipfile.ZipFile(ZIP) as z:
    for info in z.infolist():
        name = info.filename
        if not info.flag_bits & 0x800:
            try:
                name = name.encode("cp437").decode("gbk")
            except Exception:
                pass
        data = z.read(info)
        target = os.path.join(OUT, name)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, "wb") as f:
            f.write(data)
        print("ZIP ", len(data), name)

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

def docx_text(path):
    with zipfile.ZipFile(path) as z:
        xml = z.read("word/document.xml")
    root = ET.fromstring(xml)
    lines = []
    for p in root.iter(W + "p"):
        buf = []
        for node in p.iter():
            tag = node.tag
            if tag == W + "t" and node.text:
                buf.append(node.text)
            elif tag == W + "tab":
                buf.append("\t")
            elif tag == W + "br":
                buf.append("\n")
        line = "".join(buf).strip()
        if line:
            lines.append(line)
    return "\n".join(lines)

docs = [
    "第3部分-人工智能训练师_3级_理论知识复习题.docx",
    "第5部分_人工智能训练师_3级_理论知识模拟试卷.docx",
]
for d in docs:
    p = os.path.join(OUT, d)
    if not os.path.exists(p):
        print("MISS", d); continue
    txt = docx_text(p)
    outp = os.path.join(SRC, os.path.splitext(d)[0] + ".txt")
    with open(outp, "w", encoding="utf-8") as f:
        f.write(txt)
    print("TXT ", len(txt), outp)
    print("---- first 1200 chars ----")
    print(txt[:1200])
    print("---- end ----")
