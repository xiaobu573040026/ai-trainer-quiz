import fs from 'node:fs';
const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';

/* 小元素保留小号：角标、图例、导航、侧栏、图谱标签 */
const KEEP=[
  '.kg-a text','.kg-w text','.legend','.wn','.badge','.pill','.pill-n','.side-h','.side-h .cnt',
  '.trap-tag','.gn','.b-no','.ov-n','.hdr-seg','#modeSeg','.op-nav','.chip','.moditem .n',
  '.sidebar','.side','.src-card','.ver-card','.fb-src','.code-bar','.tb.ansrb'
];
const MAP={'9':'11','10':'11.5','10.5':'12','11':'12.5','11.5':'13','12':'13.5','12.3':'13.5','12.4':'13.5','12.5':'14','12.8':'14','13':'14.5','13.2':'15','13.5':'15','14':'15.5'};

function bump(css){
  let changed=0;
  const out=css.replace(/([^{}]+)\{([^{}]*)\}/g, function(all, sel, body){
    const s=sel.trim().replace(/\s+/g,' ');
    if(KEEP.some(function(k){ return s.indexOf(k)>=0; })) return all;
    const nb=body.replace(/font-size\s*:\s*([\d.]+)px/g, function(m,v){
      const nv=MAP[v];
      if(!nv){ return m; }
      changed++;
      return 'font-size:'+nv+'px';
    });
    return nb===body? all : all.replace(body, nb);
  });
  return {out:out, changed:changed};
}

for(const f of ['人工智能训练师三级刷题系统-2026广东.html','人工智能训练师三级实操训练系统-2026广东.html']){
  const P=ROOT+'/'+f;
  let h=fs.readFileSync(P,'utf8');
  const s=h.indexOf('<style>')+7;
  const e=h.lastIndexOf('</style>');
  const css=h.slice(s,e);
  const r=bump(css);
  if(r.changed===0){ console.log(f,'no change'); continue; }
  const nh=h.slice(0,s)+r.out+h.slice(e);
  fs.copyFileSync(P, P+'.bak-readable');
  fs.writeFileSync(P+'.tmp', nh, 'utf8');
  const chk=fs.readFileSync(P+'.tmp','utf8');
  if(chk.indexOf('</html>')<0) throw new Error('html broken '+f);
  if((chk.match(/font-size/g)||[]).length !== (h.match(/font-size/g)||[]).length) throw new Error('font-size count changed '+f);
  fs.renameSync(P+'.tmp',P);
  console.log(f,'font-size bumped:', r.changed, 'bytes', h.length,'->',chk.length);
}
