// Headless Chrome over raw CDP, no packages. Usage: node tests/drive.mjs <outdir> [scenario.js]
// The scenario file exports default async ({ev,shot,key,sleep}) => {...}
import {spawn} from 'node:child_process';import {writeFileSync,mkdtempSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const [out,scn]=process.argv.slice(2),root=resolve(import.meta.dirname,'..'),port=9300+Math.floor(Math.random()*500),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const chrome=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const p=spawn(chrome,['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${mkdtempSync(join(tmpdir(),'hj-'))}`,...(process.env.GPU?['--use-angle=d3d11','--ignore-gpu-blocklist']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']),'--renderer-process-limit=1','--mute-audio','--window-size=1280,720','about:blank'],{stdio:'ignore'});
let code=0;try{let tabs;for(let i=0;i<50;i++){try{tabs=await(await fetch(`http://127.0.0.1:${port}/json`)).json();if(tabs.some(t=>t.type==='page'))break;}catch{}await sleep(200);}
 const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const wait=new Map(),errs=globalThis.ERRS=[];
 ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){wait.get(d.id)?.(d);wait.delete(d.id);}else if(d.method==='Runtime.exceptionThrown'){const x=d.params.exceptionDetails;errs.push((x.exception?.description||x.text)+` @${x.url?.split('/').pop()}:${x.lineNumber+1}`);}else if(d.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(d.params.type))errs.push(d.params.args.map(a=>a.value).join(' '));};
 const send=(method,params={})=>new Promise(r=>{wait.set(++id,r);ws.send(JSON.stringify({id,method,params}));});
 const ev=async s=>{const r=await send('Runtime.evaluate',{expression:s,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw new Error(r.result.exceptionDetails.exception?.description||'eval failed: '+s.slice(0,80));return r.result?.result?.value;};
 const shot=async n=>{const r=await send('Page.captureScreenshot',{format:'jpeg',quality:82});writeFileSync(join(out,n+'.jpg'),Buffer.from(r.result.data,'base64'));};
 const key=(c,down=true)=>ev(`window.dispatchEvent(new KeyboardEvent('${down?'keydown':'keyup'}',{code:'${c}',bubbles:true}))`);
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:process.env.URL||pathToFileURL(join(root,'index.html')).href+'?debug=1'});const ready=async()=>{await sleep(800);for(let i=0;i<120;i++){try{if(await ev('typeof __g==="function"')){await sleep(2600);return;}}catch{}await sleep(500);}throw new Error('page never became ready');};await ready();
 await (await import(pathToFileURL(resolve(scn)).href)).default({ev,shot,key,sleep,errs,ready});
 if(errs.length){console.log('PAGE ERRORS:\n'+[...new Set(errs)].slice(0,8).join('\n'));code=1;}else console.log('no page errors');
}catch(e){console.log('FAILED',e.message,globalThis.ERRS);code=1;}finally{p.kill();process.exit(code);}
