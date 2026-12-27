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
