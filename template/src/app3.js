
/* ---------- exam ---------- */
var PRESETS=[
  {id:'gd', name:'广东省题库样卷', desc:'单选 100 + 多选 40 + 判断 60，每题 0.5 分，120 分钟。广东省题库公开样题的结构。', time:120, cfg:{'单选题':100,'多选题':40,'判断题':60}},
  {id:'org', name:'机构机考卷', desc:'单选 80 + 多选 10 + 判断 10，每题 1 分，90 分钟。广东多数培训机构执行的配比。', time:90, cfg:{'单选题':80,'多选题':10,'判断题':10}},
  {id:'nat', name:'国标模拟卷', desc:'判断 40 + 单选 140 + 多选 10，90 分钟。国家认定资料包自带模拟卷的结构。', time:90, cfg:{'判断题':40,'单选题':140,'多选题':10}},
  {id:'quick', name:'快速自测', desc:'判断 10 + 单选 15 + 多选 5，20 分钟。碎片时间用。', time:20, cfg:{'判断题':10,'单选题':15,'多选题':5}}
];
if(CFG.papers && CFG.papers.length){ PRESETS = CFG.papers; }
var examPreset=PRESETS[0].id, examUsePool=false, examShuffle=true;

function shuffleArr(a){
  for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; }
  return a;
}
function renderExamSetup(){
  var h='';
  PRESETS.forEach(function(p){
    var total=0; for(var k in p.cfg) total+=p.cfg[k];
    h+='<button class="setup-card'+(examPreset===p.id?' on':'')+'" data-preset="'+p.id+'" style="'+(examPreset===p.id?'border-color:var(--pri);background:var(--pri-soft)':'')+'">';
    h+='<h4>'+p.name+'</h4>';
    h+='<p>'+p.desc+'</p>';
    h+='<div class="cfg">'+total+' 题 · '+p.time+' 分钟</div>';
    h+='</button>';
  });
  $('#setupGrid').innerHTML=h;
  $$('#setupGrid .setup-card').forEach(function(b){
    b.onclick=function(){ examPreset=b.dataset.preset; renderExamSetup(); };
  });
}

function buildPaper(preset, source){
  var paper=[];
  Object.keys(preset.cfg).forEach(function(t){
    var want=preset.cfg[t];
    var list=source.filter(function(q){ return q.t===t; });
    shuffleArr(list);
    paper=paper.concat(list.slice(0, Math.min(want, list.length)));
  });
  if(examShuffle) shuffleArr(paper);
  return paper;
}

