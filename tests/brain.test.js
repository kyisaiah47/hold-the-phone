import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Brain} from '../public/shared/brain.js';import {repairs,sources} from '../public/shared/repairs.js';
const lines=new Set(JSON.parse(fs.readFileSync('server/lines.json')));
// Newer lines that have no recording yet. The phone line speaks them anyway; the page uses the device's own voice.
const spokenLive=['Tell me when you have the new one.',repairs.toilet.steps['flap-check'].hold,repairs.toilet.steps['flap-check'].last,repairs.toilet.steps['flap-hook'].swapSay,'The water is still off at the wall.','Or say start over for something else.','Say go on when you can, or start over for something else.'];
const pick=(a,r)=>a[Math.floor(r()*a.length)],seeded=n=>()=>(n=Math.imul(n^n>>>15,n|1),n^=n+Math.imul(n^n>>>7,n|61),((n^n>>>14)>>>0)/4294967296);
// 3,000 callers who say anything in any order. The rules below must hold after every single turn.
test('random callers never get past the rules',()=>{
 const reached=new Set(),causes=new Set(),unrecorded=new Set();let turns=0,stopped=0;
 for(let n=1;n<=3000;n++){const r=seeded(n*7919),b=new Brain();b.hello();b.start(pick(Object.keys(repairs),r));
  for(let i=0;i<40;i++){const was={...b.s},step=b.step,id=b.stepId,R=b.r;if(!R)b.start(pick(Object.keys(repairs),r));
   const parts=Object.keys(b.r.parts),clues=Object.keys(b.r.clues),right=b.step?.part,a=pick(["yes","yes","yes","no","worse","same","touch",'right','right','clue','back','why','pause','resume','hear'],r);let part;
   if(a==='touch')b.touch(part=pick(parts,r),'caller');else if(a==='right')right&&b.touch(part=right,'page');
   else if(a==='clue')b.clues([{id:pick(clues,r),value:pick(['yes','no'],r)}],'page');
   else if(a==='hear')b.hear('something',{intent:pick(["yes","no","done","worse","same","go","different","stop","other","back","unclear"],r),clues:r()<.3?[{id:pick(clues,r),value:'yes',quote:'q'}]:[],touching:r()<.4?pick(parts,r):null});
   else a==='why'?b.why():b[a]('caller');
   turns++;const s=b.s;
   if(s.phase==='step'){reached.add(b.stepId);causes.add(s.cause);
    const c=b.r.causes[s.cause];for(const [k,v] of Object.entries(c.expect))assert.ok(!s.clues[k]||s.clues[k]===v,`cause ${s.cause} contradicts ${k}`);
    if(c.key)assert.ok(s.clues[c.key],`cause ${s.cause} named without its key answer`);
    for(const h of s.hits)assert.ok(c.steps.indexOf(h)<=s.step,`${a} ${was.phase} ${id} to ${b.stepId} hits ${s.hits} was ${was.hits}`)}
   if(was.phase==='step'&&s.phase==='step'&&s.cause===was.cause&&s.step>was.step){
    assert.equal(s.step,was.step+1,'skipped a step');
    if(step.kind==='find')assert.ok(part===step.part||a==='hear','a plain yes passed a find step '+id);
    if(a==='yes')assert.ok(!was.slip,'yes passed after a wrong part')}
   if(part&&step?.not?.[part]&&was.phase==='step'){stopped++;assert.equal(s.say[0],'Stop there.');assert.equal(s.step,was.step)}
   for(const l of s.say)if(!lines.has(l))unrecorded.add(l);
  }}
 // and one straight, correct caller per cause
 for(const [k,R] of Object.entries(repairs))for(const [cid,c] of Object.entries(R.causes)){const b=new Brain();b.start(k);if(b.s.phase==='open')b.yes('caller');
  for(let i=0;i<9&&b.s.phase==='ask';i++){const v=c.expect[b.s.ask];assert.ok(v,cid+' asked something that does not matter: '+b.s.ask);b[v]('caller')}assert.equal(b.s.cause,cid);b.yes('caller');
  for(let i=0;i<12&&b.s.phase==='step';i++){reached.add(b.stepId);b.step.kind==='find'?b.touch(b.step.part,'caller'):b.yes('caller');for(const l of b.s.say)if(!lines.has(l))unrecorded.add(l)}assert.equal(b.s.phase,'done',cid)}
 const all=Object.values(repairs).flatMap(r=>Object.keys(r.steps)),missing=all.filter(x=>!reached.has(x));
 console.log(`${turns} turns, ${stopped} wrong parts stopped, ${reached.size}/${all.length} steps and ${causes.size} causes reached`);
 assert.deepEqual(missing,[]);assert.deepEqual([...unrecorded].filter(l=>!spokenLive.includes(l)),[],'lines with no recording');
});
test('every step names a source, a part, a wrong way',()=>{for(const r of Object.values(repairs))for(const [id,s] of Object.entries(r.steps)){
 assert.ok(s.src.length&&s.src.every(k=>sources[k]?.[1].startsWith('https://')),id);assert.ok(r.parts[s.part],id);assert.ok(s.kind==='find'?Object.keys(s.not).length:s.wrong,id);for(const k in s.not||{})assert.ok(r.parts[k],id+k)}});
