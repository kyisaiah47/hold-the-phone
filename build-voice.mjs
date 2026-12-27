// Records every fixed line once, so a repair costs almost nothing to speak. Run: KEYS=dir node build-voice.mjs
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync,unlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {repairs,stops} from './public/shared/repairs.js';
import {key,speak} from './server/voice.js';
const L=new Set(),add=t=>t&&L.add(t);
for(const r of Object.values(repairs)){add(r.open);add(r.openAsk);
 for(const c of Object.values(r.clues))add(c.ask);for(const c of Object.values(r.causes)){add(c.because);add(c.also)}
 for(const p of Object.values(r.parts))add(`That's the ${p.name}. Leave it alone for now.`);
 for(const s of Object.values(r.steps)){[s.say,s.ask,s.why,s.wrong,s.hold,s.flip,s.worse].forEach(add);Object.values(s.not||{}).forEach(add)}}
stops.forEach(s=>add(s[1]));[2,3,4].forEach(n=>add(`That answer splits the ${n} causes still left.`));
for(const f of ['public/shared/brain.js','server/index.js','server/room.js'])for(const m of readFileSync(f,'utf8').matchAll(/"([A-Z][^"\n]{6,}[.?!])"|'([A-Z][^'\n]{6,}[.?!])'/g))add(m[1]||m[2]);
const lines=[...L];writeFileSync('server/lines.json',JSON.stringify(lines,null,1));console.log(lines.length,'lines',lines.join(' ').length,'letters');
if(process.env.KEYS){
 const {WebSocket}=await import('ws'),apiKey=readFileSync(process.env.KEYS+'/OPENAI_API_KEY','utf8').trim();
 const open=k=>new Promise((ok,no)=>{const w=new WebSocket('wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1-mini',{headers:{Authorization:'Bearer '+k}});w.on('open',()=>ok(w));w.on('error',no)});
 mkdirSync('public/voice',{recursive:true});const want=new Set(lines.map(t=>key(t)+'.mp3'));if(want.size!==lines.length)throw Error('two lines share a key');
 for(const f of readdirSync('public/voice'))if(!want.has(f))unlinkSync('public/voice/'+f);
 let usd=0,bad=[];const todo=lines.filter(t=>!existsSync(`public/voice/${key(t)}.mp3`));
 await Promise.all([...Array(8)].map(async()=>{for(let t;t=todo.shift();){let done;for(let i=0;i<4&&!done;i++)try{const x=await speak(t,apiKey,{open,limit:30000});usd+=x.usd;execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i','-','-b:a','48k',`public/voice/${key(t)}.mp3`],{input:x.pcm});done=1}catch(e){usd+=e.usd||0;if(i===3)bad.push([e.message,t,e.said])}}}));
 console.log('spent $'+usd.toFixed(3),'failed',bad);
}