function startExam(){
  var p=null;
  for(var i=0;i<PRESETS.length;i++){ if(PRESETS[i].id===examPreset) p=PRESETS[i]; }
  if(!p) return;
  var src=examUsePool? POOL.slice() : BANK.slice();
  if(!src.length){ toast('当前筛选池为空'); return; }
  var paper=buildPaper(p, src);
  if(!paper.length){ toast('题源不足'); return; }
  S.exam={ preset:p, paper:paper, ans:{}, idx:0, left:p.time*60, usePool:examUsePool };
  $('#examSetup').classList.add('hidden');
  $('#examResult').classList.add('hidden');
  $('#examRun').classList.remove('hidden');
  $('#examMeta').innerHTML='<b>'+p.name+'</b> · '+paper.length+' 题 · 满分 100 分';
  renderExamQ(); renderExamGrid();
  clearInterval(S.exam.timer);
  S.exam.timer=setInterval(tickExam, 1000);
  updateExamTimer();
  scrollTop();
}
function tickExam(){
  if(!S.exam) return;
  S.exam.left--;
  updateExamTimer();
  if(S.exam.left<=0){ toast('时间到，自动交卷'); submitExam(true); }
}
function updateExamTimer(){
  var t=$('#examTimer'); if(!t||!S.exam) return;
  t.textContent=fmtTime(S.exam.left);
  t.classList.toggle('warn', S.exam.left<=300);
}
function renderExamQ(){
  var ex=S.exam; if(!ex) return;
  var q=ex.paper[ex.idx];
  var card=$('#examCard');
  var u=ex.ans[q.id]||'';
  var h='<div class="q-meta">';
  h+='<span class="badge '+TYPE_CLS[q.t]+'">'+q.t+'</span>';
  h+='<span class="b-no">第 '+(ex.idx+1)+' / '+ex.paper.length+' 题</span>';
  h+='</div>';
  h+='<div class="q-stem">'+fmtStem(q.q)+'</div>';
  if(q.t==='判断题'){
    h+='<div class="judge-row">';
    h+='<button class="jbtn'+(u==='√'?' sel':'')+'" data-act="j" data-k="√" style="'+(u==='√'?'border-color:var(--pri);background:var(--pri-soft);color:var(--pri)':'')+'">'+SVG_OK+'<span>正确</span></button>';
    h+='<button class="jbtn'+(u==='×'?' sel':'')+'" data-act="j" data-k="×" style="'+(u==='×'?'border-color:var(--pri);background:var(--pri-soft);color:var(--pri)':'')+'">'+SVG_NO+'<span>错误</span></button>';
    h+='</div>';
  } else {
    h+='<div class="opts">';
    Object.keys(q.o).forEach(function(k){
      var sel=u.indexOf(k)>=0;
      h+='<button class="opt'+(sel?' sel':'')+'" data-act="o" data-k="'+k+'"><span class="k">'+k+'</span><span class="t">'+esc(q.o[k])+'</span></button>';
    });
    h+='</div>';
    if(q.t==='多选题'){ h+='<div style="margin-top:11px;font-size:12.5px;color:var(--tx3)">多选题：可多选，交卷后统一判分</div>'; }
  }
  h+='<div class="nav-row">';
  h+='<button class="btn btn-gh" data-act="p">'+SVG_LEFT+'上一题</button>';
  h+='<button class="btn btn-gh" data-act="n">下一题'+SVG_RIGHT+'</button>';
  h+='</div>';
  card.innerHTML=h;
  var a=Object.keys(ex.ans).length;
  $('#examAnswered').textContent='已答 '+a+' / '+ex.paper.length;
}
function renderExamGrid(){
  var ex=S.exam; if(!ex) return;
  var h='';
  for(var i=0;i<ex.paper.length;i++){
    var q=ex.paper[i], cls='gn';
    if(i===ex.idx) cls+=' cur';
    if(ex.ans[q.id]) cls+=' ok';
    h+='<button class="'+cls+'" data-i="'+i+'">'+(i+1)+'</button>';
  }
  $('#examGrid').innerHTML=h;
}
function bindExam(){
  $('#examCard').addEventListener('click', function(e){
    var b=e.target.closest('[data-act]'); if(!b||!S.exam) return;
    var act=b.dataset.act, ex=S.exam, q=ex.paper[ex.idx];
    if(act==='o'){
      var u=ex.ans[q.id]||'';
      var k=b.dataset.k;
      if(q.t==='多选题'){
        if(u.indexOf(k)>=0){ u=u.replace(k,''); } else { u+=k; }
        u=u.split('').sort().join('');
        if(u) ex.ans[q.id]=u; else delete ex.ans[q.id];
      } else {
        ex.ans[q.id]=k;
      }
      renderExamQ(); renderExamGrid();
      if(q.t!=='多选题' && ex.idx<ex.paper.length-1){ setTimeout(function(){ if(S.exam){ S.exam.idx++; renderExamQ(); renderExamGrid(); } }, 150); }
    } else if(act==='j'){
      ex.ans[q.id]=b.dataset.k;
      renderExamQ(); renderExamGrid();
      if(ex.idx<ex.paper.length-1){ setTimeout(function(){ if(S.exam){ S.exam.idx++; renderExamQ(); renderExamGrid(); } }, 150); }
    } else if(act==='n'){ if(ex.idx<ex.paper.length-1){ ex.idx++; renderExamQ(); renderExamGrid(); } }
    else if(act==='p'){ if(ex.idx>0){ ex.idx--; renderExamQ(); renderExamGrid(); } }
  });
  $('#examGrid').addEventListener('click', function(e){
    var b=e.target.closest('[data-i]'); if(!b||!S.exam) return;
    S.exam.idx=parseInt(b.dataset.i,10); renderExamQ(); renderExamGrid();
  });
  $('#startExam').onclick=startExam;
  $('#examOptShuffle').onclick=function(){ examShuffle=!examShuffle; this.textContent='题目乱序：'+(examShuffle?'开':'关'); };
  $('#examOptPool').onclick=function(){ examUsePool=!examUsePool; this.textContent='题源：'+(examUsePool?'当前筛选池':'全库'); };
  $('#examSubmit').onclick=function(){
    if(!S.exam) return;
    var a=Object.keys(S.exam.ans).length, t=S.exam.paper.length;
    if(a<t && !confirm('还有 '+(t-a)+' 题未作答，确定交卷？')) return;
    submitExam(false);
  };
  $('#examQuit').onclick=function(){
    if(!S.exam) return;
    if(!confirm('退出后本次作答不保存，确定？')) return;
    clearInterval(S.exam.timer); S.exam=null;
    $('#examRun').classList.add('hidden'); $('#examSetup').classList.remove('hidden');
  };
}
function submitExam(auto){
  var ex=S.exam; if(!ex) return;
  clearInterval(ex.timer);
  var right=0, byType={}, wrong=[];
  ex.paper.forEach(function(q){
    var u=ex.ans[q.id]||'';
    var ok=judge(q,u);
    if(ok) right++;
    var bt=byType[q.t]||(byType[q.t]={n:0,ok:0});
    bt.n++; if(ok) bt.ok++;
    if(!ok) wrong.push({q:q, u:u});
    S.answers[q.id]={u:u, ok:ok, t:Date.now()};
    logAnswer(q, ok);
  });
  save();
  var total=ex.paper.length;
  var score=Math.round(right/total*1000)/10;
  var used=ex.preset.time*60-ex.left;
  var pass=score>=60;
  var circ=2*Math.PI*56;
  var off=circ*(1-score/100);
  var h='<div class="result-hero">';
  h+='<div class="score-ring"><svg width="132" height="132">';
  h+='<circle cx="66" cy="66" r="56" fill="none" stroke="var(--line)" stroke-width="11"/>';
  h+='<circle cx="66" cy="66" r="56" fill="none" stroke="'+(pass?'var(--ok)':'var(--bad)')+'" stroke-width="11" stroke-linecap="round" stroke-dasharray="'+circ.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'"/>';
  h+='</svg><div class="val" style="color:'+(pass?'var(--ok)':'var(--bad)')+'">'+score+'</div></div>';
  h+='<h2>'+(pass?'合格':'未达合格线')+'</h2>';
  h+='<p>'+ex.preset.name+' · 用时 '+fmtTime(used)+(auto?' · 时间到自动交卷':'')+'</p>';
  h+='<div class="res-grid">';
  h+='<div class="res-item"><div class="v" style="color:var(--ok)">'+right+'</div><div class="l">答对</div></div>';
  h+='<div class="res-item"><div class="v" style="color:var(--bad)">'+(total-right)+'</div><div class="l">答错/未答</div></div>';
  h+='<div class="res-item"><div class="v">'+Math.round(right/total*100)+'%</div><div class="l">正确率</div></div>';
  h+='<div class="res-item"><div class="v">'+total+'</div><div class="l">总题数</div></div>';
  h+='</div></div>';
  h+='<div class="card"><h2>分题型</h2><div class="sub">看清楚哪一类丢分</div>';
  Object.keys(byType).forEach(function(t){
    var b=byType[t], pc=Math.round(b.ok/b.n*100);
    h+='<div class="mod-row"><div class="nm">'+t+'</div><div class="bar"><i style="width:'+pc+'%;background:'+(pc>=80?'var(--ok)':pc>=60?'var(--warn)':'var(--bad)')+'"></i></div><div class="pc">'+b.ok+'/'+b.n+'</div></div>';
  });
  h+='</div>';
  h+='<div class="card"><h2>错题回顾（'+wrong.length+'）</h2><div class="sub">交卷后这些题已进错题本</div>';
  if(!wrong.length){ h+='<div style="color:var(--tx3);font-size:13px;padding:8px 0">全对，没有错题。</div>'; }
  wrong.slice(0,60).forEach(function(w){
    var q=w.q;
    var shown=q.t==='判断题'? (q.a==='√'?'正确':'错误') : q.a;
    h+='<div style="padding:11px 0;border-bottom:1px solid var(--line)">';
    h+='<div style="font-size:13.5px;line-height:1.6;margin-bottom:5px"><span class="badge '+TYPE_CLS[q.t]+'" style="margin-right:6px">'+q.t+'</span>'+esc(q.q)+'</div>';
    h+='<div style="font-size:12.5px;color:var(--tx3)">正确答案 <b style="color:var(--ok)">'+esc(shown)+'</b>'+(w.u?'　你的答案 <b style="color:var(--bad)">'+esc(w.u)+'</b>':'　未作答')+'</div>';
    if(q.e) h+='<div style="font-size:12.5px;color:var(--tx2);margin-top:4px;line-height:1.6">'+esc(q.e)+'</div>';
    h+='</div>';
  });
  h+='</div>';
  h+='<div style="display:flex;gap:9px;flex-wrap:wrap"><button class="btn btn-pri" id="examAgain">再考一次</button><button class="btn btn-gh" id="examBack">返回选卷</button></div>';
  $('#examResult').innerHTML=h;
  $('#examResult').classList.remove('hidden');
  $('#examRun').classList.add('hidden');
  $('#examAgain').onclick=function(){ startExam(); };
  $('#examBack').onclick=function(){
    S.exam=null;
    $('#examResult').classList.add('hidden'); $('#examSetup').classList.remove('hidden');
    renderExamSetup();
  };
  S.exam=null;
  renderSideStats(); renderStats();
}