test('danger always wins',()=>{for(const t of ['I can smell gas','there are sparks']){const b=new Brain();b.start('toilet');b.hear(t,{intent:'yes',clues:[]});assert.equal(b.s.phase,'stop',t);b.yes('caller');}});
const talk=(b,...l)=>l.map(m=>b.hear(m.t||'x',{intent:'answer',clues:[],...m}).join(' '));
const c=(id,value)=>({id,value,quote:'x'});
test('water left off is turned back on after a changed answer',()=>{
 const b=new Brain();b.start('toilet');talk(b,{clues:[c('spill','no'),c('dip','no'),c('taut','yes')]},{intent:'yes'},{intent:'yes'});
 assert.equal(b.stepId,'chain-find');talk(b,{clues:[c('dip','yes')]});assert.equal(b.s.cause,'hose');
 talk(b,{intent:'yes'},{touching:'hose'});const [x]=talk(b,{intent:'yes'});assert.equal(b.stepId,'hose-check');assert.match(x,/turn the water back on/);
 const [y]=talk(b,{intent:'yes'});assert.equal(b.s.cause,'chain');assert.match(y,/chain is pulled tight/);
 const later=new Brain(structuredClone(b.s));later.no('caller');assert.equal(later.s.phase,'done');assert.equal(later.s.cause,'hose');
 talk(b,{intent:'yes'});assert.equal(b.stepId,'water-off')});
test('water already off is not asked for twice',()=>{
 const b=new Brain();b.start('toilet');talk(b,{clues:[c('spill','no'),c('dip','no'),c('taut','yes')]},{intent:'yes'},{intent:'yes'});
 talk(b,{clues:[c('taut','no')]});const [x]=talk(b,{intent:'yes'});assert.equal(b.stepId,'drain');assert.match(x,/still off/)});
test('done never passes a check, only what they see does',()=>{
 for(const [id,r] of Object.entries(repairs))for(const [cause,k] of Object.entries(r.causes))k.steps.forEach((st,i)=>{const p=r.steps[st];if(p.kind!=='check'&&!p.look&&!p.tune)return;
  const b=new Brain();b.start(id);Object.assign(b.s,{phase:'step',cause,step:i,clues:{...k.expect}});talk(b,{intent:'done'});assert.equal(b.stepId,st,st);assert.equal(b.s.phase,'step')})});
