/* 手机左右抽屉断言：390 宽验行为、1240 宽验桌面不受影响。
   由 tools/mdr-e2e.mjs 经 cdp_act.mjs 注入；返回 {ok:[],fail:[],err,stage,W}。 */
(async function () {
  var ok = [], fail = [], stage = 'init';
  function chk(name, cond, info) { (cond ? ok : fail).push(name + (info === undefined ? '' : ' [' + info + ']')); }
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var api = window.__opsApi, W = window.innerWidth, body = document.body;
  function vis(el) { if (!el) return { w: 0, l: 0, r: 0, disp: 'none', pos: '' }; var b = el.getBoundingClientRect(), cs = getComputedStyle(el); return { w: Math.round(b.width), l: Math.round(b.left), r: Math.round(b.right), disp: cs.display, pos: cs.position }; }
  try {
    stage = 'api'; chk('api-exists', !!api);
    if (!api) return { ok: ok, fail: fail, stage: stage, W: W };
    var side = document.querySelector('.side'), mask = document.querySelector('.mdraw-mask');

    if (W > 760) {
      stage = 'desktop';
      chk('desktop-left-btn-hidden', vis(document.getElementById('openSide')).disp === 'none');
      chk('desktop-mask-hidden', !!mask && getComputedStyle(mask).opacity === '0');
      chk('desktop-side-not-fixed', vis(side).pos !== 'fixed', vis(side).pos);
      api.open('1.1.1'); api.view('train'); await sleep(120);
      chk('desktop-right-btn-hidden', vis(document.getElementById('openRight')).disp === 'none');
      chk('desktop-tr-right-not-fixed', getComputedStyle(document.querySelector('.tr-right')).position !== 'fixed');
    } else {
      stage = 'left-drawer';
      chk('side-hidden-initially', vis(side).r <= 0, JSON.stringify(vis(side)));
      document.getElementById('openSide').click(); await sleep(360);
      var sv = vis(side);
      chk('left-opens', body.getAttribute('data-mdr') === 'l' && sv.l <= 1 && sv.w <= 333, JSON.stringify(sv));
      chk('left-has-close-head', !!side.querySelector('.mdr-head'));
      chk('mask-visible', getComputedStyle(mask).opacity === '1');
      mask.click(); await sleep(360);
      chk('mask-closes-left', !body.hasAttribute('data-mdr') && vis(side).r <= 0);
      document.getElementById('openSide').click(); await sleep(360);
      var cb = side.querySelector('[data-mdr-close]'); chk('left-close-btn-exists', !!cb);
      if (cb) cb.click(); await sleep(360);
      chk('close-btn-works', !body.hasAttribute('data-mdr'));

      stage = 'right-drawer';
      api.open('1.1.1'); api.view('train'); await sleep(160);
      var rb = document.getElementById('openRight');
      chk('train-drawer-btn-visible', !!rb && vis(rb).w > 0);
      if (rb) rb.click(); await sleep(360);
      var tr = document.querySelector('.tr-right'), tv = vis(tr);
      chk('right-opens', body.getAttribute('data-mdr') === 'r' && tv.r <= W + 1 && tv.l >= 0 && tv.w <= Math.min(430, W) + 1, JSON.stringify(tv));
      chk('right-has-close-head', !!tr.querySelector('.mdr-head'));
      stage = 'code-in-drawer';
      var cd = document.querySelector('.tr-right .code'), cdv = cd ? cd.getBoundingClientRect() : null;
      chk('code-fits-in-drawer', !!cdv && cdv.right <= W + 1, cdv ? Math.round(cdv.right) : 'none');
      var pre = document.querySelector('.tr-right .code pre');
      chk('code-wrapped', !!pre && pre.scrollWidth <= pre.clientWidth + 1, pre ? pre.scrollWidth + '/' + pre.clientWidth : 'none');
      var rcb = tr.querySelector('[data-mdr-close]'); if (rcb) rcb.click(); await sleep(320);
      chk('right-closes', !body.hasAttribute('data-mdr'));

      stage = 'log-table';
      api.view('log'); await sleep(140);
      chk('log-td-labeled', document.querySelectorAll('#logHost table.tb td[data-l]').length > 0, document.querySelectorAll('#logHost table.tb td[data-l]').length);
      var lt = document.querySelector('#logHost table.tb');
      chk('log-table-fits', !!lt && lt.getBoundingClientRect().right <= W + 1, lt ? Math.round(lt.getBoundingClientRect().right) : 'none');
    }

    stage = 'no-hscroll';
    var sw = {};
    ['bank', 'train', 'mock', 'log', 'learn', 'guide'].forEach(function (v) { api.view(v); sw[v] = document.documentElement.scrollWidth; });
    chk('no-horizontal-scroll', Object.keys(sw).every(function (k) { return sw[k] <= W + 1; }), JSON.stringify(sw));
  } catch (e) {
    return { ok: ok, fail: fail, err: String((e && e.stack) || e), stage: stage, W: W };
  }
  return { ok: ok, fail: fail, stage: 'done', W: W };
})()