/* ---------- stats ---------- */
function renderStats(){
  var all=BANK.length, done=0, ok=0, wrong=0, fav=0;
  for(var k in S.answers){ done++; if(S.answers[k].ok) ok++; else wrong++; }
  fav=Object.keys(S.favs).length;
  var today=todayKey(), todayN=0;
  for(var k2 in S.answers){
    var d=new Date(S.answers[k2].t||0);
    if(d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())===today) todayN++;
  }
  var h='';
  h+='<div><div class="v">'+done+'<span style="font-size:13px;color:var(--tx3);font-weight:500"> / '+all+'</span></div><div class="l">已作答</div></div>';
  h+='<div><div class="v" style="color:var(--ok)">'+(done?Math.round(ok/done*100):0)+'%</div><div class="l">总正确率</div></div>';
  h+='<div><div class="v" style="color:var(--bad)">'+wrong+'</div><div class="l">错题</div></div>';
  h+='<div><div class="v" style="color:var(--warn)">'+fav+'</div><div class="l">收藏</div></div>';
  h+='<div><div class="v">'+todayN+'</div><div class="l">今日作答</div></div>';
  h+='<div><div class="v">'+Math.round(done/all*100)+'%</div><div class="l">覆盖进度</div></div>';
  $('#statsKv').innerHTML=h;

  var mh='';
  MODS.forEach(function(m){
    var n=0, o=0;
    BANK.forEach(function(q){ if(q.m===m){ var a=S.answers[q.id]; if(a){ n++; if(a.ok) o++; } } });
    var pc=n?Math.round(o/n*100):0;
    mh+='<div class="mod-row"><div class="nm">'+m+'</div><div class="bar"><i style="width:'+pc+'%;background:'+(pc>=80?'var(--ok)':pc>=60?'var(--warn)':n?'var(--bad)':'var(--line2)')+'"></i></div><div class="pc">'+(n?o+'/'+n+' · '+pc+'%':'未作答')+'</div></div>';
  });
  $('#statsMod').innerHTML=mh;

  var th='';
  [['判断题','t'],['单选题','t'],['多选题','t']].forEach(function(pair){});
  TYPES.forEach(function(t){
    var n=0,o=0;
    BANK.forEach(function(q){ if(q.t===t){ var a=S.answers[q.id]; if(a){ n++; if(a.ok) o++; } } });
    var pc=n?Math.round(o/n*100):0;
    th+='<div class="mod-row"><div class="nm">'+t+'</div><div class="bar"><i style="width:'+pc+'%;background:'+(pc>=80?'var(--ok)':pc>=60?'var(--warn)':n?'var(--bad)':'var(--line2)')+'"></i></div><div class="pc">'+(n?o+'/'+n+' · '+pc+'%':'未作答')+'</div></div>';
  });
  DIFFS.forEach(function(d){
    var n=0,o=0;
    BANK.forEach(function(q){ if(q.d===d){ var a=S.answers[q.id]; if(a){ n++; if(a.ok) o++; } } });
    var pc=n?Math.round(o/n*100):0;
    th+='<div class="mod-row"><div class="nm">'+d+'题</div><div class="bar"><i style="width:'+pc+'%;background:'+(pc>=80?'var(--ok)':pc>=60?'var(--warn)':n?'var(--bad)':'var(--line2)')+'"></i></div><div class="pc">'+(n?o+'/'+n+' · '+pc+'%':'未作答')+'</div></div>';
  });
  $('#statsType').innerHTML=th;

  var wl=[];
  for(var k3 in S.answers){ if(!S.answers[k3].ok) wl.push(k3); }
  wl.sort(function(a,b){ return (S.answers[b].t||0)-(S.answers[a].t||0); });
  var wh='';
  if(!wl.length){ wh='<div style="color:var(--tx3);font-size:13px;padding:6px 0">还没有错题。答错的题会自动进这里。</div>'; }
  wl.slice(0,40).forEach(function(id){
    var q=null; for(var i=0;i<BANK.length;i++){ if(String(BANK[i].id)===String(id)){ q=BANK[i]; break; } }
    if(!q) return;
    wh+='<div style="padding:10px 0;border-bottom:1px solid var(--line);display:flex;gap:10px;align-items:flex-start">';
    wh+='<button class="btn btn-gh btn-sm" data-jump="'+q.id+'" style="flex:none">跳转</button>';
    wh+='<div style="min-width:0"><div style="font-size:13.5px;line-height:1.6">'+esc(q.q.slice(0,90))+(q.q.length>90?'…':'')+'</div>';
    wh+='<div style="font-size:12px;color:var(--tx3);margin-top:3px">'+q.t+' · '+q.m+' · '+q.d+'　正确答案 <b style="color:var(--ok)">'+esc(q.a)+'</b></div></div>';
    wh+='</div>';
  });
  $('#statsWrong').innerHTML=wh;
  renderHeat(); renderAnchorStats(); renderLog();
  $$('#statsWrong [data-jump]').forEach(function(b){
    b.onclick=function(){
      var id=parseInt(b.dataset.jump,10);
      S.view='practice'; setView('practice');
      S.ver='all'; S.scope='all'; S.query='';
      TYPES.forEach(function(t){ S.types[t]=1; });
      DIFFS.forEach(function(d){ S.diffs[d]=1; });
      MODS.forEach(function(m){ S.mods[m]=1; });
      $('#searchInput').value='';
      renderChips(); refreshPool();
      for(var i=0;i<POOL.length;i++){ if(POOL[i].id===id){ S.idx=i; break; } }
      renderQ(); scrollTop();
    };
  });
}

