(function(){
  var bad=[];
  function scan(root, tag){
    var els=root.querySelectorAll('*');
    for(var i=0;i<els.length;i++){
      var el=els[i];
      if(el.offsetParent===null) continue;
      var r=el.getBoundingClientRect();
      if(r.width<1||r.height<1) continue;
      /* 文字溢出：scrollWidth 明显大于 clientWidth，且不是滚动容器 */
      var over = el.scrollWidth - el.clientWidth;
      var cs=getComputedStyle(el);
      if(over>2 && !/(auto|scroll)/.test(cs.overflowX) && (el.childElementCount===0 || el.textContent.trim().length)){
        bad.push({t:'over', tag:el.tagName.toLowerCase(), cls:String(el.className||'').slice(0,28), id:el.id, sw:el.scrollWidth, cw:el.clientWidth, fs:cs.fontSize, txt:(el.textContent||'').trim().slice(0,16)});
      }
      if(bad.length>40) break;
    }
  }
  var views=document.querySelectorAll('.view');
  for(var v=0;v<views.length;v++){
    var b=document.querySelector('#modeSeg [data-view="'+views[v].id.replace('view-','')+'"]');
    if(b) b.click();
    scan(document.querySelector('#main'), views[v].id);
  }
  var b2=document.querySelector('#modeSeg [data-view="kw"]'); if(b2) b2.click();
  return JSON.stringify({ok:[],fail:bad.slice(0,40),err:null});
})()