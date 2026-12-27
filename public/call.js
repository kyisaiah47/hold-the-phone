import {Line,newRoom,hasRoom} from '/line.js';
const $=s=>document.querySelector(s);let num='',line,alone;
const HOW=$('#how').textContent;
function draw(){$('#num').innerHTML=[0,1,2,3,4].map(i=>`<span>${num[i]||''}</span>`).join('');$('#go').disabled=num.length<5}
$('#keys').innerHTML=[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(k=>`<button ${k==='⌫'?'aria-label="Delete"':''}>${k}</button>`).join('');
const press=k=>{$('#dial').classList.remove('no');$('#how').textContent=HOW;num=k==='⌫'?num.slice(0,-1):(num+k).slice(0,5);draw()};
$('#keys').onclick=e=>{if(e.target.textContent&&e.target.tagName==='BUTTON')press(e.target.textContent)};
addEventListener('keydown',e=>{if($('#dial').hidden)return;if(/^\d$/.test(e.key))press(e.key);if(e.key==='Backspace')press('⌫')});
const words={listen:'Listening',hear:'Hearing you',think:'One moment',speak:'Talking',off:'Call ended'};
async function call(code){
 $('#dial').hidden=true;$('#on').hidden=false;$('#state').textContent='Connecting';$('#cap').textContent='You’ll be talking to an AI.';$('#with').textContent=alone?'Your code is '+code:'Joined to screen '+code;
 let note='';line=new Line(code,(k,v)=>{
  if(k==='mode'){document.body.dataset.mode=v;$('#state').textContent=words[v]}
  if(k==='level'&&document.body.dataset.mode!=='speak')$('#orb').style.setProperty('--v',Math.min(1,v*9).toFixed(2));
  if(k==='line')$('#cap').textContent=v;
  if(k==='cutin')navigator.vibrate?.(20);
  if(k==='nomic')note='The microphone is blocked. Allow it for this page, then call again.';
  if(k==='noears')note='This browser can’t listen right now. Type on your other screen.';
  if(note)$('#cap').textContent=note;
  if(k==='end'){line=null;$('#on').hidden=true;$('#dial').hidden=false;$('#how').textContent=v==='moved'?'The voice moved to your other device.':v==='lost'?'The call dropped. Call again to carry on.':HOW}});
 try{await line.start({quiet:false})}catch{line=null;$('#on').hidden=true;$('#dial').hidden=false;$('#how').textContent='That call didn’t connect. Try again.'}
}
$('#go').onclick=async()=>{alone=false;if(await hasRoom(num).catch(()=>false))return call(num);$('#dial').classList.add('no');$('#how').textContent='No screen has that code. Check the five numbers.'};
$('#alone').onclick=async()=>{alone=true;try{call(await newRoom())}catch(e){$('#how').textContent='The helper can’t be reached right now.'}};
$('#hold').onclick=e=>{line?.mute(!line.muted);e.target.setAttribute('aria-pressed',!!line?.muted);e.target.textContent=line?.muted?'Unmute':'Mute'};
$('#end').onclick=()=>line?.stop();addEventListener('pagehide',()=>line?.stop());
const h=location.hash.slice(1);if(/^\d{5}$/.test(h))num=h;draw();