/* ---------- settings ---------- */
function openSettings(){
  var h='<h3>设置</h3><p>所有数据只存在本机浏览器，不上传任何服务器。</p>';
  h+='<div class="set-item"><span>显示解析</span><div class="switch'+(S.settings.showExp?' on':'')+'" data-set="showExp"></div></div>';
  h+='<div class="set-item"><span>答对后自动跳下一题</span><div class="switch'+(S.settings.autoNext?' on':'')+'" data-set="autoNext"></div></div>';
  h+='<div class="set-item"><span>题目乱序</span><div class="switch'+(S.shuffle?' on':'')+'" data-set="shuffle"></div></div>';
  h+='<div style="display:flex;gap:9px;margin-top:18px;flex-wrap:wrap">';
  h+='<button class="btn btn-gh btn-sm" id="expBtn">导出进度</button>';
  h+='<button class="btn btn-gh btn-sm" id="impBtn">导入进度</button>';
  h+='<button class="btn btn-gh btn-sm" id="clrBtn" style="color:var(--bad)">清空进度</button>';
  h+='</div>';
  h+='<div class="row" style="margin-top:18px"><button class="btn btn-pri" id="modalClose">完成</button></div>';
  h+='<input type="file" id="impFile" accept=".json" style="display:none">';
  modal(h);
  $$('#modalBox .switch').forEach(function(sw){
    sw.onclick=function(){
      var k=sw.dataset.set;
      if(k==='shuffle'){ S.shuffle=!S.shuffle; sw.classList.toggle('on',S.shuffle); refreshPool(true); renderQ(); }
      else { S.settings[k]=!S.settings[k]; sw.classList.toggle('on',!!S.settings[k]); renderQ(); }
      save();
    };
  });
  $('#modalClose').onclick=closeModal;
  $('#expBtn').onclick=function(){
    var data={v:2, exportAt:new Date().toISOString(), answers:S.answers, marks:S.marks, favs:S.favs, settings:S.settings, log:S.log, srs:S.srs};
    var blob=new Blob([JSON.stringify(data)], {type:'application/json'});
    var a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='刷题进度-'+todayKey()+'.json';
    a.click();
    toast('已导出');
  };
  $('#impBtn').onclick=function(){ $('#impFile').click(); };
  $('#impFile').onchange=function(e){
    var f=e.target.files[0]; if(!f) return;
    var r=new FileReader();
    r.onload=function(){
      try{
        var o=JSON.parse(r.result);
        if(o.answers) S.answers=o.answers;
        if(o.marks) S.marks=o.marks;
        if(o.favs) S.favs=o.favs;
        if(o.settings) for(var k in o.settings) S.settings[k]=o.settings[k];
        if(o.log && o.log.length) S.log=o.log;
        if(o.srs) S.srs=o.srs;
        save(); renderChips(); refreshPool(); renderQ(); renderStats(); closeModal(); toast('导入成功');
      }catch(err){ toast('文件格式不对'); }
    };
    r.readAsText(f);
  };
  $('#clrBtn').onclick=function(){
    if(!confirm('清空全部作答记录、错题和收藏？不可恢复。')) return;
    S.answers={}; S.marks={}; S.favs={}; save();
    renderChips(); refreshPool(); renderQ(); renderStats(); closeModal(); toast('已清空');
  };
}

