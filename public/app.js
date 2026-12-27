import {repairs,sources} from '/shared/repairs.js';
import {Line,newRoom,hasRoom} from '/line.js';
const $=s=>document.querySelector(s),B=document.body;
const esc=t=>String(t??'').replace(/[<>&"]/g,c=>`&#${c.charCodeAt(0)};`);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// ---------- the model on screen ----------
let stage,shown,makeStage;
async function model(id){
 if(shown===id)return stage;shown=id;const old=stage;stage=null;
 makeStage??=(await import('/stage/stage.js')).createStage;if(shown!==id)return;
 old?.dispose();$('#stage').replaceChildren();
 stage=makeStage($('#stage'),{repair:id,reducedMotion:calm});stage.onPick(p=>picked(p));fit();await stage.ready;return stage;
}
const small=()=>innerWidth<860;
function fit(){
 if(!stage)return;const w=!$('#ways').hidden;
 if(B.className==='home')return stage.insets({top:14,right:14,bottom:14,left:14});
 if(!small())return stage.insets({top:24,right:24,bottom:w?$('#ways').offsetHeight+34:24,left:24});
 const v=$('#view').getBoundingClientRect(),t=$('#talking').getBoundingClientRect(),c=$('#case').getBoundingClientRect();
 $('#ways').style.bottom=v.bottom-t.top+10+'px';
 stage.insets({top:Math.max(c.height?c.bottom-v.top:$('#steps').hidden?0:18,0)+8,right:12,left:12,bottom:v.bottom-t.top+(w?$('#ways').offsetHeight+14:10)});
}
addEventListener('resize',()=>{stage?.resize();fit()});
// ---------- marker rings, crosses and names, drawn on top of the model ----------
let marks=[];
const loop=(x,y,r)=>{let d='';for(let a=-2.2;a<4.7;a+=.18){const k=1+.11*(a+2.2)/6.9-.05*Math.sin(a*2);d+=(d?'L':'M')+(x+r*k*Math.cos(a)).toFixed(1)+' '+(y+r*.94*k*Math.sin(a)).toFixed(1)}return d};
// a curved arrow that says which way to turn
const arrow=(x,y,r,s)=>{let d='';for(let i=0;i<=20;i++){const a=-Math.PI/2+s*(-.55+i*.1);d+=(i?'L':'M')+(x+r*Math.cos(a)).toFixed(1)+' '+(y+r*Math.sin(a)).toFixed(1)}const e=-Math.PI/2+s*1.45,h=Math.max(12,r*.34),X=x+r*Math.cos(e),Y=y+r*Math.sin(e),t=e+s*Math.PI/2;for(const k of [2.5,-2.5])d+=`M${X.toFixed(1)} ${Y.toFixed(1)}L${(X+h*Math.cos(t+k)).toFixed(1)} ${(Y+h*Math.sin(t+k)).toFixed(1)}`;return d};
const cross=(x,y,r)=>`M${x-r} ${y-r*.9}Q${x} ${y+2} ${x+r} ${y+r*.95}M${x+r*.95} ${y-r}Q${x+2} ${y} ${x-r*.95} ${y+r}`;
function mark(list){const k=JSON.stringify(list);if(k===mark.k)return;mark.k=k;marks=list;$('#marks').innerHTML=list.map(m=>`<g class="${m.kind}"><path class="edge"/><path class="ink" pathLength="1"/>${m.name?'<line/>':''}</g>`).join('');
 $('#tags').innerHTML=list.map((m,i)=>m.name?`<${m.tap?'button':'span'} class="tag ${m.kind}" data-part="${m.part}">${esc(m.name)}</${m.tap?'button':'span'}>`:'').join('')}
function drawMarks(){
 requestAnimationFrame(drawMarks);if(!stage||!marks.length)return;
 const box=$('#stage').getBoundingClientRect(),G=$('#marks').children,T=[...$('#tags').children];let ti=0;const put=[];
 marks.forEach((m,i)=>{const a=stage.anchor(m.part),g=G[i],tag=m.name?T[ti++]:null,off=!a||!a.visible;g.style.opacity=off?0:1;if(tag)tag.style.opacity=off?0:1,tag.style.pointerEvents=off?'none':'';if(off)return;
  const r=Math.max(m.kind==='maybe'?9:20,Math.min(m.kind==='maybe'?14:74,a.r*1.25+5)),d=m.kind==='bad'&&!m.turn?cross(a.x,a.y,Math.min(r,34)):m.turn?arrow(a.x,a.y,r,m.turn==='cw'?1:-1):loop(a.x,a.y,r);
  g.children[0].setAttribute('d',d);g.children[1].setAttribute('d',d);if(tag)put.push({a,r,tag,line:g.children[2],w:tag.offsetWidth,h:tag.offsetHeight})});
 // Names sit beside their part and never on top of each other or a panel.
 const I=area(box);put.sort((p,q)=>p.a.y-q.a.y);const cx=put.reduce((s,p)=>s+p.a.x,0)/(put.length||1),used=[];
 for(const p of put){const gap=26,right=put.length>1?p.a.x>=cx:p.a.x<(I.l+I.r)/2;let best;
  for(const side of right?[1,-1]:[-1,1])for(let n=0;n<14;n++){const dy=(n%2?1:-1)*Math.ceil(n/2)*(p.h*.6),x=side>0?p.a.x+p.r+gap:p.a.x-p.r-gap-p.w,X=Math.min(I.r-p.w,Math.max(I.l,x)),y=Math.min(I.b-p.h,Math.max(I.t,p.a.y-p.h/2+dy));
   const hit=used.some(u=>X<u.x+u.w+6&&X+p.w+6>u.x&&y<u.y+u.h+6&&y+p.h+6>u.y)||put.some(q=>X<q.a.x+q.r&&X+p.w>q.a.x-q.r&&y<q.a.y+q.r&&y+p.h>q.a.y-q.r);
   const cost=(hit?1e4:0)+Math.abs(dy)+Math.abs(X-x)*2+(side===(right?1:-1)?0:30);if(!best||cost<best.cost)best={cost,x:X,y}}
  used.push({x:best.x,y:best.y,w:p.w,h:p.h});p.tag.style.transform=`translate(${best.x.toFixed(1)}px,${best.y.toFixed(1)}px)`;
  const ex=best.x>p.a.x?best.x:best.x+p.w,ey=best.y+p.h/2,l=Math.hypot(ex-p.a.x,ey-p.a.y)||1;p.line.setAttribute('x1',p.a.x+(ex-p.a.x)*p.r/l);p.line.setAttribute('y1',p.a.y+(ey-p.a.y)*p.r/l);p.line.setAttribute('x2',ex);p.line.setAttribute('y2',ey)}
}
function area(box){const p=10,w=$('#ways').hidden?0:$('#ways').offsetHeight+10;if(B.className==='home'||!small())return {l:p,r:box.width-p,t:p,b:box.height-p-(w&&w+18)};
 const t=$('#talking').getBoundingClientRect(),c=$('#case').getBoundingClientRect();return {l:p,r:box.width-p,t:(c.height?c.bottom-box.top:18)+4,b:t.top-box.top-6-w}}
drawMarks();
const nick=(r,k)=>r.parts[k].also||r.parts[k].name;
// ---------- home: one real choice before any talking ----------
const test=repairs.cabinet;let tried=false;
async function home(){
 B.className='home';$('#view').hidden=false;$('#test').prepend($('#view'));$('#home').hidden=false;$('#live').hidden=true;$('#join').hidden=$('#steps').hidden=true;
 const s=await model('cabinet');if(!s||B.className!=='home')return;s.reset();s.look('arm',{ms:0});s.symptom('side');s.look('arm',{ms:0});fit();
 mark([{part:'side',kind:'maybe',name:'Front screw',tap:true},{part:'depth',kind:'maybe',name:'Back screw',tap:true}]);
}
const verdict=(ok)=>{const right=ok==='side';
 stage.demo('side-turn',right?'right':'wrong');stage.look('lean',{ms:1100});if(small())$('#told').scrollIntoView({block:'end',behavior:calm?'auto':'smooth'});
 mark(right?[{part:'side',kind:'good',name:'Front screw'}]:[{part:'depth',kind:'bad',name:'Back screw'}]);
 $('#told').className=right?'good':'bad';
 $('#told').innerHTML=right?'<h2>Yes, the front one. The door swings straight.</h2><p>Its twin at the back pushes the door out instead. On a call, you say which one you’re touching before anything turns.</p>':'<h2>That one pushed the door out.</h2><p>They look the same. On a call you’d say “the back one”, and it would stop you before you turned it.</p><button class="ghost" id="retry">Try the other one</button>';
 if(!right)$('#retry').onclick=()=>verdict('side');tried=true};
function picked(part){
 if(B.className==='home'){if(!tried&&['side','depth'].includes(part))verdict(part);return}
 if(V?.phase==='step'){send({type:'touch',part});return}
}
$('#tags').onclick=e=>{const p=e.target.closest('button')?.dataset.part;if(p)picked(p)};
$('#jobs ul').innerHTML=Object.entries(repairs).map(([id,r])=>`<li><button data-job="${id}"><img src="/stills/${id}.webp" alt="" width="640" height="480" loading="lazy"><b>${esc(r.name)}</b><span>${esc(r.trap)}</span></button><a href="${r.trapUrl}" target="_blank" rel="noreferrer">Read the post</a></li>`).join('');
// ---------- the shared session ----------
let ws,V,code,line,last={},way='right',ends=0,hearing='',retry=0;
const send=m=>{if(ws?.readyState===1)ws.send(JSON.stringify(m));else toast('Reconnecting. Try again in a moment.')};
function toast(t){$('#ear').textContent=t}
function connect(){
 ws=new WebSocket(`${location.origin.replace('http','ws')}/api/room/${code}?role=page`);const me=ws;
 ws.onmessage=e=>{retry=0;const m=JSON.parse(e.data);if(m.type==='hearing'){hearing=m.text;if(m.done&&!m.text||m.text==='')line?.heardNothing();heard(m.done)}if(m.type==='state'){V=m;hearing='';paint()}};
 ws.onclose=async()=>{if(me!==ws)return;if(++retry>6||!(await hasRoom(code).catch(()=>true))){$('#talking').innerHTML='<h2>This session has ended.</h2><a class="big" href="/">Start again</a>';return}setTimeout(connect,400*retry)};
}
async function open(c,{pick,mic}={}){
 code=c;history.replaceState(null,'','#'+c);last={};B.className='live';B.classList.toggle('typing',!mic);$('#live').prepend($('#view'));B.dataset.phase='listen';$('#home').hidden=true;$('#live').hidden=false;$('#join').hidden=false;mark([]);scrollTo(0,0);
 $('#join').innerHTML=`<span>Use your phone</span> <b>${c}</b>`;connect();
 if(pick)ws.addEventListener('open',()=>send({type:'pick',id:pick}),{once:true});
 if(mic)await talk(!!pick);
}
async function begin(o){try{await open(await newRoom(),o)}catch(e){$('#hero p').textContent=e.message==='offline'?'Can’t reach the helper right now. Try again in a minute.':e.message}}
async function talk(quiet){
 if(line)return;B.classList.remove('typing');const l=line=new Line(code,(k,v)=>{
  if(k==='mode'){$('#bar').dataset.mode=v;ear()}
  if(k==='level')$('#mic').style.setProperty('--v',Math.min(1,v*9).toFixed(2));
  if(k==='cutin'){B.classList.add('cut');setTimeout(()=>B.classList.remove('cut'),700)}
  if(k==='line')speaking(v);
  if(k==='partial'){hearing=v;heard()}
  if(k==='nomic')note='No microphone. Type below and I’ll still talk.';
  if(k==='noears')note='Listening is off. Tap an answer or type below.';
  if(k==='browserears')note='Your browser is doing the listening.';
  if(k==='end'){line=null;note=v==='moved'?'The voice moved to your other device.':'';$('#bar').dataset.mode='off';ear()}});
 try{await l.start({quiet})}catch{line=null;note='The voice line did not open. Type below.';ear()}
}
let note='',moving=false;
function ear(){if(moving&&!V?.people.phone){moving=false;note=''}const m=$('#bar').dataset.mode||'off',far=V&&!line&&(V.people.talk||V.people.phone);
 B.classList.toggle('far',!!far);$('#mic').setAttribute('aria-label',m==='off'?'Start talking':line?.muted?'Unmute':'Mute');
 $('#ear').textContent=note||(line?.muted?'Muted':({off:far?'Following the call on your phone':'Tap to talk',listen:'Listening. Cut in any time.',hear:'Hearing you',think:'Working it out',speak:'Talking. Cut in any time.'})[m])}
$('#mic').onclick=()=>{note='';if(line){line.mute(!line.muted);ear()}else if(V?.people.phone&&!moving){moving=true;note='You’re on your phone. Tap again to talk here.';ear()}else{moving=false;talk(true)}};
$('#bar').onsubmit=e=>{e.preventDefault();const t=$('#words').value.trim();if(!t)return;$('#words').value='';hearing=t;heard(true);line?line.say(t):send({type:'prompt',voicePrompt:t,last:true})};
$('#talk').onclick=()=>begin({mic:true});$('#type').onclick=()=>begin().then(()=>$('#words').focus());
$('#jobs').onclick=e=>{const j=e.target.closest('[data-job]');if(j)begin({pick:j.dataset.job,mic:true})};
$('#code').onsubmit=async e=>{e.preventDefault();const c=$('#digits').value.replace(/\D/g,'');if(c.length===5&&await hasRoom(c).catch(()=>false))open(c);else{$('#code label').textContent='No call has that code. Check the five numbers';$('#code').classList.add('no')}};
// ---------- drawing the session ----------
const marked=(t,q)=>{let h=esc(t);for(const x of q)if(x&&x.length<t.length){const i=h.toLowerCase().indexOf(esc(x).toLowerCase());if(i>=0)h=h.slice(0,i)+'<mark>'+h.slice(i,i+esc(x).length)+'</mark>'+h.slice(i+esc(x).length)}return h};
function heard(done){const y=$('#you');if(!y)return;y.hidden=!hearing;if(hearing){y.className=done?'you done':'you';y.textContent=hearing}}
function speaking(t){document.querySelectorAll('#say [data-t]').forEach(e=>e.classList.toggle('now',e.dataset.t===t))}
const btn=(act,text,cls='')=>`<button data-act="${act}" class="${cls}">${text}</button>`;
function lastWords(){const L=V.log;let i=L.length-1;while(i>=0&&L[i].kind!=='said')i--;if(i<0)return '';const q=L.slice(i).filter(x=>x.kind==='clue').map(x=>x.quote);return {text:L[i].text,html:marked(L[i].text,q)}}
function paint(){
 const s=V,r=repairs[s.repair],step=r&&s.stepId?r.steps[s.stepId]:null,ph=s.phase;B.dataset.phase=ph;if(s.v!==last.v)way=s.which?'wrong':'right';const oops=way==='wrong'&&ph==='step'&&step.kind!=='check'&&!s.slip;B.classList.toggle('slip',!!s.slip);
 const w=lastWords(),p=[],lone=s.say.length===1&&V.phase==='listen'&&s.say[0].match(/^(.+[.!?]) ([^.!?]+[.!?])$/),big=lone?1:s.say.length-1;
 p.push(`<p id="you" class="you done" ${w?'':'hidden'}>${w?w.html:''}</p>`);
 p.push(`<div id="say" class="n${Math.min(4,Math.ceil(s.say.join(' ').length/75))}">`+(lone?lone.slice(1):s.say).map((t,i)=>`<p data-t="${esc(lone?s.say[0]:t)}" class="${i===big&&big?'ask':''}">${esc(t)}</p>`).join('')+'</div>');
 const acts={hold:(step?.then||step?.swapTo?btn('yes',step.thenBtn||'Both are tight','big'):'')+btn('back','Go back one','ghost'),open:btn('yes','Yes','big')+btn('no','Not yet','ghost'),ask:btn('yes','Yes','big')+btn('no','No','big')+btn('unsure','Not sure','ghost'),cause:btn('yes','Let’s fix it','big'),paused:btn('resume','Go on','big'),stuck:btn('back','Go back one','big'),stop:btn('fresh','Start over','ghost')};
 let a=acts[ph]||'';
 if(ph==='step')a=s.which?step.which.map(([k,x])=>k==='still'?btn(k,x,'ghost'):`<button data-act="left" data-id="${k}" class="ghost">${x}</button>`).join(''):step.kind==='find'||s.slip?'<small class="tapit">Say it, or tap the part you’re on.</small>':step.tune?btn('yes','Better','big')+btn('same','Same','ghost')+btn('worse','Worse','ghost'):(([y,n])=>btn('yes',y,'big')+btn('no',n,'ghost'))(step.btns||(/^(Tell|What)/.test(step.ask)?['Done','Not yet']:['Yes','No']))+(step.third&&!s.slip?btn(...step.third,'ghost'):'');
 if(oops){p.length=0;p.push(`<div id="say" class="n1 oops"><p>Don’t do this</p><p class="ask">${esc(oopsText(step))}</p></div>`);a='<button data-back="1" class="big">Show me the right way</button>'}
 if(ph==='cause'&&s.also)a+=btn('no','Not now','ghost');
 if((ph==='step'&&!s.which&&!oops)||ph==='ask')a+=btn('why','Why?','link');
 const told=Object.keys(s.clues).length;if(!told||ph==='done'||ph==='listen')B.classList.remove('answers');
 if(told&&!oops&&['step','ask','cause','stuck'].includes(ph))a+='<button class="link'+(ph==='step'?'':' phoneonly')+'" id="answers">'+(B.classList.contains('answers')?'Hide my answers':'Change an answer')+'</button>';
 if(!r&&ph!=='stop')a=`<div class="picks">${Object.entries(repairs).map(([k,x])=>`<button data-pick="${k}"><img src="/stills/${k}.webp" alt=""><b>${esc(x.name)}</b></button>`).join('')}</div>`;
 if(ph==='done')a=recap()+btn('fresh','Fix something else','big');
 p.push(`<div class="acts${step?.tune&&ph==='step'&&!s.slip?' three':''}">${a}</div>`);
 if(step&&!oops)p.push(ph==='step'?`<details class="src"><summary>Where this comes from</summary>`:'<small class="src">From ');if(step&&!oops)p.push(`${step.src.map(k=>`<a href="${sources[k][1]}" target="_blank" rel="noreferrer">${esc(sources[k][0])}</a>`).join(ph==='step'?'':' and ')}`+(ph==='step'?'</details>':'</small>'));
 const k=p.join('');if(k!==last.k){$('#talking').innerHTML=k;last.k=k;if(s.v!==last.v){$('#talking').classList.remove('new');void $('#talking').offsetWidth;$('#talking').classList.add('new')}last.v=s.v}
 board();stepsBar();show3d();ear();stage?.resize();requestAnimationFrame(fit);
}
function recap(){const L=V.log,n=k=>L.filter(k).length,r=repairs[V.repair],out=Object.keys(r.causes).filter(id=>id!==V.cause&&!(V.fixed||[]).includes(id)&&seen(id)).length,c=new Set(L.filter(x=>x.kind==='touch'&&(V.fixed||[V.cause]).some(k=>r.causes[k]?.steps.some(id=>r.steps[id].not?.[x.part]))).map(x=>x.part)).size,re=n(x=>x.kind==='reopen');
 return `<ul class="recap">${(V.fixed||[V.cause]).map(id=>`<li><b>${esc(r.causes[id].name)}</b> put right</li>`).join('')}${out?`<li><b>${out}</b> cause${out>1?'s':''} your answers ruled out</li>`:''}${c?`<li><b>${c}</b> wrong part${c>1?'s':''} caught in time</li>`:''}${re?`<li><b>${re}</b> answer${re>1?'s':''} you changed</li>`:''}</ul>`}
// Struck out only when their own answer speaks against this very cause.
function seen(id){const c=repairs[V.repair].causes[id];return !!V.fixed?.includes(id)||V.tried.includes(id)||!!c.key&&!c.unseen&&!!V.clues[c.key]&&V.clues[c.key]!==c.expect[c.key]}
const oopsText=p=>p.oops&&p.not?.[p.oops]?p.not[p.oops].split('. ')[0].replace(/\.$/,'')+'.':p.wrong||'';
function why(id){const r=repairs[V.repair],c=r.causes[id];if(V.fixed?.includes(id))return 'Put right';if(V.tried.includes(id))return 'Tried, and it still happens';for(const [k,v] of Object.entries(c.expect))if(V.clues[k]&&V.clues[k]!==v)return r.clues[k][V.clues[k]];return ''}
function board(){
 const el=$('#case'),r=repairs[V.repair];const slim=['step','done','hold','paused'].includes(V.phase)&&V.cause;el.hidden=!r||V.phase==='stop'||(slim&&!B.classList.contains('answers'));B.classList.toggle('board',!el.hidden);if(el.hidden)return;
 const all=Object.entries(r.causes),n=V.left.length,later=all.filter(([id])=>!V.left.includes(id)&&!seen(id));
 const h=(`<h2><b>${n}</b> ${n===1?later.length?'to start with':'cause left':'possible causes'}</h2>`)+
 ('<ul class="causes">'+all.map(([id,c])=>{const gone=!V.left.includes(id),out=gone&&seen(id),told=gone&&!out&&r.causes[id].key&&V.clues[c.key]===c.expect[c.key];return `<li class="${out?'out':gone?'later':''} ${V.cause===id?'it':''}"><b>${esc(c.name)}</b>${out?`<span>${esc(why(id))}</span>`:gone?`<span>${told?'You told me about this one. It comes next.':'Not checked. Next if it still happens.'}</span>`:''}</li>`}).join('')+'</ul>')+
 (Object.keys(V.clues).length?`<div class="clues"><h3>What you told me</h3>${Object.entries(V.clues).map(([k,v])=>{const q=V.said[k]?.quote;return `<button data-clue="${k}" data-value="${v==='yes'?'no':'yes'}" title="Change this"><b>${esc(r.clues[k][v])}</b>${q?`<q>${esc(q)}</q>`:''}<i>Change</i></button>`}).join('')}</div>`:'');
 if(h!==last.b){const was=new Set([...el.querySelectorAll('.out b')].map(x=>x.textContent));el.innerHTML=h;el.querySelectorAll('.out').forEach(x=>{if(!was.has(x.querySelector('b').textContent))x.classList.add('fresh')});last.b=h}
}
function stepsBar(){const r=repairs[V.repair],s=V.cause&&V.phase!=='cause'?r.causes[V.cause].steps:null,o=$('#steps');o.hidden=!s;if(!s)return;const at=V.phase==='done'?s.length:V.step;o.innerHTML=s.map((id,i)=>`<li class="${i<at?'did':i===at?'at':''}"><span>${i<at?'Done':i===at?'Now':'Next'}</span></li>`).join('');o.setAttribute('aria-label',V.phase==='done'?'All steps done':`Step ${at+1} of ${s.length}`)}
async function show3d(){
 const s=V,r=repairs[s.repair];$('#ways').hidden=!(r&&s.phase==='step'&&!s.slip&&!r.steps[s.stepId].plain);
 const o=$('#oops'),p0=r?.steps[s.stepId];o.hidden=!(way==='wrong'&&p0?.kind==='check'&&s.phase==='step'&&!s.slip);o.textContent=o.hidden?'':p0.notyet||p0.wrong||'';const W=document.querySelectorAll('#ways button');W[0].textContent=p0?.kind==='check'?'Fixed':'Right way';W[1].textContent=p0?.kind==='check'?'Not yet':'Common mistake';
 if(!r){$('#view').hidden=true;mark([]);return}
 $('#view').hidden=false;
const key=[s.repair,s.phase,s.ask,s.cause,s.stepId,s.slip,s.flip,way].join();if(key===last.s)return;const before=last;last.s=key;
 const st=await model(s.repair);if(!st||last.s!==key)return;stage.resize();fit();
 const newStep=before.step!==s.stepId;last.step=s.stepId;
 document.querySelectorAll('#ways button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.way===way));
 if(s.phase==='ask'){const c=r.clues[s.ask],k=Object.entries(r.causes).find(([,x])=>x.key===s.ask&&x.expect[s.ask]==='yes')||Object.entries(r.causes).find(([,x])=>x.key===s.ask);st.symptom(k?k[0]:null);st.focus([c.part]);st.look(c.view,{ms:900});mark([{part:c.part,kind:'good',name:'Look here'}])}
 else if(s.phase==='cause'){st.focus(null);const k=r.clues[r.causes[s.cause].key];if(s.cause==='tension'&&!calm)st.demo('trace','right');else{st.symptom(s.cause);st.look(k?.view||r.view,{ms:1100})}mark([])}
 else if(s.phase==='step'){const p=r.steps[s.stepId];
  const turned=s.flip&&p.flip&&way==='right'&&!s.slip;st.demo(s.stepId,s.slip||turned?'still':way);st.look(p.find||p.view,{ms:newStep?1000:600});
  if(s.slip){st.focus([p.part,s.slip]);mark([{part:s.slip,kind:'bad',name:nick(r,s.slip)},{part:p.part,kind:'good',name:nick(r,p.part),tap:true}])}
  else if(way==='wrong'&&r.parts[p.oops]){st.focus([p.oops,p.part]);mark([{part:p.oops,kind:'bad',name:nick(r,p.oops)},{part:p.part,kind:'good',name:nick(r,p.part)}])}
  else if(p.kind==='find'){st.focus(null);mark([{part:p.part,kind:'maybe',name:nick(r,p.part),tap:true},...Object.keys(p.not||{}).slice(0,small()?1:3).map(k=>({part:k,kind:'maybe',name:nick(r,k),tap:true}))].sort((a,b)=>a.part<b.part?-1:1))}
  else if(p.spots){st.focus(null);mark(way==='wrong'?[]:p.spots.map((k,i)=>({part:k,kind:'good',name:p.marks?.[i]||(i?'Same here?':'Gap here')})))}
  else{st.focus([p.part]);mark(p.kind==='check'&&way==='wrong'?[]:[{part:p.part,kind:way==='wrong'?'bad':'good',name:way==='wrong'?null:nick(r,p.part),turn:way==='right'?turned?'ccw':p.turn:p.oops}])}}
 else if(s.phase==='done'){st.finish(r.causes[s.cause]?.steps.at(-1));st.focus(null);st.look('whole',{ms:1300});mark([])}
 else {st.focus(null);st.look(r.view,{ms:900});mark([]);if(s.phase==='open')st.reset()}
}
$('#ways').onclick=e=>{const w=e.target.dataset.way;if(w){way=w;last.step=V.stepId;if(line?.busy)line.hush();paint()}};
$('#talking').onclick=e=>{const b=e.target.closest('button');if(!b)return;note='';if(line?.busy)line.hush();if(b.id==='answers'){B.classList.toggle('answers');last.k='';paint();stage?.resize();return}if(b.dataset.back){way='right';paint();return}if(b.dataset.pick)send({type:'pick',id:b.dataset.pick});else if(b.dataset.act)send({type:b.dataset.act,id:b.dataset.id})};
$('#case').onclick=e=>{const b=e.target.closest('[data-clue]');if(b)B.classList.remove('answers'),send({type:'clue',id:b.dataset.clue,value:b.dataset.value})};
// ---------- joining from another device ----------
$('#join').onclick=async()=>{const url=location.origin+'/call#'+code,d=$('#share');const {qr}=await import('/engine/qr.js');
 d.innerHTML=`<h2>Put the call on your phone</h2><p>Scan this. Your phone becomes the call, and this page follows along.</p>${qr(url)}<p>Or open <b>${location.host}/call</b> and enter</p><strong>${code}</strong><small>A real phone number isn’t open to the public yet. It will use the same code.</small><button class="big">Done</button>`;
 d.querySelector('.big').onclick=()=>d.close();d.showModal()};
$('#share').onclick=e=>{if(e.target===e.currentTarget)e.target.close()};
addEventListener('pagehide',()=>line?.stop());
document.addEventListener('visibilitychange',()=>document.hidden?stage?.pause():stage?.resume());
const c=location.hash.slice(1);if(/^\d{5}$/.test(c)&&await hasRoom(c).catch(()=>false))open(c);else home();
