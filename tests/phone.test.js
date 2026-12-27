import test from 'node:test';
import assert from 'node:assert/strict';
import {trial} from '../server/trial.js';
import {Relay} from '../server/relay.js';
import {Guide,jobs} from '../public/flow.js';
const root='https://example.test/trial';
async function turn(url,speech='',fn,deadline){
 const body=new URLSearchParams({CallSid:'CA_SIM',SpeechResult:speech});
 const xml=await (await trial(new Request(url,{method:'POST',body}),fn,deadline)).text();
 const next=xml.match(/action="([^"]+)"/)?.[1].replaceAll('&amp;','&');
 return {xml,next}
}
for(const key of Object.keys(jobs)){
 test(key+' trial recovers on hop nine',async()=>{
 let url=root+'?job='+key;
 for(const s of ['','match',"that's different",'restart','match','yes','next','next','yes']){
 const {xml,next}=await turn(url,s);
 if(s==="that's different")assert.match(xml,/Stopped/);
 if(next)assert.match(xml,/actionOnEmptyResult="true"/);
 else assert.match(xml,/All done/);
 url=next;
 }
 assert.equal(url,undefined)
 });
 test(key+' relay interruption and recovery',()=>{
 const sent=[];const r=new Relay(m=>sent.push(m.token),key);
 const say=voicePrompt=>r.receive({type:'prompt',last:true,voicePrompt});
 r.receive({type:'setup'});r.compare('decline');say('yes');assert.match(sent.at(-1),/Bring/);
 r.compare('possible');say('yes');say('next');r.receive({type:'interrupt'});say("that's different");
 assert.match(sent.at(-1),/Stopped/);say('restart');r.compare('possible');say('yes');say('next');say('next');say('yes');assert.match(sent.at(-1),/All done/);
 });
}
test('silence and slow response never skip an unheard step',async()=>{
 const a=await turn(root);const b=await turn(a.next,'');assert.match(b.xml,/didn’t hear/);
 const c=await turn(b.next,'match',()=>new Promise(()=>{}),20);assert.match(c.xml,/more time/);
 const d=await turn(c.next,'yes');assert.match(d.xml,/same part/);
});
test('no tenth action even after repeated silence',async()=>{
 let url=root,n=0;
 while(url && n<12){url=(await turn(url)).next;n++}
 assert.equal(n,10);assert.equal(url,undefined)
});
import worker from '../server/worker.js';
import {getExpectedTwilioSignature} from 'twilio/lib/webhooks/webhooks.js';
test('disabled without configuration, accepts only signed test requests',async()=>{
 const env={TWILIO_AUTH_TOKEN:crypto.randomUUID()};
 const params={CallSid:'CA_SIM'};
 const req=signature=>new Request(root,{method:'POST',body:new URLSearchParams(params),headers:{'X-Twilio-Signature':signature}});
 assert.equal((await worker.fetch(req(''),{})).status,503);
 assert.equal((await worker.fetch(req(''),env)).status,403);
 const ok=await worker.fetch(req(getExpectedTwilioSignature(env.TWILIO_AUTH_TOKEN,root,params)),env);
 assert.match(await ok.text(),/Turn-based trial/);
});
