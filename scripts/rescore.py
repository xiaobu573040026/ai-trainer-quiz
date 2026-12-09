# -*- coding: utf-8 -*-
import os, re, json, sys
sys.stdout.reconfigure(encoding="utf-8")
import os as _os
BASE = _os.environ.get("QUIZ_BASE") or _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
items = json.load(open(os.path.join(BASE,"src","scored.json"), encoding="utf-8"))

TERMS = ["算法","模型","训练","标注","数据集","特征","标签","分类","回归","聚类","神经网络","卷积","循环","激活","损失","梯度","过拟合","正则","交叉验证","超参数","准确率","精确率","召回率","F1","混淆矩阵","ROC","AUC","PCA","主成分","降维","KNN","SVM","决策树","随机森林","贝叶斯","逻辑回归","线性回归","Transformer","注意力","BERT","GPT","YOLO","OpenCV","pandas","numpy","sklearn","matplotlib","PyTorch","TensorFlow","SQL","SELECT","JOIN","索引","主键","外键","事务","数据清洗","缺失值","异常值","重复值","归一化","标准化","词向量","分词","词性","命名实体","语义","语料","标注规范","标注质量","人机交互","界面","原型","用户体验","可用性","交互设计","业务流程","需求分析","指标","维度","报表","可视化","ETL","数据库","数据仓库","爬虫","API","接口","部署","监控","日志","性能","优化","A/B测试","劳动合同法","劳动法","个人信息保护法","数据安全法","网络安全法","职业守则","职业道德","安全生产","知识产权","保密","分片","合规性","脱敏","加密"]
ABS_WORDS = ["均","一律","所有","必须","一定","完全","任何","只能","都","唯一","绝不","凡是","全部"]
LOW_VALUE = ["以上都对","以上都不对","以上均是","以上均不是","以上皆对","以上皆错","都对","都不对"]
CODE_HINT = ["def ","import ","print(","read_csv","head(","describe(","dropna","fit(","predict","SELECT","select ","where ","from ","model.","cv.","pd.","np."]

def score(it):
    t = it["type"]; s = it["stem"]; opts = it["opts"]
    full = s + " " + " ".join(v for v in opts.values() if v)
    sc = {"判断题": 4, "单选题": 12, "多选题": 26}.get(t, 12)
    n = len(s)
    sc += 0 if n < 10 else 4 if n < 20 else 9 if n < 35 else 14
    hits = sum(1 for kw in TERMS if kw in full)
    sc += min(hits * 5, 25)
    if re.search(r"\d+(\.\d+)?\s*[%％]|=\s*|≥|≤|[<>]=?|×|÷", full): sc += 7
    if re.search(r"[A-Za-z]{3,}", full): sc += 4
    if t == "判断题" and any(w in s for w in ABS_WORDS): sc -= 7
    if t == "判断题" and n > 30 and hits >= 2: sc += 4
    if any(w in full for w in LOW_VALUE): sc -= 12
    if any(w in full for w in CODE_HINT): sc += 12
    if re.search(r"第[一二三四五六七八九十百]+条|GB/?T?\s?\d", full): sc += 10
    if re.search(r"不属于|不包括|错误的是|不正确|除外|并非", s): sc += 6
    if len([v for v in opts.values() if v]) >= 5: sc += 4
    return max(0, min(100, sc))

for it in items: it["score"] = score(it)
scores = sorted(i["score"] for i in items)
def pct(p): return scores[int(len(scores)*p)]
print("分位 p30=%.0f p45=%.0f p55=%.0f p70=%.0f p85=%.0f" % (pct(.30),pct(.45),pct(.55),pct(.70),pct(.85)))
for cut1, cut2 in [(42, 58), (40, 56), (45, 60), (38, 54)]:
    lv = ["核心" if i["score"]>=cut2 else "进阶" if i["score"]>=cut1 else "基础" for i in items]
    from collections import Counter
    print("cuts", cut1, cut2, Counter(lv))
from collections import Counter
print("score dist", sorted(Counter(int(i["score"]//5)*5 for i in items).items()))
json.dump(items, open(os.path.join(BASE,"src","scored.json"),"w",encoding="utf-8"), ensure_ascii=False, indent=1)
