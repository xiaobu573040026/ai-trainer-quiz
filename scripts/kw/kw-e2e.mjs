import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const NODE="C:/Program Files/nodejs/node.exe";
const html=process.argv[2]||"人工智能训练师三级刷题系统-2026广东.html";
fs.mkdirSync("preview",{recursive:true});
const runs=[[1240,900,1900],[390,844,2400]];
let totalOk=0,totalFail=0,bad=false;
for(const [W,H,SH] of runs){
  const png=path.join("preview","ui-kw-e2e-"+W+".png");
  const p=spawnSync(NODE,[path.join("tools","cdp_act.mjs"),html,"?v=kwe2e",png,String(W),String(H),String(SH),path.join("tools","kw-assert.js")],{encoding:"utf8"});
  if(p.status!==0){ console.error("CDP exit "+p.status,p.stdout,p.stderr); bad=true; continue; }
  let out="";
  try{ out=fs.readFileSync(png+".txt","utf8"); }catch(e){ console.error("missing result "+png+".txt"); bad=true; continue; }
  let R; try{ R=JSON.parse(out); }catch(e){ console.error("bad json",out.slice(0,200)); bad=true; continue; }
  console.log("["+W+"px] OK "+R.ok.length+" / FAIL "+R.fail.length);
  R.ok.forEach(function(x){ console.log("  PASS "+x); });
  R.fail.forEach(function(x){ console.log("  FAIL "+x); });
  if(R.err){ console.log("  ERR "+String(R.err).split("\n").slice(0,3).join(" | ")); bad=true; }
  totalOk+=R.ok.length; totalFail+=R.fail.length;
  try{ fs.rmSync(png+".txt",{force:true}); }catch(e){}
}
console.log("SUMMARY OK "+totalOk+" / FAIL "+totalFail);
process.exitCode=(totalFail||bad)?1:0;