/* ---------- theme / view ---------- */
function applyTheme(){
  document.documentElement.setAttribute('data-theme', S.theme);
}
function setView(v){
  S.view=v;
  $$('#modeSeg button').forEach(function(b){ b.classList.toggle('on', b.dataset.view===v); });
  ['practice','recite','exam','stats'].forEach(function(x){
    var el=$('#view-'+x); if(el) el.classList.toggle('on', x===v);
  });
  if(v==='stats') renderStats();
  if(v==='recite') renderRecite();
  if(v==='exam') renderExamSetup();
  $('#main').scrollTop=0;
}
function bindHeader(){
  $$('#modeSeg button').forEach(function(b){ b.onclick=function(){ setView(b.dataset.view); }; });
  $('#themeBtn').onclick=function(){
    S.theme = S.theme==='dark'?'light':'dark';
    applyTheme(); save();
  };
  $('#setBtn').onclick=openSettings;
  $('#modalBg').onclick=function(e){ if(e.target.id==='modalBg') closeModal(); };
  $('#menuBtn').onclick=function(){ $('#sidebar').classList.toggle('on'); };
  $('#main').addEventListener('click', function(e){
    if(window.innerWidth<=980 && $('#sidebar').classList.contains('on') && !e.target.closest('#sidebar')){
      $('#sidebar').classList.remove('on');
    }
  });
}
function bindSearch(){
  var t=null;
  $('#searchInput').addEventListener('input', function(e){
    clearTimeout(t);
    var v=e.target.value.trim();
    t=setTimeout(function(){ S.query=v; S.idx=0; refreshPool(); renderQ(); }, 220);
  });
}
function bindKeyboard(){
  document.addEventListener('keydown', function(e){
    if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    if(S.view!=='practice') return;
    var q=POOL[S.idx]; if(!q) return;
    var k=e.key;
    if(k==='ArrowRight'||k==='Enter'){ e.preventDefault(); nextQ(); return; }
    if(k==='ArrowLeft'){ e.preventDefault(); prevQ(); return; }
    if(k==='s'||k==='S'){ if(S.favs[q.id]) delete S.favs[q.id]; else S.favs[q.id]=1; save(); renderQ(); return; }
    if(k==='m'||k==='M'){ if(S.marks[q.id]) delete S.marks[q.id]; else S.marks[q.id]=1; save(); renderQ(); return; }
    if(answerOf(q)) return;
    if(q.t==='判断题'){
      if(k==='1'){ commit(q,'√'); }
      else if(k==='2'){ commit(q,'×'); }
      return;
    }
    var keys=Object.keys(q.o);
    var idx=-1;
    if(/^[1-9]$/.test(k)) idx=parseInt(k,10)-1;
    else if(/^[a-eA-E]$/.test(k)) idx=k.toUpperCase().charCodeAt(0)-65;
    if(idx<0||idx>=keys.length) return;
    var kk=keys[idx];
    if(q.t==='多选题'){
      if(!S.pending) S.pending={};
      var p=S.pending[q.id]||(S.pending[q.id]={});
      if(p[kk]) delete p[kk]; else p[kk]=1;
      $$('#qCard .opt').forEach(function(x){ x.classList.toggle('sel', !!p[x.dataset.k]); });
      var cb=$('#confirmBtn'); if(cb){ var n=Object.keys(p).length; cb.disabled=!n; cb.textContent='确认答案（已选 '+n+' 项）'; }
    } else { commit(q, kk); }
  });
}

