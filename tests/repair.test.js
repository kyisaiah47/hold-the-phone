import test from 'node:test';
import assert from 'node:assert/strict';
import {light,Repair} from '../public/repair.js';
import {lookup} from '../public/guides.js';
import {cases} from './trial.mjs';
import {readFileSync} from 'node:fs';
test('all frozen lookup scenarios, including explicit absence and unreadable labels',()=>{
 const rows=JSON.parse(readFileSync('public/ifixit/guides.json'));
 for(const [model,part,present,id] of cases) assert.equal(lookup(rows,model,part,present)?.[0]??null,id);
 assert.equal(lookup(rows,'Logitech G90','mouse feet',true),null);
 assert.equal(lookup([...rows,...rows],'Logitech G903','mouse feet',true),null);
});
test('fresh detail plus caller confirmation required',()=>{
 const r=new Repair();
 const dark=light(new Uint8Array(64)),white=light(new Uint8Array(64).fill(255));
 assert.equal(dark,'dark');assert.equal(white,'unclear');
 for(let i=1;i<=4;i++)r.frame(dark,i);
 r.input('yes');r.input('yes');
 for(let i=0;i<10;i++)r.frame('detail',4);
 assert.equal(r.state,'verify');
 for(let i=5;i<=8;i++)r.frame('detail',i);
 r.frame(white,9);r.input('yes');
 assert.equal(r.state,'verify');
});
