// The voice line in a browser. It speaks the same messages a Twilio ConversationRelay call does.
const pause=ms=>new Promise(r=>setTimeout(r,ms));
export class Line{
 constructor(code,on){Object.assign(this,{code,on,queue:[],turn:-1,mode:'off',level:0,sent:false,floor:.004,loud:0,quiet:0,pre:[],talking:false,cache:new Map()})}
 #set(mode){if(this.mode!==mode){this.mode=mode;this.on('mode',mode)}}
 get live(){return this.ws?.readyState===1}
 // The microphone is asked for only after a tap.
 async start({quiet=false,mic=true}={}){
  this.ctx=new AudioContext();await this.ctx.resume();
  this.gain=this.ctx.createGain();this.gain.connect(this.ctx.destination);
  if(mic)try{
   this.media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   await this.ctx.audioWorklet.addModule('/mic.js');
   this.node=new AudioWorkletNode(this.ctx,'mic',{numberOfOutputs:0});this.source=this.ctx.createMediaStreamSource(this.media);this.source.connect(this.node);
   this.node.port.onmessage=e=>this.#frame(e.data);
  }catch(e){this.on('nomic',e.name)}
  await new Promise((ok,no)=>{const ws=this.ws=new WebSocket(`${location.origin.replace('http','ws')}/api/room/${this.code}?role=talk`);ws.binaryType='arraybuffer';
   ws.onopen=()=>{ws.send(JSON.stringify({type:'setup',quiet}));this.#set('listen');ok()};
   ws.onerror=()=>no(Error('line'));ws.onclose=e=>{if(this.ws===ws)this.stop(e.code===4001?'moved':'lost')};
   ws.onmessage=e=>this.#got(JSON.parse(e.data))});
 }
 stop(why='ended'){if(!this.ctx)return;const ws=this.ws;this.ws=null;ws?.close();this.hush();this.rec?.abort();this.rec=null;this.media?.getTracks().forEach(t=>t.stop());this.media=null;this.node?.port.close();this.ctx.close();this.ctx=null;this.#set('off');this.on('end',why)}
 mute(v){this.muted=v;this.media?.getAudioTracks().forEach(t=>t.enabled=!v);if(v&&this.talking)this.#endTalk();this.on('mute',v)}
 #got(m){
  if(m.type==='info'){this.ai=m.ai;if((!m.ai||m.ears===false)&&this.media)this.#browserEars();return}
  if(m.type==='text'){if(m.turn!==this.turn){this.hush();this.turn=m.turn}this.queue.push(m);if(m.voice)this.#load(m);if(!this.busy)this.#play()}
 }
 #load(m){m.sound??=(async()=>{let b=this.cache.get(m.voice);if(!b){const r=await fetch(m.voice);if(r.status!==200)throw Error('no sound');b=await this.ctx.decodeAudioData(await r.arrayBuffer());if(m.voice.startsWith('/voice'))this.cache.set(m.voice,b)}return b})();m.sound.catch(()=>{});return m.sound}
 async #play(){
  this.busy=true;const turn=this.turn;this.#set('speak');
  while(this.queue.length&&turn===this.turn){const m=this.queue.shift();this.now={text:m.token,at:0,len:0};
   let b=null;if(m.voice)try{b=await Promise.race([this.#load(m),pause(7000).then(()=>{throw 0})])}catch{}
   if(turn!==this.turn||!this.ctx)break;
   this.on('line',m.token);
   if(b)await new Promise(ok=>{const s=this.src=this.ctx.createBufferSource();s.buffer=b;s.connect(this.gain);this.on('sound',{buffer:b,text:m.token});s.onended=ok;this.now.at=this.ctx.currentTime;this.now.len=b.duration;s.start()});
   else await new Promise(ok=>{if(!window.speechSynthesis)return setTimeout(ok,1200);const u=new SpeechSynthesisUtterance(m.token);u.lang='en-US';u.onend=u.onerror=ok;this.now.at=this.ctx.currentTime;this.now.len=m.token.length/15;speechSynthesis.speak(u);setTimeout(ok,this.now.len*2500+2000)});
   if(turn===this.turn&&this.queue.length)await pause(140);
  }
  if(turn===this.turn||!this.queue.length&&!this.src){this.busy=false;this.now=null;if(this.ctx)this.#set(this.talking?'hear':'listen')}
 }
 hush(){this.turn=-1;this.queue=[];this.busy=false;this.now=null;try{this.src?.stop()}catch{}this.src=null;window.speechSynthesis?.cancel()}
 // They spoke over us. Stop at once and say how far we got, as a real call does.
 interrupt(){const n=this.now;if(!this.busy)return;const f=n?.len?Math.min(1,(this.ctx.currentTime-n.at)/n.len):0,w=(n?.text||'').split(' ');
  this.hush();this.on('cutin');this.#send({type:'interrupt',utteranceUntilInterrupt:w.slice(0,Math.round(w.length*f)).join(' '),durationUntilInterruptMs:Math.round((n?.len||0)*f*1000)})}
 #send(m){if(this.live)this.ws.send(typeof m==='object'&&!(m instanceof ArrayBuffer)?JSON.stringify(m):m)}
 say(text){if(this.busy)this.interrupt();this.#set('think');this.#send({type:'prompt',voicePrompt:text,last:true})}
 #frame({b,rms}){
  this.level=this.level*.7+rms*.3;this.on('level',this.level);
  if(this.muted||this.rec||this.ai===false)return;
  const speaking=this.busy&&this.src,need=Math.max(speaking?.03:.012,this.floor*(speaking?6:3.5));
  if(!this.talking){
   this.pre.push(b);if(this.pre.length>20)this.pre.shift();
   if(rms>need)this.loud++;else{this.loud=Math.max(0,this.loud-1);this.floor=Math.min(.02,this.floor*.97+rms*.03)}
   if(this.loud>=(speaking?9:5)){this.talking=true;this.more=true;this.quiet=0;this.spoke=0;if(this.busy)this.interrupt();this.#set('hear');this.pre.splice(0).forEach(p=>this.#send(p))}
  }else{this.#send(b);this.spoke++;this.quiet=rms<need*.7?this.quiet+1:0;if(this.quiet===12){this.#send({type:'lull'});this.more=false}else if(!this.quiet)this.more=true;if(this.quiet>=30||this.spoke>900)this.#endTalk()}
 }
 #endTalk(){this.talking=false;this.loud=0;this.#set('think');this.#send({type:'commit',more:this.more})}
 heardNothing(){if(this.mode==='think')this.#set('listen')}
 // Used when the shared AI allowance is spent. The browser's own listener takes over, if it has one.
 #browserEars(){const S=window.SpeechRecognition||window.webkitSpeechRecognition;if(this.rec)return;this.talking=false;this.loud=0;if(this.mode==='hear'||this.mode==='think')this.#set('listen');if(!S)return this.on('noears');
  const r=this.rec=new S();r.lang='en-US';r.continuous=true;r.interimResults=true;r.onspeechstart=()=>{if(this.busy)this.interrupt()};
  r.onresult=e=>{const x=e.results[e.results.length-1],t=x[0].transcript.trim();if(!t)return;if(this.busy)this.interrupt();x.isFinal?this.say(t):this.on('partial',t)};
  r.onerror=e=>{if(['not-allowed','service-not-allowed','network'].includes(e.error)){this.rec=null;this.on('noears')}};r.onend=()=>{if(this.rec===r&&this.ctx)try{r.start()}catch{}};r.start();this.on('browserears')}
}
export async function newRoom(){const r=await fetch('/api/room',{method:'POST'});if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'offline');return (await r.json()).code}
export async function hasRoom(code){return (await fetch('/api/room/'+code)).ok}
