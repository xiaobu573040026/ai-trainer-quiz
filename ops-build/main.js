(function(){
'use strict';

/* ==================== 数据 ==================== */
var DATA = JSON.parse(document.getElementById('ops-data').textContent);
var BANK = DATA.bank, MOCK = DATA.mock;

var MODS = [
 {code:'1.1',name:'数据采集与处理',minutes:30,max:25,tpl:
'# 数据处理类通用骨架（1.1.x）\n' +
'import pandas as pd\n' +
'df = pd.read_csv("1.1.1.csv")\n' +
'print(df.head()); print(df.shape); print(df.dtypes)\n' +
'print(df.isnull().sum())          # 缺失值体检\n' +
'\n' +
'# 新列：按题面条件打标签（列名照抄题面）\n' +
'df["RiskLevel"] = (df["DaysInHospital"] > 7).map({True:"高风险",False:"低风险"})\n' +
'print(df["RiskLevel"].value_counts())\n' +
'print(round(df["RiskLevel"].value_counts()["高风险"]/len(df)*100,2), "%")\n' +
'\n' +
'# 区间统计：pd.cut 分段 + groupby 计算比例\n' +
'df["BMI_level"] = pd.cut(df["BMI"], [-1,18.5,24,28,999],\n' +
'      labels=["偏瘦","正常","超重","肥胖"])\n' +
'g = df.groupby("BMI_level")\n' +
'print(g.size())                                  # 各区人数\n' +
'print(g["RiskLevel"].apply(lambda s:(s=="高风险").mean()))  # 各区高风险比例\n' +
'\n' +
'# 截图：代码与输出同屏，存 JPG，命名 1.1.1-1 / -2 / -3\n',
 tips:['先 print 结构再动手，题面字段名照抄（大小写也别改）','每个统计结果都配一张截图，命名 x.x.x-1、-2、-3','占比要带 % 与小数位，别只给一个裸数字','所有产物落在「准考证号+身份证后六位」文件夹']},

 {code:'1.2',name:'业务模块效果优化',minutes:30,max:25,tpl:
'# 效果优化类通用骨架（1.2.x）\n' +
'import pandas as pd, matplotlib.pyplot as plt\n' +
'plt.rcParams["font.sans-serif"] = ["SimHei"]\n' +
'df = pd.read_csv("1.2.1.csv"); print(df.head())\n' +
'\n' +
'# 1) 现状指标：把题面给的 KPI 算出来\n' +
'acc = (df["预测"] == df["真实"]).mean()\n' +
'print("当前准确率", round(acc*100,2), "%")\n' +
'\n' +
'# 2) 找问题：按类别看错误分布，定位短板\n' +
'bad = df[df["预测"] != df["真实"]]\n' +
'print(bad.groupby("类别").size().sort_values(ascending=False))\n' +
'\n' +
'# 3) 给方案：数据/特征/阈值/后处理 四选一，写清预期收益\n' +
'#    方案要能落地：改什么、怎么改、预计提升多少\n' +
'plt.bar(bad["类别"].unique(), bad.groupby("类别").size())\n' +
'plt.title("错误分布"); plt.savefig("1.2.1-1.jpg", dpi=150)\n',
 tips:['效果优化题得分点在「诊断 + 方案」，不是把模型再训练一遍','先量化现状（准确率/召回/满意度），再指出短板，最后给可执行方案','方案必须写预期收益，例如「补齐长尾样本后准确率预计 +6pp」','图表题记得中文字体，否则方块乱码直接判错']},

 {code:'2.1',name:'数据清洗和标注',minutes:20,max:15,tpl:
'# 清洗与标注类通用骨架（2.1.x）\n' +
'import pandas as pd\n' +
'df = pd.read_csv("2.1.1.csv")\n' +
'print(df.head()); print(df.shape); print(df.isnull().sum())\n' +
'\n' +
'# 1) 缺失值：先统计再处理，别一上来就 dropna\n' +
'print(df.isnull().mean().round(3))\n' +
'df = df.dropna(subset=["关键列"])      # 关键列缺失才删行\n' +
'df["数值列"] = df["数值列"].fillna(df["数值列"].median())\n' +
'\n' +
'# 2) 异常值：先看分布再定规则\n' +
'q1, q3 = df["x"].quantile([.25,.75]); iqr = q3-q1\n' +
'print("异常条数", ((df["x"] < q1-1.5*iqr) | (df["x"] > q3+1.5*iqr)).sum())\n' +
'df = df[(df["x"] >= q1-1.5*iqr) & (df["x"] <= q3+1.5*iqr)]\n' +
'\n' +
'# 3) 类型转换与去重\n' +
'df["日期"] = pd.to_datetime(df["日期"], errors="coerce")\n' +
'df = df.drop_duplicates()\n' +
'\n' +
'# 4) 标注规则：写清标签定义 + 抽样校验\n' +
'df["label"] = df["score"].apply(lambda v: 1 if v >= 4 else 0)\n' +
'print(df["label"].value_counts())\n' +
'\n' +
'# 前后对比截图 + 清洗报告（条数、比例、规则）\n',
 tips:['清洗题必答三件事：缺失多少、异常多少、清洗后剩多少','每条清洗规则都要能说出理由（为什么用中位数不用均值）','标注题要写标签定义与判定规则，最好抽样 10 条说明','前后对比截图是最容易被核对的，别省']},

 {code:'2.2',name:'模型开发与测试',minutes:20,max:20,tpl:
'# 模型开发与测试类通用骨架（2.2.x）\n' +
'import pandas as pd, joblib\n' +
'from sklearn.model_selection import train_test_split\n' +
'from sklearn.linear_model import LogisticRegression\n' +
'from sklearn.metrics import accuracy_score, confusion_matrix, classification_report\n' +
'\n' +
'df = pd.read_csv("2.2.1.csv")\n' +
'print(df.head())                     # 细则：显示前五行\n' +
'X = df.drop(columns=["target"]); y = df["target"]\n' +
'Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, random_state=42)  # 细则：划分\n' +
'\n' +
'm = LogisticRegression(max_iter=1000).fit(Xtr, ytr)\n' +
'pred = m.predict(Xte)\n' +
'print("准确率", accuracy_score(yte, pred))\n' +
'print(confusion_matrix(yte, pred))\n' +
'print(classification_report(yte, pred))   # 错误分析素材\n' +
'\n' +
'joblib.dump(m, "2.2.1_model.pkl")         # 细则：模型文件命名与路径\n' +
'open("2.2.1_results.txt","w").write("acc=" + str(accuracy_score(yte,pred)))\n' +
'\n' +
'# 错误分析 -> 纠正 -> 重新训练 -> 再存 X_results_rf / X_report\n' +
'# 报告三块：性能评估 / 错误原因 / 改进建议\n',
 tips:['模型题节奏：加载→划分→训练→评估→存模型→错误分析→纠正→再训→写报告','划分一定要写 random_state，否则结果不可复现，细则会扣','错误分析要具体到「哪一类样本被判错、为什么」，不能只贴混淆矩阵','pkl / txt / docx / html 四类交付物一个都不能缺']},

 {code:'3.1',name:'数据分析与优化',minutes:20,max:15,tpl:
'# 数据分析与优化类通用骨架（3.1.x）\n' +
'import pandas as pd\n' +
'df = pd.read_csv("3.1.1.csv"); print(df.head())\n' +
'\n' +
'# 1) 描述统计：先回答「用户怎么用」\n' +
'print(df.describe())\n' +
'print(df["功能"].value_counts().head(3))       # 最常用前三\n' +
'print(df["功能"].value_counts().tail(3))       # 较少使用\n' +
'\n' +
'# 2) 分组对比：找差异与异常\n' +
'pivot = df.pivot_table(index="用户群", columns="功能", values="次数", aggfunc="mean")\n' +
'print(pivot.round(2))\n' +
'\n' +
'# 3) 结论 + 优化建议（每条建议对应一个数据证据）\n' +
'#    「X 功能使用率仅 4%，建议合并入口或做新手引导」\n' +
'print(df.groupby("时段")["次数"].sum().sort_values(ascending=False))\n',
 tips:['这类题是「从数据里读结论」，答案要能一句话说清','结论必须挂数据：说哪个功能最常用，就要给次数/占比','优化建议与数据一一对应，别写空话','别把「分析」写成「再训练一个模型」']},

 {code:'3.2',name:'交互流程设计',minutes:20,max:20,tpl:
'# 交互流程设计 + 代码验证（3.2.x）\n' +
'# 交付通常是：流程图（或界面草图）+ 一段验证代码 + 说明文档\n' +
'import numpy as np, joblib\n' +
'from PIL import Image\n' +
'\n' +
'# 1) 模型加载（细则常见：模型加载代码正确 2 分）\n' +
'model = joblib.load("model.pkl")\n' +
'\n' +
'# 2) 图片读取与预处理（细则：从指定路径加载图片、预处理 各 2 分）\n' +
'img = Image.open("test.jpg").convert("RGB").resize((224,224))\n' +
'arr = np.asarray(img, dtype=np.float32) / 255.0\n' +
'arr = arr.reshape(1, 224, 224, 3)\n' +
'\n' +
'# 3) 推理与结果展示（含置信度、Top-K）\n' +
'p = model.predict(arr)[0]\n' +
'print("预测类别", p)\n' +
'\n' +
'# 4) 交互流程：输入 → 预处理 → 推理 → 结果页 → 反馈纠错\n' +
'#    每步写清「谁在什么界面做什么动作」，并标异常分支\n',
 tips:['交互设计题一半分在流程图：输入、处理、输出、异常、反馈五个节点齐全','验证代码要能跑出结果，光画流程不给分','结果展示要带置信度与兜底（低置信度给人工复核）','异常分支（图片格式不支持、模型加载失败）最常被漏']},

 {code:'4.1',name:'培训大纲编写',minutes:10,max:5,tpl:
'# 培训大纲（4.1.x）——纯笔答，10 分钟 5 分\n' +
'# 五段结构，每段 1 句，凑满评分表的「内容点」：\n' +
'# 1 培训目标：学完能独立完成 XX 操作\n' +
'# 2 培训对象：新入职数据标注员 / 转岗人员，零基础\n' +
'# 3 培训内容：按「环境 → 数据 → 操作 → 质检」四步列知识点\n' +
'# 4 培训方法：讲授 + 演示 + 实操 + 复盘，课时分配写清\n' +
'# 4 考核方式：实操任务 + 评分表，合格线 60 分\n' +
'# 5 时间安排：2 课时理论 + 4 课时实操\n',
 tips:['这题只有 1 条评分细则，但要求「每个内容点 1 分」，所以必须写得结构化','目标、对象、内容、方法、考核五块缺一块少一分','内容要贴合题目指定的工具（Label studio / Pandas / Matplotlib）','控制在 10 分钟内，别在 5 分题上耗 20 分钟']},

 {code:'4.2',name:'业务指导',minutes:10,max:5,tpl:
'# 业务指导（4.2.x）——纯笔答，10 分钟 5 分\n' +
'# 按「场景 → 数据 → 流程 → 质量 → 风险」五段写：\n' +
'# 1 场景理解：该业务的数据从哪来、要解决什么\n' +
'# 2 采集要求：字段、频率、格式、来源系统\n' +
'# 3 处理流程：清洗 → 标注 → 校验 → 入库，每步责任人\n' +
'# 4 质量标准：准确率、完整率、一致性抽检比例\n' +
'# 5 风险与合规：隐私脱敏、授权、留痕\n',
 tips:['指导类要写「让对方能照做」的动作，不要写原理','必须提到隐私/合规，这是三级业务指导的固定得分点','采集要求写成清单（字段/频率/格式），最好像一份小规范','同样 10 分钟，写完检查有没有漏「风险」']}
];

/* ==================== 状态 ==================== */
var LS = 'ai3ops_v1';
var S = {
  theme:'light', view:'bank',
  filter:{ mod:'', st:'', q:'', sort:'seq' },
  logs:{},            // code -> {best, count, at, last:{score,max,secs}, subs:{}, rub:{}, note}
  mock:null,          // {startAt, left, done:{code:{score,rub}}, submitted}
  cur:null            // 当前训练题 code
};

function $(sel, root){ return (root||document).querySelector(sel); }
function $$(sel, root){ return Array.prototype.slice.call((root||document).querySelectorAll(sel)); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function pad(n){ return (n<10?'0':'')+n; }
function fmtDate(ts){ var d=new Date(ts); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes()); }
function fmtSecs(s){ s=Math.max(0,Math.round(s)); return pad(Math.floor(s/60))+':'+pad(s%60); }
function pct(a,b){ return b? Math.round(a/b*1000)/10 : 0; }

function save(){
  try{
    localStorage.setItem(LS, JSON.stringify({ theme:S.theme, filter:S.filter, logs:S.logs, mock:S.mock }));
  }catch(e){ toast('本机存储写入失败，这次进度没保存'); }
}
function load(){
  try{
    var o = JSON.parse(localStorage.getItem(LS) || 'null');
    if(!o) return;
    if(o.theme==='dark'||o.theme==='light') S.theme=o.theme;
    if(o.filter && typeof o.filter==='object'){ ['mod','st','q','sort'].forEach(function(k){ if(typeof o.filter[k]==='string') S.filter[k]=o.filter[k]; }); }
    if(o.logs && typeof o.logs==='object') S.logs=o.logs;
    if(o.mock && typeof o.mock==='object') S.mock=o.mock;
  }catch(e){}
}
function rec(code){ return S.logs[code] || null; }
function bestPct(code){
  var r = rec(code); if(!r || !r.last) return -1;
  return pct(r.last.score, r.last.max);
}

/* ==================== 提示 / 弹层 ==================== */
function toast(msg){
  var w = $('#toastWrap'), el = document.createElement('div');
  el.className='toast'; el.textContent=msg; w.appendChild(el);
  setTimeout(function(){ el.style.transition='opacity .3s'; el.style.opacity='0'; setTimeout(function(){ el.remove(); }, 320); }, 2100);
}
var modalCb = null;
function confirmBox(title, body, okText, cb, danger){
  $('#mTitle').textContent = title;
  $('#mBody').innerHTML = body;
  $('#mOk').textContent = okText || '确定';
  $('#mOk').className = 'btn ' + (danger ? 'dgr' : 'pri');
  $('#modalBg').classList.add('on');
  modalCb = cb;
}
$('#mCancel').onclick = function(){ $('#modalBg').classList.remove('on'); modalCb=null; };
$('#mOk').onclick = function(){ $('#modalBg').classList.remove('on'); var f=modalCb; modalCb=null; if(f) f(); };
$('#modalBg').onclick = function(e){ if(e.target===this){ this.classList.remove('on'); modalCb=null; } };

/* ==================== 导航 ==================== */
function setView(v){
  S.view = v;
  $$('#nav button').forEach(function(b){ b.classList.toggle('on', b.dataset.v===v); });
  ['bank','train','mock','log','guide'].forEach(function(x){ var el=$('#view-'+x); if(el) el.classList.toggle('on', x===v); });
  if(v==='bank') renderBank();
  if(v==='train') renderTrain();
  if(v==='mock') renderMock();
  if(v==='log') renderLog();
  window.scrollTo(0,0);
  if(v!=='train') S.cur = S.cur;
  save();
}
$('#nav').onclick = function(e){
  var b = e.target.closest('button'); if(!b) return;
  if(b.dataset.v==='train' && !S.cur){ toast('先从左边的题库里挑一道题'); setView('bank'); return; }
  setView(b.dataset.v);
};

function applyTheme(){
  document.body.classList.toggle('dark', S.theme==='dark');
  $('#themeBtn').textContent = S.theme==='dark' ? '◑' : '◐';
}
$('#themeBtn').onclick = function(){ S.theme = S.theme==='dark'?'light':'dark'; applyTheme(); save(); };
/* ==================== 题库：筛选项 ==================== */
function modInfo(code){
  for(var i=0;i<MODS.length;i++) if(MODS[i].code===code) return MODS[i];
  return {code:code, name:'其他', minutes:20, max:15, tpl:'', tips:[]};
}
function itemOf(code){
  for(var i=0;i<BANK.length;i++) if(BANK[i].code===code) return BANK[i];
  for(var j=0;j<MOCK.items.length;j++) if(MOCK.items[j].code===code) return MOCK.items[j];
  return null;
}
function isPracticed(code){ var r=rec(code); return !!(r && r.last); }
function isWeak(code){ var r=rec(code); if(!r||!r.last) return false; return pct(r.last.score, r.last.max) < 60; }
function practicedN(modCode){
  return BANK.filter(function(q){ return (!modCode || q.mod===modCode) && isPracticed(q.code); }).length;
}
function weakN(modCode){
  return BANK.filter(function(q){ return (!modCode || q.mod===modCode) && isWeak(q.code); }).length;
}

function renderSide(){
  var h = '';
  var all = BANK.length, done = practicedN(''), weak = weakN('');
  h += '<h4>练习状态</h4>';
  var sts = [['','全部',all],['none','未练',all-done],['done','已练',done],['weak','薄弱',weak]];
  sts.forEach(function(s){
    h += '<div class="moditem '+(S.filter.st===s[0]?'on':'')+'" data-st="'+s[0]+'">'+s[1]+'<span class="n">'+s[2]+'</span></div>';
  });
  h += '<h4>模块（8 类 · 40 题 · 650 分）</h4>';
  h += '<div class="moditem '+(S.filter.mod===''?'on':'')+'" data-mod="">全部模块<span class="n">'+all+'</span></div>';
  MODS.forEach(function(m){
    var n = BANK.filter(function(q){ return q.mod===m.code; }).length;
    var d = practicedN(m.code);
    var p = n? Math.round(d/n*100) : 0;
    h += '<div class="moditem '+(S.filter.mod===m.code?'on':'')+'" data-mod="'+m.code+'">'+
         '<span class="bar"><i style="width:'+p+'%"></i></span>'+
         '<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(m.name)+'</span>'+
         '<span class="n">'+d+'/'+n+'</span></div>';
  });
  h += '<h4>快捷</h4>';
  h += '<div class="moditem" data-act="random">随机抽一题练</div>';
  h += '<div class="moditem" data-act="weakone">抽一道薄弱的</div>';
  h += '<div class="moditem" data-act="reset">重置本题库进度</div>';
  $('#side').innerHTML = h;
}

function renderBank(){
  renderSide();
  var list = BANK.slice();
  var f = S.filter;
  if(f.mod) list = list.filter(function(q){ return q.mod===f.mod; });
  if(f.st==='none') list = list.filter(function(q){ return !isPracticed(q.code); });
  if(f.st==='done') list = list.filter(function(q){ return isPracticed(q.code); });
  if(f.st==='weak') list = list.filter(function(q){ return isWeak(q.code); });
  var kw = (f.q||'').trim().toLowerCase();
  if(kw){
    list = list.filter(function(q){
      var blob = (q.code+' '+q.name+' '+q.task+' '+q.rubric.map(function(r){return r.desc;}).join(' ')).toLowerCase();
      return blob.indexOf(kw)>=0;
    });
  }
  if(f.sort==='weak') list.sort(function(a,b){ return (bestPct(a.code)<0?101:bestPct(a.code)) - (bestPct(b.code)<0?101:bestPct(b.code)); });
  else if(f.sort==='recent'){
    list.sort(function(a,b){ var ra=rec(a.code), rb=rec(b.code); return (rb&&rb.at?rb.at:0)-(ra&&ra.at?ra.at:0); });
  } else if(f.sort==='unpracticed'){
    list.sort(function(a,b){ return (isPracticed(a.code)?1:0)-(isPracticed(b.code)?1:0) || a.seq-b.seq; });
  } else list.sort(function(a,b){ return a.seq-b.seq; });

  var doneAll = practicedN(''), tot = BANK.length;
  var avg = 0, cnt = 0;
  BANK.forEach(function(q){ var r=rec(q.code); if(r&&r.last){ avg += pct(r.last.score,r.last.max); cnt++; } });
  $('#bankHead').innerHTML = '共 <b>'+list.length+'</b> 题（全库 '+tot+' 题） · 已练 '+doneAll+' · 平均得分率 '+
    (cnt? (Math.round(avg/cnt*10)/10)+'%' : '—') + ' · 薄弱 '+weakN('');

  if(!list.length){ $('#bankGrid').innerHTML = '<div class="empty" style="grid-column:1/-1"><b>没有符合条件的题</b>换个筛选或清空搜索</div>'; return; }

  var h = '';
  list.forEach(function(q){
    var r = rec(q.code), bp = bestPct(q.code);
    var tone = bp<0 ? '' : (bp>=80?'ok':bp>=60?'':'warn');
    var toneCls = bp<0 ? '' : (bp>=80?'ok':bp>=60?'':'bad');
    h += '<div class="qcard" data-code="'+q.code+'">'+
      '<div class="top"><span class="qcode">'+esc(q.code)+'</span>'+
      '<span class="badge">'+q.minutes+' min</span>'+
      '<span class="badge pri">'+q.max+' 分</span>'+
      (isWeak(q.code)?'<span class="badge bad">薄弱</span>':'')+
      (isPracticed(q.code)&&!isWeak(q.code)?'<span class="badge ok">已练</span>':'')+
      '<span class="sp" style="flex:1"></span>'+
      '<span class="meta">'+(r&&r.count?r.count+' 次':'')+'</span></div>'+
      '<div class="nm">'+esc(q.name)+'</div>'+
      '<div class="ft"><span>'+esc(q.modName)+'</span><span>·</span><span>评分项 '+q.rubric.length+'</span>'+
      '<span class="sp"></span><span>'+(bp<0?'未练':'最佳 '+r.last.score+'/'+r.last.max+' · '+bp+'%')+'</span></div>'+
      '<div class="sbar"><i class="'+toneCls+'" style="width:'+(bp<0?0:bp)+'%"></i></div>'+
    '</div>';
  });
  $('#bankGrid').innerHTML = h;
}

$('#side').addEventListener('click', function(e){
  var it = e.target.closest('.moditem'); if(!it) return;
  if(it.dataset.mod!==undefined && !it.dataset.act){
    S.filter.mod = it.dataset.mod===''?'':it.dataset.mod;
    renderBank(); save(); return;
  }
  if(it.dataset.st!==undefined && !it.dataset.act){
    S.filter.st = it.dataset.st; renderBank(); save(); return;
  }
  var act = it.dataset.act;
  if(act==='random'){ openTrain(BANK[Math.floor(Math.random()*BANK.length)].code); }
  if(act==='weakone'){
    var w = BANK.filter(function(q){ return isWeak(q.code); });
    if(!w.length){ toast('还没有薄弱题，先练几道'); return; }
    openTrain(w[Math.floor(Math.random()*w.length)].code);
  }
  if(act==='reset'){
    confirmBox('重置本题库进度', '会清空 40 道题的得分、笔记、勾选与计时记录，<b>不可恢复</b>。', '确认重置', function(){
      S.logs = {}; S.mock = null; save(); renderBank(); toast('已重置');
    }, true);
  }
});

$('#bankGrid').addEventListener('click', function(e){
  var c = e.target.closest('.qcard'); if(!c) return;
  openTrain(c.dataset.code);
});
$('#qSearch').addEventListener('input', function(){
  S.filter.q = this.value; renderBank(); save();
});
$('#qSort').addEventListener('change', function(){ S.filter.sort = this.value; renderBank(); save(); });

/* ==================== 训练页 ==================== */
var TR = { code:null, left:0, timer:null, running:false, started:false };

function hlTask(txt){
  var t = esc(txt);
  t = t.replace(/（(\d+)）/g, '\n（$1）');
  t = t.replace(/([0-9]+\.[0-9]+\.[0-9]+\.(?:ipynb|pkl|txt|docx|html|jpg|JPG|csv))/g, '<span class="qcode">$1</span>');
  t = t.replace(/“([\d.]{3,6}-[0-9]+)”/g, '“<span class="qcode">$1</span>”');
  return t.replace(/\n{2,}/g,'\n');
}

function extractDeliv(q){
  var out = [], seen = {};
  var src = q.task + ' ' + q.skills + ' ' + q.quality;
  var re = /([0-9]+\.[0-9]+\.[0-9]+\.(?:ipynb|pkl|txt|docx|html|JPG|jpg|csv))/g, m;
  while((m = re.exec(src))){ if(!seen[m[1]]){ seen[m[1]]=1; out.push(m[1]); } }
  var shots = [];
  var re2 = /“([\d.]{3,6}-[0-9]+)”/g;
  while((m = re2.exec(src))){ if(shots.indexOf(m[1])<0) shots.push(m[1]); }
  return {files:out, shots:shots};
}

function rubOf(code, q){
  var r = rec(code);
  var base = {};
  if(r && r.rub) base = r.rub;
  return base;
}

function renderTrain(){
  if(!S.cur){ $('#trainHost').innerHTML = '<div class="empty"><b>还没选题</b>回题库挑一道，或者点「随机抽一题练」</div>'; return; }
  var q = itemOf(S.cur);
  if(!q){ $('#trainHost').innerHTML = '<div class="empty"><b>题目不存在</b></div>'; return; }
  var r = rec(q.code) || {};
  var subs = r.subs || {}, rub = r.rub || {}, note = r.note || '';
  var deliv = extractDeliv(q);
  var mod = modInfo(q.mod);

  var h = '';
  h += '<div class="tr-top">'+
    '<button class="btn sm" data-back>← 题库</button>'+
    '<span class="qcode">'+esc(q.code)+'</span>'+
    '<h2>'+esc(q.name)+'</h2>'+
    '<span class="badge">'+q.minutes+' min</span><span class="badge pri">'+q.max+' 分</span>'+
    '<span class="sp" style="flex:1"></span>'+
    '<div class="timer" id="trTimer">'+fmtSecs(q.minutes*60)+'</div>'+
    '<button class="btn" id="trStart">开始计时</button>'+
    '<button class="btn sm" id="trReset">清零</button>'+
  '</div>';

  h += '<div class="tr-layout"><div>';

  // 试题单
  h += '<div class="card"><div class="card-h">试题单（原文）<span class="sp"></span><span class="badge">'+esc(q.modName)+'</span></div><div class="card-b">';
  h += '<details class="fold"><summary>1. 场地设备要求</summary><div class="fb">'+esc(q.site)+'</div></details>';
  h += '<details class="fold" open><summary>2. 工作任务（含子任务）</summary><div class="fb">'+hlTask(q.task)+'</div></details>';
  if(q.skills) h += '<details class="fold" open><summary>3. 技能要求</summary><div class="fb">'+esc(q.skills)+'</div></details>';
  if(q.quality) h += '<details class="fold"><summary>4. 质量指标</summary><div class="fb">'+esc(q.quality)+'</div></details>';
  h += '</div></div>';

  // 评分表
  h += '<div class="card"><div class="card-h">评分表（考评员原表 · 逐项自评）<span class="sp"></span><span class="meta">合计 '+q.max+' 分 / '+q.rubric.length+' 项</span></div><div class="card-b">';
  h += '<div id="rbList">';
  q.rubric.forEach(function(row){
    var v = rub[row.no] || 0;
    h += '<div class="rbrow" data-no="'+row.no+'"><div class="rbno">M'+row.no+'</div>'+
      '<div class="d">'+esc(row.desc)+'</div>'+
      '<input type="number" class="rbscore" data-no="'+row.no+'" min="0" max="'+row.score+'" value="'+v+'">'+
      '</div>';
  });
  h += '</div>';
  h += '<div class="scorebar"><span class="meta">自评合计</span><span class="big" id="rbSum">0</span><span class="of">/ '+q.max+' 分</span><span class="sp"></span><span class="badge" id="rbPct">0%</span><button class="btn ok sm" id="rbFill">全部打满</button><button class="btn sm" id="rbClear">全部清 0</button></div>';
  h += '</div></div>';
  h += '</div>';

  // 右侧
  h += '<div class="tr-right">';

  // 交付物
  h += '<div class="card"><div class="card-h">这道题要交什么（自动从题面提取）</div><div class="card-b">';
  if(deliv.files.length || deliv.shots.length){
    h += '<div class="row wrap" style="gap:6px;margin-bottom:8px">';
    deliv.files.forEach(function(f){ h += '<span class="badge pri">'+esc(f)+'</span>'; });
    deliv.shots.forEach(function(f){ h += '<span class="badge warn">截图 '+esc(f)+'</span>'; });
    h += '</div>';
  }
  h += '<div class="hint">'+'<span>①</span><div>全部产物存进桌面新建的文件夹，命名 <b>准考证号 + 身份证号后六位</b>；截图用 <b>JPG</b>，命名<b>严格按题号</b>。</div></div>';
  h += '</div></div>';

  // 子任务
  if(q.subs && q.subs.length){
    h += '<div class="card"><div class="card-h">子任务清单（勾选完成）<span class="sp"></span><span class="meta" id="subN">0 / '+q.subs.length+'</span></div><div class="card-b" id="subList">';
    q.subs.forEach(function(s){
      h += '<div class="subrow '+(subs[s.no]?'done':'')+'" data-sub="'+s.no+'"><div class="bx">'+(subs[s.no]?'✓':'')+'</div><div>('+s.no+') '+esc(s.text)+'</div></div>';
    });
    h += '</div></div>';
  }

  // 拿分要点
  h += '<div class="card"><div class="card-h">拿分要点（'+esc(mod.name)+' 类通用）</div><div class="card-b"><ul style="margin:0;padding-left:18px;font-size:12.6px;line-height:1.8;color:var(--tx2)">';
  mod.tips.forEach(function(t){ h += '<li>'+esc(t)+'</li>'; });
  h += '</ul></div></div>';

  // 模板
  h += '<div class="card"><div class="card-h">参考代码模板</div><div class="card-b"><pre class="tmpl" id="tplBox">'+esc(mod.tpl)+'</pre>'+
    '<div class="row" style="margin-top:8px"><button class="btn sm" id="tplCopy">复制模板</button><span class="meta">按题面字段名替换即可</span></div></div></div>';

  // 笔记
  h += '<div class="card"><div class="card-h">我的笔记 / 踩坑<span class="sp"></span><span class="meta" id="noteState"></span></div><div class="card-b">'+
    '<textarea class="note" id="trNote" placeholder="记下这道题的关键函数、报错、自己踩的坑…（自动保存）">'+esc(note)+'</textarea></div></div>';

  // 提交
  h += '<div class="card"><div class="card-b"><div class="row"><button class="btn pri" id="trSubmit" style="flex:1">提交本次训练</button><button class="btn" id="trBackBank">回题库</button></div>'+
    '<div class="meta" style="margin-top:8px">提交会记录得分、用时与勾选进度，历史最佳会保留。</div></div></div>';

  h += '</div></div>';
  $('#trainHost').innerHTML = h;

  // 计时恢复
  if(r.last && r.last.secs){ TR.left = q.minutes*60 - r.last.secs; if(TR.left<0) TR.left=0; }
  else TR.left = q.minutes*60;
  TR.code = q.code; TR.running = false; TR.started = false;
  updTimer();
  bindTrain();
}

function updTimer(){
  var el = $('#trTimer'); if(!el) return;
  var q = itemOf(TR.code);
  el.textContent = fmtSecs(TR.left);
  var total = q.minutes*60;
  el.className = 'timer' + (TR.left<=0 ? ' bad' : (TR.left < total*0.25 ? ' warn' : ''));
}

function startTimer(){
  var q = itemOf(TR.code);
  if(TR.timer) return;
  TR.running = true; TR.started = true;
  $('#trStart').textContent = '暂停';
  TR.timer = setInterval(function(){
    TR.left -= 1; updTimer();
    if(TR.left<=0){ clearInterval(TR.timer); TR.timer=null; TR.running=false; $('#trStart').textContent='已超时'; toast('时间到 —— 考场里这时候就该收尾了'); }
  }, 1000);
}
function stopTimer(){
  if(TR.timer){ clearInterval(TR.timer); TR.timer=null; }
  TR.running = false;
  var b = $('#trStart'); if(b) b.textContent = TR.started ? '继续计时' : '开始计时';
}

function readRub(){
  var o = {};
  $$('#rbList .rbscore').forEach(function(inp){
    var v = Math.max(0, Math.min(parseInt(inp.max,10)||0, parseInt(inp.value,10)||0));
    o[inp.dataset.no] = v;
  });
  return o;
}
function updSum(){
  var q = itemOf(TR.code), o = readRub(), s = 0;
  for(var k in o) s += o[k];
  var el = $('#rbSum'); if(!el) return;
  el.textContent = s;
  var p = pct(s, q.max);
  $('#rbPct').textContent = p + '%';
  $('#rbPct').className = 'badge ' + (p>=80?'ok':p>=60?'':'bad');
  $$('#rbList .rbrow').forEach(function(row){
    var inp = $('.rbscore', row);
    row.classList.toggle('full', parseInt(inp.value,10) === parseInt(inp.max,10));
  });
}

function bindTrain(){
  var q = itemOf(TR.code);
  var back = function(){ stopTimer(); setView('bank'); };
  var bb = $('[data-back]'); if(bb) bb.onclick = back;
  var b2 = $('#trBackBank'); if(b2) b2.onclick = back;

  $('#trStart').onclick = function(){
    if(TR.running){ stopTimer(); }
    else { startTimer(); }
  };
  $('#trReset').onclick = function(){
    stopTimer(); TR.left = q.minutes*60; TR.started=false; updTimer();
    var b=$('#trStart'); if(b) b.textContent='开始计时';
  };

  $$('#rbList .rbscore').forEach(function(inp){
    inp.addEventListener('input', function(){
      var mx = parseInt(inp.max,10)||0;
      var v = parseInt(inp.value,10)||0;
      if(v>mx){ inp.value = mx; }
      if(v<0){ inp.value = 0; }
      updSum();
    });
  });
  $('#rbFill').onclick = function(){ $$('#rbList .rbscore').forEach(function(i){ i.value = i.max; }); updSum(); };
  $('#rbClear').onclick = function(){ $$('#rbList .rbscore').forEach(function(i){ i.value = 0; }); updSum(); };

  var sl = $('#subList');
  if(sl) sl.addEventListener('click', function(e){
    var row = e.target.closest('.subrow'); if(!row) return;
    row.classList.toggle('done');
    var bx = $('.bx', row); bx.textContent = row.classList.contains('done') ? '✓' : '';
    var n = $$('#subList .subrow.done').length;
    var sn = $('#subN'); if(sn) sn.textContent = n + ' / ' + q.subs.length;
  });

  var cp = $('#tplCopy');
  if(cp) cp.onclick = function(){
    var t = $('#tplBox').textContent;
    if(navigator.clipboard) navigator.clipboard.writeText(t).then(function(){ toast('模板已复制'); }, function(){ toast('复制失败，手动选中'); });
    else toast('当前环境不支持自动复制');
  };

  var nt = $('#trNote'), ns = $('#noteState');
  var t0 = 0;
  if(nt) nt.addEventListener('input', function(){
    ns.textContent = '输入中…';
    clearTimeout(t0);
    t0 = setTimeout(function(){
      var r = rec(q.code) || {count:0};
      r.note = nt.value; r.at = Date.now();
      S.logs[q.code] = r; save(); ns.textContent = '已保存 '+fmtDate(Date.now()).slice(11);
    }, 500);
  });

  $('#trSubmit').onclick = function(){
    var rub = readRub(), sum = 0;
    for(var k in rub) sum += rub[k];
    var subs = {};
    $$('#subList .subrow').forEach(function(row){ if(row.classList.contains('done')) subs[row.dataset.sub]=1; });
    var secs = q.minutes*60 - TR.left;
    var old = rec(q.code) || {count:0, best:0};
    var p = pct(sum, q.max);
    var nr = {
      count: (old.count||0)+1,
      best: Math.max(old.best||0, sum),
      at: Date.now(),
      last: {score:sum, max:q.max, secs:Math.max(0,secs), pct:p},
      subs: subs, rub: rub,
      note: (rec(q.code)&&rec(q.code).note) || ''
    };
    S.logs[q.code] = nr; save(); stopTimer();
    toast('已记录：'+sum+'/'+q.max+' 分（'+p+'%）');
    if(p>=80) setTimeout(function(){ toast('这一题可以过了，换一道同类题巩固'); }, 1200);
  };
}
/* ==================== 模考 ==================== */
var MK = { timer:null, left:0 };

function mockTotalMax(){ return MOCK.items.reduce(function(a,b){ return a+b.max; },0); }
function mockMinutes(){ return MOCK.items.reduce(function(a,b){ return a+b.minutes; },0); }

function renderMock(){
  var m = S.mock;
  var h = '';
  var running = !!(m && m.startedAt && !m.submitted);
  var totalMin = mockMinutes(), totalMax = mockTotalMax();

  h += '<div class="card"><div class="card-h">官方模拟试卷（第 6 部分）+ 实战计时<span class="sp"></span>'+
    (running ? '<span class="badge warn">进行中</span>' : (m&&m.submitted?'<span class="badge ok">已交卷</span>':''))+'</div><div class="card-b">';
  h += '<div class="row wrap" style="gap:10px;margin-bottom:10px">'+
    '<span class="badge">'+MOCK.items.length+' 题</span><span class="badge">'+totalMax+' 分</span>'+
    '<span class="badge">官方标注合计 '+totalMin+' min</span>'+
    (m&&m.submitted?'<span class="badge ok">上次得分 '+m.score+' / '+totalMax+'</span>':'')+
    '<span class="sp" style="flex:1"></span>';
  if(!running) h += '<button class="btn pri" id="mkStart">'+(m&&m.submitted?'重新开考':'开始模拟考（120 分钟）')+'</button>';
  else h += '<div class="timer" id="mkTimer">--:--</div><button class="btn dgr" id="mkSubmit">交卷</button>';
  h += '</div>';
  h += '<div class="hint"><span>!</span><div>模拟考只是把你的<b>自评</b>累加成整卷分，不判题。真实考场 120 分钟 6 题，顺序通常按题号；建议按 <b>25 分 → 20 分 → 15 分 → 5 分</b> 的性价比排。</div></div>';
  h += '</div></div>';

  h += '<div class="card"><div class="card-h">试卷题单</div><div class="card-b"><div class="mock-grid">';
  MOCK.items.forEach(function(q, i){
    var done = m && m.done && m.done[q.code];
    h += '<div class="mock-item">'+
      '<div class="t"><span class="qcode">'+esc(q.code)+'</span><span class="badge">'+q.minutes+' min</span><span class="badge pri">'+q.max+'</span>'+
      (done?'<span class="badge ok">已评 '+done.score+'</span>':'')+'</div>'+
      '<div class="nm">'+esc(q.name)+'</div>'+
      '<div class="ft"><span>'+esc(q.modName||'')+'</span><span class="sp" style="flex:1"></span><button class="btn sm" data-mkopen="'+q.code+'">自评</button></div>'+
      '<details class="fold" style="margin:8px 0 0"><summary>评分表（'+q.rubric.length+' 项）</summary><div class="fb" id="mkrb-'+q.code+'"></div></details>'+
    '</div>';
  });
  h += '</div></div></div>';

  if(m && m.submitted){
    h += '<div class="card"><div class="card-h">上次成绩</div><div class="card-b">';
    h += '<div class="stat-grid" style="margin:0 0 10px">'+
      '<div class="stat"><div class="l">整卷得分</div><div class="v">'+m.score+'<span class="u">/ '+totalMax+'</span></div></div>'+
      '<div class="stat"><div class="l">得分率</div><div class="v">'+pct(m.score,totalMax)+'<span class="u">%</span></div></div>'+
      '<div class="stat"><div class="l">用时</div><div class="v">'+fmtSecs(m.usedSec||0)+'</div></div>'+
      '<div class="stat"><div class="l">交卷时间</div><div class="v" style="font-size:14px">'+fmtDate(m.at)+'</div></div>'+
    '</div>';
    h += '<div class="meta">分项：'+MOCK.items.map(function(q){ var d=m.done&&m.done[q.code]; return esc(q.code)+' '+(d?d.score:0)+'/'+q.max; }).join('　')+'</div>';
    h += '</div></div>';
  }
  $('#mockHost').innerHTML = h;

  if(running){
    var left = m.left || 0;
    MK.left = left;
    var tick = function(){
      MK.left -= 1;
      if(MK.left < 0) MK.left = 0;
      S.mock.left = MK.left;
      var el = $('#mkTimer');
      if(el){ el.textContent = fmtSecs(MK.left); el.className = 'timer' + (MK.left<=0?' bad':(MK.left<600?' warn':'')); }
      if(MK.left<=0){ clearInterval(MK.timer); MK.timer=null; toast('时间到，请交卷'); }
    };
    var el0 = $('#mkTimer'); if(el0) el0.textContent = fmtSecs(MK.left);
    if(MK.timer) clearInterval(MK.timer);
    MK.timer = setInterval(tick, 1000);
  } else if(MK.timer){ clearInterval(MK.timer); MK.timer=null; }

  var bs = $('#mkStart');
  if(bs) bs.onclick = function(){
    S.mock = { startedAt: Date.now(), left: 120*60, done:{}, submitted:false };
    save(); renderMock(); toast('开考：120 分钟，6 题 100 分');
  };
  var bsub = $('#mkSubmit');
  if(bsub) bsub.onclick = function(){
    var m2 = S.mock; if(!m2) return;
    var score = 0;
    MOCK.items.forEach(function(q){ var d=m2.done&&m2.done[q.code]; score += d? d.score : 0; });
    confirmBox('确认交卷', '当前自评合计 <b>'+score+' / '+totalMaxMax()+'</b> 分。交卷后本次成绩会写进记录。', '交卷', function(){
      var used = Math.max(0, 120*60 - (m2.left||0));
      m2.submitted = true; m2.score = score; m2.at = Date.now(); m2.usedSec = used;
      S.mock = m2; save(); if(MK.timer){ clearInterval(MK.timer); MK.timer=null; }
      renderMock(); toast('交卷完成：'+score+' 分');
    }, false);
  };
  function totalMaxMax(){ return mockTotalMax(); }

  $$('[data-mkopen]').forEach(function(b){
    b.onclick = function(){
      var code = b.dataset.mkopen, q = itemOf(code);
      var box = $('#mkrb-'+code);
      if(!box) return;
      if(box.dataset.built) return;
      var hh = '';
      q.rubric.forEach(function(row){
        var cur = (S.mock && S.mock.done && S.mock.done[code] && S.mock.done[code].rub && S.mock.done[code].rub[row.no]) || 0;
        hh += '<div class="rbrow"><div class="rbno">M'+row.no+'</div><div class="d">'+esc(row.desc)+'</div>'+
          '<input type="number" class="rbscore mkin" data-code="'+code+'" data-no="'+row.no+'" max="'+row.score+'" min="0" value="'+cur+'" style="width:58px"></div>';
      });
      hh += '<div class="scorebar" style="margin-top:6px"><span class="meta">本题自评</span><span class="big" id="mksum-'+code+'">0</span><span class="of">/ '+q.max+'</span><span class="sp"></span><button class="btn sm" data-mksave="'+code+'">保存本题</button></div>';
      box.innerHTML = hh;
      box.dataset.built = '1';
      var upd = function(){
        var s=0; $$('.mkin[data-code="'+code+'"]', box).forEach(function(i){ s += parseInt(i.value,10)||0; });
        var el = $('#mksum-'+code); if(el) el.textContent = s;
      };
      $$('.mkin', box).forEach(function(i){ i.oninput = function(){ if(parseInt(i.value,10)>parseInt(i.max,10)) i.value=i.max; if(i.value<0) i.value=0; upd(); }; });
      upd();
      $('[data-mksave="'+code+'"]', box).onclick = function(){
        if(!S.mock || S.mock.submitted){ toast('没在考试中，或已交卷'); return; }
        var rub = {}; s = 0;
        $$('.mkin[data-code="'+code+'"]', box).forEach(function(i){ var v=parseInt(i.value,10)||0; rub[i.dataset.no]=v; s+=v; });
        S.mock.done[code] = { score:s, rub:rub };
        save(); toast(code+' 已记 '+s+'/'+q.max);
        renderMock();
      };
    };
  });
}

/* ==================== 记录 ==================== */
function renderLog(){
  var n = 0, sumP = 0, secs = 0, weak = 0;
  BANK.forEach(function(q){
    var r = rec(q.code); if(r && r.last){ n++; sumP += pct(r.last.score, r.last.max); secs += r.last.secs||0; }
    if(isWeak(q.code)) weak++;
  });
  var avg = n ? Math.round(sumP/n*10)/10 : 0;

  var h = '';
  h += '<div class="stat-grid">'+
    '<div class="stat"><div class="l">已练题数</div><div class="v">'+n+'<span class="u">/ '+BANK.length+'</span></div></div>'+
    '<div class="stat"><div class="l">平均得分率</div><div class="v">'+(n?avg:'—')+'<span class="u">%</span></div></div>'+
    '<div class="stat"><div class="l">累计训练时长</div><div class="v">'+Math.round(secs/60)+'<span class="u">分钟</span></div></div>'+
    '<div class="stat"><div class="l">薄弱题</div><div class="v">'+weak+'<span class="u">道</span></div></div>'+
  '</div>';

  // 模块掌握度
  h += '<div class="card"><div class="card-h">模块掌握度<span class="sp"></span><span class="meta">按最近一次自评得分率</span></div><div class="card-b" style="padding:0">';
  h += '<table class="tb"><thead><tr><th>模块</th><th>题数</th><th>已练</th><th>平均</th><th style="width:34%">掌握度</th><th>薄弱</th></tr></thead><tbody>';
  MODS.forEach(function(m){
    var items = BANK.filter(function(q){ return q.mod===m.code; });
    var dn = 0, sp = 0, wk = 0;
    items.forEach(function(q){ var r=rec(q.code); if(r&&r.last){ dn++; sp+=pct(r.last.score,r.last.max); } if(isWeak(q.code)) wk++; });
    var a = dn? Math.round(sp/dn*10)/10 : 0;
    var cls = !dn ? 'dim' : (a>=80?'ok':a>=60?'warn':'bad');
    h += '<tr><td><b>'+esc(m.name)+'</b> <span class="meta">'+m.code+'</span></td><td>'+items.length+'</td><td>'+dn+'</td>'+
      '<td><span class="pill '+cls+'">'+(dn? a+'%':'—')+'</span></td>'+
      '<td><div class="sbar" style="margin:0"><i class="'+(cls==='dim'?'':cls)+'" style="width:'+a+'%"></i></div></td>'+
      '<td>'+(wk? '<span class="pill bad">'+wk+'</span>' : '<span class="meta">0</span>')+'</td></tr>';
  });
  h += '</tbody></table></div></div>';

  // 明细
  var rows = BANK.map(function(q){ return {q:q, r:rec(q.code)}; }).filter(function(x){ return x.r && x.r.last; });
  rows.sort(function(a,b){ return (b.r.at||0)-(a.r.at||0); });
  h += '<div class="card"><div class="card-h">训练明细<span class="sp"></span>'+
    '<button class="btn sm" id="logExport">导出</button><button class="btn sm" id="logImport">导入</button><button class="btn sm dgr" id="logClear">清空</button>'+
    '<input type="file" id="logFile" accept=".json" style="display:none"></div><div class="card-b" style="padding:0">';
  if(!rows.length){
    h += '<div class="empty"><b>还没有训练记录</b>去题库挑一道题，做完自评提交就会出现在这里</div>';
  } else {
    h += '<table class="tb"><thead><tr><th>题号</th><th>名称</th><th>次数</th><th>最佳</th><th>最近</th><th>用时</th><th>时间</th><th></th></tr></thead><tbody>';
    rows.forEach(function(x){
      var q = x.q, r = x.r, p = pct(r.last.score, r.last.max);
      var cls = p>=80?'ok':p>=60?'warn':'bad';
      h += '<tr><td><span class="qcode">'+esc(q.code)+'</span></td><td>'+esc(q.name.slice(0,26))+'</td>'+
        '<td>'+r.count+'</td><td>'+r.best+'/'+q.max+'</td>'+
        '<td><span class="pill '+cls+'">'+r.last.score+' · '+p+'%</span></td>'+
        '<td>'+fmtSecs(r.last.secs||0)+'</td><td class="meta">'+fmtDate(r.at)+'</td>'+
        '<td><button class="btn sm" data-go="'+q.code+'">再练</button></td></tr>';
    });
    h += '</tbody></table>';
  }
  h += '</div></div>';

  // 模考历史
  if(S.mock && S.mock.submitted){
    h += '<div class="card"><div class="card-h">模拟考记录</div><div class="card-b"><div class="kv">'+
      '<div class="k">得分</div><div>'+S.mock.score+' / '+mockTotalMax()+'（'+pct(S.mock.score,mockTotalMax())+'%）</div>'+
      '<div class="k">用时</div><div>'+fmtSecs(S.mock.usedSec||0)+'</div>'+
      '<div class="k">时间</div><div>'+fmtDate(S.mock.at)+'</div></div></div></div>';
  }
  $('#logHost').innerHTML = h;

  $$('#logHost [data-go]').forEach(function(b){ b.onclick = function(){ openTrain(b.dataset.go); }; });
  var ex = $('#logExport'); if(ex) ex.onclick = exportAll;
  var im = $('#logImport'); if(im) im.onclick = function(){ $('#logFile').click(); };
  var fl = $('#logFile'); if(fl) fl.onchange = function(){ importAll(this.files[0]); };
  var cl = $('#logClear'); if(cl) cl.onclick = function(){
    confirmBox('清空训练记录','将删除全部 40 题的得分、勾选、笔记与计时，以及模考记录，<b>不可恢复</b>。','确认清空',function(){
      S.logs = {}; S.mock = null; save(); renderLog(); toast('已清空');
    }, true);
  };
}

function exportAll(){
  var data = { app:'ai3ops', v:1, at:Date.now(), logs:S.logs, mock:S.mock };
  var blob = new Blob(['\ufeff'+JSON.stringify(data,null,1)], {type:'application/json'});
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '实操训练记录-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
  toast('已导出');
}
function importAll(file){
  if(!file) return;
  var fr = new FileReader();
  fr.onload = function(){
    try{
      var o = JSON.parse(String(fr.result).replace(/^\ufeff/,''));
      if(!o || o.app!=='ai3ops'){ toast('不是本系统的记录文件'); return; }
      var n = 0;
      if(o.logs && typeof o.logs==='object'){
        for(var k in o.logs){ var src=o.logs[k], dst=S.logs[k]||{count:0,best:0};
          dst.count = Math.max(dst.count||0, src.count||0);
          dst.best = Math.max(dst.best||0, src.best||0);
          if(!dst.at || (src.at||0) > (dst.at||0)){ dst.at=src.at; dst.last=src.last; dst.subs=src.subs; dst.rub=src.rub; }
          if(src.note && !dst.note) dst.note = src.note;
          S.logs[k]=dst; n++;
        }
      }
      if(o.mock && (!S.mock || (o.mock.submitted && !S.mock.submitted))) S.mock = o.mock;
      save(); renderLog(); renderBank(); toast('已合并 '+n+' 条记录');
    }catch(e){ toast('文件解析失败'); }
  };
  fr.readAsText(file);
}

function openTrain(code){
  stopTimer();
  S.cur = code; save();
  setView('train'); renderTrain();
}

/* ==================== 键盘 ==================== */
document.addEventListener('keydown', function(e){
  if(e.key==='Escape'){
    if($('#modalBg').classList.contains('on')){ $('#modalBg').classList.remove('on'); modalCb=null; return; }
    if(S.view==='train' && !$('#trNote') || (S.view==='train' && document.activeElement!==$('#trNote'))){
      if(S.view==='train'){ stopTimer(); setView('bank'); }
    }
  }
});

/* ==================== 启动 ==================== */
load();
applyTheme();
renderBank();
renderMock();
renderLog();
setView('bank');
save();

window.__opsApi = {
  state:function(){ return S; },
  bank:function(){ return BANK; },
  mods:function(){ return MODS; },
  rec:rec, open:openTrain, view:setView, render:function(){ renderBank(); renderMock(); renderLog(); },
  submit:function(code, rub){
    stopTimer();
    var q = itemOf(code); S.cur = code; renderTrain();
    if(rub){ $$('#rbList .rbscore').forEach(function(i){ if(rub[i.dataset.no]!==undefined) i.value=rub[i.dataset.no]; }); updSum(); }
    $('#trSubmit').click();
    return rec(code);
  },
  reset:function(){ S.logs={}; S.mock=null; save(); renderBank(); renderLog(); },
  deliv:extractDeliv, item:itemOf
};
})();