# -*- coding: utf-8 -*-
import os, re, json, sys
sys.stdout.reconfigure(encoding="utf-8")
from openpyxl import load_workbook
import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
wb = load_workbook(os.path.join(BASE, "人工智能训练师三级理论题库-广东省-2026.xlsx"))
ws = wb["理论题库900题"]
items = []
for r in range(2, ws.max_row+1):
    typ = ws.cell(row=r, column=1).value
    if not typ: continue
    items.append({
        "type": typ,
        "no": int(ws.cell(row=r, column=2).value),
        "stem": ws.cell(row=r, column=3).value or "",
        "opts": {k: (ws.cell(row=r, column=c).value or "") for k, c in zip("ABCDE", range(4,9))},
        "ans": ws.cell(row=r, column=9).value or "",
        "exp": ws.cell(row=r, column=10).value or "",
        "src": ws.cell(row=r, column=11).value or "",
    })
print("loaded", len(items))

TERMS = ["算法","模型","训练","标注","数据集","特征","标签","分类","回归","聚类","神经网络","卷积","循环","激活","损失","梯度","过拟合","正则","交叉验证","超参数","准确率","精确率","召回率","F1","混淆矩阵","ROC","AUC","PCA","主成分","降维","聚类","KNN","SVM","决策树","随机森林","贝叶斯","逻辑回归","线性回归","Transformer","注意力","BERT","GPT","YOLO","OpenCV","pandas","numpy","sklearn","matplotlib","PyTorch","TensorFlow","SQL","SELECT","JOIN","索引","主键","外键","事务","数据清洗","缺失值","异常值","重复值","归一化","标准化","词向量","分词","词性","命名实体","语义","语料","标注规范","标注质量","人机交互","界面","原型","用户体验","可用性","交互设计","业务流程","需求分析","指标","维度","报表","可视化","ETL","数据库","数据仓库","爬虫","API","接口","部署","监控","日志","性能","优化","A/B测试","劳动合同法","劳动法","个人信息保护法","数据安全法","网络安全法","职业守则","职业道德","安全生产","知识产权","保密"]
ABS_WORDS = ["均","一律","所有","必须","一定","完全","任何","只能","都","唯一","绝不","凡是","全部"]
LOW_VALUE = ["以上都对","以上都不对","以上均是","以上均不是","以上皆对","以上皆错","都对","都不对"]
CODE_HINT = ["def ","import ","print(","read_csv","head(","describe(","dropna","fit(","predict","SELECT","select ","where ","from ","model.","cv.","pd.","np."]

def module_of(s):
    m = {"基本要求":0,"业务分析":0,"智能训练":0,"智能系统设计":0,"培训与指导":0}
    rules = {
      "基本要求": ["职业道德","职业守则","道德","法律","法规","劳动合同法","劳动法","个人信息保护法","数据安全法","网络安全法","知识产权","保密","安全生产","计算机","CPU","内存","硬盘","操作系统","Windows","Office","Word","Excel","PowerPoint","PPT","网络","IP","协议","病毒","防火墙","Linux","命令","文件","文件夹","信息素养","二进制","字节","编码","ASCII","Unicode","显示","桌面","浏览器","邮件","打印"],
      "业务分析": ["业务","需求","数据采集","数据清洗","数据标注","标注","审核","数据管理","流程","指标","维度","报表","可视化","SQL","数据库","表","字段","查询","ETL","爬虫","数据质量","数据源","样本","数据集划分"],
      "智能训练": ["算法","模型","训练","测试","评估","准确率","精确率","召回率","F1","混淆矩阵","ROC","AUC","过拟合","欠拟合","正则","交叉验证","超参数","损失","梯度","神经网络","卷积","CNN","RNN","LSTM","激活","聚类","分类","回归","决策树","随机森林","SVM","KNN","贝叶斯","PCA","降维","特征工程","归一化","标准化","pandas","numpy","sklearn","OpenCV","PyTorch","TensorFlow","matplotlib","Transformer","BERT","GPT","分词","词向量","语料","标注规范","标注质量","数据增强"],
      "智能系统设计": ["人机交互","界面","交互","原型","用户体验","可用性","设计","系统","部署","监控","日志","性能","优化","A/B","产品","功能","模块","架构","接口","API"],
      "培训与指导": ["培训","指导","教学","课程","带徒","讲授","考核","辅导","教案","学员"],
    }
    for k, kws in rules.items():
        for kw in kws:
            if kw in s: m[k] += 1
    best = max(m.items(), key=lambda x: x[1])
    return best[0] if best[1] > 0 else "基本要求"

def score(it):
    t = it["type"]; s = it["stem"]; opts = it["opts"]
    full = s + " " + " ".join(v for v in opts.values() if v)
    sc = 0.0
    sc += {"判断题": 0, "单选题": 10, "多选题": 25}.get(t, 10)
    n = len(s)
    sc += 0 if n < 12 else 5 if n < 25 else 12 if n < 45 else 18
    hits = sum(1 for kw in TERMS if kw in full)
    sc += min(hits * 4, 20)
    if re.search(r"\d+(\.\d+)?\s*[%％]|=\s*|≥|≤|[<>]=?|×|÷", full): sc += 8
    if re.search(r"[A-Za-z]{3,}", full): sc += 5
    abshits = sum(1 for w in ABS_WORDS if w in s)
    if t == "判断题" and abshits: sc -= 9
    if t == "判断题": sc -= 6
    if any(w in full for w in LOW_VALUE): sc -= 12
    if any(w in full for w in CODE_HINT): sc += 12
    if re.search(r"第[一二三四五六七八九十百]+条|GB/?T?\s?\d|标准编号", full): sc += 10
    if re.search(r"不属于|不包括|错误的是|不正确|除外|并非", s): sc += 6
    if len([v for v in opts.values() if v]) >= 5: sc += 4
    return max(0, min(100, sc))

for it in items:
    it["score"] = score(it)
    it["module"] = module_of(it["stem"])
    it["level"] = "核心" if it["score"] >= 58 else "进阶" if it["score"] >= 38 else "基础"

from collections import Counter
print("level:", Counter(i["level"] for i in items))
print("module:", Counter(i["module"] for i in items))
for t in ["判断题","单选题","多选题"]:
    sub = [i for i in items if i["type"]==t]
    print(t, "level:", Counter(i["level"] for i in sub), "avg score %.1f" % (sum(i["score"] for i in sub)/len(sub)))
print("score 分布:", Counter(int(i["score"]//10)*10 for i in items))
json.dump(items, open(os.path.join(BASE,"src","scored.json"),"w",encoding="utf-8"), ensure_ascii=False, indent=1)
print("saved src/scored.json")

# 抽样
import random
random.seed(7)
for lv in ["基础","进阶","核心"]:
    print("\n###", lv)
    for it in random.sample([i for i in items if i["level"]==lv], min(6, len([i for i in items if i["level"]==lv]))):
        print(" ", it["type"], it["no"], "score", it["score"], "|", it["stem"][:60])
