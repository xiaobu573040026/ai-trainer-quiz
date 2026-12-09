
/* ================== 学习记录 ================== */
var QMAP={};
(function(){ for(var i=0;i<BANK.length;i++){ QMAP[BANK[i].id]=BANK[i]; } })();

function logAnswer(q, ok){
  if(!S.log) S.log=[];
  S.log.push({t:Date.now(), id:q.id, ok:ok?1:0, a:q.a_id});
  if(S.log.length>3000) S.log=S.log.slice(-3000);
  updateSideExtra();
}
function dayKey(ts){
  var d=(ts===undefined||ts===null)? new Date() : new Date(ts);
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
}
function dayShift(key, n){
  var p=String(key).split('-');
  var d=new Date(+p[0], (+p[1])-1, +p[2]);
  d.setDate(d.getDate()+n);
  return dayKey(d.getTime());
}
function hhmm(ts){ var d=new Date(ts); return pad(d.getHours())+':'+pad(d.getMinutes()); }
function todayLogN(){
  var t=dayKey(), n=0;
  for(var i=0;i<S.log.length;i++){ if(dayKey(S.log[i].t)===t) n++; }
  return n;
}

/* ================== SM-2 间隔重复 ================== */
function srsOf(aid){
  return S.srs[aid] || {ef:2.5, iv:0, rp:0, due:'', last:''};
}
function gradeAnchor(aid, g){
  var r=srsOf(aid);
  if(g===0){ r.rp=0; r.iv=1; r.ef=Math.max(1.3, +(r.ef-0.28).toFixed(2)); }
  else if(g===1){ r.rp=r.rp+1; r.iv=r.rp<=1?3:Math.max(3, Math.round(r.iv*1.35)); r.ef=Math.max(1.3, +(r.ef-0.12).toFixed(2)); }
  else { r.rp=r.rp+1; r.iv=r.rp===1?4:(r.rp===2?8:Math.min(120, Math.round(r.iv*r.ef))); }
  r.last=dayKey();
  r.due=dayShift(r.last, r.iv);
  S.srs[aid]=r;
  save();
}
function dueList(){
  var t=dayKey(), out=[];
  for(var k in S.srs){ if(S.srs[k].due && S.srs[k].due<=t) out.push(k); }
  return out;
}
function learnedN(){ return Object.keys(S.srs).length; }

/* ================== 锚点统计 ================== */
function aCountAll(){
  var m={};
  for(var i=0;i<BANK.length;i++){ var a=BANK[i].a_id; m[a]=(m[a]||0)+1; }
  return m;
}
function aStats(){
  var m={};
  for(var i=0;i<BANK.length;i++){
    var q=BANK[i], a=q.a_id, r=m[a]||(m[a]={n:0,dn:0,ok:0});
    r.n++;
    var rec=S.answers[q.id];
    if(rec){ r.dn++; if(rec.ok) r.ok++; }
  }
  return m;
}

/* ================== 背题池 ================== */
var REC_FILTERS=[['must30','必背30'],['must60','必背60'],['all','全部126'],['due','今日待复习'],['weak','薄弱'],['new','未学']];
function recitePool(){
  var order=ANCHOR.order, t=dayKey(), f=S.recFilter, out=[];
  var st=aStats();
  for(var i=0;i<order.length;i++){
    var a=order[i], s=S.srs[a];
    if(f==='must30' && i>=30) continue;
    if(f==='must60' && i>=60) continue;
    if(f==='due' && !(s && s.due && s.due<=t)) continue;
    if(f==='weak'){
      var r=st[a];
      if(!r || !r.dn) continue;
      if(r.ok/r.dn>=0.6) continue;
    }
    if(f==='new' && s) continue;
    out.push(a);
  }
  return out;
}
function renderChipsRec(){
  var h='', st=aStats();
  REC_FILTERS.forEach(function(p){
    var n=0;
    if(p[0]==='must30') n=Math.min(30, ANCHOR.order.length);
    else if(p[0]==='must60') n=Math.min(60, ANCHOR.order.length);
    else if(p[0]==='all') n=ANCHOR.order.length;
    else if(p[0]==='due') n=dueList().length;
    else if(p[0]==='weak'){ var c=0; for(var a in st){ if(st[a].dn && st[a].ok/st[a].dn<0.6) c++; } n=c; }
    else if(p[0]==='new') n=ANCHOR.order.length-learnedN();
    h+=chipHtml(p[1], S.recFilter===p[0], '', n);
  });
  var el=$('#recChips'); if(!el) return;
  el.innerHTML=h;
  $$('#recChips .chip').forEach(function(b){
    b.onclick=function(){
      S.recFilter=b.dataset.label; S.recIdx=0; save();
      renderChipsRec(); renderRecite();
    };
  });
  var rc=$('#recCnt'); if(rc) rc.textContent=recitePool().length+' 个';
}
function recPoolNow(){ return recitePool(); }