test('worse undoes the turn, twice worse or three times the same rechecks the screw',()=>{
 for(const cause of ['side','depth','height']){const mk=()=>{const b=new Brain();b.start('cabinet');Object.assign(b.s,{phase:'step',cause,step:repairs.cabinet.causes[cause].steps.indexOf(cause+'-turn'),clues:{...repairs.cabinet.causes[cause].expect}});return b};
  let b=mk();assert.match(b.line,/ clockwise/);const [x]=talk(b,{intent:'worse'});assert.match(x,/Undo.*anticlockwise/);assert.equal(b.stepId,cause+'-turn');talk(b,{intent:'worse'});assert.equal(b.stepId,cause+'-find');
  b=mk();talk(b,{intent:'same'},{intent:'same'},{intent:'same'});assert.equal(b.stepId,cause+'-find');
  b=mk();const [q]=talk(b,{intent:'no'});assert.match(q,/same as before, or worse/);talk(b,{intent:'yes'});assert.equal(b.stepId,cause==='height'?'height-check':'door-check');talk(b,{intent:'no'});if(cause!=='height'){assert.match(b.s.say[0],/What is still off/);b.no('page')}assert.equal(b.stepId,cause+'-turn')}});
test('a wrong part gets one question, not two',()=>{
 const b=new Brain();b.start('sewing');Object.assign(b.s,{phase:'step',cause:'tension',step:0,clues:{under:'yes',drag:'no'}});
 const [x]=talk(b,{touching:'needle'});assert.equal(x.split('?').length-1,1);const [y]=talk(b,{intent:'yes'});assert.equal(y,'Not yet. Which part are you on now?')});

test('a good answer with trouble left keeps the good news and asks about the rest',()=>{
 const hi=new Brain();hi.start('toilet');hi.yes();Object.assign(hi.s,{phase:'step',step:3});talk(hi,{intent:'but'});
 assert.equal(hi.s.phase,'ask');assert.equal(hi.s.clues.spill,'no');assert.equal(hi.s.ask,'dip');assert.deepEqual(hi.s.fixed,['high']);
 const side=()=>{const b=new Brain();b.start('cabinet');Object.assign(b.s,{phase:'step',cause:'side',step:2,ask:null,clues:{wobble:'no',taper:'yes'}});return b};
 let b=side();talk(b,{intent:'but',clues:[{id:'lower',value:'yes',quote:'low'}]});assert.equal(b.s.cause,'height');
 b=side();talk(b,{intent:'but'});assert.match(b.s.say[0],/What is still off/);talk(b,{intent:'answer',clues:[{id:'taper',value:'yes',quote:'leans'}]});assert.equal(b.stepId,'side-turn');
 b.s.step=1;talk(b,{intent:'but'});assert.equal(b.stepId,'side-turn');assert.match(b.s.say.join(' '),/keep going/)});
test('a low door is checked for leaning before anyone calls it height',()=>{
 const b=new Brain();b.start('cabinet');b.clues([{id:'lower',value:'yes'}],'caller');b.no();assert.equal(b.s.ask,'taper');b.no();assert.equal(b.s.cause,'height');b.back()});
test('at a check, what they see counts as the answer',()=>{const mk=()=>{const b=new Brain();b.start('toilet');b.yes();Object.assign(b.s,{phase:'step',step:3});return b};
 let b=mk();talk(b,{intent:'answer',clues:[{id:'spill',value:'no',quote:'below the top'}]});assert.equal(b.s.phase,'done');
 b=mk();talk(b,{intent:'answer',clues:[{id:'spill',value:'yes',quote:'over the top'}]});assert.equal(b.stepId,'high-turn')});

const step=(b,id)=>{while(b.stepId!==id)b.step.kind==='find'?b.touch(b.step.part,'caller'):b.yes('caller')};
test('a door that leans and hangs low gets both repairs',()=>{const b=new Brain();b.start('cabinet');talk(b,{clues:[c('lower','yes'),c('taper','yes')]});
 while(b.s.phase==='ask')b.no('caller');assert.equal(b.s.cause,'side');b.yes();step(b,'door-check');b.yes('caller');assert.equal(b.s.cause,'height');assert.match(b.s.say[0],/too high or too low/);b.yes();step(b,'height-check');b.yes('caller');assert.equal(b.s.phase,'done');assert.deepEqual(b.s.fixed,['side','height'])});
