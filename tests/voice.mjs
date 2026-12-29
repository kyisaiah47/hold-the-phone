// One whole repair by voice in a real browser, silent on this computer. The caller is a synthetic voice fed in as the microphone.
// node tests/voice.mjs [script] [url] [out] [desk|phone]   Add FILM=1 to record picture and sound.
import {chromium} from 'playwright-core';import {mkdirSync,mkdtempSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';import {execFileSync as sh} from 'node:child_process';import {scripts} from './callers.mjs';
const [name='toilet',url='http://localhost:8799',out=mkdtempSync('/tmp/htp-voice-'),size='desk']=process.argv.slice(2),S=scripts[name],film=!!process.env.FILM,noise=+(process.env.NOISE||0);mkdirSync(out+'/clips',{recursive:true});
const clip=t=>{const f=`${out}/clips/${t.toLowerCase().replace(/[^a-z]+/g,'-').slice(0,70)}.wav`;if(!existsSync(f)){sh('say',['-v',process.env.CALLER||'Samantha','-r','185','--data-format=LEI16@24000','-o',f,t])}return f};
const W=size==='phone'?{width:390,height:844}:{width:1440,height:900};
const b=await chromium.launch({args:['--mute-audio','--use-angle=metal','--enable-gpu','--autoplay-policy=no-user-gesture-required'],channel:existsSync(chromium.executablePath())?undefined:'chrome'});
const c=await b.newContext({viewport:W,deviceScaleFactor:size==='phone'?2:film?1.3334:1,isMobile:size==='phone',hasTouch:size==='phone'}),p=await c.newPage(),bad=[],rows=[];
p.on('pageerror',e=>bad.push('error '+e.message));p.on('console',m=>m.type()==='error'&&bad.push(m.text().slice(0,160)));
await p.addInitScript(noise=>{const T=window.__t={out:[],caller:[]};let M,D;
 const b64=b=>{const x=b.getChannelData(0),i=new Int16Array(x.length);for(let k=0;k<x.length;k++)i[k]=x[k]*32767;let s='';const u=new Uint8Array(i.buffer);for(let k=0;k<u.length;k+=32768)s+=String.fromCharCode(...u.subarray(k,k+32768));return btoa(s)};
 navigator.mediaDevices.getUserMedia=async()=>{M=new AudioContext();await M.resume();D=M.createMediaStreamDestination();if(noise){const n=M.createBufferSource(),q=M.createBuffer(1,M.sampleRate*3,M.sampleRate),d=q.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*noise;n.buffer=q;n.loop=true;n.connect(D);n.start()}return D.stream};
 const P=AudioBufferSourceNode.prototype,s0=P.start,x0=P.stop;
 P.start=function(...a){if(this.context!==M){this.__r={at:Date.now(),len:this.buffer.duration,rate:this.buffer.sampleRate,pcm:b64(this.buffer)};T.out.push(this.__r)}return s0.apply(this,a)};
 P.stop=function(...a){if(this.__r){const l=(Date.now()-this.__r.at)/1000;if(l<this.__r.len)this.__r.cut=l}return x0.apply(this,a)};
 window.__say=async(b,text)=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0)),q=await M.decodeAudioData(u.buffer),n=M.createBufferSource();n.buffer=q;n.connect(D);const r={at:Date.now(),len:q.duration,text};T.caller.push(r);n.start();await new Promise(ok=>n.onended=ok);return Date.now()};
},noise);
let frames=[],cdp;if(film){cdp=await c.newCDPSession(p);rmSync(out+'/f',{recursive:true,force:true});mkdirSync(out+'/f');let i=0;cdp.on('Page.screencastFrame',e=>{const f=`${out}/f/${String(i++).padStart(5,'0')}.jpg`;writeFileSync(f,Buffer.from(e.data,'base64'));frames.push([e.metadata.timestamp,f]);cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})})}
const state=()=>p.evaluate(()=>({say:document.querySelector('#say')?.innerText.replace(/\s+/g,' '),phase:document.body.dataset.phase,mode:document.querySelector('#bar').dataset.mode,you:document.querySelector('#you')?.innerText,n:window.__t.out.length,slip:document.body.classList.contains('slip')}));
const idle=async(ms=600)=>{let q=0;for(let i=0;i<400;i++){const m=(await state()).mode;q=m==='listen'?q+100:0;if(q>=ms)return;await p.waitForTimeout(100)}bad.push('never went quiet, '+JSON.stringify(await state()))};
let read;p.on('websocket',w=>w.on('framereceived',f=>{if(typeof f.payload==='string'&&f.payload.includes('"read"'))try{read=JSON.parse(f.payload).read||read}catch{}}));
let t0=Date.now();
try{await p.goto(url);await p.waitForTimeout(film?3500:1500);if(film){t0=Date.now();await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:1920,maxHeight:1200})}
 await p.waitForTimeout(film?1500:0);await p.click('#talk');await p.waitForFunction(()=>document.querySelector('#bar').dataset.mode==='speak',null,{timeout:12000});
 for(const L of S){
  if(L.tap){await idle();await p.click(L.tap);await p.waitForTimeout(500);continue}
  if(L.cut){await p.waitForFunction(()=>document.querySelector('#bar').dataset.mode==='speak',null,{timeout:9000});await p.waitForTimeout(L.cut)}else await idle(film?800:400);
  const was=await state(),end=await p.evaluate(([b,t])=>window.__say(b,t),[readFileSync(clip(L.say)).toString('base64'),L.say]);
  await p.waitForFunction(end=>window.__t.out.some(x=>x.at>end),end,{timeout:15000}).catch(()=>{throw Error('no answer to: '+L.say)});
  await p.waitForTimeout(350);const now=await state(),o=await p.evaluate(n=>window.__t.out.filter(x=>x.at>n).map(x=>x.at),end),cutAt=L.cut?await p.evaluate(()=>{const T=window.__t,q=T.caller.at(-1),o=T.out.find(x=>x.cut&&x.at<q.at+q.len*1000&&x.at+x.cut*1000>q.at);return o?Math.round(o.at+o.cut*1000-q.at):null}):null;
  const ok=(!L.want||L.want.test(now.say+' '+now.phase))&&(!L.phase||L.phase===now.phase);rows.push({said:L.say,heard:now.you,answer:now.say,ms:(o[0]??0)-end,ok,cutAfter:cutAt,how:`${read?.model} ${read?.ms} ms${read?.early?' early':''}`});if(!ok)bad.push(`"${L.say}" gave "${now.say}" (${now.phase})`);if(L.cut&&cutAt===null)bad.push('did not stop talking when cut off');
  if(process.env.STILLS)await p.screenshot({path:`${out}/${name}-${size}-${rows.length}.png`})}
 await idle(film?1800:300)}catch(e){bad.push('stopped: '+e.message.split('\n')[0])}
