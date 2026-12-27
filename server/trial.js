import {Guide,jobs} from '../public/flow.js';
const xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const say=s=>'<Say>'+xml(s)+'</Say>';
const wrap=s=>new Response('<Response>'+s+'</Response>',{headers:{'content-type':'text/xml'}});
const finish=s=>wrap(say(s)+'<Hangup/>');
// Called only after Twilio signature validation by the host. No public listener.
export async function trial(request,answer=async s=>s,deadline=2900){
 const url=new URL(request.url),params=url.searchParams;
 const hop=Number(params.get('hop')||0);
 if(!Number.isInteger(hop)||hop<0||hop>9)return finish('Please restart.');
 const key=params.get('job')||'shoe',stage=params.get('state')||'view';
 if(!Object.hasOwn(jobs,key)||!['view','check','pause','0','1','2'].includes(stage))return finish('Please restart.');
 const body=await request.formData();
 const speech=(body.get('SpeechResult')||'').trim();
 const flow=new Guide(key,stage);
 if(hop&&speech&&(!params.has("waiting")||/stop|different|no|wrong/i.test(speech))){
  if(stage==='view'&&/^match[.!]?$/i.test(speech))flow.compare(null,true);
  else flow.input(speech);
 }
 if(flow.state==='done')return finish(flow.message);
 if(hop>=9)return finish('Let’s stop here. Return to the guide on your screen.');
 const cue={view:'Say match if you have compared the picture.',pause:'Say restart to try again.',0:'Say next when ready.',1:'Say next when ready.',2:'Say yes only if it worked.'}[flow.state]||'';
 let timer;
 const fallback='I need more time. Say repeat to hear the step.';
 let line;
 try{line=await Promise.race([Promise.resolve().then(()=>answer(flow.message)),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),deadline)})])}catch{line=null}finally{clearTimeout(timer)}
 const next=new URL(url.pathname,url.origin);
 next.search=new URLSearchParams({job:key,state:flow.state,hop:String(hop+1),...(line?{}:{waiting:'1'})});
 const prompt=(!hop?'Turn-based trial. '+flow.job.part+'. ':!speech?'I didn’t hear that. ':'')+(line?line+' '+cue:fallback);
 return wrap('<Gather input="speech" method="POST" timeout="5" speechTimeout="auto" actionOnEmptyResult="true" action="'+xml(next.href)+'">'+say(prompt)+'</Gather>');
}
