import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
export const ease=t=>t*t*(3-2*t)
export const tween=(t,start,end)=>ease(clamp((t-start)/(end-start)))
export const mix=(a,b,t)=>a+(b-a)*t
export const v=(...args)=>new T.Vector3(...args)
export function studio(scene,renderer){
  const room=new RoomEnvironment(), baker=new T.PMREMGenerator(renderer)
  const env=baker.fromScene(room,.025)
  room.dispose(); baker.dispose()
  scene.environment=env.texture
  scene.environmentIntensity=.71
  const key=new T.DirectionalLight(0xffedce,2.05)
  key.position.set(-310,570,245)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-335,right:335,top:335,bottom:-335,near:1,far:1300})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(1024,1024)
  key.shadow.normalBias=.65
  key.shadow.bias=-.00038
  key.shadow.radius=3.5
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const rim=new T.DirectionalLight(0xc7eaff,1.1)
  rim.position.set(2,3,-3)
  scene.add(key,rim,new T.HemisphereLight(0xf3faff,0xa6caee,.56))
  return ()=>{env.dispose();key.shadow.dispose()}
}
export function toolkit(scene){
  const parts=new Map(), materials=new Map(), faded=new Map()
  function add(parent,obj,x=0,y=0,z=0){
    parent.add(obj);obj.position.set(x,y,z);return obj
  }
  const group=(p,...xyz)=>add(p,new T.Group(),...xyz)
  function mat(color,roughness=.47,metalness=0,opts={}){
    return new T.MeshStandardMaterial({color,roughness,metalness,...opts})
  }
  function mesh(p,geometry,m,...xyz){
    const obj=add(p,new T.Mesh(geometry,m),...xyz)
    obj.castShadow=obj.receiveShadow=!m.transparent&&!m.isMeshBasicMaterial
    return obj
  }
  const box=(p,m,w,h,d,b,...xyz)=>mesh(p,b?new RoundedBoxGeometry(w,h,d,2,b):new T.BoxGeometry(w,h,d),m,...xyz)
  const cyl=(p,m,r,h,x=0,y=0,z=0,n=40)=>mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z)
  const tor=(p,m,r,t,...xyz)=>{
    const obj=mesh(p,new T.TorusGeometry(r,t,8,48),m,...xyz)
    obj.rotation.x=Math.PI/2;return obj
  }
  const lathe=(p,m,points,x=0,y=0,z=0,n=48)=>mesh(p,new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),n),m,x,y,z)
  function rod(p,m,r,a,b,n=20){
    const vec=v(...b).sub(v(...a)),obj=cyl(p,m,r,vec.length(),...v(...a).lerp(v(...b),.5).toArray(),n)
    obj.quaternion.setFromUnitVectors(v(0,1,0),vec.normalize())
    return obj
  }
  function path(p,m,r,points,n=32,sides=10){
    return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>v(...a))),n,r,sides),m)
  }
  // Update a flexible hose without replacing GPU resources.
  function bend(obj,points){
    const g=obj.geometry,{path, tubularSegments:n,radialSegments:k,radius:r}=g.parameters
    path.points=points.map(a=>v(...a));path.updateArcLengths()
    const f=path.computeFrenetFrames(n,false),{position,normal}=g.attributes
    for(let i=0;i<=n;i++){
      const center=path.getPointAt(i/n)
      for(let j=0;j<=k;j++){
        const a=j/k*Math.PI*2,idx=i*(k+1)+j
        const dir=f.normals[i].clone().multiplyScalar(-Math.cos(a)).addScaledVector(f.binormals[i],Math.sin(a))
        normal.setXYZ(idx,...dir.toArray())
        position.setXYZ(idx,...dir.multiplyScalar(r).add(center).toArray())
      }
    }
    position.needsUpdate=normal.needsUpdate=true
    g.computeBoundingSphere()
  }
  function texture(size,paint){
    const c=document.createElement('canvas')
    c.width=c.height=size
    let seed=32171
    paint(c.getContext('2d'),()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),size)
    const tex=new T.CanvasTexture(c)
    tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.colorSpace=T.SRGBColorSpace
    return tex
  }
  const shade=texture(128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#0d1c30');g.addColorStop(.55,'#14223580');g.addColorStop(1,'#19265300')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  function shadow(p,w,d,opacity,...xyz){
    const o=mesh(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity}),...xyz)
    o.rotation.x=-Math.PI/2;o.userData.skip=true;return o
  }
  function part(id,obj,r,offset=[0,0,0]){
    obj.userData.part=id;parts.set(id,{obj,r,offset:v(...offset)});return obj
  }
  function owner(obj){
    for(;obj;obj=obj.parent) if(obj.userData.part)return obj.userData.part
  }
  function highlight(focus,ghost){
    scene.traverse(o=>{
      if(!o.isMesh||o.userData.skip)return
      if(!materials.has(o))materials.set(o,o.material)
      const src=materials.get(o),id=owner(o),see=ghost?.includes(id),dim=focus?.length&&!focus.includes(id)
      o.material=src
      if(!see&&!dim)return
      const key=src.uuid+(see?'g':'d')
      let dst=faded.get(key)
      if(!dst){
        dst=src.clone()
        if(dst.color){
          dst.color.lerp(new T.Color(0xdce9f4),.53)
          if(dst.emissive)dst.emissive.set(0x738194)
          dst.metalness=0
        }
        if(see||!dst.color){
          dst.transparent=true;dst.depthWrite=false
          dst.opacity*=see?.17:.48
        }
        faded.set(key,dst)
      }
      if(src.isShaderMaterial) dst.uniforms={...src.uniforms,fade:{value:dst.opacity}}
      o.material=dst
    })
  }
  function dispose(){
    scene.traverse(o=>{if(o.geometry)o.geometry.dispose(); if(o.material)materials.set(o.uuid,o.material)})
    for(const m of new Set([...materials.values(),...faded.values()])){
      for(const value of Object.values(m))if(value?.isTexture)value.dispose()
      m.dispose()
    }
    shade.dispose()
  }
  return {T,scene,parts,part,owner,highlight,dispose,add,group,mesh,mat,box,cyl,tor,lathe,rod,path,bend,texture,shadow,v,tween,clamp,mix}
}
