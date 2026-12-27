// Speaks one approved line. The model's own transcript must match the line, or nobody hears it.
const norm=t=>t.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
export const VOICE='marin';
export const key=text=>{let a=0x811c9dc5,b=0x1b873593;for(const c of text){const n=c.codePointAt(0);a=Math.imul(a^n,0x01000193);b=Math.imul(b^n,0x85ebca6b)^(b>>>13)}return (a>>>0).toString(36)+(b>>>0).toString(36)};
export async function speak(text,apiKey,{open,limit=7000}={}){
 const ws=await open(apiKey);
 try{return await new Promise((ok,no)=>{
  const t=setTimeout(()=>no(Error('voice slow')),limit),parts=[];let said='';
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);
   if(m.type==='response.output_audio.delta')parts.push(Uint8Array.from(atob(m.delta),c=>c.charCodeAt(0)));
   if(m.type==='response.output_audio_transcript.done')said=m.transcript;
   if(m.type==='error'){clearTimeout(t);no(Error('voice '+m.error?.code))}
   if(m.type==='response.done'){clearTimeout(t);const u=m.response.usage||{},o=u.output_token_details||{};
    const usd=((u.input_tokens||0)*.6+(o.text_tokens||0)*2.4+(o.audio_tokens||0)*20)/1e6;
    if(norm(said)!==norm(text))return no(Object.assign(Error('voice changed the words'),{said,usd}));
    const n=parts.reduce((a,p)=>a+p.length,0),pcm=new Uint8Array(n);let i=0;for(const p of parts){pcm.set(p,i);i+=p.length}ok({pcm,usd})}});
  ws.addEventListener('close',()=>{clearTimeout(t);no(Error('voice closed'))});
  ws.send(JSON.stringify({type:'session.update',session:{type:'realtime',output_modalities:['audio'],reasoning:{effort:'minimal'},audio:{input:{turn_detection:null},output:{voice:VOICE,format:{type:'audio/pcm',rate:24000}}},instructions:'You are a text reader. Speak the script word for word in a warm, calm, practical voice, like a neighbour who knows tools. Never add, answer, drop or change a word.'}}));
  ws.send(JSON.stringify({type:'response.create',response:{conversation:'none',input:[{type:'message',role:'user',content:[{type:'input_text',text:'Read aloud exactly:\n'+text}]}]}}));
 })}finally{try{ws.close()}catch{}}
}
export function wav(pcm){const h=new DataView(new ArrayBuffer(44)),w=(o,s)=>[...s].forEach((c,i)=>h.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');h.setUint32(4,36+pcm.length,true);w(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,24000,true);h.setUint32(28,48000,true);h.setUint16(32,2,true);h.setUint16(34,16,true);w(36,'data');h.setUint32(40,pcm.length,true);const o=new Uint8Array(44+pcm.length);o.set(new Uint8Array(h.buffer));o.set(pcm,44);return o}
