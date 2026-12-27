import {cases} from './trial.mjs';
import {lookup} from '../public/guides.js';
import {readFileSync} from 'node:fs';
const rows=JSON.parse(readFileSync('public/ifixit/guides.json'));
for(const [model,part,present,id] of cases){
 const result=lookup(rows,model,part,present);
 console.log(model,part,id,result?.[0]??'-');
 if(result && result[0]!==id)process.exitCode=1;
}
if(process.argv.includes('--jobs')){
 const {mkdirSync,writeFileSync}=await import('node:fs');
 mkdirSync('tests/local',{recursive:true});
 writeFileSync('tests/local/jobs.json',JSON.stringify(cases.map(([model,part,present,id])=>({model,part,present,id,found:lookup(rows,model,part,present)?.[0]}))));
}
