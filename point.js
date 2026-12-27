import {env, pipeline, RawImage} from '@huggingface/transformers';
env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = new URL('./',import.meta.url).href;
env.backends.onnx.wasm.numThreads = 1;
let model;
export async function findPart(canvas, text, progress=()=>{}) {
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
  const results = await detect(RawImage.fromCanvas(canvas),labels,{percentage:true, threshold:0.1});
  const best=results.find(r=>r.label===target && !results.some(other=>
    other.label!==target && other.score>=r.score &&
    Object.keys(r.box).every(k=>r.box[k]===other.box[k])));
  if(!best) return null;
  const {xmin,ymin,xmax,ymax}=best.box;
  const x=(xmin+xmax)/2, y=(ymin+ymax)/2;
  if(!(x>=0 && x<=1 && y>=0 && y<=1) || (xmax-xmin)*(ymax-ymin)>.5) return null;
  return {x,y,score:best.score};
}