/* ---------- selftest ---------- */
window.__selftest=function(){
  var items=[], fail=0;
  function t(name, cond, extra){ items.push((cond?'PASS':'FAIL')+' '+name+(extra?' :: '+extra:'')); if(!cond) fail++; }
  t('题库非空', BANK.length>0, 'got '+BANK.length);
  TYPES.forEach(function(tt){
    var n=BANK.filter(function(q){ return q.t===tt; }).length;
    t(tt+'有题', n>0, 'got '+n);
  });
  t('难度三档齐全', DIFFS.every(function(d){ return BANK.filter(function(q){return q.d===d;}).length>0; }));
  t('五模块齐全', MODS.every(function(m){ return BANK.filter(function(q){return q.m===m;}).length>0; }));
  var badAns=0;
  BANK.forEach(function(q){
    if(!q.a||!q.q) badAns++;
    if(q.t==='判断题'&&q.a!=='√'&&q.a!=='×') badAns++;
    if(q.t!=='判断题'&&(!q.o||!q.o[q.a.charAt(0)])) badAns++;
  });
  t('答案字段全部合法', badAns===0, 'bad='+badAns);
  var jq=BANK.filter(function(q){return q.t==='判断题';})[0];
  t('判断题判分正确', judge(jq,jq.a)===true && judge(jq, jq.a==='√'?'×':'√')===false);
  var sq=BANK.filter(function(q){return q.t==='单选题';})[0];
  t('单选题判分正确', judge(sq,sq.a)===true && judge(sq,'Z')===false);
  var mq=BANK.filter(function(q){return q.t==='多选题';})[0];
  var rev=mq.a.split('').reverse().join('');
  t('多选题乱序仍判对', judge(mq,rev)===true, mq.a+' vs '+rev);
  t('多选题缺项判错', judge(mq, mq.a.slice(0,1))===false || mq.a.length===1);
  var savedVer=S.ver, savedTypes=JSON.parse(JSON.stringify(S.types)), savedScope=S.scope, savedQ=S.query;
  S.ver='all'; S.scope='all'; S.query='';
  TYPES.forEach(function(x){ S.types[x]=1; });
  t('全部题库池 = 全量', currentPool().length===BANK.length, 'got '+currentPool().length+'/'+BANK.length);
  S.ver='core';
  var coreN=currentPool().length;
  var coreExpect=BANK.filter(function(q){ return q.d!=='基础'; }).length;
  t('核心精练 = 非基础题', coreN===coreExpect, 'got '+coreN+'/'+coreExpect);
  S.ver='hard';
  var hardN=currentPool().length;
  var hardExpect=BANK.filter(function(q){ return q.d==='挑战'; }).length;
  t('极限挑战 = 挑战档', hardN===hardExpect, 'got '+hardN+'/'+hardExpect);
  S.ver='all'; S.types['判断题']=0;
  var noJudge=BANK.filter(function(q){ return q.t!=='判断题'; }).length;
  t('剔除判断后 = 非判断题', currentPool().length===noJudge, 'got '+currentPool().length+'/'+noJudge);
  S.types['判断题']=1; S.scope='wrong';
  t('错题池只含错题', currentPool().every(function(q){ var a=S.answers[q.id]; return a&&!a.ok; }));
  S.scope=savedScope; S.ver=savedVer; S.types=savedTypes; S.query=savedQ;
  var paperBad=[];
  PRESETS.forEach(function(pp){
    var want=0; for(var kk in pp.cfg) want+=pp.cfg[kk];
    var got=buildPaper(pp, BANK).length;
    if(got!==want) paperBad.push(pp.id+':'+got+'/'+want);
  });
  t('每个卷型都能按配比组卷', paperBad.length===0, 'bad='+paperBad.join(','));
  var p=buildPaper(PRESETS[0], BANK);
  t('首个卷型已选题', p.length>0, 'got '+p.length);
  var idSet={}; var dup=0;
  BANK.forEach(function(q){ if(idSet[q.id]) dup++; idSet[q.id]=1; });
  t('题目 id 无重复', dup===0, 'dup='+dup);
  t('每题有解析', BANK.filter(function(q){return !q.e;}).length===0);
  /* ---- 知识锚点 / 背题 / SM-2 / 学习记录 ---- */
  var aCnt=Object.keys(ANCHOR.map).length;
  t('锚点表完整', ANCHOR.order.length===aCnt && aCnt>0, 'order='+ANCHOR.order.length+' map='+aCnt);
  var noQ=ANCHOR.order.filter(function(a){ return !(ANCHOR.map[a] && ANCHOR.map[a].c>0); });
  t('每个锚点都有题', noQ.length===0, 'empty='+noQ.join(','));
  var badA=BANK.filter(function(q){ return !q.a_id || !ANCHOR.map[q.a_id]; });
  t('每题都有有效锚点', badA.length===0, 'bad='+badA.length);
  var sumC=0; ANCHOR.order.forEach(function(a){ sumC += (ANCHOR.map[a]||{}).c || 0; });
  t('锚点题量合计 = 全量', sumC===BANK.length, 'sum='+sumC);
  var bakF=S.recFilter;
  S.recFilter='must30';
  var n30=recitePool().length;
  S.recFilter='all';
  var nAll=recitePool().length;
  S.recFilter=bakF;
  t('必背30 背题池 = min(30, 锚点数)', n30===Math.min(30, ANCHOR.order.length), 'got '+n30);
  t('全部背题池 = 锚点数', nAll===ANCHOR.order.length, 'got '+nAll);
  var bakSrs=JSON.parse(JSON.stringify(S.srs));
  S.srs={};
  var aid0=ANCHOR.order[0];
  gradeAnchor(aid0,2);
  var r0=srsOf(aid0);
  t('SM-2 记住后排期在未来', r0.iv>=4 && r0.due>dayKey(), 'iv='+r0.iv+' due='+r0.due);
  gradeAnchor(aid0,0);
  t('SM-2 忘记后间隔归 1 天', srsOf(aid0).iv===1, 'iv='+srsOf(aid0).iv);
  S.srs=bakSrs;
  var nLog=S.log.length;
  logAnswer(BANK[0], true);
  var logged=(S.log.length===nLog+1 && S.log[S.log.length-1].id===BANK[0].id);
  S.log.pop();
  t('答题日志会记录', logged);
  renderHeat();
  var hc=document.querySelectorAll('#statsHeat b').length;
  t('热力图 84 格', hc===84, 'got '+hc);
  var box=document.getElementById('selftest');
  box.textContent=JSON.stringify({total:items.length, fail:fail, items:items});
  document.title=(fail?'FAIL '+fail:'PASS')+' | 自检 '+items.length;
  return {total:items.length, fail:fail, items:items};
};

/* ---------- init ---------- */
function init(){
  hydrateBrand();
  load();
  applyTheme();
  renderChips();
  refreshPool();
  renderQ();
  bindCard();
  bindExam();
  bindRecite();
  bindHeader();
  bindSearch();
  bindKeyboard();
  renderExamSetup();
  renderStats();
  setView('practice');
  if(!localStorage.getItem(LS_KEY)) save();
}
init();
})();
