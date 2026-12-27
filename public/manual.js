import {lookup} from './guides.js';
import {Repair,light} from './repair.js';
const $=s=>document.querySelector(s);
const clear=()=>$('#result').replaceChildren();
$('#lookup').oninput=clear;
let rows;
$('#lookup button').disabled=true;
try{rows=await (await fetch('./ifixit/guides.json')).json()}catch{}finally{$('#lookup button').disabled=false}
$('#lookup').onsubmit=e=>{
 e.preventDefault();clear();
 const r=$('#result'),m=$('#model').value.trim(),p=$('#piece').value.trim();
 if(!m||!$('#present').checked){r.textContent='Check the exact model and confirm the part is visible first.';return}
 const match=lookup(rows||[],m,p,true);
 if(!match){r.textContent='No unique match. Check the label or visit iFixit.';return}
 const [,title,url,user]=match;
 const a=document.createElement('a');a.href=url;a.textContent=title;
 r.append('Possible match · ',a,' by '+user);
};
const video=$('video'), canvas=document.createElement('canvas');
canvas.width=64;canvas.height=48;
const ctx=canvas.getContext('2d',{willReadFrequently:true});
let flow,rec,voice,timer,epoch=0;
function quiet(){if(voice) speechSynthesis.cancel()}
function display(message){
 if(!message)return;
 $('#prompt').textContent=message;
 $('#yes').hidden=!['check','confirm'].includes(flow.state);
 $('#again').hidden=flow.state!=='reset';
 if(voice){
  quiet();const line=new SpeechSynthesisUtterance(message.replace("Choose yes or different.",""));line.voice=voice;speechSynthesis.speak(line);
 }
 if(flow.state==='done'){video.srcObject?.getTracks().forEach(t=>t.stop());clearInterval(timer);rec?.abort();rec=null;$('#talk').hidden=true;$('#different').hidden=true}
}
function end(){
 epoch++;clearInterval(timer);quiet();voice=null;
 const old=rec;rec=null;old?.abort();
 video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null;
 flow=null;$('#session').hidden=true;$('#test').hidden=false;$('#test').disabled=false;
}
$('#test').onclick=async()=>{
 const id=++epoch;$('#test').disabled=true;$('#error').textContent='';
 try{
  const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
  if(epoch!==id){media.getTracks().forEach(t=>t.stop());return}
  video.srcObject=media;await video.play();if(epoch!==id)return;
  media.getVideoTracks()[0].onended=()=>{if(epoch===id)end()};
  $('#test').hidden=true;$('#session').hidden=false;$('#talk').hidden=false;$('#different').hidden=false;
  $('#voice').textContent='Optional voice needs an installed English speech pack. Say “stop” to interrupt.';
  flow=new Repair();display(flow.message);
  let ticks=0;
  timer=setInterval(()=>{
   if(video.readyState<2)return;
   ctx.drawImage(video,0,0,64,48);
   display(flow.frame(light(ctx.getImageData(0,0,64,48).data),video.currentTime));
   if(++ticks===32 && flow.state==='inspect')display('No steady black image detected. Check the troubleshooting guide below.');
  },250);
 }catch{if(epoch===id){end();$('#error').textContent='Camera unavailable. Check permission and try again.'}}
};
for(const [id,s] of [['yes','yes'],['different','different'],['again','restart']])$('#'+id).onclick=()=>display(flow.input(s));
$('#end').onclick=end;
addEventListener('pagehide',end);document.onvisibilitychange=()=>{if(document.hidden)end()};
$('#talk').onclick=async()=>{
 const id=epoch,S=window.SpeechRecognition||window.webkitSpeechRecognition;
 const fallback=()=>{quiet();voice=null;const old=rec;rec=null;old?.abort();$('#voice').textContent='Local speech unavailable. Use the buttons.'};
 try{
  const v=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'));
  if(!v||!S?.available||!('processLocally' in S.prototype))return fallback();
  const available=await S.available({langs:['en-US'],processLocally:true});
  if(id!==epoch||rec||flow.state==='done')return;
  if(available!=='available')return fallback();
  voice=v;const r=rec=new S();r.lang='en-US';r.processLocally=true;r.continuous=true;
  r.onspeechstart=()=>{if(rec===r)quiet()};
  r.onresult=e=>{if(rec!==r)return;const result=e.results[e.resultIndex];if(result.isFinal)display(flow.input(result[0].transcript))};
  r.onend=r.onerror=()=>{if(rec===r)fallback()};r.start();$('#talk').hidden=true;
  $('#voice').textContent='Voice on · Say yes, different, stop, repeat or restart.';display(flow.message);
 }catch{if(id===epoch)fallback()}
};
