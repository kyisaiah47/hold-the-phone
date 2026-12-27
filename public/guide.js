import {Guide,jobs} from './flow.js';
import {art} from './draw.js';
const $=s=>document.querySelector(s);
let flow,revision=0,rec,voice,attempt=0;
const button=(action,text,primary=false)=>`<button data-action="${action}" class="${primary?'primary':''}">${text}</button>`;
function speak(text){
 if(!voice)return;
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text);u.voice=voice;speechSynthesis.speak(u);
}
function render(){
 revision++;
 if(!flow){
 $('#screen').innerHTML='<h1>What needs fixing?</h1><div id="choices">'+Object.entries(jobs).map(([k,j])=>button(k,art(k)+'<span>'+j.name+' →</span>')).join('')+'</div><aside><a href="help.html">Something else? Find a manual</a></aside>';
 return;
 }
 const {job,state:s,key,message}=flow;
 const titles={view:'Find the part',check:'Check the shape',pause:'Let’s take another look',done:'That did it.'};
 const step=['0','1','2'].includes(s);
 let buttons=s==='view'?button('photo','Check a photo',true)+button('match','I see a match'):
 s==='pause'?button('restart','Start over',true):s==='done'?'':s==='check'||s==='2'?button('yes','Yes',true):button('next','Next',true);
 if(!['done','pause'].includes(s))buttons+=button('different','That’s different');
 const cue={view:'Say “match” after comparing, or check a photo on this device. First download about 150 MB.',check:'Say “yes” or “different”.',pause:'Say “restart” to begin again.',done:'',2:'Say “yes” or “different”.'}[s]??'Say “next” when ready, or “stop” to pause.';
 $('#screen').innerHTML=`<article><figure>${art(key,s==='done')}<figcaption>${job.part}</figcaption></figure><section aria-live="polite"><small>${job.name} · <a href="${job.url}" target="_blank" rel="noreferrer">${job.source}</a></small><h2>${step?'Step '+(+s+1)+' of 3':titles[s]}</h2><p>${message}</p><small id="cue">${cue}</small><div class="actions">${buttons}<input id="image" type="file" accept="image/*" capture="environment"></div>${button('home',s==='done'?'Fix something else':'All repairs')}</section></article>`;
 $('#image').onchange=async e=>{
 const file=e.target.files[0]; if(!file)return;e.target.value='';
 const id=++revision;
 $('#cue').textContent='Checking this view on your device…';
 try{
 const picture=await createImageBitmap(file);
 const canvas=document.createElement('canvas');canvas.width=480;canvas.height=360;
 canvas.getContext('2d').drawImage(picture,0,0,480,360);picture.close();
 const {check}=await import('./engine/close.js');
 if(id!==revision)return;
 const answer=await check(canvas,key);
 if(id!==revision)return;
 if(answer==='possible'){flow.compare(answer);render();return}
 const hint=answer==='different'?'That looks different. Compare the drawing and try again.':'I can’t tell. Move closer or compare it yourself.';
 $('#cue').textContent=hint;speak(hint);
 }catch{if(id===revision)$('#cue').textContent='Photo check unavailable. Compare with the drawing yourself.'}
 };
 speak((s==='view'?job.part+'. ':'')+message+' '+cue.split(' after comparing')[0]);
 if(s==='done'&&rec){const r=rec;rec=null;r.abort();voice=null;$('#voice').textContent='Voice off';$('#note').textContent='Microphone closed.'}
}
function handle(action){
 if(Object.hasOwn(jobs,action))flow=new Guide(action);
 else if(action==='home'){flow=null;mute()}
 else if(!flow)return;
 else if(action==='photo')return $('#image').click();
 else if(action==='match'&&flow.state==='view')flow.compare(null,true);
 else flow.input(action);
 render();
}
$('#screen').onclick=e=>{const b=e.target.closest('[data-action]');if(b)handle(b.dataset.action)};
function mute(){
 attempt++;if(voice)speechSynthesis.cancel();voice=null;
 const old=rec;rec=null;old?.abort();$('#voice').textContent='Voice off';$('#note').textContent='Voice is off. Phone calls are off.';
}
$('#voice').onclick=async()=>{
 if(rec)return mute();
 const id=++attempt;
 const fail=()=>{if(attempt!==id)return;mute();$('#note').textContent='Local English voice is unavailable. Use the buttons.'};
 try{
 const S=window.SpeechRecognition||window.webkitSpeechRecognition;
 const v=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'));
 if(!v||!S?.available||!('processLocally' in S.prototype))return fail();
 if(await S.available({langs:['en-US'],processLocally:true})!=='available')return fail();
 if(id!==attempt)return;
 const r=rec=new S();r.lang='en-US';r.processLocally=true;r.continuous=true;voice=v;
 r.onspeechstart=()=>{if(r===rec)speechSynthesis.cancel()};
 r.onresult=e=>{if(rec!==r)return;const result=e.results[e.resultIndex];if(!result.isFinal)return;
 const text=result[0].transcript.trim().toLowerCase().replace(/[.!?,]/g,'');
 if(/^(match|next|yes|repeat|different|stop|no|wait|pause|restart|that's different|that’s different|that is different)$/.test(text))handle(text)};
 r.onerror=r.onend=()=>{if(rec===r)fail()};r.start();$('#voice').textContent='Voice on';
 $('#note').textContent='Listening on this device. Say “stop” to interrupt.';render()
 }catch{fail()}
};
addEventListener('pagehide',mute);
document.onvisibilitychange=()=>{if(document.hidden)mute()};
render();
