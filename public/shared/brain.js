// One shared state for the call and the page. Pure code: no network, no AI.
// The AI turns speech into {intent, repair, clues, touching, lead}. This file decides what may happen next.
import {repairs,stops} from './repairs.js';
const flip=v=>v==='yes'?'no':'yes';
const NONE="I don't have a checked guide for that one, so I won't guess.";
const MENU='I can help with a running toilet, a crooked cabinet door, or a sewing machine that makes a thread nest. Which is it?';
export const NOT=/\b(not|never|no longer|isnt|arent|dont|doesnt|didnt|havent|hasnt|cant|wasnt|aint)\b|n['’]t\b/i;
export const UNSURE=/\b(not (really |quite |too |very )?(sure|certain)|unsure|(don['’]?t|do not) know|can(no|['’]?)t tell|maybe|no idea|no clue|hard to (say|tell))\b/i;
// Words people use when they take an earlier answer back.
export const TOOK=/\b(actually|wrong|mistake[n]?|(said|told you|thought) [^.]*(earlier|before)|i meant|wait|scratch that|turns out|looked again|misread)\b/i;
export const HELLO="Hi, you've reached Hold the Phone. I'm an AI helper. Tell me what's wrong, in your own words.";
export const notNow=n=>/[^s]s$/.test(n)?`Those are the ${n}. Leave them alone for now.`:`That's the ${n}. Leave it alone for now.`;
// "Start over" works everywhere, even after a safety stop.
const RESTART=/\b(start (it |this )?(all )?over|start from scratch|start fresh|(a |another )?(new|different) repair)\b(?!.*\?)/i;
const OUT=/\bunplugged\b|\bplug(['’]?s| is) out\b|\bpulled (the |its |that )?plug\b/i,INN=/^\W*(is|are|should|does|do|did|how|why|what)\b|\b(plugged (back )?in|back in|still|was|were|before|earlier|almost|nearly|half|should|supposed|think|guess|hope|probably)\b/i;
const HAVE=/\b(got|have|bought|found|here['’]?s|ready)\b/i,LATER=/\b(have to|need|going to|gonna|will|when|if|tomorrow|later|soon|buy)\b|['’]ll\b|\?/i,INHAND='Do you have the new flapper in your hand?';
const WHICH=/(^|[,.!?] *|\b(so|and|but|um|wait) )which\b[^.!?]*\?|what do you mean|where(['’]s| is) (it|that|the)\b/i;
const AGAIN='Say start over once it is safe.';
const OFF='The water is still off at the wall.',BLUR="That's fine. Don't touch anything until you can see it clearly.";
// "No smoke" and "I don't smell gas" are fine. "No, I smell gas" and "it's not working, sparks came out" are not.
const DENIED=/\b(no|not|without|never|cannot|(is|are|was|do|does|did|has|have|can)n['’]?t|nothing (is|was)|nothing['’]s)\s+((any|the|a|an|really|even|some|more|longer|smell|smelling|see|seeing|have|been|of|getting|signs?)\s+)*$/i;
export const alarm=text=>stops.find(([re])=>[...text.matchAll(new RegExp(re.source,'gi'))].some(x=>!DENIED.test(text.slice(0,x.index))))?.[1]||null;
const ELSE=/\b(something|anything) else\b|\b(another|(a )?different) (problem|thing|job|one)\b/i;
// The same lines for a caller with no page open, who has nothing to tap.
export const SPOKEN={
 "Those answers don't fit anything I have a checked guide for. Tap a clue to change it, or tell me what looks different.":"Those answers don't fit anything I have a checked guide for. Tell me if one of them was wrong, or what looks different.",
 'Tell me what it looks like, or tap it on the page, so I know it is the right one.':'Tell me what it looks like, so I know it is the right one.',
 'No rush. Tap any clue to change it, or say yes when you are ready.':'No rush. Tell me if one of your answers was wrong, or say yes when you are ready.',
 'Tell me what you see, or tap the part you are on.':'Tell me what you see, or which part you are on.'};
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
 #next(lead=[],prefer,force){
  if(this.s.live)return this.#unplug(lead,{prefer,force});
  const s=this.s,L=this.left(),skips=s.skips||{};s.slip=null;s.which=false;s.unsure=0;s.blur=false;
  if(!L.length){s.phase='stuck';s.ask=null;s.cause=null;return this.#say(...lead,"Those answers don't fit anything I have a checked guide for. Tap a clue to change it, or tell me what looks different.")}
  const only=L.length===1?this.r.causes[L[0]]:null;
  if(only&&!force&&(!only.key||s.clues[only.key])){
   s.cause=L[0];s.phase='cause';s.step=0;s.ask=null;s.flip=s.also=s.slide=s.swap=false;s.flips=s.same=s.turns=0;s.hits=[];s.ready=false;this.#note('us','cause',{id:L[0]});
   return this.#say(...lead,only.because,'Shall we fix it?');
  }
  const useful=this.useful();if(only&&!useful.includes(only.key))useful.unshift(only.key);
  // A question they could not answer waits until the others are used up.
  useful.sort((a,b)=>(skips[a]||0)-(skips[b]||0));
  s.ask=useful.includes(prefer)&&!skips[prefer]?prefer:useful[0];s.phase='ask';s.cause=null;
  if(force&&this.r.clues[force])s.ask=force;
  if(!s.ask){s.phase='stuck';return this.#say(...lead,"I can't tell these apart safely, so I'll stop here.")}
  return this.#say(...lead,this.r.clues[s.ask].ask);
 }
 // set or change clues from either side. A change after the cause was named reopens the case.
 clues(list,who,prefer,lead=[]){
  const s=this.s,before=this.left().length;let changed=false,news=false;
  for(const {id,value,quote} of list){
   if(!this.r.clues[id]||!['yes','no'].includes(value)||s.clues[id]===value)continue;
   if(s.clues[id]||s.redo?.id===id&&s.redo.value!==value)changed=true;if(s.redo?.id===id)s.redo=null;news=true;s.clues[id]=value;s.said[id]={quote:quote||null,who};this.#note(who,'clue',{id,value,quote});
  }
  if(!news)return null;
  const had=s.cause;
  if(changed){s.tried=[];if(had||s.phase==='stuck'){s.cause=null}}
  if(had&&this.left().includes(had)&&!changed&&s.phase==='step')return null;
  if(had&&this.left().includes(had)&&!changed&&s.phase==='cause')return this.#say(...lead,'That fits too.','Shall we fix it?');
  if(changed){this.#note('us','reopen',{from:had});return this.#next([who==='page'?'You changed that on the page.':null,...lead],prefer)}
  this.#note('us','ruled',{n:before-this.left().length});
  return this.#next(lead,prefer);
 }
 // Whether the wall valve is shut carries over when the caller changes an answer halfway through.
 speak(lead=[]){const s=this.s,p=this.step;if(s.live&&!p.power)return this.#unplug(lead,{cause:s.cause});if(p.power)s.live=true;s.phase='step';s.slip=null;s.ready=false;s.which=false;
  if(p.sets==='off'&&s.shut){s.hits.push(this.stepId);s.step++;return this.speak([...lead,'The water is still off, so we can carry on.'])}
  return this.#say(...lead,p.water==='on'&&s.shut?'First, turn the water back on at the wall.':null,s.swap&&p.swapSay||null,this.line,p.ask)}
 // The test at the end puts the plug back in. Nothing gets handled again until they say it is out.
 #unplug(lead,after){const s=this.s;s.after=after;s.phase='open';s.ask=null;s.slip=null;if(!after.cause)s.cause=null;return this.#say(...lead,'Switch it off and unplug it again first.',this.r.openAsk)}
 get line(){const p=this.step;return this.s.flip&&p.flip||p.say}
 get held(){const p=this.step;return p.swapTo?[p.hold,'Tell me when you have the new one.']:p.hold||p.give}
 get part(){return this.s.which?this.step.whichAsk:this.s.slip&&this.step.kind!=='find'?'Which part are you on now?':this.step.ask}
 // A screw whose direction differs from hinge to hinge: try, look, then keep going, undo, or check it is the right one.
 tune(how,who,lead=[]){
  const s=this.s;this.#note(who,'tune',{id:this.stepId,how});s.turns=(s.turns||0)+1;
  if(s.turns>7)return this.#giveUp("I'll stop here rather than keep turning.");
  const recheck=line=>{const L=this.r.causes[s.cause].steps;s.step=L.findIndex(x=>this.r.steps[x].kind==='find');s.hits=s.hits.slice(0,s.step);s.flip=false;s.flips=s.same=0;return this.speak([line])};
  if(how==='worse'){s.same=0;s.flips=(s.flips||0)+1;if(s.flips>1)return recheck("Worse both ways, so let's make sure it is the right screw.");
   s.flip=!s.flip;return this.#say(...lead,'Then it goes the other way. Undo that quarter turn first.',this.line,this.step.ask)}
  s.same=(s.same||0)+1;if(s.same>2)return recheck("It should have moved by now, so let's make sure it is the right screw.");
  return this.#say(...lead,'Give it one more quarter turn the same way, then look again.',this.step.ask);
 }
 // What we checked is right, but trouble is left. Keep the good news and go after the rest.
 but(who,list=[]){
  const s=this.s,p=this.step,c=this.r.causes[s.cause];
  if(p.tune){this.#note(who,'tune',{id:this.stepId,how:'better'});s.turns=(s.turns||0)+1;s.same=0;if(s.turns>7)return this.#giveUp("I'll stop here rather than keep turning.");
   return this.#say("That's the right way, so keep going. One more quarter turn, then look again.",p.ask)}
  if(p.kind!=='check'||!c.key)return this.no(who);if(!list.length&&p.which)return this.no(who);
  list=list.filter(x=>this.r.clues[x.id]);const same=list.some(x=>c.expect[x.id]===x.value&&x.id===c.key);
  if(same)s.which=!!p.which;if(same||(c.again&&!list.length))return this.no(who);
  this.#note(who,'but',{id:this.stepId});if(p.water==='on')s.shut=false;
  s.fixed=[...(s.fixed||[]),s.cause];s.tried.push(s.cause);
  for(const [k,v] of Object.entries(c.after||{[c.key]:flip(c.expect[c.key])})){s.clues[k]=v;s.said[k]={quote:null,who:'us'}}
  for(const x of list){s.clues[x.id]=x.value;s.said[x.id]={quote:x.quote||null,who};this.#note(who,'clue',x)}
  if(!this.left().length){s.cause=null;s.phase='stuck';s.ask=null;return this.#say('That part is right now.','What is left needs a guide for your exact model.')}
  s.cause=null;return this.#next(['That part is right now, so something else is going on too.']);
 }
 #giveUp(line){const s=this.s;s.tried.push(s.cause);this.#note('us','unfixed',{id:s.cause});s.cause=null;s.phase='stuck';s.ask=null;return this.#say(line,'That needs a guide for your exact model.')}
 worse(who,lead=[]){const s=this.s,p=this.step;if(s.phase!=='step')return this.#say(this.lastAsk());if(s.slip)return this.yes(who);if(p.look)return this.#say("Then don't turn it any more.",p.say,p.ask);if(p.tune)return this.tune('worse',who,lead);
  if(p.worse)return this.#giveUp(p.worse);return this.no(who,lead)}
 same(who,lead=[]){const s=this.s;if(s.phase!=='step')return this.#say(this.lastAsk());if(s.slip)return this.yes(who);return this.step.tune?this.tune('same',who,lead):this.no(who,lead)}
 // the caller names, or taps, the part under their finger
 touch(part,who,lead=[]){
  const s=this.s,p=this.step;if(!this.r?.parts[part])return null;
  if(s.phase!=='step')return null;
  this.#note(who,'touch',{part});
  if(p.not?.[part]){s.slip=part;s.ready=false;return this.#say('Stop there.',p.not[part],this.part)}
  if(part===p.part){s.slip=null;return p.kind==='find'?this.advance(who,lead):this.#say("That's the right part.",this.line,p.ask)}
  // Jumping ahead is not a mistake: the part belongs to a later step of the same repair.
  if(p.kind==='do'&&!p.look&&!s.slip&&this.r.causes[s.cause].steps.slice(s.step+1).some(id=>this.r.steps[id].part===part))return this.#say("We'll get to that in a moment.",this.line,p.ask);
  s.slip=part;return this.#say(notNow(this.r.parts[part].name),this.part);
 }
 advance(who,lead=[]){
  const s=this.s,id=this.stepId,steps=this.r.causes[s.cause].steps;
  if(!s.hits.includes(id))s.hits.push(id);this.#note(who,'done',{id});
  if(this.step.sets==='off')s.shut=true;if(this.step.water==='on')s.shut=false;
  if(s.step+1>=steps.length){
   // Anything else they told us that still needs fixing comes up before we call it finished.
   const c=this.r.causes[s.cause];s.fixed=[...(s.fixed||[]),s.cause];const clues={...s.clues,...c.after};
   const rest=Object.entries(this.r.causes).find(([id,x])=>x.also&&!s.fixed.includes(id)&&Object.entries(x.expect).every(([k,v])=>clues[k]===v));
   if(rest&&c.after){for(const k in c.after)s.said[k]={quote:null,who:'us'};s.clues=clues;s.cause=rest[0];s.phase='cause';s.step=0;s.hits=[];s.also=true;this.#note('us','cause',{id:rest[0]});return this.#say(...lead,rest[1].also,'Shall we fix it?')}
   s.phase='done';return this.#say(...lead,s.shut?"That's it, fixed. You can turn the water back on at the wall.":"That's it, fixed. Nice work.")}
  s.step++;return this.speak(lead);
 }
 yes(who,lead=[]){
  const s=this.s;
  // Back with the new part. The water may be on again, so the steps start from the wall valve.
  if(s.phase==='hold'&&this.step.swapTo){const L=this.r.causes[s.cause].steps;s.swap=true;s.asked=false;s.shut=false;s.step=L.indexOf(this.step.swapTo);s.hits=s.hits.slice(0,s.step);return this.speak(lead)}
  if(s.phase==='hold'&&this.step.then){s.slide=true;s.step=this.r.causes[s.cause].steps.indexOf(this.step.then);return this.speak(lead)}
  if(s.phase==='hold')return this.#say(this.held);
  if(s.phase==='open'){const a=s.after||{};s.live=false;s.after=null;return a.cause&&this.left().includes(a.cause)?this.speak(lead):this.#next(lead,a.prefer,a.force)}
  if(s.phase==='ask')return this.clues([{id:s.ask,value:'yes'}],who,null,lead);
  if(s.phase==='cause'){this.#note(who,'go',{});return this.speak(lead)}
  // A yes only counts for a part we asked about. After a wrong part, they have to name the right one.
  if(s.phase==='step'){if(s.which){s.which=false;return this.#say(this.step.say,this.step.ask)}if(s.slip)return this.#say('Not yet.','Which part are you on now?');
   if(this.step.kind==='find')return this.#say('Tell me what it looks like, or tap it on the page, so I know it is the right one.',this.step.ask);
   return this.advance(who,lead)}
  if(s.phase==='paused')return this.resume();
  if(s.blur){s.skips={};return this.#next(lead)}
  return this.#say(MENU);
 }
 no(who,lead=[]){
  const s=this.s,p=this.step;
  if(s.phase==='open')return this.#say('I will wait. That comes first.',this.r.openAsk);
  if(s.phase==='ask')return this.clues([{id:s.ask,value:'no'}],who,null,lead);
  if(s.phase==='cause'&&s.also){s.cause=s.fixed.at(-1);for(const k in this.r.causes[s.cause].after)s.clues[k]=this.r.causes[s.cause].expect[k];s.step=this.r.causes[s.cause].steps.length-1;s.hits=[...this.r.causes[s.cause].steps];s.phase='done';return this.#say('Okay. The first problem is fixed, and that one can wait.')}
  if(s.phase==='cause')return this.#say('No rush. Tap any clue to change it, or say yes when you are ready.');
  if(s.phase==='step'){this.#note(who,'notyet',{id:this.stepId});if(p.water==='on')s.shut=false;
   if(s.slip)return this.#say('No problem.','Which part are you on now?');
   if(p.tune)return this.#say('Is it the same as before, or worse?');
   if(p.hold&&!(p.last&&s.swap)){s.phase='hold';s.asked=false;return this.#say(this.held)}
   if(p.give&&s.log.filter(l=>l.kind==='notyet'&&l.id===this.stepId).length>1){s.phase='hold';return this.#say(p.give)}
   if(p.which&&!s.which){s.which=true;return this.#say(p.whichAsk)}
   if(p.kind!=='check')return this.#say(...lead,p.kind==='find'?"No problem, don't turn anything.":(p.wrong||''),p.say,p.ask);
   if(p.again&&!s.log.some(l=>l.kind==='again'&&l.id===this.stepId)){const steps=this.r.causes[s.cause].steps;this.#note('us','again',{id:this.stepId});s.step=steps.indexOf(p.again);s.hits=s.hits.filter(h=>steps.indexOf(h)<s.step);return this.speak([p.wrong])}
   if(s.slide&&this.r.causes[s.cause].again&&(s.turns||0)<3){s.turns=(s.turns||0)+1;const L=this.r.causes[s.cause].steps;s.step=L.findIndex(x=>this.r.steps[x].then);s.hits=s.hits.slice(0,s.step);s.phase='hold';return this.#say(this.held)}
   const tune=this.r.causes[s.cause].again;if(tune&&(s.turns||0)<5){const L=this.r.causes[s.cause].steps;s.turns=(s.turns||0)+1;s.same=0;s.step=L.indexOf(tune);s.hits=s.hits.slice(0,s.step);return this.speak(["Nearly. Let's give it one more small turn."])}
   if(p.more){const c=this.r.causes[s.cause],k=c.after||{[c.key]:flip(c.expect[c.key])},id=s.cause;s.tried.push(id);const rest=this.left({...s.clues,...k}).length;s.tried.pop();if(rest)return this.but(who)}
   s.tried.push(s.cause);this.#note('us','unfixed',{id:s.cause});s.cause=null;s.phase='stuck';s.ask=null;
   return this.#say(p.last||p.wrong,"I'll stop here rather than guess. That needs a guide for your exact model.",s.shut?OFF:null);
  }
  if(s.phase==='hold')return this.#say(this.held);
  if(s.phase==='done'){s.phase='step';s.hits=s.hits.filter(h=>h!==this.stepId);s.fixed=(s.fixed||[]).filter(x=>x!==s.cause);return this.no(who,lead)}
  return this.#say(MENU);
 }
 back(){const s=this.s;if(s.phase==='open'&&s.after)return this.repeat();if(s.phase==='hold')return this.speak(['Going back one.']);if(s.phase==='done'||(s.phase==='step'&&s.step>0)){if(s.phase==='step')s.step--;s.hits=s.hits.filter(h=>h!==this.stepId);return this.speak(['Going back one.'])}
  if(s.phase==='step'){s.phase='cause';return this.#say(this.r.causes[s.cause].because,'Shall we fix it?')}
  if(['ask','cause','stuck'].includes(s.phase)){const k=Object.keys(s.clues).pop();if(k){delete s.clues[k];delete s.said[k];s.cause=null;return this.#next(['Going back one.'],k)}}
  this.reset();return this.#say(MENU)}
 pause(){const s=this.s;if(s.phase!=='paused'){s.was=s.phase;s.phase='paused'}return this.#say("Okay, hands off. Say go on when you're ready.")}
 resume(){const s=this.s;s.back=false;if(s.phase==='paused'){s.phase=s.was;return s.phase==='hold'?this.#say(this.held):this.repeat()}return this.repeat()}
 repeat(){const s=this.s;if(s.phase==='stop')return this.#say(s.halt,AGAIN);if(s.phase==='hold')return this.step.swapTo?this.#say(this.held):this.speak();if(s.phase==='step')return s.slip?this.#say(this.step.not?.[s.slip]||null,this.part):this.#say(this.step.water==='on'&&s.shut?'First, turn the water back on at the wall.':null,this.line,this.step.ask);if(s.phase==='ask')return this.#say(this.r.clues[s.ask].ask);
  if(s.phase==='open')return this.#say(s.after?'Switch it off and unplug it again first.':this.r.open,this.r.openAsk);if(s.phase==='cause')return this.#say(this.r.causes[s.cause].because,'Shall we fix it?');return this.#say(s.repair?"Tell me what you see.":MENU)}
 why(lead=[]){const s=this.s;if(s.phase==='step')return this.#say(...(lead.length?lead:[this.step.why]),this.part);
  if(s.phase==='ask'){return this.#say(...(lead.length?lead:[this.r.clues[s.ask].why]),this.r.clues[s.ask].ask)}
  if(s.phase==='cause')return this.#say(this.r.causes[s.cause].because,'Shall we fix it?');return this.repeat()}
 // The phone call has moved into this page's session.
 joined(){const s=this.s;if(s.phase==='paused')s.phase=s.was;return this.#say("You're joined to the page.",this.s.repair?this.repeat():"Tell me what's wrong.")}
 // The same phone number calls again in the middle of a repair.
 get open(){return !!this.s.repair&&!['done','listen','stop','stuck'].includes(this.s.phase)}
 welcome(){const s=this.s;if(s.phase==='step'&&this.step.wait)return this.#say('Welcome back.',this.part);
  if(s.phase==='hold'&&this.step.swapTo){s.asked=true;return this.#say('Welcome back.',INHAND)}
  if(s.phase!=='paused'){s.was=s.phase;s.phase='paused'}s.back=true;return this.#say(`Welcome back. We were on the ${this.r.name.toLowerCase()}. Say go on to pick up there, or start over for something else.`)}
 tell(...lines){return this.#say(...lines,this.lastAsk())}
 // They cannot tell. Say what to look for once, then try the other questions. Each one gets a second chance, and then we stop asking.
 unsure(){const s=this.s;if(s.phase!=='ask')return this.lost();const k=s.ask,skips=s.skips||={};s.unsure=(s.unsure||0)+1;
  if(!skips[k]&&s.unsure<2)return this.#say(this.r.clues[k].tell,this.r.clues[k].ask);
  s.unsure=0;skips[k]=(skips[k]||0)+1;const n=x=>skips[x]||0,open=this.useful().filter(x=>n(x)<2).sort((a,b)=>n(a)-n(b)),other=open.find(x=>x!==k);
  if(other){s.ask=other;return this.#say("That's fine, we'll come at it another way.",this.r.clues[other].ask)}
  if(n(k)<2)return this.#say(BLUR,this.r.clues[k].ask);
  s.phase='stuck';s.ask=null;s.blur=true;return this.#say(BLUR,'Say go on when you can, or start over for something else.')}
 // Unsure in the middle of a step: the reason first, then the step again, then a rest. Never the same words three times.
 lost(){const s=this.s,id=this.stepId||s.phase,n=s.lost?.id===id?s.lost.n+1:1;s.lost={id,n};if(s.phase!=='step'||n<2)return this.why();if(n<3)return this.repeat();s.lost=null;return this.pause()}
 // Changing an answer opens the question again. It never assumes the opposite.
 reopen(id,who){const s=this.s;if(!s.clues[id]||s.phase==='stop')return null;s.redo={id,value:s.clues[id]};delete s.clues[id];delete s.said[id];s.tried=[];s.cause=null;this.#note(who,'redo',{id});return this.#next(["Let's look at that one again."],null,id)}
 stop(text){this.s.halt=text;this.s.phase='stop';this.s.cause=null;this.s.ask=null;return this.#say(text)}
 // One finished sentence from the caller, already read by the AI (or by the plain word matcher).
 hear(text,m,who='caller'){
  const s=this.s;this.#note(who,'said',{text});
  const danger=alarm(text);if(danger)return this.stop(danger);
  if(m.intent==='danger')return this.stop('Stop there. That sounds unsafe, and I only guide low-risk jobs. Please call someone qualified.');
  if(RESTART.test(text)&&!NOT.test(text)){this.reset();return repairs[m.repair]&&m.repair!==s.repair?this.start(m.repair,who):this.#say(MENU)}
  if(s.phase==='stop')return this.repeat();
  const lead=m.lead?[m.lead]:[];
  // "Hang on, which tube do you mean?" is a question about ours, so say how to tell instead of asking it again.
  if(s.phase==='ask'&&!m.clues?.length&&WHICH.test(text))return this.#say(this.r.clues[s.ask].tell,this.r.clues[s.ask].ask);
  if(m.intent==='stop'&&!m.clues?.length&&!m.touching)return s.repair?this.pause():this.#say(...lead,MENU); // nothing to pause yet
  // Paused is a rest, not a trap: news about the repair wakes it, and so does describing it again after calling back.
  if(s.phase==='paused'&&!(m.repair&&m.repair!==s.repair)){
   if(ELSE.test(text)&&!NOT.test(text)){this.reset();return this.#say(MENU)}
   const news=m.touching&&s.was==='step'||m.clues?.some(c=>this.r.clues[c.id]&&s.clues[c.id]!==c.value);
   if(news){s.phase=s.was;s.back=false}
   else if(['go','yes','done','repeat'].includes(m.intent)||m.clues?.length||s.back&&m.intent==='describe')return this.resume();
   else return this.#say("I'm still here. Say go on when you're ready.",'Or say start over for something else.')}
  if(m.intent==='other'&&(!m.repair||!s.repair)&&!m.clues?.length&&!m.touching)return this.#say(NONE,s.repair?this.lastAsk():MENU);
  if(m.repair&&m.repair!==s.repair){
   if(!repairs[m.repair])return this.#say(NONE,MENU);
   this.start(m.repair,who);
   if(m.clues?.length){const open=this.s.phase==='open';for(const c of m.clues)if(this.r.clues[c.id]){this.s.clues[c.id]=c.value;this.s.said[c.id]={quote:c.quote,who};this.#note(who,'clue',c)}
    if(open)return this.#say(...lead,this.r.open,this.r.openAsk);return this.#next([...lead,this.r.open],m.next)}
   return this.#say(...lead,...this.s.say);
  }
  if(!s.repair)return this.#say(...lead,MENU);
  // Said in plain words, unplugged is a yes, also when the reader files it as a general answer. Doubt, a plan or a question is not.
  if(s.phase==='open'&&['answer','describe','done','unclear'].includes(m.intent)&&OUT.test(text)&&!NOT.test(text)&&!UNSURE.test(text)&&!LATER.test(text)&&!INN.test(text))m={...m,intent:'yes'};
  if(m.intent==='back')return this.back();
  if(m.intent==='repeat')return this.repeat();
  if(m.intent==='but'&&s.phase==='step'&&!s.slip)return this.but(who,m.clues);
  // The repair changes what they see. "It's clipped on" or "now it pulls back" is progress, not a corrected answer, unless they say they were wrong.
  if(s.phase==='step'&&['do','check'].includes(this.step.kind)&&m.clues?.length&&!TOOK.test(text)){const e=this.r.causes[s.cause],won=c=>c.id===e.key&&s.clues[c.id]===e.expect[c.id]&&c.value!==e.expect[c.id];
   if(m.clues.some(won)&&(['yes','done'].includes(m.intent)||m.intent==='answer'&&this.step.kind==='do'&&!s.slip&&this.r.clues[e.key].part===this.step.part))m={...m,intent:m.intent==='answer'?'yes':m.intent,clues:m.clues.filter(c=>!won(c))}}
  // At a check, an observation is the result: the fault gone is a yes, another fault showing is trouble left.
  if(m.clues?.length&&s.phase==='step'&&this.step.kind==='check'&&!s.slip&&['answer','describe'].includes(m.intent)){const K=Object.entries(this.r.causes),e=this.r.causes[s.cause];
   if(m.clues.some(c=>K.some(([,x])=>x.key===c.id&&x.expect[c.id]===c.value)))return this.but(who,m.clues);
   if(m.clues.some(c=>c.id===e.key&&c.value!==e.expect[e.key]))return this.yes(who,lead)}
  if(m.clues?.length){
   if(m.clues.some(c=>s.clues[c.id]&&s.clues[c.id]!==c.value))lead.splice(0,9,"Okay, that changes things.");
   const open=s.phase==='open',x=open?null:this.clues(m.clues,who,m.next,lead);
   if(open){for(const c of m.clues){s.clues[c.id]=c.value;s.said[c.id]={quote:c.quote,who}}if(m.intent!=='yes')return this.#say(...lead,this.r.openAsk);return this.#next(lead,m.next)}
   if(x)return x;
  }
  // Naming the thing the step asked them to look for is the answer, not a wrong part.
  if(s.phase==='step'&&!s.slip&&this.step.sees&&m.touching===this.step.sees){if(['answer','describe','yes','done'].includes(m.intent)&&!NOT.test(text))return this.yes(who,lead);m={...m,touching:null}}
  // "The foot. It's up and the thread is out" after a wrong part names the right one and finishes the step.
  if(this.step?.hold&&s.phase==='step'&&m.touching&&m.touching!==this.step.part&&['answer','no','different'].includes(m.intent))return this.no(who);
  if(s.slip&&m.touching===this.step?.part&&this.step.kind==='do'&&!this.step.look&&!this.step.tune&&(m.intent==='done'||m.intent==='yes'&&text.split(/\s+/).length>5)){s.slip=null;return this.advance(who,lead)}
  // "Yes, there's a little spiral on it" answers a look step, even when the reader only hears a part being named.
  if(s.phase==='step'&&this.step.look&&!s.slip&&m.touching===this.step.part&&['answer','describe'].includes(m.intent)&&/^\W*(yes|yeah|yep)\b/i.test(text)&&!NOT.test(text)&&this.shows(text))return this.yes(who,lead);
  if(m.touching&&s.phase==='step'&&!(m.touching===this.step.part&&this.step.kind!=='find'&&!s.slip&&['yes','done','no','worse','same'].includes(m.intent))){const x=this.touch(m.touching,who,lead);if(x)return x}
  if(m.intent==='why')return this.why(lead);
  if(s.phase==='ask'&&['unclear','answer','describe','different'].includes(m.intent)&&(UNSURE.test(text)||/can['’]?t see|i guess/i.test(text)))return this.unsure();
  if(['step','open'].includes(s.phase)&&!m.touching&&['yes','done','answer','unclear'].includes(m.intent)&&UNSURE.test(text))return this.lost();
  // Unplugged has to be said plainly. "It is not unplugged" never counts, whatever the reader made of it.
  if(s.phase==='open'&&['yes','done'].includes(m.intent)&&NOT.test(text)&&!/^\W*(yes|yeah|yep)\b/i.test(text))return this.no(who);
  if(s.phase==='hold'&&this.step.swapTo&&['yes','done','go','answer','describe','unclear'].includes(m.intent)&&!NOT.test(text)&&!LATER.test(text)){
   // "Okay" may only mean they heard us. Working on the toilet again needs the new part in hand.
   if(HAVE.test(text)||s.asked&&['yes','done'].includes(m.intent))return this.yes(who,lead);if(m.intent==='yes'||m.intent==='done'){s.asked=true;return this.#say(INHAND)}}
  if(m.intent==='different'&&s.phase==='step'&&this.step.hold)return this.no(who);
  if(m.intent==='different')return s.phase==='step'?this.#say(...(lead.length?lead:["Then don't turn anything."]),'Tell me what you see, or tap the part you are on.'):this.#say(...lead,this.lastAsk());
  // "Done" says the hands have finished. A check needs to hear what they see.
  if(m.intent==='done'&&(s.phase==='ask'||s.phase==='step'&&!s.slip&&(this.step.kind==='check'||this.step.look||this.step.tune)))return this.#say('Good. Now tell me what you see.',this.lastAsk());
  if(m.intent==='worse')return this.worse(who,lead);
  if(m.intent==='same')return this.same(who,lead);
  if(m.intent==='yes'||m.intent==='done')return this.yes(who,lead);
  if(m.intent==='no')return this.no(who,lead);
  if(m.intent==='go')return s.phase==='cause'||s.blur?this.yes(who,lead):this.repeat();
  return this.#say(...(lead.length?lead:["I didn't catch that."]),this.lastAsk());
 }
 // Do their words name what this step asks them to see, beyond the part itself?
 shows(text){const W=t=>t.toLowerCase().match(/[a-z]{4,}/g)||[],own=W(this.r.parts[this.step.part].name),has=W(text);return W((this.step.ok||'').split(';')[0]).some(w=>!own.includes(w)&&has.includes(w))}
 lastAsk(){const s=this.s;return s.phase==='hold'&&this.step.swapTo?this.held:s.phase==='step'?this.part:s.phase==='ask'?this.r.clues[s.ask].ask:s.phase==='open'?this.r.openAsk:s.phase==='cause'?'Shall we fix it?':s.repair?'What do you see?':"Tell me what's wrong."}
}
export {MENU,NONE,flip};
