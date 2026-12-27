import {DurableObject} from 'cloudflare:workers';
import {Brain} from '../public/shared/brain.js';
import {understand,flat} from './ai.js';
import {speak,wav,key} from './voice.js';
import {Ears} from './ears.js';
import lines from './lines.json';
const LIFE=2*3600e3,known=new Set(lines);
const dial=path=>async apiKey=>{const r=await fetch('https://api.openai.com/v1/realtime'+path,{headers:{Upgrade:'websocket',Authorization:'Bearer '+apiKey}});if(!r.webSocket)throw Error('no socket '+r.status);r.webSocket.accept();return r.webSocket};
const earsLine=dial('?intent=transcription'),voiceLine=dial('?model=gpt-realtime-2.1-mini');
// One room per repair call. The call and every open page share this one state.
export class Room extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.sounds=new Map();this.turn=Promise.resolve();
  ctx.blockConcurrencyWhile(async()=>{const d=await ctx.storage.get('d');this.d=d||null;this.brain=new Brain(d?.state)})}
 async open(code,who){if(this.d&&Date.now()-this.d.at<LIFE)return false;this.d={code,who,at:Date.now(),n:0};this.brain=new Brain();this.brain.hello();await this.save();return true}
 exists(){return !!this.d&&Date.now()-this.d.at<LIFE}
 async save(){this.d.at=Date.now();this.d.state=this.brain.s;await this.ctx.storage.put('d',this.d);await this.ctx.storage.setAlarm(Date.now()+LIFE)}
 async alarm(){for(const w of this.ctx.getWebSockets())w.close(1000,'ended');await this.ctx.storage.deleteAll();this.d=null}
 get meter(){return this.env.METER.get(this.env.METER.idFromName('day'))}
 async allowed(){try{return await this.meter.ok(this.d.who)}catch{return false}}
 spend(usd){if(usd>0)this.ctx.waitUntil(this.meter.spend(this.d.who,usd))}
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
  s.say.forEach((token,i)=>{let voice=null;
   if(known.has(token))voice=`/voice/${key(token)}.mp3`;
   else if(this.ai!==false&&this.env.OPENAI_API_KEY&&this.ctx.getWebSockets('talk').length){const id=++this.d.n;voice=`/api/room/${this.d.code}/say/${id}`;
    this.sounds.set(id,speak(token,this.env.OPENAI_API_KEY,{open:voiceLine}).then(x=>{this.spend(x.usd);return wav(x.pcm)}).catch(e=>{this.spend(e.usd||.003);console.log('voice',e.message);return null}));
    if(this.sounds.size>12)this.sounds.delete(this.sounds.keys().next().value)}
   for(const w of V)try{w.send(JSON.stringify({type:'text',token,last:i===s.say.length-1,interruptible:true,...(this.ctx.getTags(w).includes('talk')?{turn:s.v,voice}:{})}))}catch{}});
 }
 async act(f){this.turn=this.turn.then(f).then(async()=>{await this.save();this.cast()}).catch(e=>console.log('turn',e.stack));return this.turn}
 // They paused. Start reading now, and use it only if the finished sentence is the same and nothing else has moved.
 async guess(text){
  const v=this.brain.s.v;if(!text||this.ai===false||this.early?.n>3||this.early?.key===v+flat(text))return;
  const e=this.early={key:v+flat(text),n:(this.early?.n||0)+1};e.read=this.allowed().then(ok=>ok?understand(text,this.brain,this.env,{cut:this.cut,hedge:9e9}):null).then(m=>{this.spend(m?.usd);return m?.model==='words'?null:m}).catch(()=>null);await e.read;
 }
 async heard(text){
  if(!text)return this.cast({type:'hearing',text:''});text=text.slice(0,400);
  this.cast({type:'hearing',text,done:true});
  return this.act(async()=>{
   const e=this.early;this.early=null;let m=e&&e.key===this.brain.s.v+flat(text)?await Promise.race([e.read,new Promise(r=>setTimeout(r,1800))]):null;const early=!!m;
   if(!m){this.ai=await this.allowed();m=await understand(text,this.brain,this.env,{cut:this.cut,allowed:this.ai});this.spend(m.usd)}this.cut=null;
   if(m.model==='words'&&this.ai&&m.errors.length)console.log('ai',m.errors.join());
   this.brain.hear(text,m);this.brain.s.read={text,intent:m.intent,model:m.model,ms:m.ms,early,blocked:m.blocked.length};this.say();
  });
 }
 async webSocketMessage(ws,raw){
  const role=this.ctx.getTags(ws)[0];
  if(typeof raw!=='string'){if(role!=='talk'||raw.byteLength>96000)return;if(this.ai===false)return;
   if(!this.ears||this.ears.dead)this.listen(ws);if(this.ears.sec>60)this.spend(this.ears.cost());this.ears.sound(raw);return}
  if(raw.length>4000)return;let m;try{m=JSON.parse(raw)}catch{return}
  if(role==='page')return this.page(m);
  if(m.type==='setup'){this.ai=await this.allowed();if(role==='talk')ws.send(JSON.stringify({type:'info',ai:this.ai}));if(role==='talk'&&this.ai&&this.env.OPENAI_API_KEY)this.listen(ws);this.cast();if(m.quiet)return;return this.act(async()=>{this.brain.s.say.length||this.brain.hello();this.say()})}
  if(m.type==='lull')return this.ears?.lull();
  if(m.type==='commit'){if(!this.ears?.commit(m.more!==false))this.cast({type:'hearing',text:''});return}
  if(m.type==='prompt'&&m.last!==false)return this.heard(String(m.voicePrompt||'').trim());
  if(m.type==='interrupt'){this.cut=String(m.utteranceUntilInterrupt||'').slice(0,300);this.brain.s.log.push({who:'caller',kind:'cutin',text:this.cut});return this.cast({cutin:true})}
 }
 listen(ws){this.ears?.close();const e=this.ears=new Ears(earsLine,this.env.OPENAI_API_KEY,(kind,text)=>{
   if(this.ears!==e)return;
   if(kind==='partial')this.cast({type:'hearing',text});
   if(kind==='pause')this.guess(text);
   if(kind==='final'){this.spend(e.cost());this.heard(text)}
   if(kind==='failed'||kind==='error'){console.log('ears',text);if(kind==='failed')try{ws.send(JSON.stringify({type:'info',ai:true,ears:false}))}catch{}}})}
 page(m){
  const b=this.brain,go={yes:()=>b.yes('page'),no:()=>b.no('page'),worse:()=>b.worse('page'),same:()=>b.same('page'),back:()=>b.back(),pause:()=>b.pause(),resume:()=>b.resume(),repeat:()=>b.repeat(),why:()=>b.why(),
   pick:()=>b.start(m.id,'page'),clue:()=>b.reopen(m.id,'page'),unsure:()=>b.unsure(),but:()=>b.but('page'),still:()=>b.no('page'),left:()=>b.r?.clues[m.id]&&b.step?.which&&b.but('page',[{id:m.id,value:'yes'}]),touch:()=>b.touch(m.part,'page'),fresh:()=>{b.reset();b.hello()}}[m.type];
  if(m.type==='prompt')return this.heard(String(m.voicePrompt||'').trim());
  if(go)return this.act(async()=>{if(go())this.say()});
 }
 webSocketClose(ws){const t=this.ctx.getTags(ws)[0];if(t==='talk'&&!this.ctx.getWebSockets('talk').some(w=>w!==ws)){if(this.ears)this.spend(this.ears.cost());this.ears?.close();this.ears=null}if(this.d)this.cast()}
 webSocketError(ws){this.webSocketClose(ws)}
 // One turn at a time for a plain Twilio trial call, which has no live socket.
 async ask(text){if(text)await this.heard(text);return {say:this.brain.s.say,phase:this.brain.s.phase}}
}
// Counts every cent per day and per visitor, so the shared credits cannot run away.
export class Meter extends DurableObject{
 day(){return new Date().toISOString().slice(0,10)}
 async ok(who){const d=this.day(),[a=0,b=0]=await Promise.all([this.ctx.storage.get(d),this.ctx.storage.get(d+who)]);return a<+this.env.DAY_USD&&b<+this.env.VISITOR_USD}
 async spend(who,usd){const d=this.day();for(const k of [d,d+who])await this.ctx.storage.put(k,((await this.ctx.storage.get(k))||0)+usd);if(!await this.ctx.storage.getAlarm())await this.ctx.storage.setAlarm(Date.now()+864e5)}
 async tries(who,max){const k='t'+this.day()+who,n=((await this.ctx.storage.get(k))||0)+1;await this.ctx.storage.put(k,n);return n<=max}
 async total(){return (await this.ctx.storage.get(this.day()))||0}
 async alarm(){const d=this.day();for(const k of (await this.ctx.storage.list()).keys())if(!k.includes(d))await this.ctx.storage.delete(k);await this.ctx.storage.setAlarm(Date.now()+864e5)}
}
