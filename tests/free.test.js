import test from 'node:test';import assert from 'node:assert/strict';
import {understand,paidOn} from '../server/ai.js';import {Brain} from '../public/shared/brain.js';import {FreeEars} from '../server/ears.js';
const keys={OPENAI_API_KEY:'x',ANTHROPIC_API_KEY:'x'},reply=o=>({choices:[{message:{content:JSON.stringify(o)}}],usage:{prompt_tokens:1,completion_tokens:1}});
const said={intent:'describe',repair:'toilet',clues:[],touching:null,next:null,lead:'Turn the big screw.'};
async function bills(env,f){const was=globalThis.fetch;let n=0;globalThis.fetch=async()=>{n++;throw Error('no')};try{return [await f(env),n]}finally{globalThis.fetch=was}}
test('with paid AI off, the paid keys are never called, whatever happens to the free model',async()=>{
 for(const AI of [{run:async()=>reply(said)},{run:async()=>{throw Error('used up')}},undefined])for(const PAID_AI of ['off',undefined,'',' ','On']){
  assert.equal(paidOn({PAID_AI}),false);const [m,n]=await bills({...keys,PAID_AI,AI},e=>understand('My toilet keeps running',new Brain(),e));
  assert.equal(n,0);assert.equal(m.usd,0);assert.equal(m.repair,'toilet')}
});
test('the free model only listens: its own sentences are never spoken',async()=>{const [m]=await bills({PAID_AI:'off',AI:{run:async()=>reply(said)}},e=>understand('My toilet keeps running',new Brain(),e));assert.equal(m.lead,null)});
test('a retired free model hands over to another one at once',async()=>{const seen=[];const [m]=await bills({PAID_AI:'off',AI:{run:async x=>{seen.push(x);if(seen.length<2)throw Error('no such model');return reply(said)}}},e=>understand('My toilet keeps running',new Brain(),e));
 assert.equal(seen.length,2);assert.notEqual(seen[0],seen[1]);assert.equal(m.model,seen[1])});
test('one lost sentence is asked for again, two in a row stop the free ears',async()=>{const got=[];const e=new FreeEars({run:async()=>{throw Error('no')}},k=>got.push(k));const wait=()=>new Promise(r=>setTimeout(r,20));
 for(let i=0;i<2;i++){e.sound(new Uint8Array(48000).buffer);e.commit(true);await wait()}assert.deepEqual(got,['missed','failed']);assert.equal(e.dead,true)});
