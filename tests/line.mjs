// A simulated Twilio line against a running server: signed sockets and webhooks, no real call. node tests/line.mjs [url]
import WebSocket from 'ws';import {getExpectedTwilioSignature as sign} from 'twilio/lib/webhooks/webhooks.js';
const url=process.argv[2]||'http://localhost:8799',T=process.env.TWILIO_TEST_TOKEN||'test-only-token',ws=url.replace('http','ws');let ok=0,bad=0;
const t=(n,x,more='')=>{x?ok++:bad++;console.log(x?'pass':'FAIL',n,x?'':more)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms=15000)=>{const s=Date.now();while(Date.now()-s<ms){const x=f();if(x)return x;await wait(25)}return null};
const newRoom=async()=>(await (await fetch(url+'/api/room',{method:'POST'})).json()).code;
const page=async code=>{const w=new WebSocket(`${ws}/api/room/${code}?role=page`,{origin:url}),p={w,send:m=>w.send(JSON.stringify(m)),all:[]};w.on('message',d=>{const m=JSON.parse(d);p.all.push(m);if(m.type==='state')p.s=m});w.on('error',e=>p.err=e.message);await until(()=>p.s||p.err);return p};
// The only messages Twilio accepts from us (error 64107 otherwise).
const odd=[],allow={text:['token','last','lang','interruptible','preemptible'],play:['source','loop','preemptible','interruptible'],sendDigits:['digits'],language:['ttsLanguage','transcriptionLanguage'],end:['handoffData']};
const legal=m=>allow[m.type]&&Object.keys(m).every(k=>k==='type'||allow[m.type].includes(k));
const mine=()=>'+1500'+String(Math.random()).slice(2,9);
const call=async(from=mine(),more={})=>{const u=ws+'/relay',w=new WebSocket(u,{headers:{'X-Twilio-Signature':sign(T,u,{})}}),p={w,heard:[],raw:[],send:m=>w.send(JSON.stringify(m))};w.on('message',d=>{const m=JSON.parse(d);if(!legal(m))odd.push(String(d).slice(0,160));if(m.type==='text')p.heard.push(m.token);p.raw.push(m);if(m.type==='end'){p.over=1;w.close()}});await new Promise((r,j)=>{w.on('open',r);w.on('error',j)});p.send({type:'setup',from,callSid:'CA'+Math.random(),...more});if(!more.connectionType)await until(()=>p.raw.at(-1)?.last);return p};
const says=async(c,voicePrompt,re,ms)=>{const n=c.heard.length;c.send({type:'prompt',voicePrompt,last:true});return until(()=>re.test(c.heard.slice(n).join(' ')),ms)};
const refused=(u,h={})=>new Promise(r=>{const w=new WebSocket(u,{headers:h});w.on('unexpected-response',(q,s)=>r(s.statusCode));w.on('open',()=>r(0));w.on('error',()=>{})});
await Promise.all([
(async()=>{ // join by speech, then both sides steer
 const code=await newRoom(),p=await page(code),q=await page(code),c=await call();t('call greets',/AI helper/.test(c.heard[0]));
 t('spoken code joins the page',await says(c,[...code].map(d=>'zero one two three four five six seven eight nine'.split(' ')[d]).join(' '),/joined to the page/));
 t('page sees the phone',await until(()=>p.s.people.phone===1));
 t('caller describes it',await says(c,"my kitchen cupboard door is crooked, it rubs the one next to it at the top",/door|hinge/i));t('page follows the call',await until(()=>p.s.repair==='cabinet'&&p.s.clues.taper==='yes'),JSON.stringify(p.s.clues));
 t('second screen shows the same',await until(()=>q.s.v===p.s.v&&q.s.repair==='cabinet'));
 await says(c,"no, the hinges are solid and it's the same height as the others",/fix it/);t('call names the cause',await until(()=>p.s.cause==='side'),p.s.phase+p.s.cause);
 let n=c.heard.length;p.send({type:'clue',id:'taper',value:'no'});t('correction on the page speaks on the call',await until(()=>/look at that one again/.test(c.heard.slice(n).join(' '))));t('and reopens the case',await until(()=>p.s.cause!=='side'));
 await says(c,"sorry no, that's wrong, the gap is not even, it's wider at the top",/./);t('correction on the call changes the page',await until(()=>p.s.clues.taper==='yes'&&p.s.cause==='side'),JSON.stringify(p.s.clues));
 await says(c,'yes go ahead',/front|screw/i);c.send({type:'interrupt',utteranceUntilInterrupt:'Look at the hinge'});t('page shows the cut in',await until(()=>p.all.some(m=>m.cutin||m.type==='cutin')));
 t('wrong screw is stopped',await says(c,"I've got the back one",/Stop there/));n=c.heard.length;p.send({type:'yes'});t('a yes cannot skip it',await until(()=>/Not yet/.test(c.heard.slice(n).join(' '))));
 n=c.heard.length;p.send({type:'touch',part:'side'});t('tap on the page moves the call on',await until(()=>/quarter/.test(c.heard.slice(n).join(' '))));
 t('danger stops everything',await says(c,'hang on I can smell gas',/./)&&await until(()=>p.s.phase==='stop'));[p,q,c].forEach(x=>x.w.close())})(),
(async()=>{ // keypad join, wrong code, new voice replaces old
 const code=await newRoom(),p=await page(code),c=await call();for(const d of '00000')c.send({type:'dtmf',digit:d});t('wrong keypad code is explained',await until(()=>/can't find that page/.test(c.heard.join(' '))));
 for(const d of code)c.send({type:'dtmf',digit:d});t('keypad code joins',await until(()=>p.s.people.phone===1));const c2=await call();for(const d of code)c2.send({type:'dtmf',digit:d});t('a second call takes over, one voice only',await until(()=>c.over)&&/voice has moved/.test(c.heard.join(' '))&&p.s.people.phone===1);c2.w.close();t('page sees the hang up',await until(()=>p.s.people.phone===0));p.w.close()})(),
(async()=>{ // hang up in a long wait, call back, lose the line, move the voice
 const from=mine(),all=x=>x.heard.join(' ');let c=await call(from),n;await says(c,'my toilet keeps refilling by itself, no water goes into the tall tube, and the thin hose end is under the water',/fix it/);
 t('page code is offered once',/ask me for the page code/.test(all(c)));await says(c,"what's the page code",/enter \d, \d/);const code=all(c).match(/enter (\d, \d, \d, \d, \d)/)?.[1].replace(/\D/g,'');t('call reads out its page code',!!code);
 const p=await page(code);t('that code opens the same repair',p.s?.repair==='toilet'&&p.s.cause==='hose',JSON.stringify(p.s?.clues));p.send({type:'yes'});await until(()=>p.s.phase==='step');p.send({type:'touch',part:'hose'});await until(()=>p.s.stepId==='hose-clip');n=c.heard.length;p.send({type:'yes'});
 t('a long wait does not need an open call',await until(()=>/hang up now and call back/.test(c.heard.slice(n).join(' '))));const cycle=c.raw.slice(n);t('one reply is one turn, with spaces between lines',cycle.filter(m=>m.last).length===1&&cycle.slice(0,-1).every(m=>m.token.endsWith(' ')),JSON.stringify(cycle));
 c.w.close();await until(()=>p.s.people.phone===0);c=await call(from);t('calling back asks the waiting question',/Welcome back.*stay quiet/.test(all(c)),all(c));t('and stays in the same repair',await until(()=>p.s.people.phone===1));
 const other=await call();t('another number starts fresh',/AI helper/.test(all(other)));other.w.close();const hidden=await call('anonymous');t('a hidden number starts fresh',/AI helper/.test(all(hidden)));hidden.w.close();
 c.w.close();await until(()=>p.s.people.phone===0);c=await call(from,{connectionType:'reconnect'});t('a dropped line rejoins without talking over them',await until(()=>p.s.people.phone===1)&&!c.heard.length,all(c));
 const w=new WebSocket(`${ws}/api/room/${code}?role=talk`,{origin:url});w.on('error',()=>{});await until(()=>w.readyState===1);t('the call says the voice has moved',await until(()=>/voice has moved/.test(all(c))));w.close();c.w.close();p.w.close()})(),
(async()=>{ // the call already has a repair when it joins an empty page
 const c=await call();await says(c,'my kitchen cupboard door is crooked, it rubs the one next to it at the top',/\?/);const code=await newRoom(),p=await page(code);for(const d of code)c.send({type:'dtmf',digit:d});t('joining an empty page brings the repair along',await until(()=>p.s.repair==='cabinet'),JSON.stringify(p.s));t('and carries on with the question',await until(()=>/joined to the page\. .*\?/.test(c.heard.join(' '))),c.heard.join(' '));c.w.close();p.w.close()})(),
(async()=>{ // refusals
 t('unsigned socket refused',await refused(ws+'/relay')===403);const code=await newRoom();t('page cannot pretend to be a phone',await refused(`${ws}/api/room/${code}?role=phone`,{Origin:url})===403);t('other sites cannot join',await refused(`${ws}/api/room/${code}?role=page`,{Origin:'https://evil.example'})===403);
 t('unsigned webhook refused',(await fetch(url+'/trial',{method:'POST',body:new URLSearchParams({CallSid:'x'})})).status===403);t('unknown code',(await fetch(url+'/api/room/10001')).status===404)})(),
(async()=>{ // turn-based trial call
 const post=async(u,f={})=>{f={CallSid:'CA'+'0'.repeat(32),...f};const r=await fetch(u,{method:'POST',body:new URLSearchParams(f),headers:{'X-Twilio-Signature':sign(T,u,f)}});return r.text()},next=x=>x.match(/action="([^"]+)"/)?.[1].replace(/&#38;/g,'&').replace('https://',url.split('//')[0]+'//');
 let x=await post(url+'/trial');t('trial greets',/AI helper/.test(x));const code=await newRoom(),p=await page(code);x=await post(next(x),{Digits:code});t('trial joins by keypad',/joined to the page/.test(x));
 const s=Date.now();x=await post(next(x),{SpeechResult:'my toilet keeps running and water is pouring into the tall tube'});t(`trial turn moves the page (${Date.now()-s} ms)`,await until(()=>p.s.repair==='toilet'));t('trial speaks the next line',/<Say>/.test(x)&&!/undefined/.test(x));p.w.close();
 x=await post(url+'/voice/start');t('live call markup',/ConversationRelay/.test(x)&&/action="https:[^"]+\/voice\/end"/.test(x));
 x=await post(url+'/voice/end',{SessionStatus:'failed'});t('a failed session connects again',/kept our place.*<Connect action="[^"]+again=1"/.test(x));x=await post(url+'/voice/end?again=1',{SessionStatus:'failed'});t('but only once',/call back.*<Hangup/.test(x)&&!/Connect/.test(x));x=await post(url+'/voice/end',{SessionStatus:'ended'});t('a finished call hangs up',/<Response><Hangup\/><\/Response>/.test(x));t('unsigned end refused',(await fetch(url+'/voice/end',{method:'POST',body:new URLSearchParams({CallSid:'x',SessionStatus:'failed'})})).status===403);})()]).catch(e=>{bad++;console.log('FAIL crash',e.message)});
t('only messages Twilio accepts were sent'+(odd.length?': '+odd[0]:''),!odd.length);
console.log(`${ok} passed, ${bad} failed`);process.exit(bad?1:0);