test('a part that looks different is never turned',()=>{for(const m of [{intent:'no'},{intent:'different'},{intent:'but'}]){const b=new Brain();b.start('toilet');b.yes();b.yes();b.touch('screw','caller');assert.equal(b.stepId,'high-match');talk(b,{intent:'done'});assert.equal(b.stepId,'high-match');talk(b,m);assert.equal(b.s.phase,'hold');b.yes('caller');assert.equal(b.s.phase,'hold');b.back();assert.equal(b.stepId,'high-match')}});
test('opening an answer again does not assume the opposite',()=>{const b=new Brain();b.start('toilet');b.no('page');b.reopen('spill','page');assert.equal(b.s.ask,'spill');assert.equal(b.s.clues.spill,undefined);b.no('page');assert.equal(b.s.clues.spill,'no');assert.ok(!b.s.log.some(l=>l.kind==='reopen'));b.reopen('spill','page');b.yes('page');assert.equal(b.s.cause,'high');assert.ok(b.s.log.some(l=>l.kind==='reopen'))});
test('not sure gets a way to tell, then another question',()=>{const b=new Brain();b.start('toilet');b.hear('maybe a little I guess',{intent:'unclear',clues:[]});assert.match(b.s.say[0],/rim of the thick tube/);assert.equal(b.s.ask,'spill');b.unsure();assert.notEqual(b.s.ask,'spill')});
test('water that climbs higher puts the screw back and stops',()=>{const b=new Brain();b.start('toilet');b.yes();b.yes();step(b,'high-check');b.worse('caller');assert.equal(b.s.phase,'stuck');assert.match(b.s.say[0],/back to where it started/)});
const sewn=()=>{const b=new Brain();b.start('sewing');b.yes();Object.assign(b.s,{ask:null,phase:'cause',cause:'tension',clues:{under:'yes',drag:'no'}});b.yes();step(b,'sew-test');return b},unplug=b=>{assert.equal(b.s.phase,'open');assert.match(b.s.say.join(' '),/unplug it again/)};
test('after the test seam, going back asks for the plug to come out first',()=>{const b=sewn();b.back();unplug(b);b.no();assert.equal(b.s.phase,'open');b.back();unplug(b);b.yes();assert.equal(b.stepId,'pull-test');assert.equal(b.s.phase,'step')});
test('a changed answer after the test seam waits for the plug too',()=>{let b=sewn();b.reopen('drag','page');unplug(b);b.yes();assert.equal(b.s.ask,'drag');
 b=sewn();b.yes();assert.equal(b.s.phase,'done');b.reopen('drag','page');unplug(b);
 b=sewn();b.clues([{id:'drag',value:'yes'}],'page');unplug(b);b.yes();assert.equal(b.s.phase,'ask');assert.equal(b.s.clues.drag,'yes')});
test('a front loading machine stops before the bobbin is touched',()=>{const b=new Brain();b.start('sewing');b.yes();Object.assign(b.s,{ask:null,phase:'cause',cause:'bobbin',clues:{under:'yes',drag:'yes',lever:'yes'}});b.yes();assert.equal(b.stepId,'bobbin-kind');b.no();assert.equal(b.s.phase,'hold');b.yes();assert.equal(b.s.phase,'hold')});
test('which one do you mean gets a way to tell',()=>{const b=new Brain();b.start('toilet');b.hear('Hang on, hang on. Which tube do you mean?',{intent:'stop',clues:[]});assert.equal(b.s.ask,'spill');assert.match(b.s.say[0],/thick tube/)});
test('the right part and the finished action can come in one sentence',()=>{const b=new Brain();b.start('sewing');Object.assign(b.s,{phase:'step',cause:'tension',step:1,ask:null,clues:{under:'yes',drag:'no'}});talk(b,{touching:'needle'},{t:"presser foot, it's up and the thread is out",intent:'done',touching:'foot'});assert.equal(b.stepId,'rethread')});
test('still running after the hose moves on to the chain',()=>{const b=new Brain();b.start('toilet');talk(b,{clues:[c('spill','no'),c('dip','yes')]});b.yes();step(b,'hose-check');b.no('page');assert.equal(b.s.ask,'taut')});

