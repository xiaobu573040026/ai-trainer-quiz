(function(){
  var out=[];
  try{
    out.push('bank='+((window.__dbg&&window.__dbg.BANK)?window.__dbg.BANK.length:'none'));
    out.push('kwApi='+(typeof window.__kwApi));
    out.push('terms='+(window.__D_KWTERMS? (window.__D_KWTERMS.terms||[]).length : 'none'));
    out.push('defs='+(window.__D_KWDEFS? Object.keys(window.__D_KWDEFS.defs||{}).length : 'none'));
    out.push('explain='+(window.__D_EXPLAIN? Object.keys(window.__D_EXPLAIN).length : 'none'));
    out.push('know='+(window.__D_KNOW? Object.keys(window.__D_KNOW).length : 'none'));
    out.push('views='+document.querySelectorAll('.view').length);
    out.push('title='+document.title.slice(0,40));
    var nav=performance.getEntriesByType('navigation')[0];
    if(nav) out.push('load='+Math.round(nav.loadEventEnd||0)+'ms dom='+Math.round(nav.domContentLoadedEventEnd||0)+'ms transfer='+Math.round((nav.transferSize||0)/1024)+'KB');
  }catch(e){ out.push('ERR '+e.message); }
  return JSON.stringify({ok:out,fail:[],err:null});
})()