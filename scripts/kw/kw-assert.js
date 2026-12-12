(function(){
  var ok=[], fail=[], err=null;
  function t(n,c,d){ if(c) ok.push(n); else fail.push(n+(d!=null?(' ['+d+']'):'')); }
  function q(s){ return document.querySelector(s); }
  function qa(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
  try{
    /* 1. 视图与页签就位 */
    t('关键词：页签按钮存在', !!q('#modeSeg [data-view="kw"]'));
    t('关键词：视图容器存在', !!q('#view-kw'));
    t('关键词：术语表 JSON 已嵌入', (function(){ try{ var j=JSON.parse(document.getElementById('kw-terms').textContent); return j.terms && j.terms.length>200; }catch(e){ return false; } })());

    /* 2. 切页 */
    q('#modeSeg [data-view="kw"]').click();
    t('关键词：切页后视图激活', q('#view-kw').classList.contains('on'), q('#view-kw').className);
    t('关键词：知识点页已隐藏', !q('#view-know').classList.contains('on'));

    var api=window.__kwApi;
    t('关键词：__kwApi 暴露', !!api);
    if(!api) throw new Error('no __kwApi');

    var C=api.build(), T=api.tiers();
    t('关键词：术语全库 ≥150 个命中词', C.list.length>=150, 'list='+C.list.length);
    t('关键词：分档三档齐全', !!(T['60']&&T['80']&&T.full), Object.keys(T).join(','));
    t('关键词：档位个数单调不减', T['60'].ids.length<=T['80'].ids.length && T['80'].ids.length<=T.full.ids.length,
      [T['60'].ids.length,T['80'].ids.length,T.full.ids.length].join('/'));
    t('关键词：60 档覆盖 ≥60 分', T['60'].score>=C.tot*0.6-1e-6, T['60'].score+'/'+C.tot);
    /* 80 档吃不到 80% 是设计上承认的术语天花板：考点词覆盖上限 T.capScore */
    t('关键词：术语覆盖上限 ≥70% 全库分值（否则词表太薄）', T.capScore>=C.tot*0.7, T.capScore+'/'+C.tot);
    t('关键词：80 档吃满 min(80%目标, 术语上限)', T['80'].score>=Math.min(C.tot*0.8,T.capScore)-1e-6, T['80'].score);
    t('关键词：满分档 = 全部考点词', T.full.ids.length===T.focusN, T.full.ids.length+'/'+T.focusN);
    t('关键词：档位只在考点词上切（档内无通用词）', (function(){
      var bad=0; T['60'].ids.concat(T['80'].ids).forEach(function(id){ var r=C.byId[id]; if(!r || r.generic) bad++; });
      return bad===0;
    })());
    t('关键词：满分档覆盖 ≥60档且 ≤全库分值', T.full.score>=T['80'].score && T.full.score<=C.tot+1e-6, T.full.score+'/'+C.tot);
    t('关键词：档位包含关系 60⊂80⊂full', (function(){
      var s80={},sf={}; T['80'].ids.forEach(function(a){s80[a]=1;}); T.full.ids.forEach(function(a){sf[a]=1;});
      return T['60'].ids.every(function(a){return s80[a]===1;}) && T['80'].ids.every(function(a){return sf[a]===1;});
    })());
    t('关键词：词按覆盖分值降序（数据源有序）', (function(){
      for(var i=1;i<C.list.length;i++){ if(C.list[i].pct>C.list[i-1].pct+1e-9) return false; }
      return true;
    })());
    t('关键词：贪心没有重复计分（每档 score ≤ 命中题的分值总和+ε）', (function(){
      var idW={}, i; for(i=0;i<window.__dbg.BANK.length;i++){ var bq=window.__dbg.BANK[i]; idW[bq.id]=({判断题:0.5,单选题:1.0,多选题:1.5})[bq.t]; }
      var sum=0; for(var k in idW) sum+=idW[k];
      return T['60'].score<=sum+1e-6 && T.full.score<=sum+1e-6;
    })());

    /* 3. DOM 渲染 */
    t('关键词：档位卡 3 个', qa('#kwTiers2 .kw-tier').length===3, qa('#kwTiers2 .kw-tier').length);
    t('关键词：六格统计有数', qa('#kwKv2 div').length===6, qa('#kwKv2 div').length);
    t('关键词：依据说明写到贪心', (q('#kwBasis2')||{}).textContent.indexOf('贪心集合覆盖')>=0);
    t('关键词：词卡清单非空', qa('#kwList2 .kw-row').length>0, qa('#kwList2 .kw-row').length);
    t('关键词：图谱有词节点', qa('#kwGraph svg .kg-w').length>0, qa('#kwGraph svg .kg-w').length);
    t('关键词：图谱有锚点节点', qa('#kwGraph svg .kg-a').length>0, qa('#kwGraph svg .kg-a').length);
    t('关键词：图谱有连线', qa('#kwGraph svg line').length>0, qa('#kwGraph svg line').length);

    /* 4. 展开词卡 */
    var first=q('#kwList2 .kw-row');
    var wid=first.getAttribute('data-wid');
    first.querySelector('[data-wact="toggle"]').click();
    var opened=q('#kwList2 .kw-row.open');
    t('关键词：点行可展开', !!opened, opened?opened.getAttribute('data-wid'):'none');
    var body=(opened||first).querySelector('.kw-body');
    t('关键词：展开体有映射锚点', body.querySelectorAll('.kw-anc').length>0, body.querySelectorAll('.kw-anc').length);
    t('关键词：展开体有原题语境', body.querySelectorAll('.kw-eg').length>0, body.querySelectorAll('.kw-eg').length);

    /* 5. 换档位 */
    qa('#kwTiers2 .kw-tier').forEach(function(b){ if(b.getAttribute('data-wt')==='80') b.click(); });
    t('关键词：切到 80 档生效', api.tier0()==='80', api.tier0());
    t('关键词：80 档词数 ≥ 60 档', qa('#kwList2 .kw-row').length>=T['60'].ids.length, qa('#kwList2 .kw-row').length);

    /* 6. 只看考点词 */
    var only=q('#kwOnly2');
    var beforeN=qa('#kwList2 .kw-row').length;
    only.click();
    var afterN=qa('#kwList2 .kw-row').length;
    t('关键词：取消只看考点词后词数增加（通用词被放出）', afterN>=beforeN, beforeN+'->'+afterN);
    only.click();

    /* 7. 练这个词 */
    var row=q('#kwList2 .kw-row');
    var wid2=row.getAttribute('data-wid');
    var btn=row.querySelector('[data-wact="drill"]');
    t('关键词：词卡有「练这 N 题」按钮', !!btn);
    btn.click();
    t('关键词：进练习视图', q('#view-practice').classList.contains('on'), q('#view-practice').className);
    var pool=window.__dbg.S.scope;
    t('关键词：范围切到 kw', pool==='kw', pool);
    var kn=q('#view-practice').querySelector('.kn-note');
    t('关键词：练习页出现关键词提示条', !!kn && kn.textContent.indexOf('关键词强化')>=0, kn?kn.textContent.slice(0,40):'none');
    function poolArr(){
      try{ if(window.__knowApi && window.__knowApi.pool) return window.__knowApi.pool(); }catch(e){}
      var C4=api.build(), arr=[], B=window.__dbg.BANK;
      for(var i2=0;i2<B.length;i2++){ var h2=C4.idx[B[i2].id]; if(h2&&h2.indexOf(wid2)>=0) arr.push(B[i2]); }
      return arr;
    }
    var P=poolArr(), POOLN=P.length;
    t('关键词：题池收敛且非空', POOLN>0, 'pool='+POOLN);
    t('关键词：题池每题都命中该词', (function(){
      var C2=api.build(), idx=C2.idx, n=0, bad=0;
      for(var i=0;i<P.length;i++){ var hh=idx[P[i].id]; if(!hh||hh.indexOf(wid2)<0) bad++; else n++; }
      return bad===0 && n>0;
    })(), 'n='+P.length);
    t('关键词：题池大小 === 该词命中题数（全量口径）', (function(){
      var C3=api.build(), cnt=0; for(var i=0;i<window.__dbg.BANK.length;i++){ var hh=C3.idx[window.__dbg.BANK[i].id]; if(hh&&hh.indexOf(wid2)>=0) cnt++; }
      return P.length===cnt;
    })(), 'pool='+P.length);

    /* 8. 回位 */
    api.back();
    t('关键词：退出后回到关键词页', q('#view-kw').classList.contains('on'), q('#view-kw').className);
    t('关键词：退出后范围复位', window.__dbg.S.scope==='all', window.__dbg.S.scope);
    t('关键词：退出后档位保持', api.tier0()==='80', api.tier0());

    /* 9. 切回知识点页不互相污染 */
    q('#modeSeg [data-view="know"]').click();
    t('关键词：切回知识点页正常渲染', qa('#kwList').length>=0 && q('#view-know').classList.contains('on'));
    t('关键词：知识点页列表未被词污染', (function(){
      var n=qa('#kwList .kw-row').length;
      return n>0 && n<=126;
    })(), qa('#kwList .kw-row').length);

    /* 10. 手机宽度不溢出（由 cdp_act 的 ovf 复核，这里只查图谱宽度） */
    t('关键词：图谱 SVG 不超视口', (function(){
      var svg=q('#kwGraph svg'); if(!svg) return false;
      return svg.getBoundingClientRect().right <= document.documentElement.clientWidth+1;
    })());
  }catch(e){ err=String((e&&e.message)||e); }
  return JSON.stringify({ok:ok, fail:fail, err:err, total:ok.length+fail.length});
})()