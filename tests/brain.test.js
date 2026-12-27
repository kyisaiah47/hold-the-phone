import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Brain} from '../public/shared/brain.js';import {repairs,sources} from '../public/shared/repairs.js';
const lines=new Set(JSON.parse(fs.readFileSync('server/lines.json')));
const pick=(a,r)=>a[Math.floor(r()*a.length)],seeded=n=>()=>(n=Math.imul(n^n>>>15,n|1),n^=n+Math.imul(n^n>>>7,n|61),((n^n>>>14)>>>0)/4294967296);
// 3,000 callers who say anything in any order. The rules below must hold after every single turn.
test('random callers never get past the rules',()=>{
 const reached=new Set(),causes=new Set(),unrecorded=new Set();let turns=0,stopped=0;
 for(let n=1;n<=3000;n++){const r=seeded(n*7919),b=new Brain();b.hello();b.start(pick(Object.keys(repairs),r));
  for(let i=0;i<40;i++){const was=structuredClone(b.s),step=b.step,id=b.stepId,R=b.r;if(!R)b.start(pick(Object.keys(repairs),r));
   const parts=Object.keys(b.r.parts),clues=Object.keys(b.r.clues),right=b.step?.part,a=pick(['yes','yes','yes','no','touch','right','right','clue','back','why','pause','resume','hear'],r);let part;
   if(a==='touch')b.touch(part=pick(parts,r),'caller');else if(a==='right')right&&b.touch(part=right,'page');
   else if(a==='clue')b.clues([{id:pick(clues,r),value:pick(['yes','no'],r)}],'page');
   else if(a==='hear')b.hear('something',{intent:pick(['yes','no','go','different','stop','other','back','unclear'],r),clues:r()<.3?[{id:pick(clues,r),value:'yes',quote:'q'}]:[],touching:r()<.4?pick(parts,r):null});
   else a==='why'?b.why():b[a]('caller');
   turns++;const s=b.s;
   if(s.phase==='step'){reached.add(b.stepId);causes.add(s.cause);
    const c=b.r.causes[s.cause];for(const [k,v] of Object.entries(c.expect))assert.ok(!s.clues[k]||s.clues[k]===v,`cause ${s.cause} contradicts ${k}`);
    if(c.key)assert.ok(s.clues[c.key],`cause ${s.cause} named without its key answer`);
    for(const h of s.hits)assert.ok(c.steps.indexOf(h)<=s.step)}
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
