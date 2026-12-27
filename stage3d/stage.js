import {WebGLRenderer,NeutralToneMapping} from 'three'
import {Scene} from 'three'
import {studio,toolkit} from './lib/studio.js'
import {rig} from './lib/camera.js'

export function createStage(container,{repair='toilet',reducedMotion=false}={}){
  const renderer=new WebGLRenderer({alpha:true,antialias:true})
  renderer.toneMapping=NeutralToneMapping;renderer.toneMappingExposure=.77
  const canvas=renderer.domElement
  Object.assign(canvas.style,{display:'block',width:'100%',height:'100%',touchAction:'none'})
  container.append(canvas)
  const scene=new Scene(),ctx=toolkit(scene),unlight=studio(scene,renderer)
  let model,frame,dead=false,paused=false,frozen=false,elapsed=0,last=0,frames=0,since=0,fps=0,focus,ghost
  const queue=[]
  const invalidate=()=>{if(!dead&&!frame&&model)frame=requestAnimationFrame(draw)}
  const cam=rig(canvas,ctx,invalidate,reducedMotion)
  function draw(now=performance.now()){
    frame=0
    if(dead||!model)return
    const flying=cam.tick(now,frozen)
    if(last&&!paused&&!frozen)elapsed+=(now-last)/1000
    last=now
    const moving=model.update(elapsed,reducedMotion)
    renderer.render(scene,cam.camera)
    if(!since)since=now
    if(++frames&&now-since>=750){fps=Math.round(frames*1000/(now-since));since=now;frames=0}
    if(!paused&&!frozen&&(flying||moving))invalidate()
  }
  function redraw(){cancelAnimationFrame(frame);last=0;draw()}
  function resize(){
    const w=container.clientWidth||1,h=container.clientHeight||1
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(w,h,false)
    cam.resize(w,h);invalidate()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(container);resize()
  function run(fn){if(model)fn();else queue.push(fn)}
  function action(kind,...args){
    run(()=>{model[kind](...args);elapsed=0;frozen=false;last=0;invalidate()})
  }
  const api={
    parts:[],views:[],steps:{},causes:[],
    look:(name,opts)=>run(()=>cam.look(model.views[name],opts)),
    symptom:id=>action('symptom',id),demo:(id,mode='still')=>action('demo',id,mode),
    finish:id=>action('finish',id),reset:()=>action('reset'),sim:(name,value)=>action('sim',name,value),
    focus:ids=>run(()=>{ctx.highlight(focus=ids,ghost);invalidate()}),
    ghost:ids=>run(()=>{cam.ghost(ids);ctx.highlight(focus,ghost=ids);invalidate()}),
    anchor:cam.anchor,onPick:cam.onPick,insets:cam.insets,resize,
    pause(){paused=true;last=0},resume(){paused=frozen=false;last=0;invalidate()},
    seek:t=>run(()=>{elapsed=Math.max(0,t);frozen=true;redraw()}),
    stats:()=>({fps,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls}),
    dispose(){
      dead=true;observer.disconnect();cancelAnimationFrame(frame)
      cam.dispose();model?.dispose?.();ctx.dispose();unlight();renderer.dispose();canvas.remove()
    }
  }
  api.ready=import(`./repairs/${repair}.js`).then(({build})=>{
    if(dead)return api
    model=build(ctx)
    api.parts.push(...ctx.parts.keys());api.views.push(...Object.keys(model.views))
    Object.assign(api.steps,model.steps);api.causes.push(...model.causes||[])
    cam.look(model.views.whole,{ms:0})
    queue.forEach(fn=>fn());queue.length=0
    if(!frozen)redraw()
    return api
  })
  return api
}