const T=await p.evaluate(()=>window.__t).catch(()=>null);if(film){await cdp.send('Page.stopScreencast');}
await b.close();
for(const r of rows)console.log(r.ok?'ok ':'BAD',String(r.ms).padStart(5)+' ms |',r.said,'| heard:',r.heard,'| '+r.answer?.slice(0,130),'|',r.how,r.cutAfter?`| stopped talking ${r.cutAfter} ms after the caller began`:'');
const m=rows.map(r=>r.ms).filter(x=>x>0).sort((a,b)=>a-b);console.log(name,size,'median reply',m[m.length>>1],'ms, slowest',m.at(-1),'ms;',bad.length?'\n  '+bad.join('\n  '):'clean');
writeFileSync(`${out}/${name}-${size}.json`,JSON.stringify({rows,bad,noise},null,1));
if(film&&T){const R=24000,end=Date.now(),mix=new Float32Array(Math.ceil((end-t0)/1000*R)+R);const add=(at,x,rate,len,g)=>{const o=Math.round((at-t0)/1000*R),n=Math.floor(len*R);for(let i=0;i<n;i++){const k=i*rate/R,a=x[k|0];if(a===undefined||o+i<0||o+i>=mix.length)continue;mix[o+i]+=a/32768*g*Math.min(1,(n-i)/200)}};
 for(const o of T.out){const u=Buffer.from(o.pcm,'base64');add(o.at,new Int16Array(u.buffer,u.byteOffset,u.length>>1),o.rate,o.cut??o.len,.95)}
 for(const q of T.caller){const u=readFileSync(clip(q.text)),d=u.indexOf('data')+8,x=new Int16Array(new Uint8Array(u.subarray(d,d+((u.length-d)&~1))).buffer);add(q.at,x,24000,q.len,.85)}
 const pcm=Buffer.alloc(mix.length*2);mix.forEach((v,i)=>pcm.writeInt16LE(Math.max(-1,Math.min(1,v))*32767|0,i*2));writeFileSync(out+'/mix.pcm',pcm);
 const list=frames.map(([t,f],i)=>`file '${f}'\nduration ${Math.max(.001,(frames[i+1]?.[0]??t+1)-t).toFixed(4)}`).join('\n');writeFileSync(out+'/list.txt',list);const lead=Math.max(0,frames[0][0]-t0/1000);
 const w=size==='phone'?780:1920,h=size==='phone'?56:64;sh('magick',['-size',`${w}x${h}`,'xc:#14213d','-fill','white','-font','/System/Library/Fonts/Supplemental/Arial.ttf','-pointsize',size==='phone'?'25':'28','-gravity','center','-annotate','0','The caller here is a computer voice. The app is running live.',out+'/label.png']);
 sh('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',out+'/list.txt','-ss',lead.toFixed(3),'-f','s16le','-ar','24000','-ac','1','-i',out+'/mix.pcm','-i',out+'/label.png','-filter_complex',`[0:v]scale=${w}:-2,fps=30,pad=iw:ih+${h}[v];[v][2:v]overlay=0:H-${h}[o]`,'-map','[o]','-map','1:a','-c:v','libx264','-crf','19','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest',`${out}/${name}-${size}.mp4`]);
 console.log('film',frames.length,'frames')}
// The caller's clips and film frames can be made again. Without an OUT folder, a clean run leaves nothing.
for(const f of ['clips','f','mix.pcm','list.txt','label.png'])rmSync(out+'/'+f,{recursive:true,force:true});
if(!process.argv[4]&&!bad.length&&!film)rmSync(out,{recursive:true,force:true});else console.log('results in',out);
process.exit(bad.length?1:0);