test('jumping ahead to a later part is not treated as a mistake',()=>{const b=new Brain();b.start('sewing');Object.assign(b.s,{phase:'step',cause:'tension',step:0,ask:null,clues:{under:'yes',drag:'no'}});talk(b,{touching:'foot'});assert.equal(b.s.slip,null);assert.equal(b.stepId,'wheel-up');assert.match(b.s.say[0],/get to that/);talk(b,{touching:'dial'});assert.equal(b.s.slip,'dial')});

import {match} from '../public/shared/words.js';
test('without the AI, a no or a doubt never counts as a yes',()=>{
 const at=(r,o)=>{const b=new Brain();b.start(r);Object.assign(b.s,o);return b},hear=(b,t)=>b.hear(t,match(t,b.s));
 for(const t of ["It is not unplugged","It isn't unplugged","I'm not sure","I don't know, maybe","it is still plugged in"]){const b=at('sewing',{});hear(b,t);assert.equal(b.s.phase,'open',t)}
 {const b=at('sewing',{});hear(b,'yes, it is unplugged');assert.equal(b.s.phase,'ask')}
 for(const t of ["I'm not holding the thin refill hose","I'm not sure, maybe the hose","it isn't the hose"]){const b=at('toilet',{phase:'step',cause:'hose',step:0,ask:null,clues:{spill:'no',dip:'yes'}});hear(b,t);assert.equal(b.stepId,'hose-find',t)}
 for(const [r,k,t] of [['toilet','taut','the chain is not tight'],['toilet','dip','the hose is not under water'],['cabinet','wobble',"the hinges aren't firm"]])assert.ok(!match(t,{repair:r,phase:'ask'}).clues.some(c=>c.id===k&&c.value===(r==='cabinet'?'no':'yes')),t);
 assert.deepEqual(match('it is not flush',{repair:'cabinet',phase:'ask'}).clues.map(c=>c.id+c.value),['sticksyes'])});
test('a plain unplugged counts even when the reader calls it a general answer',()=>{
 for(const t of ["Yes, it's unplugged.","It's unplugged now","Okay, I pulled the plug","The plug's out"])for(const intent of ['answer','describe','unclear']){const b=new Brain();b.start('sewing');b.hear(t,{intent,clues:[]});assert.notEqual(b.s.phase,'open',t+' '+intent)}
 const b=new Brain();b.start('sewing');b.hear("Yes, it's unplugged.",{intent:'answer',clues:[{id:'under',value:'yes',quote:'x'}]});assert.notEqual(b.s.phase,'open');
 for(const t of ["It's not unplugged","I think it's unplugged","Is it unplugged","Should it be unplugged?","I'll get it unplugged","It was unplugged before","It's almost unplugged","unplugged and then plugged back in"]){const b=new Brain();b.start('sewing');b.hear(t,{intent:'answer',clues:[]});assert.equal(b.s.phase,'open',t)}});
