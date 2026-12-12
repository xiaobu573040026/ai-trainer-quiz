
import fs from 'node:fs';
const ROOT='C:\\Users\\SGY666\\Desktop\\2026人工智能理论题库';
const html=fs.readFileSync(ROOT+'\\人工智能训练师三级刷题系统-2026广东.html','utf8');
const s=html.indexOf('id="app-data">')+'id="app-data">'.length;
const D=JSON.parse(html.slice(s, html.indexOf('</script>', s)));
const terms=JSON.parse(fs.readFileSync(ROOT+'\\tools\\kw-terms.json','utf8')).terms;
const canon=(t)=>t.toLowerCase().replace(/[\s\-_.\/]/g,'');
const W={判断题:0.5,单选题:1.0,多选题:1.5};
const CATS={data:'数据',model:'模型算法',tool:'工具平台',design:'设计交互',biz:'业务运营',pro:'职业素养',train:'培训教学'};
function isAscii(s){return /^[a-z0-9+]+$/.test(s);}
function hits(text, alias){
  const T=canon(text); const A=canon(alias);
  if(!A) return false;
  if(isAscii(A)){
    let i=T.indexOf(A);
    while(i>=0){
      const before=i>0?T[i-1]:''; const after=i+A.length<T.length?T[i+A.length]:'';
      const okB=!(before && /[a-z0-9]/.test(before)); const okA=!(after && /[a-z0-9]/.test(after));
      if(okB&&okA) return true;
      i=T.indexOf(A,i+1);
    }
    return false;
  }
  return T.includes(A);
}
function build(bank){
  const tot=bank.reduce((a,q)=>a+W[q.t],0);
  const st=new Map();
  for(const t of terms) st.set(t.id,{id:t.id,name:t.name,cat:t.cat,catName:CATS[t.cat]||t.cat,n:0,sc:0,qs:[],stemHit:0,optHit:0,types:{},diffs:{},mods:{},anchors:{},samples:[]});
  let covered=0;
  for(const q of bank){
    const stem=q.q||''; const opts=q.o?Object.entries(q.o).map(([k,v])=>v).join(' \u0001 '):'';
    const tel=stem+' \u0001 '+opts;
    const hitTerms=[];
    for(const t of terms){ if(t.alias.some(a=>hits(tel,a))) hitTerms.push({id:t.id, inStem:t.alias.some(a=>hits(stem,a))}); }
    if(hitTerms.length) covered++;
    for(const ht of hitTerms){
      const r=st.get(ht.id); r.n++; r.sc+=W[q.t]; r.qs.push(q.id);
      if(ht.inStem) r.stemHit++; else r.optHit++;
      r.types[q.t]=(r.types[q.t]||0)+1; r.diffs[q.d]=(r.diffs[q.d]||0)+1; r.mods[q.m]=(r.mods[q.m]||0)+1;
      if(q.a_id) r.anchors[q.a_id]=(r.anchors[q.a_id]||0)+1;
      if(r.samples.length<3 && stem.length>10) r.samples.push(stem.length>80?stem.slice(0,78)+'…':stem);
    }
  }
  const list=[...st.values()].map(r=>({...r, pct:+(r.sc/tot*100).toFixed(2), anchorsTop:Object.entries(r.anchors).sort((a,b)=>b[1]-a[1]).slice(0,4)}));
  const alive=list.filter(r=>r.n>0).sort((a,b)=>b.pct-a.pct||b.n-a.n);
  const dead=list.filter(r=>r.n===0).map(r=>r.name);
  // 词是重叠集合（一题可命中多词），必须用贪心集合覆盖而不是排序累加
  const idW=new Map(); for(const q of bank) idW.set(q.id, W[q.t]);
  const greedy=(target)=>{
    const uncov=new Map(idW); const chosen=[]; let acc=0;
    let pool=alive.slice();
    while(acc<target-1e-9 && pool.length){
      let bi=-1,bg=-1;
      for(let i=0;i<pool.length;i++){ let g=0; for(const id of pool[i].qs){ const w=uncov.get(id); if(w) g+=w; }
        if(g>bg){bg=g;bi=i;} }
      if(bi<0||bg<=0) break;
      for(const id of pool[bi].qs) uncov.delete(id);
      acc+=bg; chosen.push(pool[bi].id); pool.splice(bi,1);
    }
    return {ids:chosen, cov:+acc.toFixed(2), nCov:idW.size-uncov.size};
  };
  const g60=greedy(60*tot/100), g80=greedy(80*tot/100), g100=greedy(100*tot/100);
  const tiers={t60:g60.ids,t80:g80.ids,t100:g100.ids};
  const tierCov={t60:{n:g60.ids.length,score:g60.cov,qs:g60.nCov},t80:{n:g80.ids.length,score:g80.cov,qs:g80.nCov},t100:{n:g100.ids.length,score:g100.cov,qs:g100.nCov}};
  return {tot, alive, dead, tiers, tierCov, covered, total:bank.length};
}
const out={};
for(const key of ['main','org']){
  const r=build(D[key].bank);
  out[key]={tot:r.tot, covered:r.covered, total:r.total, aliveN:r.alive.length, deadN:r.dead.length, dead:r.dead,
    tiers:{t60:r.tiers.t60.length,t80:r.tiers.t80.length,t100:r.tiers.t100.length}, tierCov:r.tierCov,
    top:r.alive.slice(0,25).map(x=>({name:x.name,n:x.n,pct:x.pct,cat:x.catName,anchors:x.anchorsTop})),
    data:{tot:r.tot, list:r.alive, tiers:r.tiers, tierCov:r.tierCov, covered:r.covered, total:r.total}};
}
fs.writeFileSync(ROOT+'\\.tmp_kw_data.json', JSON.stringify({main:out.main.data, org:out.org.data},null,0));
for(const k of ['main','org']){
  const o=out[k];
  console.log('=== '+k+'  tot='+o.tot+' covered='+o.covered+'/'+o.total+' ('+(o.covered/o.total*100).toFixed(1)+'%)  alive='+o.aliveN+' dead='+o.deadN+'  tiers='+JSON.stringify(o.tiers));
  console.log('TOP25: '+o.top.map(x=>x.name+'('+x.n+','+x.pct+'%)').join(' '));
  if(o.dead.length) console.log('DEAD('+o.dead.length+'): '+o.dead.slice(0,60).join(' '));
}
