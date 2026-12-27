// One shared state for the call and the page. Pure code: no network, no AI.
// The AI turns speech into {intent, repair, clues, touching, lead}. This file decides what may happen next.
import {repairs,stops} from './repairs.js';
const flip=v=>v==='yes'?'no':'yes';
const NONE="I don't have a checked guide for that one, so I won't guess.";
const MENU='I can help with a running toilet, a crooked cabinet door, or a sewing machine that makes a thread nest. Which is it?';
export const HELLO="Hi, you've reached Hold the Phone. I'm an AI helper. Tell me what's wrong, in your own words.";
export class Brain{
 constructor(state){this.s=state||{v:0,repair:null,phase:'listen',clues:{},said:{},ask:null,cause:null,step:0,ready:false,slip:null,hits:[],out:[],tried:[],say:[],log:[]}}
 get r(){return repairs[this.s.repair]}
 get stepId(){return this.s.cause?this.r.causes[this.s.cause].steps[this.s.step]:null}
 get step(){return this.stepId?this.r.steps[this.stepId]:null}
 // causes that every known answer still allows
 left(clues=this.s.clues){return Object.entries(this.r.causes).filter(([id,c])=>!this.s.tried.includes(id)&&Object.entries(c.expect).every(([k,v])=>!clues[k]||clues[k]===v)).map(([id])=>id)}
 // questions that still tell the remaining causes apart, best split first
 useful(){const L=this.left();return Object.keys(this.r.clues).filter(k=>!this.s.clues[k]).map(k=>{
   const gone=v=>L.filter(c=>{const e=this.r.causes[c].expect[k];return e&&e!==v}).length;
   return [k,Math.min(gone('yes'),gone('no')),gone('yes')+gone('no')]}).filter(x=>x[2]>0).sort((a,b)=>b[1]-a[1]||b[2]-a[2]).map(x=>x[0])}
 // the page needs this to draw; nothing secret in it
 view(){const s=this.s,r=this.r;return {...s,left:r?this.left():[],stepId:this.stepId,useful:r?this.useful():[]}}
 #note(who,kind,data){this.s.log.push({who,kind,...data});if(this.s.log.length>80)this.s.log.shift()}
 #say(...lines){this.s.say=lines.flat().filter(Boolean);this.s.v++;return this.s.say}
 reset(){const v=this.s.v,log=this.s.log;this.s=new Brain().s;this.s.v=v;this.s.log=log}
 hello(){return this.#say(HELLO)}
 start(id,who='caller'){
  if(!repairs[id])return this.#say(NONE,MENU);
  this.reset();this.s.repair=id;this.s.phase='ask';this.#note(who,'repair',{id});
  if(this.r.openAsk){this.s.phase='open';return this.#say(this.r.open,this.r.openAsk)}
  return this.#next([this.r.open]);
 }
 // choose the next question, or name the cause once only one is left and its key clue is known
 #next(lead=[],prefer){
  const s=this.s,L=this.left();s.slip=null;
  if(!L.length){s.phase='stuck';s.ask=null;s.cause=null;return this.#say(...lead,"Those answers don't fit anything I have a checked guide for. Tap a clue to change it, or tell me what looks different.")}
  const only=L.length===1?this.r.causes[L[0]]:null;
  if(only&&(!only.key||s.clues[only.key])){
   s.cause=L[0];s.phase='cause';s.step=0;s.ask=null;s.hits=[];s.ready=false;this.#note('us','cause',{id:L[0]});
   return this.#say(...lead,only.because,'Shall we fix it?');
  }
  const useful=this.useful();if(only&&!useful.includes(only.key))useful.unshift(only.key);
  s.ask=useful.includes(prefer)?prefer:useful[0];s.phase='ask';s.cause=null;
  if(!s.ask){s.phase='stuck';return this.#say(...lead,"I can't tell these apart safely, so I'll stop here.")}
  return this.#say(...lead,this.r.clues[s.ask].ask);
 }
 // set or change clues from either side. A change after the cause was named reopens the case.
 clues(list,who,prefer,lead=[]){
  const s=this.s,before=this.left().length;let changed=false,news=false;
  for(const {id,value,quote} of list){
   if(!this.r.clues[id]||!['yes','no'].includes(value)||s.clues[id]===value)continue;
   if(s.clues[id])changed=true;news=true;s.clues[id]=value;s.said[id]={quote:quote||null,who};this.#note(who,'clue',{id,value,quote});
  }
  if(!news)return null;
  const had=s.cause;
  if(changed){s.tried=[];if(had||s.phase==='stuck'){s.cause=null}}
  if(had&&this.left().includes(had)&&!changed&&s.phase==='step')return null;
  if(changed){this.#note('us','reopen',{from:had});return this.#next([who==='page'?'You changed that on the page.':null,...lead],prefer)}
  this.#note('us','ruled',{n:before-this.left().length});
  return this.#next(lead,prefer);
 }
 speak(lead=[]){const s=this.s,p=this.step;s.phase='step';s.slip=null;s.ready=false;return this.#say(...lead,p.say,p.ask)}
 // the caller names, or taps, the part under their finger
 touch(part,who,lead=[]){
  const s=this.s,p=this.step;if(!this.r?.parts[part])return null;
  if(s.phase!=='step')return null;
  this.#note(who,'touch',{part});
  if(p.not?.[part]){s.slip=part;s.ready=false;return this.#say('Stop there.',p.not[part],p.ask)}
  if(part===p.part){s.slip=null;return p.kind==='find'?this.advance(who,lead):this.#say("That's the right part.",p.say,p.ask)}
  s.slip=part;return this.#say(`That's the ${this.r.parts[part].name}. Leave it alone for now.`,p.say);
 }
 advance(who,lead=[]){
  const s=this.s,id=this.stepId,steps=this.r.causes[s.cause].steps;
  if(!s.hits.includes(id))s.hits.push(id);this.#note(who,'done',{id});
  if(s.step+1>=steps.length){s.phase='done';return this.#say(...lead,"That's it, fixed. Nice work.")}
  s.step++;return this.speak(lead);
 }
 yes(who,lead=[]){
  const s=this.s;
  if(s.phase==='open')return this.#next(lead);
  if(s.phase==='ask')return this.clues([{id:s.ask,value:'yes'}],who,null,lead);
  if(s.phase==='cause'){this.#note(who,'go',{});return this.speak(lead)}
  // A yes only counts for a part we asked about. After a wrong part, they have to name the right one.
  if(s.phase==='step'){if(s.slip)return this.#say('Not yet. Tell me which part you are on now.',this.step.ask);
   if(this.step.kind==='find')return this.#say('Tell me what it looks like, or tap it on the page, so I know it is the right one.',this.step.ask);
   return this.advance(who,lead)}
  if(s.phase==='paused')return this.resume();
  return this.#say(MENU);
 }
 no(who,lead=[]){
  const s=this.s,p=this.step;
  if(s.phase==='open')return this.#say('I will wait. That comes first.',this.r.openAsk);
  if(s.phase==='ask')return this.clues([{id:s.ask,value:'no'}],who,null,lead);
  if(s.phase==='cause')return this.#say('No rush. Tap any clue to change it, or say yes when you are ready.');
  if(s.phase==='step'){this.#note(who,'notyet',{id:this.stepId});
   if(p.kind!=='check')return this.#say(...lead,p.kind==='find'?"No problem, don't turn anything.":(p.wrong||''),p.say);
   if(p.hold){s.phase='hold';return this.#say(p.hold)}
   if(p.again&&!s.log.some(l=>l.kind==='again'&&l.id===this.stepId)){const steps=this.r.causes[s.cause].steps;this.#note('us','again',{id:this.stepId});s.step=steps.indexOf(p.again);s.hits=s.hits.filter(h=>steps.indexOf(h)<s.step);return this.speak([p.wrong])}
   s.tried.push(s.cause);this.#note('us','unfixed',{id:s.cause});s.cause=null;s.phase='stuck';s.ask=null;
   return this.#say(p.wrong,"I'll stop here rather than guess. That needs a guide for your exact model.");
  }
  if(s.phase==='done'){s.phase='step';return this.no(who,lead)}
  return this.#say(MENU);
 }
 back(){const s=this.s;if(s.phase==='done'||(s.phase==='step'&&s.step>0)){if(s.phase==='step')s.step--;s.hits=s.hits.filter(h=>h!==this.stepId);return this.speak(['Going back one.'])}
  if(s.phase==='step'){s.phase='cause';return this.#say(this.r.causes[s.cause].because,'Shall we fix it?')}
  if(['ask','cause','stuck'].includes(s.phase)){const k=Object.keys(s.clues).pop();if(k){delete s.clues[k];delete s.said[k];s.cause=null;return this.#next(['Going back one.'],k)}}
  this.reset();return this.#say(MENU)}
 pause(){const s=this.s;if(s.phase!=='paused'){s.was=s.phase;s.phase='paused'}return this.#say("Okay, hands off. Say go on when you're ready.")}
 resume(){const s=this.s;if(s.phase==='paused'){s.phase=s.was;return this.repeat()}return this.repeat()}
 repeat(){const s=this.s;if(s.phase==='step')return this.#say(this.step.say,this.step.ask);if(s.phase==='ask')return this.#say(this.r.clues[s.ask].ask);
  if(s.phase==='open')return this.#say(this.r.open,this.r.openAsk);if(s.phase==='cause')return this.#say(this.r.causes[s.cause].because,'Shall we fix it?');return this.#say(s.repair?"Tell me what you see.":MENU)}
 why(lead=[]){const s=this.s;if(s.phase==='step')return this.#say(...(lead.length?lead:[this.step.why]),this.step.ask);
  if(s.phase==='ask'){const n=this.left().length;return this.#say(...(lead.length?lead:[n>1?`That answer splits the ${n} causes still left.`:'That answer makes sure of the one cause still left.']),this.r.clues[s.ask].ask)}
  if(s.phase==='cause')return this.#say(this.r.causes[s.cause].because,'Shall we fix it?');return this.repeat()}
 stop(text){this.s.phase='stop';this.s.cause=null;this.s.ask=null;return this.#say(text)}
 // One finished sentence from the caller, already read by the AI (or by the plain word matcher).
 hear(text,m,who='caller'){
  const s=this.s;this.#note(who,'said',{text});
  for(const [re,line] of stops)if(re.test(text)&&!/\b(no|not|isn't|without)\b[^.]{0,12}$/i.test(text.slice(0,text.search(re))))return this.stop(line);
  if(m.intent==='danger')return this.stop('Stop there. That sounds unsafe, and I only guide low-risk jobs. Please call someone qualified.');
  if(s.phase==='stop')return this.#say(s.say.length?s.say:'We have stopped. Please get help with that first.');
  const lead=m.lead?[m.lead]:[];
  if(m.intent==='stop'&&!m.clues?.length&&!m.touching)return this.pause();
  if(s.phase==='paused')return ['go','yes','repeat'].includes(m.intent)?this.resume():this.#say("I'm still here. Say go on when you're ready.");
  if(m.intent==='other'&&!m.clues?.length&&!m.touching)return this.#say(NONE,s.repair?this.lastAsk():MENU);
  if(m.repair&&m.repair!==s.repair){
   if(!repairs[m.repair])return this.#say(NONE,MENU);
   this.start(m.repair,who);
   if(m.clues?.length){const open=this.s.phase==='open';for(const c of m.clues)if(this.r.clues[c.id]){this.s.clues[c.id]=c.value;this.s.said[c.id]={quote:c.quote,who};this.#note(who,'clue',c)}
    if(open)return this.#say(...lead,this.r.open,this.r.openAsk);return this.#next([...lead,this.r.open],m.next)}
   return this.#say(...lead,...this.s.say);
  }
  if(!s.repair)return this.#say(...lead,MENU);
  if(m.intent==='back')return this.back();
  if(m.intent==='repeat')return this.repeat();
  if(m.clues?.length){
   const open=s.phase==='open',x=open?null:this.clues(m.clues,who,m.next,lead);
   if(open){for(const c of m.clues){s.clues[c.id]=c.value;s.said[c.id]={quote:c.quote,who}}if(m.intent!=='yes')return this.#say(...lead,this.r.openAsk);return this.#next(lead,m.next)}
   if(x)return x;
  }
  if(m.touching&&s.phase==='step'&&!(m.touching===this.step.part&&this.step.kind!=='find'&&['yes','done','no'].includes(m.intent))){const x=this.touch(m.touching,who,lead);if(x)return x}
  if(m.intent==='why')return this.why(lead);
  if(m.intent==='different')return s.phase==='step'?this.#say(...(lead.length?lead:["Then don't turn anything."]),'Tell me what you see, or tap the part you are on.'):this.#say(...lead,this.lastAsk());
  if(m.intent==='yes'||m.intent==='done')return this.yes(who,lead);
  if(m.intent==='no')return this.no(who,lead);
  if(m.intent==='go')return s.phase==='cause'?this.yes(who,lead):this.repeat();
  return this.#say(...(lead.length?lead:["I didn't catch that."]),this.lastAsk());
 }
 lastAsk(){const s=this.s;return s.phase==='step'?this.step.ask:s.phase==='ask'?this.r.clues[s.ask].ask:s.phase==='open'?this.r.openAsk:s.phase==='cause'?'Shall we fix it?':'What do you see?'}
}
export {MENU,NONE,flip};
