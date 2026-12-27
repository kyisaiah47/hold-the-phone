import {wav} from './voice.js';
// Live words from microphone sound. The browser decides when a sentence ends; the model returns words as they arrive.
export class Ears{
 constructor(open,apiKey,on){this.on=on;this.queue=[];this.sec=0;this.fresh=0;this.text='';this.parts=[];this.open=0;this.ended=false;
  this.ready=open(apiKey).then(ws=>{this.ws=ws;
   ws.addEventListener('message',e=>this.#got(JSON.parse(e.data)));
   ws.addEventListener('close',()=>{this.dead=true;on('closed')});
   ws.send(JSON.stringify({type:'session.update',session:{type:'transcription',audio:{input:{format:{type:'audio/pcm',rate:24000},transcription:{model:'gpt-live-transcribe',language:'en'},turn_detection:null}}}}));
   this.queue.splice(0).forEach(m=>ws.send(m));
  }).catch(e=>{this.dead=true;on('failed',String(e.message||e))})}
 #send(m){const t=JSON.stringify(m);this.ws?this.ws.send(t):this.queue.push(t)}
 #got(m){
  if(m.type==='conversation.item.input_audio_transcription.delta'){this.text+=m.delta||'';this.on('partial',this.whole)}
  else if(m.type==='conversation.item.input_audio_transcription.completed')this.#piece((m.transcript||'').trim())
  else if(m.type==='conversation.item.input_audio_transcription.failed')this.#piece('')
  else if(m.type==='error'){this.on('error',m.error?.message||m.error?.code);if(this.open)this.#piece('')}
 }
 get whole(){return [...this.parts,this.text].join(' ').replace(/\s+/g,' ').trim()}
 // A short pause sends what we have to be read early. If they carry on, the next piece joins the same sentence.
 #piece(t){this.text='';this.open=Math.max(0,this.open-1);if(t)this.parts.push(t);if(this.open)return;if(this.ended)this.#finish();else if(this.parts.length)this.on('pause',this.whole)}
 #finish(){clearTimeout(this.late);const t=this.whole;this.parts=[];this.ended=false;this.on('final',t)}
 sound(buf){const b=new Uint8Array(buf);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));this.sec+=b.length/48000;this.fresh+=b.length/48000;this.#send({type:'input_audio_buffer.append',audio:btoa(s)})}
 lull(){if(this.fresh<.3)return;this.fresh=0;this.open++;this.#send({type:'input_audio_buffer.commit'})}
 // `more` is how much of the sound since the pause was speech; silence alone is not worth sending.
 commit(more){if(more&&this.fresh>=.12){this.fresh=0;this.open++;this.#send({type:'input_audio_buffer.commit'})}else if(this.fresh){this.fresh=0;this.#send({type:'input_audio_buffer.clear'})}
  if(this.open){this.ended=true;clearTimeout(this.late);this.late=setTimeout(()=>{if(this.ended){this.open=0;this.on('error','words came late');this.#finish()}},3000);return true}if(this.parts.length){this.#finish();return true}return false}
 cost(){const s=this.sec;this.sec=0;return s/60*.017}
 close(){try{this.ws?.close()}catch{}this.dead=true}
}
// Free ears: Cloudflare's Whisper reads the sentence so far at each pause. No words while they speak, but no bill either.
const HEARS='@cf/openai/whisper-large-v3-turbo',UNITS=46.63/60;
const WORDS='A home repair call about a toilet, a cabinet door or a sewing machine: float, flapper, fill valve, overflow tube, hinge, plate, screw, bobbin, thread, dial, lever, needle, presser foot. The foot is up.';
export class FreeEars{
 constructor(ai,on){this.ai=ai;this.on=on;this.used=0;this.sec=0;this.missed=0;this.#clear()}
 #clear(){this.bits=[];this.size=0;this.fresh=0;this.run=null}
 sound(buf){const b=new Uint8Array(buf);if(this.size>48000*28)return;this.bits.push(b);this.size+=b.length;this.fresh+=b.length/48000}
 #read(){
  const size=this.size,pcm=new Uint8Array(size);let i=0;for(const b of this.bits){pcm.set(b,i);i+=b.length}this.used+=size/48000*UNITS;this.fresh=0;
  const w=wav(pcm);let s='';for(let i=0;i<w.length;i+=8192)s+=String.fromCharCode(...w.subarray(i,i+8192));
  const go=()=>this.ai.run(HEARS,{audio:btoa(s),task:'transcribe',language:'en',vad_filter:true,initial_prompt:WORDS}).then(r=>(r.text||'').trim());
  // One reading in ten or so gets stuck in a queue, so a second one starts if the first is slow or fails. The first to finish wins.
  return new Promise((ok,no)=>{let left=2,twice=false;const lost=()=>{if(!--left){done();no(Error('words came late'))}},done=()=>{clearTimeout(late);clearTimeout(end)};
   const again=()=>{if(twice)return;twice=true;this.used+=size/48000*UNITS;go().then(yes,lost)},yes=t=>{done();ok(t)};
   const late=setTimeout(again,1800),end=setTimeout(()=>no(Error('words came late')),9000);go().then(yes,()=>{lost();again()})});
 }
 lull(){if(this.fresh<.3)return;const run=this.run=this.#read();run.then(t=>{if(this.run===run&&t)this.on('partial',t)},()=>{})}
 // The last pause has usually been read already, so the sentence is often ready before they have finished waiting.
 commit(more){if(more&&this.fresh>=.12&&this.size>14000)this.run=this.#read();const run=this.run;this.#clear();if(!run)return false;
  // One lost sentence is asked for again. Two in a row and the browser takes over the listening.
  run.then(t=>{this.missed=0;this.on('final',t)},e=>{const out=++this.missed>1;this.dead=out;this.on(out?'failed':'missed',String(e.message||e))});return true}
 cost(){return 0}
 units(){const u=this.used;this.used=0;return u}
 close(){this.dead=true;this.#clear()}
}
