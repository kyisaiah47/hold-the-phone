// Types the "Try this" lines from README.md into the real page, so the demo we ask people to try is known to work.
import {chromium} from 'playwright-core';import {readFileSync,existsSync} from 'node:fs';
const url=process.argv[2]||'http://localhost:8799',md=readFileSync(new URL('../README.md',import.meta.url),'utf8').split('## Try this')[1].split('\n## ')[0];
const lines=[...md.matchAll(/say, "([^"]+)"/gi)].map(m=>m[1]),want=[/hinge/i,/fix it/i,/front/i,/stop there/i,/quarter turn|turn/i];
const b=await chromium.launch({args:['--mute-audio'],channel:existsSync(chromium.executablePath())?undefined:'chrome'}),p=await b.newPage({viewport:{width:1440,height:900}});let bad=0;
await p.goto(url);await p.waitForTimeout(1500);await p.click('#type');await p.click('[data-pick=cabinet]');await p.waitForTimeout(1500);
const at=()=>p.evaluate(()=>`[${document.body.dataset.phase}] `+(document.querySelector('#say')?.innerText||'').replace(/\s+/g,' '));
for(const [i,t] of lines.entries()){const was=await at();await p.fill('#words',t);await p.keyboard.press('Enter');for(let k=0;k<80&&await at()===was;k++)await p.waitForTimeout(100);await p.waitForTimeout(500);const now=await at(),ok=now!==was&&(!want[i]||want[i].test(now));if(!ok)bad++;console.log(ok?'ok ':'BAD',t,'->',now)}
await b.close();process.exit(bad?1:0);
