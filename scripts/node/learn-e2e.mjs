/* 实操训练系统「学习页 + 三档训练」端到端回归：CDP 驱动真实 Chrome，点真实按钮切页签与档位。
   用法: node tools/learn-e2e.mjs [htmlPath]
   依赖: tools/cdp_act.mjs、tools/learn-assert.js
   跑两个宽度（1240 桌面 / 390 手机），任何一个宽度有 FAIL 即退出码 1。 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const NODE = "C:/Program Files/nodejs/node.exe";
const html = process.argv[2] || "人工智能训练师三级实操训练系统-2026广东.html";
fs.mkdirSync("preview", { recursive: true });

const runs = [[1240, 900], [390, 844]];
let totalOk = 0, totalFail = 0, bad = false;
for (const [W, H] of runs) {
  const png = path.join("preview", "ui-learn-e2e-" + W + ".png");
  const p = spawnSync(NODE, [path.join("tools", "cdp_act.mjs"), html, "?v=learne2e", png, String(W), String(H), String(H + 500), path.join("tools", "learn-assert.js")], { encoding: "utf8" });
  if (p.status !== 0) { console.error("CDP 退出码 " + p.status, p.stdout, p.stderr); bad = true; continue; }
  let out = "";
  try { out = fs.readFileSync(png + ".txt", "utf8"); } catch (e) { console.error("结果文件缺失 " + png + ".txt"); bad = true; continue; }
  const R = JSON.parse(out);
  console.log("[" + W + "px] OK " + R.ok.length + " / FAIL " + R.fail.length + (R.stage ? ("  stage=" + R.stage) : ""));
  R.ok.forEach(function (x) { console.log("  PASS " + x); });
  R.fail.forEach(function (x) { console.log("  FAIL " + x); });
  if (R.err) { console.log("  ERR  " + String(R.err).split("\n").slice(0, 3).join(" | ")); bad = true; }
  totalOk += R.ok.length; totalFail += R.fail.length;
  try { fs.rmSync(png + ".txt", { force: true }); } catch (e) {}
}
console.log("SUMMARY OK " + totalOk + " / FAIL " + totalFail);
process.exitCode = (totalFail || bad) ? 1 : 0;
