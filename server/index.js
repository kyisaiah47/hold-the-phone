import {validateRequest} from 'twilio/lib/webhooks/webhooks.js';
import {trial} from './trial.js';
export {Room,Meter} from './room.js';
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
const xml=t=>new Response('<?xml version="1.0" encoding="UTF-8"?><Response>'+t+'</Response>',{headers:{'content-type':'text/xml'}});
const esc=t=>t.replace(/[<>&"']/g,c=>`&#${c.charCodeAt(0)};`);
const room=(env,code)=>env.ROOM.get(env.ROOM.idFromName(code)),meter=env=>env.METER.get(env.METER.idFromName('day'));
async function visitor(req,env){const day=new Date().toISOString().slice(0,10),b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(day+(env.SALT||'')+(req.headers.get('cf-connecting-ip')||'local')));return [...new Uint8Array(b)].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('')}
async function fresh(env,who){for(let i=0;i<8;i++){const code=String(10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000);if(await room(env,code).open(code,who))return code}throw Error('full')}
async function signed(req,env,url=req.url){
 const data=req.method==='POST'?await req.clone().formData():[],params=Object.fromEntries(data);
 return [...data].length===Object.keys(params).length&&validateRequest(env.TWILIO_AUTH_TOKEN,req.headers.get('X-Twilio-Signature')||'',url,params)&&(params||true);
}
const digits=t=>{const w={zero:0,oh:0,one:1,two:2,three:3,four:4,for:4,five:5,six:6,seven:7,eight:8,nine:9};const d=t.toLowerCase().replace(/[a-z]+/g,x=>w[x]??' ').replace(/[^0-9]/g,'');return d.length===5?d:null};
// A real ConversationRelay call lands here. Caller says or keys the page's five numbers and moves into that room.
async function relay(req,env,ctx){
 const [a,b]=Object.values(new WebSocketPair());b.accept();let inner,setup,keys='';
 // A phone left off the hook would drain the shared phone credit, so a call ends itself.
 const cap=setTimeout(()=>{b.send(JSON.stringify({type:'text',token:'This call has reached its time limit. Leave the repair as it is, and call back to carry on.',last:true}));setTimeout(()=>{if(b.readyState===1)b.send(JSON.stringify({type:'end'}))},7000)},(+env.CALL_MINUTES||20)*6e4);
 const join=async(code,quiet)=>{const r=await room(env,code).fetch(new Request('https://room/?role=phone',{headers:{Upgrade:'websocket'}}));if(!r.webSocket)return false;const old=inner;inner=r.webSocket;inner.accept();const mine=inner;
  inner.addEventListener('message',e=>{if(inner===mine)b.send(e.data)});inner.addEventListener('close',()=>{if(inner===mine)b.close()});inner.send(JSON.stringify({...setup,quiet}));old?.close();return true};
 const tryCode=async c=>{if(await room(env,c).exists()&&await join(c,true)){b.send(JSON.stringify({type:'text',token:"You're joined to the page. Tell me what's wrong.",last:true}));return true}b.send(JSON.stringify({type:'text',token:"I can't find that page. Check the five numbers, or just tell me what's wrong.",last:true}));return true};
 b.addEventListener('message',async e=>{let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.type==='setup'&&!setup){setup={type:'setup'};await join(await fresh(env,'phone'+(await visitor(new Request('https://x',{headers:{'cf-connecting-ip':String(m.from||'')}}),env))));return}
  if(m.type==='dtmf'){keys=(keys+m.digit).replace(/\D/g,'').slice(-5);if(keys.length===5){const k=keys;keys='';await tryCode(k)}return}
  if(m.type==='prompt'&&m.last!==false){const c=digits(m.voicePrompt||'');if(c)return tryCode(c)}
  inner?.send(e.data)});
 b.addEventListener('close',()=>{clearTimeout(cap);inner?.close()});
 return new Response(null,{status:101,webSocket:a});
}
export default {
 async fetch(req,env,ctx){
  const u=new URL(req.url),p=u.pathname;
  if(p==='/api/room'&&req.method==='POST'){const who=await visitor(req,env);if(!await meter(env).tries('new'+who,+env.DAY_ROOMS||60))return json({error:'Too many sessions today'},429);return json({code:await fresh(env,who)})}
  const m=p.match(/^\/api\/room\/(\d{5})(\/say\/\d+)?$/);
  if(m){
   if(req.headers.get('Upgrade')==='websocket'){const o=req.headers.get('Origin');if(!o||new URL(o).host!==u.host)return json({error:'Wrong page'},403);
    if(u.searchParams.get('role')==='phone')return json({error:'No'},403)}
   if(!m[2]&&!await room(env,m[1]).exists()){if(!await meter(env).tries('miss'+await visitor(req,env),40))return json({error:'Too many tries'},429);return json({error:'No such session'},404)}
   if(req.headers.get('Upgrade')==='websocket'||m[2])return room(env,m[1]).fetch(req);
   return json({ok:true});
  }
  if(p==='/api/today'){const t=await meter(env).total();return json({paid:env.PAID_AI==='on',used:+t.usd.toFixed(3),limit:+env.DAY_USD,each:+env.VISITOR_USD,free:Math.round(t.units),freeLimit:+env.FREE_DAY,freeEach:+env.FREE_VISITOR})}
  if(['/relay','/voice/start','/trial','/trial/shoe'].includes(p)){
   if(!env.TWILIO_AUTH_TOKEN)return new Response('Phone line is off',{status:503});
   const deny=()=>new Response('Rejected',{status:403});
   try{
    if(p==='/relay'){if(req.headers.get('Upgrade')!=='websocket'||!await signed(req,env,req.url.replace(/^http/,'ws')))return deny();return relay(req,env,ctx)}
    if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return deny();
    const f=await signed(req,env);if(!f?.CallSid)return deny();
    if(p==='/voice/start')return xml(`<Connect><ConversationRelay url="wss://${u.host}/relay" interruptible="speech" dtmfDetection="true"/></Connect>`);
    if(p==='/trial/shoe')return trial(req);
    // Trial accounts cannot open a live socket, so this route takes turns: listen, think, speak.
    let code=u.searchParams.get('code');const first=!code;if(first)code=await fresh(env,'phone'+f.CallSid.slice(-8));
    const joined=!first&&digits(f.SpeechResult||f.Digits||'');let say;
    if(joined&&await room(env,joined).exists()){code=joined;say=["You're joined to the page. Tell me what's wrong."]}
    else say=(await room(env,code).ask(first?'':f.SpeechResult||'')).say;
    const next=esc(`https://${u.host}/trial?code=${code}`);
    return xml(`<Gather input="speech dtmf" numDigits="5" speechTimeout="auto" action="${next}" method="POST">${say.map(t=>`<Say>${esc(t)}</Say>`).join('')}</Gather><Redirect method="POST">${next}</Redirect>`);
   }catch(e){console.log(e.message);return deny()}
  }
  return env.ASSETS.fetch(req);
 }
}
