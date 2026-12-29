// Walks one repair by typing, saves a still of each screen, and checks that nothing overlaps. node tests/walk.mjs [phone|desk] [url] [out]
import {chromium} from 'playwright-core';import {mkdirSync,mkdtempSync,existsSync,rmSync} from 'node:fs';
const [size='desk',url='http://localhost:8799',out=mkdtempSync('/tmp/htp-s-'),only='']=process.argv.slice(2);mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--mute-audio','--use-angle=metal','--enable-gpu'],channel:existsSync(chromium.executablePath())?undefined:'chrome'});
const c=await b.newContext(size==='phone'?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
const p=await c.newPage(),bad=[];p.on('pageerror',e=>bad.push('error '+e.message));p.on('console',m=>['error','warning'].includes(m.type())&&!/WebGL|GPU stall/.test(m.text())&&bad.push(m.text().slice(0,200)));
let n=0;const shot=async name=>{await p.waitForTimeout(1100);
 const o=await p.evaluate(()=>{const r=e=>{const b=e.getBoundingClientRect();return {n:e.id||e.className||e.textContent.slice(0,20),t:e.textContent.trim().slice(0,24),l:b.left,r:b.right,a:b.top,b:b.bottom}},seen=e=>e.getClientRects().length&&+getComputedStyle(e).opacity>.05;
  const top=[...document.querySelectorAll('.live #talking,.live #case,.live #ways,.live #bar,.live .tag,#mark,#join,#steps,.home #test h2,.home .tag')].filter(seen).map(r),x=[];
  for(let i=0;i<top.length;i++)for(let j=i+1;j<top.length;j++){const a=top[i],b=top[j];if(a.n==='talking'&&b.n==='bar'&&innerWidth<860)continue;if(Math.min(a.r,b.r)-Math.max(a.l,b.l)>2&&Math.min(a.b,b.b)-Math.max(a.a,b.a)>2)x.push(a.t+' x '+b.t)}
  for(const e of document.querySelectorAll('button,p,h1,h2,h3,b,span'))if(seen(e)&&!e.closest('#steps')&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline')x.push('wide '+e.textContent.slice(0,30));
  if(document.documentElement.scrollWidth>innerWidth+1)x.push('page scrolls sideways');const t=document.querySelector('#talking');if(t&&seen(t)&&t.scrollHeight>t.clientHeight+3)x.push('panel scrolls '+t.scrollHeight+'/'+t.clientHeight);return x});
 if(o.length)bad.push(name+': '+o.join(' | '));await p.screenshot({path:`${out}/${size}-${String(++n).padStart(2,'0')}-${name}.png`,fullPage:name==='home'})};
const ver=()=>p.evaluate(()=>document.querySelector('#say')?.textContent||'');
const say=async t=>{const was=await ver();await p.fill('#words',t);await p.press('#words','Enter');await p.waitForFunction(w=>document.querySelector('#say')?.textContent!==w,was,{timeout:12000}).catch(()=>bad.push('no answer to '+t))};
const tap=async s=>{const was=await ver();await p.click(s);await p.waitForFunction(w=>document.querySelector('#say')?.textContent!==w,was,{timeout:6000}).catch(()=>bad.push('no change on '+s))};
export {p,say,tap,shot,bad};
await p.goto(url);await p.waitForTimeout(2500);await shot('home');
await p.click('.tag[data-part=depth]');await shot('home-wrong');await p.click('#retry');await p.waitForTimeout(2600);await shot('home-right');
await p.click('#type');await p.waitForSelector('#say');await shot('start');
await say('my kitchen cupboard door is crooked, it rubs the one next to it at the top');await shot('question');
await say("no, the hinges are solid and it's the same height as the others");await shot('narrowed');
for(let i=0;i<4&&(await p.getAttribute('body','data-phase'))==='ask';i++)await tap(/wider/.test(await ver())?'[data-act=yes]':'[data-act=no]');
await shot('cause');await tap('[data-act=yes]');await shot('find');
await say("I'm on the back one");await shot('stopped');
await say("okay the front screw, nearest the door");await shot('turn');
await p.click('[data-way=wrong]');await shot('mistake');
await tap('[data-back]');await tap('[data-act=why]');await tap('[data-act=yes]');await shot('check');await tap('[data-act=no]');await shot('whats-left');await tap('[data-act=still]');await tap('[data-act=yes]');await tap('[data-act=yes]');await p.waitForTimeout(2800);await shot('done');
await p.click('#join');await p.waitForTimeout(400);await shot('share');
if(size==='phone'){await p.goto(url+'/call#12345');await shot('call')}
await p.goto(url+'/manual.html');await shot('manual');await p.goto(url+'/photo.html');await shot('photo');
console.log(size,n+' stills',bad.length?bad.join('\n'):'nothing overlaps');await b.close();
// Without an OUT folder, a clean run deletes its own pictures. A failed run keeps them.
if(!process.argv[4]&&!bad.length)rmSync(out,{recursive:true,force:true});else console.log('pictures in',out);
