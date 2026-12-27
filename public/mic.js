// Turns microphone sound into 24 kHz speech frames, 20 ms at a time, with a loudness number.
registerProcessor('mic',class extends AudioWorkletProcessor{
 constructor(){super();this.step=sampleRate/24000;this.at=0;this.out=new Int16Array(480);this.n=0;this.sum=0;this.acc=0;this.cnt=0}
 process([[x]]){if(!x)return true;
  for(let i=0;i<x.length;i++){this.acc+=x[i];this.cnt++;this.at++;
   if(this.at>=this.step){this.at-=this.step;const v=Math.max(-1,Math.min(1,this.acc/this.cnt));this.acc=this.cnt=0;this.out[this.n++]=v*32767;this.sum+=v*v;
    if(this.n===480){const b=this.out.slice().buffer;this.port.postMessage({b,rms:Math.sqrt(this.sum/480)},[b]);this.n=0;this.sum=0}}}
  return true}
});
