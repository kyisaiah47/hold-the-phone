import * as T from 'three'
import {v,clamp,mix} from './studio.js'
export function rig(canvas,ctx,invalidate,reduced){
  const camera=new T.PerspectiveCamera(28,1,2,6000)
  const fingers=new Map(), ray=new T.Raycaster()
  let pose,travel,w,h,cover={},pick,start,drag,zoom=1,ghost=[]
  const rad=Math.PI/180
  function project(){
    if(!pose)return
    const {left=0,right=0,top=0,bottom=0}=cover
    const usableW=Math.max(1,w-left-right),usableH=Math.max(1,h-top-bottom)
    const [x,y,z,width,height,yaw,pitch]=pose
    const size=Math.max(width/usableW,height/usableH)*h/zoom
    const d=size/(2*Math.tan(camera.fov*rad/2))
    camera.position.setFromSphericalCoords(d,(90-pitch)*rad,yaw*rad).add(v(x,y,z))
    camera.lookAt(x,y,z)
    camera.setViewOffset(w,h,(right-left)/2,(bottom-top)/2,w,h)
    camera.updateMatrixWorld()
  }
  function look(p,{ms=780}={}){
    if(!p)return
    if(!pose||!ms||reduced){pose=[...p];zoom=1;travel=null;project()}
    else travel={from:[...pose],to:p,start:performance.now(),ms,zoom}
    invalidate()
  }
  function tick(now,snap=false){
    if(!travel)return false
    const u=snap?1:clamp((now-travel.start)/travel.ms),t=1-(1-u)**3*(1+3*u)
    pose=travel.from.map((x,i)=>mix(x,travel.to[i],t))
    zoom=mix(travel.zoom,1,t);project()
    if(u===1)travel=null
    return !!travel
  }
  function anchor(id){
    const a=ctx.parts.get(id)||ctx.spots?.get(id)
    if(!a)return {visible:false,x:0,y:0,r:0}
    const p=a.obj.localToWorld(a.offset.clone()),depth=-p.clone().applyMatrix4(camera.matrixWorldInverse).z
    const r=a.r*h*camera.projectionMatrix.elements[5]/(2*Math.max(1,depth))
    p.project(camera)
    return {x:(p.x+1)*w/2,y:(1-p.y)*h/2,r,visible:Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<=1}
  }
  function tap(e){
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
    let closest=Infinity,found
    for(const id of ctx.parts.keys()){
      const a=anchor(id),d=Math.hypot(x-a.x,y-a.y)
      if(a.visible&&d<Math.min(31,Math.max(15,a.r))&&d<closest&&!ghost.includes(id)){found=id;closest=d}
    }
    if(!found){
      ray.setFromCamera(new T.Vector2(x/w*2-1,1-y/h*2),camera)
      let fallback
      for(const hit of ray.intersectObjects(ctx.scene.children)){
        const o=hit.object,id=ctx.owner(o)
        if(!o.visible||!id||ghost.includes(id)||o.userData.skip)continue
        if(o.material.transparent){fallback??=id;continue}
        found=id;break
      }
      found??=fallback
    }
    if(found)pick?.(found)
  }
  const coords=e=>[e.clientX,e.clientY],distance=([x,y],[a,b])=>Math.hypot(x-a,y-b)
  const pinch=()=>Math.max(5,distance(...fingers.values()))
  const events={
    pointerdown(e){
      canvas.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId,coords(e));drag=fingers.size>1;start=coords(e)
    },
    pointermove(e){
      const last=fingers.get(e.pointerId)
      if(!last||!pose)return
      const next=coords(e)
      if(!drag&&distance(next,start)<5)return
      drag=true;travel=null
      if(fingers.size>1){
        const old=pinch();fingers.set(e.pointerId,next);zoom=clamp(zoom*pinch()/old,.72,1.9)
      }else{
        pose[5]=clamp(pose[5]-(next[0]-last[0])*.29,-61,61)
        pose[6]=clamp(pose[6]+(next[1]-last[1])*.29,2,88)
        fingers.set(e.pointerId,next)
      }
      project();invalidate()
    },
    pointerup(e){if(!drag&&fingers.has(e.pointerId))tap(e);fingers.delete(e.pointerId)},
    pointercancel(e){fingers.delete(e.pointerId)},
    wheel(e){e.preventDefault();travel=null;zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.72,1.9);project();invalidate()}
  }
  for(const [k,fn] of Object.entries(events))canvas.addEventListener(k,fn,{passive:false})
  return {camera,look,tick,anchor,onPick:fn=>pick=fn,ghost:g=>ghost=g||[],
    resize(width,height){w=width;h=height;project()},insets(c){cover=c;project();invalidate()},
    dispose(){for(const [k,fn] of Object.entries(events))canvas.removeEventListener(k,fn)}}
}
