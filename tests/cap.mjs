// A forgotten phone hangs up by itself. Server needs --var CALL_MINUTES:0.1. node tests/cap.mjs URL
import WebSocket from 'ws';import {getExpectedTwilioSignature as sign} from 'twilio/lib/webhooks/webhooks.js';
const u=(process.argv[2]||'http://localhost:8804').replace('http','ws')+'/relay',w=new WebSocket(u,{headers:{'X-Twilio-Signature':sign(process.env.TWILIO_TEST_TOKEN||'test-only-token',u,{})}}),s=Date.now();let bye=0;
const end=(ok,why)=>{console.log(ok?'pass':'FAIL',why);process.exit(ok?0:1)};
w.on('open',()=>w.send(JSON.stringify({type:'setup',from:'+15005550006'})));w.on('error',e=>end(0,e.message));
w.on('message',d=>{const m=JSON.parse(d);if(/time limit/.test(m.token||''))bye=Date.now()-s;if(m.type==='end')end(bye>5000,`goodbye after ${bye} ms, end after ${Date.now()-s} ms`)});
setTimeout(()=>end(0,'never ended'),30000);
