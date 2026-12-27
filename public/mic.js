// Turns microphone sound into 24 kHz speech frames, 20 ms at a time, with a loudness number.
const still=new Float32Array(128);
registerProcessor('mic',class extends AudioWorkletProcessor{
 constructor(){super();this.step=sampleRate/24000;this.at=0;this.out=new Int16Array(480);this.n=0;this.sum=0;this.acc=0;this.cnt=0}
 // A microphone that goes silent can stop sending sound at all. That still has to count as a pause, or the turn never ends.
 process([[x=still]]){
  for(let i=0;i<x.length;i++){this.acc+=x[i];this.cnt++;this.at++;
   if(this.at>=this.step){this.at-=this.step;const v=Math.max(-1,Math.min(1,this.acc/this.cnt));this.acc=this.cnt=0;this.out[this.n++]=v*32767;this.sum+=v*v;
    if(this.n===480){const b=this.out.slice().buffer;this.port.postMessage({b,rms:Math.sqrt(this.sum/480)},[b]);this.n=0;this.sum=0}}}
  return true}
});
