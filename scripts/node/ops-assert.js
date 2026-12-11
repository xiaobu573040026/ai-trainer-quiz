(async function(){
  var ok=[], fail=[], stage='start';
  function T(n,c,d){ (c?ok:fail).push(n+(d!==undefined?' ['+d+']':'')); }
  try{
    stage='api';
    var api = window.__opsApi;
    T('api-exists', !!api);
    if(!api) return {ok:ok,fail:fail,err:'no api',boot:window.__bootErr||null};
    var S = api.state(), B = api.bank();
    stage='counts';
    T('bank-40', B.length===40, B.length);
    T('mods-8', api.mods().length===8, api.mods().length);

    stage='bank-render';
    api.view('bank');
    var cards = document.querySelectorAll('#bankGrid .qcard');
    T('bank-cards-40', cards.length===40, cards.length);
    T('side-mods', document.querySelectorAll('#side .moditem[data-mod]').length, document.querySelectorAll('#side .moditem[data-mod]').length);

    stage='search';
    var qs = document.getElementById('qSearch');
    qs.value='缺失值'; qs.dispatchEvent(new Event('input'));
    var n1 = document.querySelectorAll('#bankGrid .qcard').length;
    T('search-narrow', n1>0 && n1<40, n1);
    qs.value=''; qs.dispatchEvent(new Event('input'));

    stage='mod-filter';
    var mm = document.querySelector('#side .moditem[data-mod="1.1"]');
    T('mod-item-exists', !!mm);
    if(mm){ mm.click(); T('mod-filter-5', document.querySelectorAll('#bankGrid .qcard').length===5, document.querySelectorAll('#bankGrid .qcard').length); }
    document.querySelector('#side .moditem[data-mod=""]').click();

    stage='open-train';
    api.open('1.1.1');
    T('train-view', document.getElementById('view-train').classList.contains('on'));
    T('train-title', document.querySelector('.tr-top h2').textContent.indexOf('智能医疗')>=0, document.querySelector('.tr-top h2').textContent.slice(0,12));
    T('rubric-14', document.querySelectorAll('#rbList .rbrow').length===14, document.querySelectorAll('#rbList .rbrow').length);
    T('subs-3', document.querySelectorAll('#subList .subrow').length===3, document.querySelectorAll('#subList .subrow').length);
    T('deliv-ipynb', document.getElementById('trainHost').textContent.indexOf('1.1.1.ipynb')>=0);
    T('deliv-shots', document.getElementById('trainHost').textContent.indexOf('1.1.1-1')>=0);

    stage='timer';
    var t0 = document.getElementById('trTimer').textContent;
    document.getElementById('trStart').click();
    await new Promise(function(r){ setTimeout(r,1200); });
    var t1 = document.getElementById('trTimer').textContent;
    T('timer-runs', t0!==t1, t0+'->'+t1);
    document.getElementById('trStart').click();

    stage='rubric-fill';
    document.querySelectorAll('#rbList .rbscore').forEach(function(i,n){ i.value = n<10? i.max : 0; i.dispatchEvent(new Event('input')); });
    var sum = +document.getElementById('rbSum').textContent;
    var exSum = 0; Array.prototype.slice.call(document.querySelectorAll('#rbList .rbscore')).slice(0,10).forEach(function(i){ exSum += +i.max; });
    T('rb-sum', sum===exSum, sum+' vs '+exSum);

    stage='submit';
    document.querySelectorAll('#subList .subrow')[0].click();
    document.getElementById('trSubmit').click();
    var r = api.rec('1.1.1');
    T('log-written', !!r && r.count===1, r?r.count:null);
    T('log-score', r && r.last.score===sum, r&&r.last.score);
    T('log-subs', r && r.subs && Object.keys(r.subs).length===1, r? Object.keys(r.subs||{}).length : null);

    stage='bank-best';
    api.view('bank');
    var c2 = document.querySelectorAll('#bankGrid .qcard')[0];
    T('card-shows-best', c2.textContent.indexOf('最佳')>=0, c2.textContent.slice(-24));

    stage='weak';
    api.open('1.1.2');
    document.querySelectorAll('#rbList .rbscore').forEach(function(i){ i.value=0; i.dispatchEvent(new Event('input')); });
    document.getElementById('trSubmit').click();
    var r2 = api.rec('1.1.2');
    T('weak-zero', r2 && r2.last.pct===0, r2&&r2.last.pct);
    api.view('bank');
    var sw = document.querySelector('#side .moditem[data-st="weak"]');
    T('weak-item', !!sw);
    if(sw){ sw.click(); T('weak-filter-1', document.querySelectorAll('#bankGrid .qcard').length===1, document.querySelectorAll('#bankGrid .qcard').length); }
    document.querySelector('#side .moditem[data-st=""]').click();

    stage='mock';
    api.view('mock');
    var bs = document.getElementById('mkStart');
    T('mock-start-btn', !!bs);
    bs.click();
    T('mock-running', !!(api.state().mock && api.state().mock.startedAt));
    var o1 = document.querySelector('[data-mkopen="1.1.1"]');
    T('mock-open-btn', !!o1);
    o1.click();
    var ins = document.querySelectorAll('.mkin[data-code="1.1.1"]');
    T('mock-rubric-14', ins.length===14, ins.length);
    ins.forEach(function(i){ i.value = i.max; i.dispatchEvent(new Event('input')); });
    document.querySelector('[data-mksave="1.1.1"]').click();
    var d = api.state().mock.done['1.1.1'];
    T('mock-saved', d && d.score===25, d?d.score:null);
    T('mock-timer', !!document.getElementById('mkTimer'));

    stage='log';
    api.view('log');
    T('log-stats-4', document.querySelectorAll('#logHost .stat').length===4, document.querySelectorAll('#logHost .stat').length);
    T('log-avg', /平均得分率/.test(document.getElementById('logHost').textContent));
    T('log-rows', document.querySelectorAll('#logHost table.tb tbody tr').length>=2, document.querySelectorAll('#logHost table.tb tbody tr').length);

    stage='ovf';
    var ovf = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    T('no-overflow', !ovf, document.documentElement.scrollWidth+'/'+document.documentElement.clientWidth);
  }catch(e){
    return {ok:ok, fail:fail, err:String((e&&e.stack)||e).slice(0,600), stage:stage};
  }
  return {ok:ok, fail:fail, stage:'done'};
})()