/* ================== 背题卡渲染 ================== */
function recEmpty(){
  var msg='这个范围里没有锚点', sub='试试把背题范围切到「全部126」';
  if(S.recFilter==='due'){ msg='今天没有要复习的锚点'; sub='切到「必背30」开始新的一轮'; }
  if(S.recFilter==='weak'){ msg='还没有薄弱锚点'; sub='先做一批题，正确率低于 60% 的锚点会自动进来'; }
  if(S.recFilter==='new'){ msg='所有锚点都已开始复习'; sub='切到「今日待复习」看看该复习什么'; }
  return '<div class="card" style="text-align:center;padding:52px 20px">'+
    '<div style="font-size:40px;opacity:.4;margin-bottom:12px">✓</div>'+
    '<div style="font-size:15px;font-weight:700;color:var(--tx2);margin-bottom:6px">'+msg+'</div>'+
    '<div style="font-size:13px;color:var(--tx3)">'+sub+'</div></div>';
}
function renderRecite(){
  var pool=recPoolNow();
  if(S.recIdx>=pool.length) S.recIdx=Math.max(0,pool.length-1);
  var card=$('#recCard');
  if(!card) return;
  renderChipsRec();
  var total=ANCHOR.order.length;
  var learned=learnedN();
  var due=dueList().length;
  var todayN=todayLogN();
  $('#recBar').style.width=(total? learned/total*100:0)+'%';
  $('#recProgTxt').textContent='已学 '+learned+' / '+total+' 锚点';
  $('#recHint').textContent = '今日已作答 '+todayN+' 题 · 待复习 '+due+' 个锚点' +
    (pool.length? ' · 当前范围 '+pool.length+' 个' : '') +
    ' · 选「忘记」1 天后重现，「模糊」3 天后，「记住」按 4→8→间隔递增';
  renderRecGrid(pool);
  if(!pool.length || !pool[S.recIdx]){ card.innerHTML=recEmpty(); return; }
  var aid=pool[S.recIdx];
  var an=ANCHOR.map[aid] || {n:aid, m:'', p:'', c:0};
  var st=aStats()[aid] || {n:0,dn:0,ok:0};
  var s=srsOf(aid);
  var items=[];
  for(var i=0;i<BANK.length;i++){ if(BANK[i].a_id===aid) items.push(BANK[i]); }
  var showN=S.recShow? Math.min(items.length, 8) : Math.min(items.length, 2);
  var h='<div class="rec-card">';
  h+='<div class="rec-meta">';
  h+='<span class="badge b-mod">'+esc(an.m)+'</span>';
  h+='<span class="badge" style="background:var(--pri-soft);color:var(--pri)">第 '+(S.recIdx+1)+' / '+pool.length+' 个</span>';
  h+='<span class="b-no">题库命中 '+st.n+' 题</span>';
  if(st.dn) h+='<span class="b-no">已做 '+st.dn+' 题 · 正确率 '+Math.round(st.ok/st.dn*100)+'%</span>';
  if(s.iv) h+='<span class="b-no">复习间隔 '+s.iv+' 天 · 下次 '+s.due+'</span>';
  h+='</div>';
  h+='<div class="rec-name"><span class="kid">'+aid+'</span>'+esc(an.n)+'</div>';
  h+='<div class="rec-lbl">一句话口诀</div>';
  h+='<div class="rec-tip">'+esc(an.p)+'</div>';
  h+='<div class="rec-lbl">这道锚点在题库里长这样</div>';
  h+='<div class="rec-qbox">';
  for(var j=0;j<showN;j++){
    var q=items[j];
    var ans=q.t==='判断题'? (q.a==='√'?'正确':'错误') : q.a;
    h+='<div class="rec-q"><span class="qn">'+q.t[0]+q.no+'</span>'+esc(q.q)+'<br><span class="an">答案 '+esc(ans)+'</span>'+
       (q.t!=='判断题'? '　<span style="color:var(--tx3);font-size:12px">'+esc(Object.keys(q.o).map(function(k){ return k+'.'+q.o[k]; }).join('　'))+'</span>':'')+
       '</div>';
  }
  h+='</div>';
  h+='<div class="act-row" style="margin-bottom:14px">';
  h+='<button class="btn btn-gh btn-sm" data-act="more">'+(S.recShow?'收起题目':'看更多题（'+items.length+'）')+'</button>';
  h+='<div class="spacer"></div>';
  h+='<button class="btn btn-gh btn-sm" data-act="prev">上一张</button>';
  h+='<button class="btn btn-gh btn-sm" data-act="next">下一张</button>';
  h+='</div>';
  h+='<div class="grade-row">';
  h+='<button class="g0" data-act="g" data-g="0">忘记了<span>1 天后再来</span></button>';
  h+='<button class="g1" data-act="g" data-g="1">有点模糊<span>3 天后再来</span></button>';
  h+='<button class="g2" data-act="g" data-g="2">记住了<span>按间隔拉长</span></button>';
  h+='</div>';
  h+='</div>';
  card.innerHTML=h;
  updateSideExtra();
}
function renderRecGrid(pool){
  var el=$('#recGrid'); if(!el) return;
  var t=dayKey(), inPool={};
  for(var i=0;i<pool.length;i++) inPool[pool[i]]=1;
  var h='';
  for(var j=0;j<ANCHOR.order.length;j++){
    var a=ANCHOR.order[j], s=S.srs[a], cls='rec-chip';
    if(inPool[a]) cls+=' on';
    else if(s && s.due && s.due<=t) cls+=' due';
    else if(s) cls+=' done';
    h+='<button class="'+cls+'" data-a="'+a+'" title="'+esc(ANCHOR.map[a]? ANCHOR.map[a].n : a)+'">'+a+'</button>';
  }
  el.innerHTML=h;
  $$('#recGrid .rec-chip').forEach(function(b){
    b.onclick=function(){
      var idx=pool.indexOf(b.dataset.a);
      if(idx<0){
        S.recFilter='all'; save(); renderChipsRec();
        var all=recPoolNow();
        idx=all.indexOf(b.dataset.a);
        if(idx<0) idx=0;
        S.recIdx=idx; renderRecite(); return;
      }
      S.recIdx=idx; renderRecite();
    };
  });
}
function bindRecite(){
  var card=$('#recCard');
  if(!card) return;
  card.addEventListener('click', function(e){
    var b=e.target.closest('[data-act]'); if(!b) return;
    var act=b.dataset.act, pool=recPoolNow(), aid=pool[S.recIdx];
    if(act==='g'){
      if(!aid) return;
      gradeAnchor(aid, parseInt(b.dataset.g,10));
      if(S.recIdx<pool.length-1) S.recIdx++;
      renderRecite();
      renderChipsRec();
      return;
    }
    if(act==='next'){ if(S.recIdx<pool.length-1){ S.recIdx++; renderRecite(); } else toast('已经是最后一张'); return; }
    if(act==='prev'){ if(S.recIdx>0){ S.recIdx--; renderRecite(); } else toast('已经是第一张'); return; }
    if(act==='more'){ S.recShow=!S.recShow; renderRecite(); return; }
  });
  var rs=$('#recReset');
  if(rs) rs.onclick=function(){
    if(!confirm('重置所有锚点的复习排期？已答题记录不受影响。')) return;
    S.srs={}; S.recIdx=0; save(); renderRecite(); renderChipsRec(); toast('排期已重置');
  };
}

