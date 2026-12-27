import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Brain} from '../public/shared/brain.js';import {repairs,sources} from '../public/shared/repairs.js';
const lines=new Set(JSON.parse(fs.readFileSync('server/lines.json')));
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
 assert.deepEqual(missing,[]);assert.deepEqual([...unrecorded],[],'lines with no recording');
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
 for(const cause of ['side','depth','height']){const mk=()=>{const b=new Brain();b.start('cabinet');Object.assign(b.s,{phase:'step',cause,step:1,clues:{...repairs.cabinet.causes[cause].expect}});return b};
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
test('water that climbs twice stops the turning',()=>{const b=new Brain();b.start('toilet');b.yes();b.yes();step(b,'high-check');b.worse('caller');assert.equal(b.s.phase,'step');b.worse('caller');assert.equal(b.s.phase,'stuck');assert.equal(b.s.say[0],'Stop turning it now.')});
test('the right part and the finished action can come in one sentence',()=>{const b=new Brain();b.start('sewing');Object.assign(b.s,{phase:'step',cause:'tension',step:1,ask:null,clues:{under:'yes',drag:'no'}});talk(b,{touching:'needle'},{t:"presser foot, it's up and the thread is out",intent:'done',touching:'foot'});assert.equal(b.stepId,'rethread')});
test('still running after the hose moves on to the chain',()=>{const b=new Brain();b.start('toilet');talk(b,{clues:[c('spill','no'),c('dip','yes')]});b.yes();step(b,'hose-check');b.no('page');assert.equal(b.s.ask,'taut')});
