// Local only. A bright frame alone cannot prove a repair.
export function light(data){
 let total=0, square=0;
 for(let i=0;i<data.length;i+=4){
  const y=(data[i]+2*data[i+1]+data[i+2])/4;
  total+=y;square+=y*y;
 }
 const n=data.length/4, mean=total/n;
 return mean<14?'dark':mean>38 && square/n-mean*mean>180?'detail':'unclear';
}
export class Repair {
 state='inspect'; count=0; last=-1;
 get message(){return {
  inspect:'Checking for a black picture. Use a well-lit room.',
  check:'The picture is dark. Do you see a closed privacy shutter on this camera? Choose yes or different.',
  verify:'Slide just the privacy shutter open gently. Stop if it resists. I’ll check the picture.',
  confirm:'I see light and detail now. Is the picture working? Choose yes or different.',
  done:'Picture restored. You confirmed the view is working.',
  reset:'I stopped. Nothing is confirmed. Say restart to check again, or close for other camera issues.'
 }[this.state]}
 move(state){this.state=state;this.count=0;return this.message}
 frame(kind,time){
  if(!Number.isFinite(time)||time<=this.last)return;
  this.last=time;
  if(this.state==='confirm' && kind!=='detail')return this.move('verify');
  if(this.state==='check' && kind!=='dark')return this.move('inspect');
  if(!['inspect','verify'].includes(this.state))return;
  const match=kind===(this.state==='inspect'?'dark':'detail');
  this.count=match?this.count+1:0;
  if(this.count>=4)return this.move(this.state==='inspect'?'check':'confirm');
 }
 input(text){
  const s=text.toLowerCase().replace(/[.!?,]/g,'').trim();
  if(/\b(stop|different|no|wrong|wait|cancel|pause)\b/.test(s))return this.move('reset');
  if(s==='restart')return this.move('inspect');
  if(s==='repeat')return this.message;
  if(s==='yes' && this.state==='check')return this.move('verify');
  if(s==='yes' && this.state==='confirm')return this.move('done');
 }
}