/* ================== 学习日历热力图 ================== */
function renderHeat(){
  var el=$('#statsHeat'); if(!el) return;
  var cnt={};
  for(var i=0;i<S.log.length;i++){
    var k=dayKey(S.log[i].t);
    cnt[k]=(cnt[k]||0)+1;
  }
  var today=dayKey();
  var dow=new Date().getDay();
  var back=(dow+6)%7;
  var start=dayShift(today, -(11*7+back));
  var h='', max=1;
  for(var k2 in cnt){ if(cnt[k2]>max) max=cnt[k2]; }
  for(var d=0; d<12*7; d++){
    var day=dayShift(start, d);
    var n=cnt[day]||0, lv=0;
    if(n>0) lv = n>=60?4 : n>=30?3 : n>=10?2 : 1;
    h+='<b class="'+(lv?'l'+lv:'')+(day===today?' td':'')+'" title="'+day+' · '+n+' 题"></b>';
  }
  el.innerHTML=h;
  var note=$('#heatNote');
  if(note){
    var streak=0, cur=cnt[today]?today:dayShift(today,-1);
    while(cnt[cur]){ streak++; cur=dayShift(cur,-1); }
    var wk=0, mon=dayShift(today,-back);
    for(var w=0; w<7; w++){ wk += cnt[dayShift(mon,w)]||0; }
    note.textContent='连续 '+streak+' 天 · 本周 '+wk+' 题 · 累计 '+S.log.length+' 题';
  }
}

