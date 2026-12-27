import {DurableObject} from 'cloudflare:workers';
import {Brain,SPOKEN} from '../public/shared/brain.js';
import {understand,flat,paidOn} from './ai.js';
import {speak,wav,key} from './voice.js';
import {Ears,FreeEars} from './ears.js';
import lines from './lines.json';
const HOUR=3600e3,known=new Set(lines);
const dial=path=>async apiKey=>{const r=await fetch('https://api.openai.com/v1/realtime'+path,{headers:{Upgrade:'websocket',Authorization:'Bearer '+apiKey}});if(!r.webSocket)throw Error('no socket '+r.status);r.webSocket.accept();return r.webSocket};
const earsLine=dial('?intent=transcription'),voiceLine=dial('?model=gpt-realtime-2.1-mini');
const CODE=/\b(page|call|session|website|web|screen) code\b|\b(what['’]?s|what is|tell me|give me|read me) (the|my|that) (code|five (numbers|digits))\b/i;
// One room per repair call. The call and every open page share this one state.
export class Room extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.sounds=new Map();this.turn=Promise.resolve();
  ctx.blockConcurrencyWhile(async()=>{const d=await ctx.storage.get('d');this.d=d||null;this.brain=new Brain(d?.state)})}
 async open(code,who){if(this.exists())return false;this.d={code,who,at:Date.now(),n:0};this.brain=new Brain();this.brain.hello();await this.save();return true}
 exists(){return !!this.d&&Date.now()-this.d.at<this.life}
 // Two hours, or a day while someone is out buying a part.
 get life(){return (this.brain.s.phase==='hold'||this.brain.s.was==='hold'&&this.brain.s.phase==='paused'?24:2)*HOUR}
 // A caller is remembered by a scrambled code, never by number.
 async claim(caller,known){this.d.caller=caller;this.d.known=known;await this.save()}
 waiting(caller,dropped){return this.exists()&&this.d.caller===caller&&(dropped||this.brain.open)}
 state(){return this.brain.s}
 // A call that joins an empty page brings its repair along.
 async adopt(s){if(this.brain.s.repair||!s?.repair)return;this.brain=new Brain({...s,v:Math.max(s.v,this.brain.s.v)+1});await this.save()}
 async save(){this.d.at=Date.now();this.d.state=this.brain.s;await this.ctx.storage.put('d',this.d);await this.ctx.storage.setAlarm(Date.now()+this.life)}
 async alarm(){for(const w of this.ctx.getWebSockets())w.close(1000,'ended');await this.ctx.storage.deleteAll();this.d=null}
 get meter(){return this.env.METER.get(this.env.METER.idFromName('day'))}
 // Three rungs: paid AI while it is on and within today's limit, then the free model, then plain word matching with buttons and typing.
 async allowed(){let l={};try{l=await this.meter.left(this.d.who)}catch{}
  this.paid=!!l.paid&&paidOn(this.env)&&!!(this.env.OPENAI_API_KEY||this.env.ANTHROPIC_API_KEY);this.free=!!l.free&&!!this.env.AI;
  const was=this.ai;this.ai=this.paid||this.free;for(const w of this.ctx.getWebSockets('talk'))w.serializeAttachment({paid:this.paid,free:this.free});if(was&&!this.ai)for(const w of this.ctx.getWebSockets('talk'))try{w.send(JSON.stringify({type:'info',ai:false}))}catch{}
  return this.paid}
 spend(usd,units){if(usd>0||units>0)this.ctx.waitUntil(this.meter.spend(this.d.who,usd||0,units||0))}
 bill(e){this.spend(e.cost(),e.units?.())}
 async fetch(req){
  const u=new URL(req.url),m=u.pathname.match(/\/say\/(\d+)$/);
  if(m){const s=this.sounds.get(+m[1]);const x=s&&await s;return x?new Response(x,{headers:{'content-type':'audio/wav','cache-control':'no-store'}}):new Response(null,{status:204})}
  if(req.headers.get('Upgrade')!=='websocket'||!this.exists())return new Response('Gone',{status:410});
  const role=u.searchParams.get('role');if(!['page','talk','phone'].includes(role)||this.ctx.getWebSockets().length>7)return new Response('No',{status:403});
  const [a,b]=Object.values(new WebSocketPair());this.ctx.acceptWebSocket(b,[role]);
  // Only one voice at a time, or two devices would talk over each other.
  if(role!=='page')for(const w of this.ctx.getWebSockets())if(w!==b&&!this.ctx.getTags(w).includes('page'))w.close(4001,'another voice joined');
  if(role==='page')b.send(JSON.stringify(this.picture()));this.cast();
  return new Response(null,{status:101,webSocket:a});
 }
 people(){const c={page:0,talk:0,phone:0};for(const w of this.ctx.getWebSockets())if(w.readyState<=1)for(const t of this.ctx.getTags(w))c[t]++;return c}
 picture(extra){return {type:'state',code:this.d.code,people:this.people(),ai:this.ai!==false,...this.brain.view(),...extra}}
 cast(extra){const t=JSON.stringify(extra?.type?extra:this.picture(extra));for(const w of this.ctx.getWebSockets('page'))try{w.send(t)}catch{}}
 voices(){return [...this.ctx.getWebSockets('talk'),...this.ctx.getWebSockets('phone')]}
 // Say the approved lines to whoever is on the line. Fixed lines are recorded already; new ones are spoken and checked.
 say(){
  const s=this.brain.s,V=this.voices();
  const phone=this.ctx.getWebSockets('phone');if(phone.length)this.phone(phone);
  s.say.forEach((token,i)=>{let voice=null;
   if(known.has(token))voice=`/voice/${key(token)}.mp3`;
   else if(this.paid&&this.env.OPENAI_API_KEY&&this.ctx.getWebSockets('talk').length){const id=++this.d.n;voice=`/api/room/${this.d.code}/say/${id}`;
    this.sounds.set(id,speak(token,this.env.OPENAI_API_KEY,{open:voiceLine}).then(x=>{this.spend(x.usd);return wav(x.pcm)}).catch(e=>{this.spend(e.usd||.003);console.log('voice',e.message);return null}));
    if(this.sounds.size>12)this.sounds.delete(this.sounds.keys().next().value)}
   for(const w of this.ctx.getWebSockets('talk'))try{w.send(JSON.stringify({type:'text',token,last:i===s.say.length-1,interruptible:true,turn:s.v,voice}))}catch{}});
 }
 // The phone gets the same lines, plus two things only a caller needs: how to see the part, and that a long wait does not need an open call.
 phone(P){
  const b=this.brain,s=b.s,L=s.say.map(t=>!this.people().page&&SPOKEN[t]||t),told=this.d.told||={},once=(k,line,at)=>{if(!told[k]){told[k]=1;L.splice(at,0,line)}};
  if(s.phase==='cause'&&!this.people().page)once('page','If you want to see the parts, ask me for the page code.',-1);
  if(this.d.known&&s.phase==='step'&&b.step.wait&&L.at(-1)===b.step.ask)once(b.stepId,"You can hang up now and call back when it's time. I'll keep our place.",-1);
  if(this.d.known&&s.phase==='hold'&&b.step.swapTo)once('hold',"You can hang up. I'll keep our place until tomorrow.",L.length);
  // Twilio joins the pieces of one reply as they are, so each needs its own space.
  L.forEach((t,i)=>{const last=i===L.length-1;for(const w of P)try{w.send(JSON.stringify({type:'text',token:last?t:t+' ',last,interruptible:true}))}catch{}});
 }
 async act(f){this.turn=this.turn.then(f).then(async()=>{await this.save();this.cast()}).catch(e=>console.log('turn',e.stack));return this.turn}
 // They paused. Start reading now, and use it only if the finished sentence is the same and nothing else has moved.
 async guess(text){
  const v=this.brain.s.v;if(!text||!this.paid||this.early?.n>3||this.early?.key===v+flat(text))return;
  const e=this.early={key:v+flat(text),n:(this.early?.n||0)+1};e.read=this.allowed().then(ok=>ok?understand(text,this.brain,this.env,{cut:this.cut,hedge:9e9,spare:false}):null).then(m=>{this.spend(m?.usd);return m?.model==='words'?null:m}).catch(()=>null);await e.read;
 }
 async heard(text){
  if(!text)return this.cast({type:'hearing',text:''});text=text.slice(0,400);
  this.cast({type:'hearing',text,done:true});
  return this.act(async()=>{
   if(CODE.test(text)&&this.ctx.getWebSockets('phone').length){this.brain.tell(`Open the website, find Already on a call, and enter ${[...this.d.code].join(', ')}.`);return this.say()}
   const e=this.early;this.early=null;let m=e&&e.key===this.brain.s.v+flat(text)?await Promise.race([e.read,new Promise(r=>setTimeout(r,1800))]):null;const early=!!m;
   if(!m){await this.allowed();
    // Silence on a phone sounds like a dropped line, so a slow answer starts with a short word. It belongs to the same reply.
    const hold=setTimeout(()=>{for(const w of this.ctx.getWebSockets('phone'))try{w.send(JSON.stringify({type:'text',token:'One moment. ',last:false}))}catch{}},1500);
    try{m=await understand(text,this.brain,this.env,{cut:this.cut,allowed:this.paid,spare:this.free})}finally{clearTimeout(hold)}this.spend(m.usd,m.neurons)}this.cut=null;
   if(m.model==='words'&&this.ai&&m.errors.length)console.log('ai',m.errors.join());
   this.brain.hear(text,m);this.brain.s.read={text,intent:m.intent,model:m.model,ms:m.ms,early,blocked:m.blocked.length};this.say();
  });
 }
 async webSocketMessage(ws,raw){
  const role=this.ctx.getTags(ws)[0];
  if(typeof raw!=='string'){if(role!=='talk'||raw.byteLength>96000)return;
   // Cloudflare puts a quiet room to sleep between turns. When sound wakes it, pick up what this line was allowed to use.
   if(this.ai===undefined){const a=ws.deserializeAttachment()||{};this.paid=!!a.paid;this.free=!!a.free;this.ai=this.paid||this.free}if(!this.ai)return;
   if(!this.ears||this.ears.dead||this.ears.paid&&!this.paid)this.listen(ws);if(this.ears.sec>60)this.bill(this.ears);this.ears.sound(raw);return}
  if(raw.length>4000)return;let m;try{m=JSON.parse(raw)}catch{return}
  if(role==='page')return this.page(m);
  if(m.type==='setup'){await this.allowed();if(role==='talk')ws.send(JSON.stringify({type:'info',ai:this.ai}));if(role==='talk'&&this.ai)this.listen(ws);this.cast();if(m.quiet||m.mode==='quiet')return;return this.act(async()=>{if(m.mode==='joined'||m.mode==='back'){this.brain[m.mode==='back'?'welcome':'joined']();return this.say()}this.brain.s.say.length||this.brain.hello();this.say()})}
  if(m.type==='lull')return this.ears?.lull();
  if(m.type==='commit'){if(!this.ears?.commit(m.more!==false))this.cast({type:'hearing',text:''});return}
  if(m.type==='prompt'&&m.last!==false)return this.heard(String(m.voicePrompt||'').trim());
  if(m.type==='interrupt'){this.cut=String(m.utteranceUntilInterrupt||'').slice(0,300);this.brain.s.log.push({who:'caller',kind:'cutin',text:this.cut});return this.cast({cutin:true})}
 }
 listen(ws){if(this.ears)this.bill(this.ears);this.ears?.close();const paid=this.paid&&this.env.OPENAI_API_KEY&&!this.deaf;
  if(!paid&&!this.free){this.ears={dead:true,sec:0,cost:()=>0,sound(){},lull(){},commit:()=>false,close(){}};return ws.send(JSON.stringify({type:'info',ai:true,ears:false}))}
  const on=(kind,text)=>{
   if(this.ears!==e)return;
   if(kind==='partial')this.cast({type:'hearing',text});
   if(kind==='pause')this.guess(text);
   if(kind==='final'){this.bill(e);this.heard(text)}
   if(kind==='missed'){console.log('ears',text);this.cast({type:'hearing',text:''});this.act(async()=>{const b=this.brain,ask=b.lastAsk();b.s.say=["I didn't catch that.",ask].flat().filter(Boolean);b.s.v++;this.say()})}
   if(kind==='failed'||kind==='error'){console.log('ears',text);if(kind==='failed'){this.cast({type:'hearing',text:''});if(e.paid&&this.free){this.deaf=true;return this.listen(ws)}try{ws.send(JSON.stringify({type:'info',ai:true,ears:false}))}catch{}}}};
  const e=this.ears=paid?new Ears(earsLine,this.env.OPENAI_API_KEY,on):new FreeEars(this.env.AI,on);e.paid=!!paid}
 page(m){
  const b=this.brain,go={yes:()=>b.yes('page'),no:()=>b.no('page'),worse:()=>b.worse('page'),same:()=>b.same('page'),back:()=>b.back(),pause:()=>b.pause(),resume:()=>b.resume(),repeat:()=>b.repeat(),why:()=>b.why(),
   pick:()=>b.start(m.id,'page'),clue:()=>b.reopen(m.id,'page'),unsure:()=>b.unsure(),but:()=>b.but('page'),still:()=>b.no('page'),left:()=>b.r?.clues[m.id]&&b.step?.which&&b.but('page',[{id:m.id,value:'yes'}]),touch:()=>b.touch(m.part,'page'),fresh:()=>{b.reset();b.hello()}}[m.type];
  if(m.type==='prompt')return this.heard(String(m.voicePrompt||'').trim());
  if(go)return this.act(async()=>{if(go())this.say()});
 }
 webSocketClose(ws){const t=this.ctx.getTags(ws)[0];if(t==='talk'&&!this.ctx.getWebSockets('talk').some(w=>w!==ws)){if(this.ears)this.bill(this.ears);this.ears?.close();this.ears=null}if(this.d)this.cast()}
 webSocketError(ws){this.webSocketClose(ws)}
 // One turn at a time for a plain Twilio trial call, which has no live socket.
 async ask(text){if(text)await this.heard(text);return {say:this.brain.s.say.map(t=>!this.people().page&&SPOKEN[t]||t),phase:this.brain.s.phase}}
}
// Counts every cent and every free unit, per day and per visitor. Free units stop well short of Cloudflare's 10,000 a day, because going past that would cost money.
export class Meter extends DurableObject{
 day(){return new Date().toISOString().slice(0,10)}
 async left(who){const d=this.day(),[a=0,b=0,c=0,f=0]=await Promise.all([d,d+who,'u'+d,'u'+d+who].map(k=>this.ctx.storage.get(k)));return {paid:a<+this.env.DAY_USD&&b<+this.env.VISITOR_USD,free:c<+(this.env.FREE_DAY||0)&&f<+(this.env.FREE_VISITOR||0)}}
 async spend(who,usd,units=0){const d=this.day();for(const [k,n] of [[d,usd],[d+who,usd],['u'+d,units],['u'+d+who,units]])if(n)await this.ctx.storage.put(k,((await this.ctx.storage.get(k))||0)+n);if(!await this.ctx.storage.getAlarm())await this.ctx.storage.setAlarm(Date.now()+864e5)}
 async tries(who,max){const k='t'+this.day()+who,n=((await this.ctx.storage.get(k))||0)+1;await this.ctx.storage.put(k,n);return n<=max}
 async total(){const [a=0,b=0]=await Promise.all([this.ctx.storage.get(this.day()),this.ctx.storage.get('u'+this.day())]);return {usd:a,units:b}}
 async lastCall(who){const x=await this.ctx.storage.get('caller'+who);return x&&Date.now()-x.at<864e5?x.code:null}
 async called(who,code){await this.ctx.storage.put('caller'+who,{code,at:Date.now()});if(!await this.ctx.storage.getAlarm())await this.ctx.storage.setAlarm(Date.now()+864e5)}
 async alarm(){const d=this.day();for(const [k,v] of await this.ctx.storage.list())if(k.startsWith('caller')?Date.now()-v.at>864e5:!k.includes(d))await this.ctx.storage.delete(k);await this.ctx.storage.setAlarm(Date.now()+864e5)}
}