test('even a wrong AI reading cannot say the machine is unplugged',()=>{const b=new Brain();b.start('sewing');b.hear('It is not unplugged',{intent:'yes',clues:[]});assert.equal(b.s.phase,'open')});
test('a wall handle that will not close ends the turning',()=>{const b=new Brain();b.start('toilet');Object.assign(b.s,{phase:'step',cause:'chain',step:0,ask:null,clues:{spill:'no',dip:'no',taut:'yes'}});talk(b,{intent:'no'});assert.equal(b.s.phase,'step');talk(b,{intent:'no'});assert.equal(b.s.phase,'hold');assert.match(b.s.say[0],/plumber/);b.yes('caller');assert.equal(b.s.phase,'hold')});
test('the slow leak is timed with the water off',()=>{const b=new Brain();b.start('toilet');Object.assign(b.s,{phase:'step',cause:'flapper',step:4,ask:null,shut:true,clues:{spill:'no',dip:'no',taut:'no'}});b.yes();assert.match(b.s.say.join(' '),/water back on.*pencil/);b.yes();assert.equal(b.stepId,'flap-shut');b.yes();assert.equal(b.s.shut,true);assert.doesNotMatch(b.s.say.join(' '),/back on/);b.yes();assert.equal(b.s.phase,'done');assert.match(b.s.say[0],/water back on/)});
test('a plain hinge screw is loosened, not turned',()=>{const b=new Brain();b.start('cabinet');Object.assign(b.s,{phase:'step',cause:'depth',step:1,ask:null,clues:{wobble:'no',lower:'no',sticks:'yes',taper:'no'}});b.no();assert.equal(b.s.phase,'hold');assert.match(b.s.say[0],/loosen/);b.yes();assert.equal(b.stepId,'door-check')});
test('seeing the arm finishes the wheel step',()=>{for(const [t,id] of [['I can see the metal arm now','foot-up'],["I can't see the arm",'wheel-up']]){const b=new Brain();b.start('sewing');Object.assign(b.s,{phase:'step',cause:'tension',step:0,ask:null,clues:{under:'yes',drag:'no'}});talk(b,{t,intent:'answer',touching:'lever'});assert.equal(b.stepId,id);assert.equal(b.s.slip,null)}});

test('the repair working is progress, not a changed answer',()=>{const at=(id,cause,st)=>{const b=new Brain();b.start(id);Object.assign(b.s,{phase:'step',cause,ask:null,step:repairs[id].causes[cause].steps.indexOf(st),clues:{...repairs[id].causes[cause].expect}});return b},dip=[{id:'dip',value:'no',quote:'clipped on'}],drag=[{id:'drag',value:'yes',quote:'pulls back'}];
 for(const intent of ['yes','done','answer']){const b=at('toilet','hose','hose-clip');b.hear("Done, it's clipped on.",{intent,clues:dip});assert.equal(b.stepId,'hose-check',intent);assert.equal(b.s.cause,'hose')}
 let b=at('sewing','tension','lever-thread');b.hear('Yes, now it pulls back.',{intent:'yes',clues:drag});assert.equal(b.s.cause,'tension');
 // Taking an answer back still reopens the case, and so does new evidence before the hands have done anything.
 b=at('toilet','hose','hose-clip');b.hear('Actually I was wrong, that hose is up in the air.',{intent:'answer',clues:dip});assert.notEqual(b.s.cause,'hose');
 b=at('toilet','hose','hose-find');b.hear('It is clipped at the top.',{intent:'answer',clues:dip});assert.notEqual(b.s.cause,'hose');
 // A wrong part still blocks the step.
 b=at('toilet','hose','hose-clip');b.s.slip='overflow';b.hear("Done, it's clipped on.",{intent:'done',clues:dip});assert.equal(b.stepId,'hose-clip')});

test('a blocked toilet or a wrong number never starts a repair',()=>{let b=new Brain();b.hello();b.hear("the toilet is blocked",{intent:'other',repair:'toilet',clues:[]});assert.equal(b.s.repair,null);
 b=new Brain();b.hello();b.hear('Sorry, wrong number.',{intent:'stop',clues:[]});assert.equal(b.s.phase,'listen')});
test('a look step takes the thing seen as a yes, and worse is never a no',()=>{const at=()=>{const b=new Brain();b.start('cabinet');Object.assign(b.s,{ask:null,phase:'cause',cause:'depth',clues:{wobble:'no',lower:'no',sticks:'yes',taper:'no'}});b.yes();step(b,'depth-match');return b};
 let b=at();talk(b,{intent:'answer',touching:'depth',t:"Yes, there's a little spiral on it."});assert.equal(b.stepId,'depth-turn');
 b=at();talk(b,{intent:'answer',touching:'depth',t:"Yes, I'm on the back screw."});assert.equal(b.stepId,'depth-match');
 b=at();b.worse('caller');assert.equal(b.s.phase,'step');assert.equal(b.stepId,'depth-match')});
