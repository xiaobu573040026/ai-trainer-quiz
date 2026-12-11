/* 手机布局断言（跟理论页同一套：顶栏 ☰ + 单行可横滚页签 + 正文单列满宽；左栏是抽屉，右栏就地铺开）。
   390 宽验行为、1240 宽验桌面不受影响。 */
(async function () {
  var ok = [], fail = [], stage = 'init';
  function chk(name, cond, info) { (cond ? ok : fail).push(name + (info === undefined ? '' : ' [' + info + ']')); }
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var api = window.__opsApi, W = window.innerWidth, body = document.body;
  function box(el) { if (!el) return { w: 0, l: 0, r: 0, h: 0, disp: 'none', pos: '' }; var b = el.getBoundingClientRect(), cs = getComputedStyle(el); return { w: Math.round(b.width), l: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height), disp: cs.display, pos: cs.position }; }
  try {
    stage = 'api'; chk('api-exists', !!api);
    if (!api) return { ok: ok, fail: fail, stage: stage, W: W };
    var side = document.querySelector('.side'), mask = document.querySelector('.mdraw-mask'), nav = document.querySelector('.op-nav');

    if (W > 760) {
      stage = 'desktop';
      chk('desktop-hamburger-hidden', box(document.getElementById('openSide')).disp === 'none');
      chk('desktop-mask-hidden', !!mask && getComputedStyle(mask).opacity === '0');
      chk('desktop-side-not-fixed', box(side).pos !== 'fixed', box(side).pos);
      api.open('1.1.1'); api.view('train'); await sleep(120);
      chk('desktop-right-not-fixed', box(document.querySelector('.tr-right')).pos !== 'fixed', box(document.querySelector('.tr-right')).pos);
      chk('desktop-nav-one-row', nav.getBoundingClientRect().height < 60, box(nav).h);
    } else {
      stage = 'header';
      var ham = document.getElementById('openSide');
      chk('hamburger-in-header', !!ham && !!ham.closest('.op-top') && box(ham).w > 0, box(ham).disp);
      chk('nav-single-row', nav.getBoundingClientRect().height <= 52, box(nav).h);
      chk('nav-no-wrap', getComputedStyle(nav).flexWrap === 'nowrap', getComputedStyle(nav).flexWrap);

      stage = 'left-drawer';
      chk('side-hidden-initially', box(side).r <= 0, JSON.stringify(box(side)));
      ham.click(); await sleep(380);
      var sv = box(side);
      chk('left-opens', body.getAttribute('data-mdr') === 'l' && sv.l <= 1 && sv.w <= 333, JSON.stringify(sv));
      chk('left-has-close-head', !!side.querySelector('.mdr-head'));
      chk('mask-visible', getComputedStyle(mask).opacity === '1');
      mask.click(); await sleep(380);
      chk('mask-closes-left', !body.hasAttribute('data-mdr') && box(side).r <= 0);
      ham.click(); await sleep(380);
      var cb = side.querySelector('[data-mdr-close]'); chk('left-close-btn-exists', !!cb);
      if (cb) cb.click(); await sleep(380);
      chk('close-btn-works', !body.hasAttribute('data-mdr'));

      stage = 'train-layout';
      api.open('1.1.1'); api.view('train'); await sleep(180);
      var tr = document.querySelector('.tr-right'), tv = box(tr);
      chk('right-inline-not-fixed', tv.pos === 'static', tv.pos);
      chk('right-fills-screen', tv.r <= W + 1 && tv.w >= W - 40, JSON.stringify(tv));
      chk('right-no-mask-needed', getComputedStyle(mask).opacity === '0');
      var cd = document.querySelector('.tr-right .code'), cdv = cd ? cd.getBoundingClientRect() : null;
      chk('code-fits-view', !!cdv && cdv.right <= W + 1, cdv ? Math.round(cdv.right) : 'none');
      var pre = document.querySelector('.tr-right .code pre');
      chk('code-wrapped', !!pre && pre.scrollWidth <= pre.clientWidth + 1, pre ? pre.scrollWidth + '/' + pre.clientWidth : 'none');
      chk('old-right-btn-gone', box(document.getElementById('openRight')).disp === 'none');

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