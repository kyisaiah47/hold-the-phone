import {env,pipeline,RawImage} from '@huggingface/transformers';
env.allowLocalModels=false;
env.backends.onnx.wasm.wasmPaths=new URL('./',import.meta.url).href;
env.backends.onnx.wasm.numThreads=1;
const labels={
 shoe:['shoelaces threaded through a sneaker','empty shoe eyelets with no laces','a loose cord or clothing'],
 glasses:['a close up of an eyeglass hinge on a pair of glasses','loose small metal screws or tools on a table','a metal eyelet'],
 pack:['a plastic side release backpack clip with prongs or a clasp','a rectangular strap adjuster or loose webbing','a zip or a fabric seam']
};
let ready;
export async function check(canvas,key){
 const c=document.createElement('canvas');c.width=c.height=224;
 const ctx=c.getContext('2d');ctx.drawImage(canvas,0,0,224,224);
 const {data}=ctx.getImageData(0,0,224,224);
 let sum=0;
 for(let i=224*20*4;i<data.length-224*20*4;i+=4)if(i/4%224>20&&i/4%224<204)sum+=(4*data[i]-data[i-4]-data[i+4]-data[i-896]-data[i+896])**2;
 if(sum/33672<35)return 'decline';
 ready??=pipeline('zero-shot-image-classification','Xenova/clip-vit-base-patch32',{revision:'6b7c523703ae26e39be4b03774966f8571c7f523',dtype:'q8',device:'wasm'}).catch(e=>{ready=null;throw e});
 const ranked=await (await ready)(RawImage.fromCanvas(canvas),[...labels[key],'an unrelated object or background','hands holding fabric']);
 if(ranked[0].score<.78)return 'decline';
 return ranked[0].label===labels[key][0]?'possible':'different';
}
