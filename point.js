import {select,focus} from './public/select.js';
import {env, pipeline, RawImage} from '@huggingface/transformers';
env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = new URL('./',import.meta.url).href;
env.backends.onnx.wasm.numThreads = 1;
let model;
export async function candidates(canvas, text, progress=()=>{}) {
  if(!model) model = pipeline('zero-shot-object-detection','Xenova/owlvit-base-patch32',{
    revision:'b75f4e52949639c3bb0b96546ea4149482f6e7ef',device:'wasm',dtype:'q8',
    progress_callback: e => {
      if(e.status==='progress' && e.file.endsWith('.onnx')) progress(Math.floor(e.progress));
    }
  }).catch(err=>{ model=null; throw err; });
  const detect = await model;
  progress(100);
  const words=text.trim().toLowerCase().split(/\s+/);
  const target='a photo of a '+words.join(' ');
  const labels=[target];
  // Compete against the whole object to avoid circling it for a small part.
  if(words.length>1) labels.push('a photo of a '+words[0]);
  const results = await detect(RawImage.fromCanvas(canvas),labels,{percentage:true, threshold:0.025});
  return {results,target};
}
export async function strict(canvas, text, raw) {
  const object=focus(raw);
  if(!object) return null;
  const {xmin,ymin,xmax,ymax,w,h}=object;
  const inside = p => p && p.x>=xmin && p.x<=xmax && p.y>=ymin && p.y<=ymax;
  const initial = select(raw);
  if(inside(initial) && initial.score>=.15) return initial;
  if(w*h>.18) return null;

  // Recheck small objects at higher resolution, excluding nearby distractors.
  const crop=document.createElement('canvas');
  const left=Math.max(0,Math.floor((xmin-w*.1)*canvas.width));
  const top=Math.max(0,Math.floor((ymin-h*.1)*canvas.height));
  crop.width=Math.min(canvas.width,Math.ceil((xmax+w*.1)*canvas.width))-left;
  crop.height=Math.min(canvas.height,Math.ceil((ymax+h*.1)*canvas.height))-top;
  if(Math.min(crop.width,crop.height)<32) return null;
  crop.getContext('2d').drawImage(canvas,-left,-top);
  const close=select(await candidates(crop,text));
  if(!close) return null;
  const result={x:(left+close.x*crop.width)/canvas.width,
    y:(top+close.y*crop.height)/canvas.height,score:close.score};
  if(!inside(result)) return null;
  if(inside(initial) && Math.hypot((result.x-initial.x)/w,(result.y-initial.y)/h)>.22) return null;
  return result;
}
export async function locate(canvas,text,raw){
  const p=await strict(canvas,text,raw);
  if(p) return p;
  // Require a second prediction at a different orientation before relaxing size limits.
  const candidate = data => {
    const a=data.results.find(r=>r.label===data.target);
    if(!a||a.score<.095) return null;
    const b=a.box, x=(b.xmin+b.xmax)/2, y=(b.ymin+b.ymax)/2;
    const obj=data.results.find(r=>r.label!==data.target && r.score>.2 &&
       x>=r.box.xmin && x<=r.box.xmax && y>=r.box.ymin && y<=r.box.ymax);
    if(!obj || (b.xmax-b.xmin)*(b.ymax-b.ymin)>.6) return null;
    if(data.results.some(r=>r.label!==data.target && r.score>=a.score && Object.keys(b).every(k=>b[k]===r.box[k]))) return null;
    return {x,y,score:a.score};
  };
  const first=candidate(raw);
  if(!first) return null;
  const mirror=document.createElement('canvas');
  mirror.width=canvas.width; mirror.height=canvas.height;
  const ctx=mirror.getContext('2d');
  ctx.translate(canvas.width,0);ctx.scale(-1,1);ctx.drawImage(canvas,0,0);
  const second=candidate(await candidates(mirror,text));
  if(!second || Math.hypot(first.x+second.x-1,first.y-second.y)>.08) return null;
  return first;
}
export async function findPart(canvas,text,progress){
  return locate(canvas,text,await candidates(canvas,text,progress));
}