/* ================== 最近学习记录 ================== */
function renderLog(){
  var el=$('#statsLog'); if(!el) return;
  if(!S.log.length){
    el.innerHTML='<div style="color:var(--tx3);font-size:13px;padding:6px 0">还没有作答记录。去练习或者背题，这里会自动记流水。</div>';
    return;
  }
  var arr=S.log.slice(-30).reverse(), h='';
  for(var i=0;i<arr.length;i++){
    var r=arr[i], q=QMAP[r.id];
    var stem=q? q.q : '(题 '+r.id+')';
    if(stem.length>66) stem=stem.slice(0,66)+'…';
    h+='<div class="log-row">';
    h+='<div class="tm">'+hhmm(r.t)+'</div>';
    h+='<div class="st '+(r.ok?'ok':'no')+'">'+(r.ok?'正确':'错误')+'</div>';
    h+='<div class="tx">'+esc(stem)+'</div>';
    h+='<div class="bd"><span class="badge b-mod" style="font-size:10.5px">'+esc(r.a||'')+'</span></div>';
    h+='</div>';
  }
  el.innerHTML=h;
}

/* ================== 锚点掌握度 ================== */
function renderAnchorStats(){
  var el=$('#statsAnchor'); if(!el) return;
  var st=aStats(), rows=[];
  for(var j=0;j<ANCHOR.order.length;j++){
    var a=ANCHOR.order[j], r=st[a]||{n:0,dn:0,ok:0};
    rows.push({a:a, n:r.n, dn:r.dn, ok:r.ok, pc:r.dn? r.ok/r.dn*100 : -1});
  }
  var ord={}; ANCHOR.order.forEach(function(a,i){ ord[a]=i; });
  rows.sort(function(x,y){
    if(x.pc<0 && y.pc>=0) return -1;   /* 未作答优先：还没学的最该看 */
    if(y.pc<0 && x.pc>=0) return 1;
    if(x.pc!==y.pc) return x.pc-y.pc;
    return ord[x.a]-ord[y.a];
  });
  var h='';
  rows.slice(0,32).forEach(function(r){
    var an=ANCHOR.map[r.a]||{n:r.a};
    var pc=r.pc<0?0:Math.round(r.pc);
    var col=r.pc<0?'var(--line2)':(pc>=80?'var(--ok)':pc>=60?'var(--warn)':'var(--bad)');
    h+='<div class="anchor-row">';
    h+='<div class="nm"><span style="color:var(--tx3);font-size:11px">'+r.a+'</span> '+esc(an.n)+'</div>';
    h+='<div class="bar"><i style="width:'+(r.pc<0?0:pc)+'%;background:'+col+'"></i></div>';
    h+='<div class="pc">'+(r.pc<0? '未作答' : r.ok+'/'+r.dn+' · '+pc+'%')+'</div>';
    h+='</div>';
  });
  el.innerHTML=h;
  $$('#statsAnchor .anchor-row').forEach(function(row, idx){
    row.style.cursor='pointer';
    row.onclick=function(){
      var a=rows[idx].a;
      var order=ANCHOR.order, pos=order.indexOf(a);
      S.recFilter='all'; S.recIdx=pos<0?0:pos; S.recShow=false;
      save(); setView('recite'); renderRecite();
    };
  });
}

/* ================== 侧栏补充 ================== */
function updateSideExtra(){
  var a=$('#stToday'), b=$('#stDue'), c=$('#recCnt');
  if(a) a.textContent=todayLogN();
  if(b) b.textContent=dueList().length;
  if(c) c.textContent=recitePool().length+' 个';
}
