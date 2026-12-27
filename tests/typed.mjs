// The spoken test scripts as typed turns, read by the free model. Quick check before the slow voice runs.
// WRANGLER=path/to/wrangler/cli.js node tests/typed.mjs [toilet cabinet sewing]
import {scripts} from './callers.mjs';import {Brain} from '../public/shared/brain.js';import {understand} from '../server/ai.js';
const {getPlatformProxy}=await import(process.env.WRANGLER||'wrangler'),{env}=await getPlatformProxy({configPath:'tests/free-ai.jsonc',persist:false}),names=process.argv.slice(2);let bad=0,units=0;
await Promise.all((names.length?names:Object.keys(scripts)).map(async n=>{const b=new Brain(),out=[];b.hello();
 for(const L of scripts[n]){if(!L.say)continue;const m=await understand(L.say,b,{AI:env.AI,PAID_AI:'off'});units+=m.neurons||0;b.hear(L.say,m);const s=b.s.say.join(' '),ok=(!L.want||L.want.test(s+' '+b.s.phase))&&(!L.phase||L.phase===b.s.phase);if(!ok)bad++;
  out.push(`${ok?'ok ':'BAD'} ${L.say} | ${s.slice(0,130)} | ${b.s.phase} ${m.model.split('/').pop()} ${m.intent} ${JSON.stringify(m.clues.map(c=>c.id+':'+c.value))} ${m.touching||''}`)}
 console.log(n+'\n'+out.join('\n'))}));
console.log(bad,'wrong,',Math.round(units),'free units');process.exit(bad?1:0);
