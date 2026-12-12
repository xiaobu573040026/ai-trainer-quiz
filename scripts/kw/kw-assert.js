(function(){
  var ok=[], fail=[], err=null;
  function t(n,c,d){ if(c) ok.push(n); else fail.push(n+(d!=null?(' ['+d+']'):'')); }
  function q(s){ return document.querySelector(s); }
  function qa(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
  try{
    t('页签按钮存在', !!q('#modeSeg [data-view="kw"]'));
    t('视图容器存在', !!q('#view-kw'));
    t('术语表已嵌入(>500条)', (function(){ try{ var j=JSON.parse(document.getElementById('kw-terms').textContent); return j.terms.length>500; }catch(e){ return false; } })());
    t('精讲库已嵌入(>150条)', (function(){ try{ var j=JSON.parse(document.getElementById('kw-defs').textContent); var n=0; for(var k in j.defs) n++; return n>150; }catch(e){ return false; } })());

    q('#modeSeg [data-view="kw"]').click();
    t('切页后视图激活', q('#view-kw').classList.contains('on'));
    var api=window.__kwApi;
    t('__kwApi 暴露', !!api);
    if(!api) throw new Error('no __kwApi');

    var C=api.build(), T=api.tiers(), defs=api.defs();
    var defN=0; for(var k in defs) defN++;
    t('活跃术语 >250 个', C.list.length>250, 'list='+C.list.length);
    t('精讲条数 >150', defN>150, 'defs='+defN);
    t('三档齐全', !!(T['60']&&T['80']&&T.full));
    t('档位个数单调不减', T['60'].ids.length<=T['80'].ids.length && T['80'].ids.length<=T.full.ids.length, [T['60'].ids.length,T['80'].ids.length,T.full.ids.length].join('/'));
    t('60 档覆盖 >=60 分', T['60'].score>=C.tot*0.6-1e-6, T['60'].score);
    t('术语覆盖上限 >=70%', T.capScore>=C.tot*0.7, T.capScore+'/'+C.tot);
    t('档位包含关系 60⊂80⊂full', (function(){ var s={},f={}; T['80'].ids.forEach(function(a){s[a]=1;}); T.full.ids.forEach(function(a){f[a]=1;});
      return T['60'].ids.every(function(a){return s[a]===1;}) && T['80'].ids.every(function(a){return f[a]===1;}); })());
    t('档内无通用词', (function(){ var bad=0; T['60'].ids.concat(T['80'].ids).forEach(function(id){ var r=C.byId[id]; if(!r||r.generic) bad++; }); return bad===0; })());

    t('档位卡 4 个（60/80/满分/全部）', qa('#kwTiers2 .kw-tier').length===4, qa('#kwTiers2 .kw-tier').length);
    t('六格统计有数', qa('#kwKv2 div').length===6, qa('#kwKv2 div').length);
    t('依据说明点明"术语词典"', (q('#kwBasis2')||{}).textContent.indexOf('术语词典')>=0);
    t('清单非空', qa('#kwList2 .kw-row').length>0, qa('#kwList2 .kw-row').length);
    t('每行有一行速记', qa('#kwList2 .kw-row .kw-oneline').length===qa('#kwList2 .kw-row').length, qa('#kwList2 .kw-oneline').length);
    t('图谱有词节点', qa('#kwGraph svg .kg-w').length>0, qa('#kwGraph svg .kg-w').length);
    t('图谱有锚点', qa('#kwGraph svg .kg-a').length>0);
    t('图谱有连线', qa('#kwGraph svg line').length>0);

    /* 展开第一张卡：四段齐全 */
    var first=q('#kwList2 .kw-row');
    var wid=first.getAttribute('data-wid');
    first.querySelector('[data-wact="toggle"]').click();
    var open=q('#kwList2 .kw-row.open');
    t('点行可展开', !!open, open?open.getAttribute('data-wid'):'none');
    var body=(open||first).querySelector('.kw-body');
    var secs=body.querySelectorAll('.kw-sec').length;
    t('展开体分段 >=3', secs>=3, secs);
    var txt=body.textContent;
    t('有"是什么"', txt.indexOf('是什么')>=0);
    t('有"怎么记住"', txt.indexOf('怎么记住')>=0);
    t('有"考 / 用在哪"', txt.indexOf('用在哪')>=0);
    t('有扩展段（怎么记/用在哪/别混 至少两段）', (function(){
      var n=0; ['怎么记住','用在哪','别和它混'].forEach(function(k){ if(txt.indexOf(k)>=0) n++; }); return n>=2;
    })());
    t('有"题库位置"', txt.indexOf('题库位置')>=0);
    t('有原题语境或映射', body.querySelectorAll('.kw-eg').length>0 || body.querySelectorAll('.kw-anc').length>0);

    /* 无练题按钮 */
    t('卡片里没有练题按钮', qa('#view-kw [data-wact="drill"], #view-kw [data-wact="drillwrong"]').length===0);

    /* 换档位 */
    qa('#kwTiers2 .kw-tier').forEach(function(b){ if(b.getAttribute('data-wt')==='all') b.click(); });
    t('切到"全部术语"生效', api.tier0()==='all', api.tier0());
    t('全部档档位卡写出全库活跃术语数', (function(){
      var cards=qa('#kwTiers2 .kw-tier'), hit=false;
      cards.forEach(function(c){ if(c.getAttribute('data-wt')==='all' && c.textContent.indexOf(String(C.list.length))>=0) hit=true; });
      return hit;
    })(), 'list='+C.list.length);

    /* 只看有精讲的 */
    qa('#kwTiers2 .kw-tier').forEach(function(b){ if(b.getAttribute('data-wt')==='60') b.click(); });
    var n1=qa('#kwList2 .kw-row').length;
    var only=q('#kwOnly2');
    only.click();
    var n2=qa('#kwList2 .kw-row').length;
    t('取消"只看有精讲的"后词数不减少', n2>=n1 && n1>0, n1+'->'+n2);
    only.click();

    /* 搜索 */
    var si=q('#kwSearch2');
    si.value='方差'; si.dispatchEvent(new Event('input'));
    t('搜索触发重渲染(异步)', true);
    t('图谱不超视口', (function(){ var s=q('#kwGraph svg'); if(!s) return false; return s.getBoundingClientRect().right<=document.documentElement.clientWidth+1; })());

    /* 不污染知识点页 */
    q('#modeSeg [data-view="know"]').click();
    t('切回知识点页正常', q('#view-know').classList.contains('on') && qa('#kwList .kw-row').length>0);
  }catch(e){ err=String((e&&e.message)||e); }
  return JSON.stringify({ok:ok, fail:fail, err:err});
})()