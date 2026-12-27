// Navigation smoke test of the actual production build, not a numerical validation.
// Run directly after a build, or through verify-cortex-build.mjs in CI.
import assert from "node:assert/strict";
import {existsSync,mkdtempSync,rmSync} from "node:fs";
import {spawn} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createServer} from "node:net";

const chrome = [process.env.CHROME_BIN, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium"].filter(Boolean).find(existsSync);
assert.ok(chrome, "Chrome is required for the Cortex navigation gate");
assert.ok(existsSync("dist/cortex/index.html"), "Build the site before checking its navigation");
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function port() {
  const server = createServer();
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const value = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return value;
}
async function wait(label, fn, limit=45000) {
  const deadline = Date.now() + limit;
  let last;
  while (Date.now() < deadline) {
    try {const result = await fn(); if (result) return result;} catch (error) {last = error;}
    await sleep(150);
  }
  throw new Error(`Timed out: ${label}${last ? ": " + last.message : ""}`);
}

const http = await port(), debug = await port();
const origin = `http://127.0.0.1:${http}`;
const profile = mkdtempSync(join(tmpdir(), "bts-cortex-navigation-"));
const server = spawn(process.execPath, ["node_modules/astro/astro.js", "preview", "--host", "127.0.0.1", "--port", String(http)], {stdio:["ignore","pipe","pipe"]});
let logs = "";
server.stdout.on("data", chunk => logs += chunk);
server.stderr.on("data", chunk => logs += chunk);
const browser = spawn(chrome, ["--headless=new","--no-sandbox","--disable-dev-shm-usage","--use-angle=swiftshader","--enable-unsafe-swiftshader",`--remote-debugging-port=${debug}`,`--user-data-dir=${profile}`,"about:blank"], {stdio:"ignore"});
let socket;
let spawnError;
for (const child of [server,browser]) child.on("error", error => spawnError = error);
try {
  await wait("production preview",async()=>!spawnError&&(await fetch(origin+"/simulations/")).ok);
  const tab = await wait("Chrome debug page",async()=>!spawnError&&(await (await fetch(`http://127.0.0.1:${debug}/json`)).json()).find(target=>target.type==="page"));
  socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{
    socket.addEventListener("open",resolve,{once:true});
    socket.addEventListener("error",reject,{once:true});
  });
  let counter=0;
  const pending=new Map();
  socket.addEventListener("message",({data})=>{
    const message=JSON.parse(data);
    const request=pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timer);
    message.error ? request.reject(new Error(JSON.stringify(message.error))) : request.resolve(message.result);
  });
  const command=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++counter;
    const timer=setTimeout(()=>{pending.delete(id);reject(new Error(`Chrome command timed out: ${method}`));},10000);
    pending.set(id,{resolve,reject,timer});
    socket.send(JSON.stringify({id,method,params}));
  });
  const evaluate=async expression=>{
    const result=await command("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
    return result.result.value;
  };
  await command("Page.enable");
  await command("Runtime.enable");
  await command("Emulation.setDeviceMetricsOverride",{width:1440,height:1030,deviceScaleFactor:1,mobile:false});
  const q=selector=>`document.querySelector(${JSON.stringify(selector)})`;
  const drive=q(".cx-controls select");
  const lab=q(".cortex-lab");
  const hydrated=`!!${q('astro-island[component-url*="CortexWorkspace"]:not([ssr])')}`;
  const mode=(value,stage="experiment")=>`${drive}?.value===${JSON.stringify(value)} && ${lab}?.dataset.operation===${JSON.stringify(stage)}`;
  const cortex=async(route,predicate,pathname="/cortex/")=>{
    await command("Page.navigate",{url:origin+route});
    await wait(route,()=>evaluate(`location.pathname===${JSON.stringify(pathname)} && ${hydrated} && (${predicate})`));
    console.log("Cortex browser navigation:",route);
  };
  // Direct URLs must select actual hydrated controls, not merely render the SSR shell.
  const population=`${drive}?.value==="point" && !!${q("#cx-population")}`;
  await cortex("/cortex/?mode=population",population);
  await cortex("/cortex/population/",population,"/cortex/population/");
  await cortex("/cortex/?field=finite-disk",mode("disk"));
  for (const value of ["stim","record","selectivity"]) await cortex("/cortex/?mode="+value,mode(value));
  await cortex("/cortex/?mode=verification",mode("selectivity","verify"));
  await cortex("/simulations/crystal-palace/fields/?mode=record",mode("record"));
  await cortex("/cortex/#electrophysiology",
    `location.hash==="#electrophysiology" && [...document.querySelectorAll("#cx-response button")].some(button=>button.textContent==="Electrophysiology" && button.getAttribute("aria-pressed")==="true")`);
  await cortex("/cortex/#references",`location.hash==="#references" && !!${q("#references .cx-ref-tabs")}`);
  await evaluate(`${q('nav[aria-label="Experiment documentation"] a[href="#methods"]')}.click(); true`);
  await wait("internal Methods navigation",()=>evaluate(`location.hash==="#methods" && !!${q('#references .cx-ref-tabs a[href="#methods"][aria-current="page"]')} && !!${q("#references .cx-ref-book article")}`));

  // The directory presents one link. Experimental methods remain one level down.
  await command("Page.navigate",{url:origin+"/simulations/"});
  await wait("simulations directory",()=>evaluate(`location.pathname==="/simulations/" && !!${q('a[href="/cortex/"]')}`));
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('a[href]')].map(a=>new URL(a.href)).filter(u=>u.origin===location.origin&&u.pathname.startsWith("/cortex/")).map(u=>u.pathname+u.search+u.hash)`),["/cortex/"]);
  await evaluate(`${q('a[href="/simulations/neuron-selectivity/"]')}.click(); true`);
  await wait("Single-Neuron Control",()=>evaluate(`location.pathname==="/simulations/neuron-selectivity/" && !!${q('a[href="./methods/"]')}`));
  await evaluate(`${q('a[href="./methods/"]')}.click(); true`);
  await wait("Experimental stimulation methods",()=>evaluate(`location.pathname==="/simulations/neuron-selectivity/methods/" && document.title.includes("Experimental stimulation methods")`));
  console.log("Cortex navigation and nested Experimental stimulation methods passed.");
} catch(error) {
  throw new Error(`${error.message}${spawnError ? "\n" + spawnError.message : ""}\n${logs.slice(-2500)}`, {cause:error});
} finally {
  socket?.close();
  browser.kill("SIGTERM");
  server.kill("SIGTERM");
  await sleep(200);
  rmSync(profile,{recursive:true,force:true});
}
