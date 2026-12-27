// Millimetres. Cabinet front at Z=0, left gable inside face at X=-342.
// The hinge has its own axes: X runs into the cupboard, Z out of the gable.
const views={
 whole:[0,0,0,845,708,-7,6],
 lean:[0,0,0,800,708,-38,14],
 edge:[-240,0,0,625,720,-61,13],
 arm:[-332,175,0,117,82,61,17],
 mount:[-322,175,0,84,89,56,19]
}
const steps={
 'loose-find':'mount','loose-tighten':'mount',
 'height-find':'mount','height-turn':'mount',
 'depth-find':'arm','depth-turn':'arm',
 'side-find':'arm','side-turn':'arm','door-check':'whole','height-check':'whole'
}
export function build(ctx){
 const {T,scene,part,group,mesh,mat,box,cyl,tor,lathe,rod,path,shadow,texture,v,mix,tween,clamp}=ctx
 const pi=Math.PI,rad=pi/180
 // Long cut fibres and fine short pores. The same pattern under the enamel
 // is mostly visible in grazing reflection.
 function grain(paint){
   return texture(512,(c,r,n)=>{
     c.fillStyle=paint?'#fcfcfc':'#fbdfb7';c.fillRect(0,0,n,n)
     for(let i=0;i<1800;i++){
       const x=r()*n,y=r()*n,w=r()**3*3+.22
       c.strokeStyle=r()<.27?'#fff':paint?'#89969e':'#995530'
       c.lineWidth=w;c.globalAlpha=r()*(paint?.04:.14)
       c.beginPath()
       for(let j=0;j<22;j++){
         const b=y+(j-11)*20
         c.lineTo(x+(paint?.36:2.8)*Math.sin(b*.016+x*.03)+r()*.35,b)
       }
       c.stroke()
     }
     for(let i=0;i<17000;i++){
       c.fillStyle=r()<.5?'#673b23':'#fff'
       c.globalAlpha=r()*(paint?.11:.27)
       c.fillRect(r()*n,r()*n,.9,r()*6)
     }
   })
 }
 const enamel=grain(true),birch=grain(false)
 birch.repeat.set(2,3)
 const metal=texture(512,(c,r,n)=>{
   c.fillStyle='#eeeeee';c.fillRect(0,0,n,n)
   for(let i=0;i<20000;i++){
     c.fillStyle=r()<.5?'#fff':'#5d6b83';c.globalAlpha=r()*.14
     c.fillRect(r()*n,r()*n,r()**5*79+1,r()+.2)
   }
 })
 const satin={map:enamel,bumpMap:enamel,bumpScale:.07}
 const white=mat(0xe9eef4,.36,0,satin),inside=mat(0xdee4e8,.43,0,satin)
 const wood=mat(0xf5e4d3,.55,0,{map:birch,bumpMap:birch,bumpScale:.095})
 const brushed={map:metal,bumpMap:metal,bumpScale:.035}
 const steel=mat(0xd2dce6,.32,.77,brushed),rim=mat(0xf2f6f8,.26,.85,brushed)
 const zinc=mat(0x94a5b7,.37,.76,brushed),shadowSteel=mat(0x455465,.43,.66)
 const brass=mat(0xe3ae54,.31,.77,brushed)
 const navy=mat(0x102a46,.32,.33),blue=mat(0x105ede,.3),gold=mat(0xffbd0a,.31),dark=mat(0x101926,.72)
 const key=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
 // Resolve the small stamped details. Broad contact shading on the furniture
 // is baked separately so it doesn't shimmer as the camera retreats.
 key.target.position.set(-336,175,-24);scene.add(key.target)
 key.position.copy(key.target.position).add(v(173,213,230))
 Object.assign(key.shadow.camera,{left:-79,right:79,top:79,bottom:-79,near:280,far:440})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.radius=4;key.shadow.normalBias=.09;key.shadow.bias=-.00025
 key.intensity=1.53;key.color.set(0xfff0d9)
 scene.environmentIntensity=.86
 const windowLight=new T.DirectionalLight(0xfff3df,1.43)
 windowLight.position.set(-5,4,1);scene.add(windowLight)
 function shade(p,w,h,a,...xyz){
   const o=shadow(p,w,h,a,...xyz);o.rotation.x=0;return o
 }
 function sheet(p,m,outline,z,d,b=.23,holes=[]){
   const shape=new T.Shape(outline.map(a=>new T.Vector2(...a)))
   shape.closePath();shape.holes=holes
   const g=new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:16})
   // Project the brush pattern in millimetres across the stamping.
   const uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/45,uv.getY(i)/38)
   return mesh(p,g,m,0,0,z+b)
 }
 function slot(x,y,r,span=0){
   const h=new T.Path()
   h.absarc(x+span/2,y,r,-pi/2,pi/2)
   h.absarc(x-span/2,y,r,pi/2,pi*1.5)
   h.closePath();return h
 }
 const body=group(scene)
 const backMap=texture(256,(c,r,n)=>{
   c.drawImage(birch.image,0,0,n,n)
   for(let j=0;j<4;j++){
     const g=c.createLinearGradient(0,0,0,85)
     g.addColorStop(0,'#4826118c');g.addColorStop(1,'#4b2c1800')
     c.fillStyle=g;c.fillRect(0,0,n,n);c.translate(n,0);c.rotate(pi/2)
   }
 })
 const backing=mat(0xe3cdb8,.62,0,{map:backMap})
 const ply=mat(0xffffff,.51,0,{map:texture(256,(c,r,n)=>{
   c.fillStyle='#edd1a7';c.fillRect(0,0,n,n)
   for(let i=0;i<11;i++){
     c.fillStyle=i%2?'#d8ae80':'#efce9e';c.fillRect(i*n/11,0,n/11,n)
     c.fillStyle='#ad7d55';c.fillRect(i*n/11,0,2,n)
   }
   for(let i=0;i<9000;i++){
     c.fillStyle=r()<.5?'#fff2':'#66331117';c.fillRect(r()*n,r()*n,1,r()*22)
   }
 })})
 for(const k of [-1,1]){
   for(const x of [9,351]){
     const wall=box(body,wood,18,530,225,1,k*x,0,-112.5)
     if(k===-1&&x===351)wall.userData.wall=true
     box(body,ply,17.7,529,.6,.26,k*x,0,0)
   }
   box(body,white,1.3,529,224,.62,k*360,0,-112.6)
   for(const y of [-256,256,0])box(body,wood,324,18,218,1,k*180,y,-114)
   for(const y of [124,-124])box(body,backing,324,248,8,0,k*180,y,-221)
 }
 box(body,shadowSteel,36,526,1,0,0,0,1).userData.skip=true
 shadow(body,925,410,.34,0,-272,-65)
 // Glazed stoneware on the shelf gives the moving door a fixed reference.
 shadow(body,178,152,.45,-235,9.4,-121)
 const porcelain=mat(0xfff4dc,.2)
 for(let i=0;i<5;i++){
   const p=group(body,-235,9+13*i,-121)
   lathe(p,i===3?gold:porcelain,[[0,0],[49,0],[50,3],[66,6],[84,15],[85,17],[83,18],[63,9],[0,7]],0,0,0,36)
   tor(p,blue,83.6,1,0,15)
 }
 for(let i=0;i<3;i++){
   const p=group(body,i?-255+118*(i-1):-87,i?-247:9,-96)
   const m=[blue,gold,porcelain][i]
   lathe(p,m,[[0,0],[31,0],[37,4],[40,14],[42,85],[41,88],[38,88],[37,86],[36,13],[0,13]])
   path(p,m,6,[[39,67,0],[58,67,0],[61,44,0],[52,26,0],[39,24,0]],18)
   tor(p,porcelain,41,1,0,78);shadow(p,140,133,.54,0,.6,0)
 }
 const leaf=part('door',group(scene),60,[197,-18,10])
 const other=part('neighbor',group(scene,358,0,5),60,[197,-18,10])
 // Places to compare, not parts to tap: the two ends of the gap between the doors.
 ctx.spots=new Map([['gaptop',{obj:other,r:26,offset:v(357,225,10)}],['gapbottom',{obj:other,r:26,offset:v(357,-255,10)}]])
 other.scale.x=-1
 const panelMap=texture(512,(c,r,n)=>{
   c.drawImage(enamel.image,0,0)
   for(let i=0;i<4;i++){
     const g=c.createLinearGradient(0,0,0,i%2?51:32)
     g.addColorStop(0,'#3b4c67a0');g.addColorStop(.28,'#51617b40');g.addColorStop(1,'#576b7e00')
     c.fillStyle=g;c.fillRect(0,0,n,n);c.translate(n,0);c.rotate(pi/2)
   }
 })
 const field=mat(0xdde4ed,.4,0,{...satin,map:panelMap})
 for(const p of [leaf,other]){
   if(p===leaf){
     const slab=sheet(p,inside,[[1,-262],[353,-262],[353,262],[1,262]],0,13,1,[slot(24,175,18.8),slot(24,-175,18.8)])
     slab.userData.wall=true
     const uv=slab.geometry.attributes.uv
     for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.26,uv.getY(i)*.13)
   }else box(p,inside,354,526,13,1,177,0,6.5)
   box(p,field,262,434,1,0,177,0,13.5)
   for(const x of [23,331])box(p,white,46,526,8,1.4,x,0,17)
   for(const y of [-240,240])box(p,white,262,46,8,1.3,177,y,17)
   for(const x of [48,306])box(p,white,5,434,3,1.45,x,0,15)
   for(const y of [-215,215])box(p,white,254,5,3,1.45,177,y,15)
   shade(p,31,212,.38,335,-139,21.1)
   for(const y of [-188,-70]){
     shade(p,36,38,.58,331,y-4,21.2)
     rod(p,brass,11,[330,y,21],[330,y,25])
     rod(p,navy,6,[330,y,24],[330,y,49])
     rod(p,brass,6.3,[330,y,27],[330,y,30])
   }
   lathe(p,navy,[[0,-208],[5.9,-208],[7,-207],[7,-51],[6,-50],[0,-50]],330,0,48,24)
   for(const y of [-203,-56])cyl(p,brass,7.1,2,330,y,48,24)
 }
 for(const p of [body,leaf,other])p.traverse(o=>{
   if(o.isMesh){o.castShadow=false;o.receiveShadow=!!o.userData.wall}
 })
 // Each driver recess is an open hole with a bevel, four walls and a dark
 // floor. An off-centre punch mark makes a quarter turn legible.
 function screw(parent,x,y,z,r,cam=false){
   const head=group(parent,x,y,z)
   const cap=group(head);cap.scale.setScalar(r/5)
   const cross=new T.Path()
   for(let j=0;j<4;j++)for(const [a,b] of [[.66,3.54],[-.66,3.54],[-.76,1.37],[-1.37,.76]]){
     const u=Math.cos(j*pi/2),w=Math.sin(j*pi/2)
     cross[j===0&&a>0?'moveTo':'lineTo'](a*u-b*w,a*w+b*u)
   }
   cross.closePath()
   const outline=Array.from({length:40},(_,i)=>[4.54*Math.cos(i*pi/20),4.54*Math.sin(i*pi/20)])
   sheet(cap,rim,outline,.5,2.25,.22,[cross])
   rod(cap,dark,4.64,[0,0,.28],[0,0,.87],32)
   const collar=lathe(cap,steel,[[0,-.19],[4.46,-.19],[4.92,.32],[5,1.78],[4.84,2.28],[4.54,2.66],[4.2,2.66],[4.2,.3]],0,0,0,40)
   collar.rotation.x=pi/2
   rod(cap,cam?navy:zinc,.57,[2.48,2.37,2.7],[2.48,2.37,2.8],14)
   return head
 }
 function lip(p,m,r,t,x,y,z){
   const o=tor(p,m,r,t,x,y,z);o.rotation.x=0;return o
 }
 function stud(p,m,r,z1,z2,x,y,n=32){return rod(p,m,r,[x,y,z1],[x,y,z2],n)}
 const fingerprint=texture(256,(c,r)=>{
   c.translate(128,128);c.rotate(-.58);c.scale(.73,1)
   for(let j=0;j<22;j++){
     c.strokeStyle='rgba(109,94,68,'+(r()*.11+.08)+')';c.lineWidth=2.4
     c.beginPath();c.ellipse(0,12,6+j*5,17+j*5,-.06,-1.8+r(),3.65+r());c.stroke()
   }
 })
 const smudge=new T.MeshBasicMaterial({map:fingerprint,transparent:true,depthWrite:false})
 function hinge(y){
   function tag(id,p,r,offset){
     p.userData.part=id
     return y>0?part(id,p,r,offset):p
   }
   const h=group(scene,-342,y,0);h.rotation.y=pi/2
   const cup=tag('cup',group(leaf,24,y,0),15,[4,14,1.85])
   cup.rotation.y=pi
   shade(cup,47,82,.48,0,0,.09)
   const outline=[[-18,-11],[-12,-18],[-10,-28],[-7,-31],[7,-31],[10,-28],[12,-18],[18,-11],
     [18,11],[12,18],[10,28],[7,31],[-7,31],[-10,28],[-12,18],[-18,11]]
   sheet(cup,steel,outline,.12,1.54,.32,[slot(0,0,16.8)])
   lathe(cup,zinc,[[0,-11],[13,-11],[15,-9.4],[15.4,-3],[15.6,.2],[16.5,1.76],[17.5,1.76],[17.8,.2]],0,0,0,48).rotation.x=pi/2
   lip(cup,rim,16.55,.44,0,0,1.6)
   stud(cup,shadowSteel,13.7,-11,-10,0,0)
   for(const s of [-1,1]){
     lip(cup,zinc,5.2,.48,0,24*s,1.76)
     screw(cup,0,24*s,1.57,4.31).rotation.z=s*.35
     box(cup,steel,9,2.1,10,1,0,9.6*s,-3)
   }
   rod(cup,zinc,2,[0,-11,-1],[0,11,-1])
   const plate=tag('mount',group(h),6,[40,25,6])
   shade(h,64,104,.68,34,-2,.07)
   shade(h,79,52,.53,40,-4,.11)
   const base=[[6,-9],[24,-10],[28,-14],[29,-28],[33,-34],[46,-34],[50,-30],[50,-14],[55,-9],[60,-9],
     [60,9],[51,12],[50,30],[46,34],[32,34],[28,30],[27,27],[15,27],[11,23],[11,13],[6,9]]
   sheet(plate,zinc,base,.24,2,.37)
   const mounts=[]
   for(const s of [1,-1]){
     const a=25*s
     const wing=group(plate,40,a,2.1);wing.scale.y=s
     sheet(wing,steel,[[-10,-12],[9,-12],[9,4],[6,7.6],[-6,7.6],[-10,4]],0,1.42,.3,[slot(0,0,4.5,4)])
     shade(wing,22,21,.69,0,0,1.49)
     stud(wing,shadowSteel,6.1,0,.5,0,0)
     const bolt=screw(plate,40,a,3.5,5.54)
     stud(bolt,zinc,2.05,-8,0,0,0,16)
     const helix=Array.from({length:84},(_,j)=>[2.09*Math.cos(.51*j),2.09*Math.sin(.51*j),-j*.087])
     path(bolt,steel,.36,helix,85,5)
     mounts.push(bolt)
   }
   sheet(plate,steel,[[12,9],[29,9],[29,23],[26,26],[15,26],[12,23]],2.03,1.5,.25)
   const height=screw(plate,20.3,17.7,5.13,5.38,true)
   stud(height,brass,7.07,-1.64,-.12,.61,0)
   lip(height,rim,6.85,.27,.61,0,-.14)
   for(let j=0;j<18;j++){
     const a=j*pi/9
     box(height,shadowSteel,.19,.8,.13,0,.61+6.12*Math.sin(a),6.12*Math.cos(a),-.08).rotation.z=-a
   }
   tag('height',height,6,[0,0,3])
   const carriage=group(plate)
   box(carriage,shadowSteel,49,16,5,.7,35,0,4.68)
   box(carriage,steel,50,18.7,2,.65,35,0,6.48)
   const arm=tag('arm',group(carriage),8,[23,4.8,15])
   // Pressed inverted channel with a dropped rear skirt and rolled shoulders.
   const deck=[[-9,-7],[-5,-9],[51,-9],[57,-7],[59,-4],[59,4],[57,7],[51,9],[-5,9],[-9,7]]
   sheet(arm,steel,deck,13.5,1.7,.38,[slot(7,0,4.3),slot(43,0,4.8,7),slot(24,0,1.7,7)])
   box(arm,shadowSteel,46,14,1.3,.3,27,0,12.76)
   for(const s of [1,-1]){
     const cheek=group(arm,0,s*9.1,0);cheek.rotation.x=s*pi/2
     const contour=[[-9,8],[-7,6],[4,6],[8,8],[32,8],[36,6],[51,6],[56,8],[56,12],[51,14.4],[-5,14.4],[-9,12]]
     sheet(cheek,zinc,contour.map(([x,z])=>[x,s*z]),-.6,1.5,.32,[slot(21,10.4*s,1.32,9)])
     rod(arm,rim,.78,[-5,s*8.7,14.25],[51,s*8.7,14.25])
     box(arm,zinc,17,.68,.46,.21,24,s*6.56,15.26)
   }
   const print=mesh(arm,new T.PlaneGeometry(14,12),smudge,29,-1,15.26)
   print.userData.skip=true
   const side=tag('side',screw(arm,7,0,15.92,5.7,true),6,[0,0,3.2])
   stud(arm,zinc,6.87,15.09,15.96,7,0)
   lip(arm,rim,6.47,.32,7,0,15.97)
   const depth=tag('depth',screw(arm,43,0,16.51,5.62,true),6,[0,0,3.2])
   stud(depth,zinc,7.51,-1.33,-.07,.67,0)
   lip(depth,rim,7.11,.23,.67,0,-.04)
   const spiral=Array.from({length:36},(_,i)=>{
     const a=i*.15,r=5.85+i*.042
     return [.67+Math.cos(a)*r,Math.sin(a)*r,.02]
   })
   path(depth,shadowSteel,.22,spiral,36,6)
   const release=tag('release',group(arm,57,0,7),6,[10,0,4])
   rod(release,zinc,2.2,[0,-8,1],[0,8,1])
   box(release,navy,14,12,3,1,6,0,1).rotation.y=-.18
   box(release,blue,10,13,3,1.15,10,0,3).rotation.y=-.18
   for(let i=-1;i<2;i++)box(release,navy,.85,10,.56,.27,10+2*i,0,4.45+.36*i)
   // Two nested links share the door-side barrel and follow the cup as it swings.
   const links=[]
   for(const s of [-1,1]){
     const link=group(arm,-5,6.4*s,10)
     box(link,steel,1,3,6,.49,.5,0,0)
     links.push(link)
     rod(arm,rim,1.85,[-5,7*s,10],[-5,10.4*s,10])
     rod(arm,zinc,1,[-5,10*s,10],[-5,10.58*s,10])
   }
   return {h,cup,plate,mounts,carriage,arm,side,depth,height,links}
 }
 const upper=hinge(175),lower=hinge(-175)
 // Palm up under the free edge. Rounded variable sections follow the
 // knuckles and the bend at the wrist, in door coordinates.
 const hand=group(leaf,239,-263,0)
 const knit=mat(0x1a4ea9,.83,0,{bumpMap:metal,bumpScale:.11}),gripRubber=mat(0x123869,.69)
 function glove(m,sections,parent=hand){
   const points=[],indices=[]
   const N=20
   for(const [i,[x,y,z,w,h,a=0]] of sections.entries()){
     for(let j=0;j<N;j++){
       const u=j*2*pi/N,b=h*Math.sin(u)
       points.push(x+w*Math.cos(u),y+b*Math.cos(a),z+b*Math.sin(a))
       if(i){
         const k=i*N+j,l=i*N+(j+1)%N
         indices.push(k-N,l-N,k,l-N,l,k)
       }
     }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setIndex(indices);g.computeVertexNormals()
   mesh(parent,g,m)
 }
 glove(knit,[[4,-20,-18,1,1],[2,-18,-9,36,11],[0,-16,4,41,15],
   [0,-17,18,43,16],[-1,-20,36,42,18],[-1,-26,51,37,19,.28],
   [0,-41,63,32,21,.77],[0,-62,72,32,22,1],[0,-78,79,31,22,1.2]])
 for(let i=0;i<4;i++){
   const x=29-19*i,r=[9,9.7,9.2,8][i],l=[32,37,31,21][i]
   glove(gripRubber,[[x, l,-15,.1,.1,1.57],[x,l-3,-15,r*.78,7,1.57],
     [x,l-10,-14,r,9,1.57],[x,1,-13,r,10,1.53],
     [x,-10,-10,r+1,10,.73],[x,-13,2,r+1,11],[x,-15,14,r,10]])
 }
 glove(knit,[[-41,31,34,.1,.2,1.57],[-43,29,34,7,7,1.57],
   [-47,21,34,10,11,1.57],[-48,4,37,12,13,1.5],[-44,-7,43,14,14,1.16],
   [-33,-20,48,17,16,.83],[-19,-24,53,14,15,.5],[-11,-34,57,7,8,.69]])
 const sleeve=group(hand,0,-61,74)
 sleeve.rotation.x=-.45
 lathe(sleeve,navy,[[41,-560],[37,-68],[39,-41],[37,-32],[34,-18],[34,0],[0,0]],0,0,0,24)
 cyl(sleeve,gold,35,17,0,-2,0,28)
 tor(sleeve,blue,34.6,1.45,0,-6)
 hand.traverse(o=>{o.userData.skip=true;o.castShadow=o.receiveShadow=false})
 function connect(which){
   const {cup,links,arm}=which
   const end=arm.worldToLocal(cup.localToWorld(v(0,0,-1)))
   for(const link of links){
     const dx=end.x-link.position.x,dz=end.z-link.position.z
     const delta=v(dx,end.y,dz)
     link.quaternion.setFromUnitVectors(v(1,0,0),delta.clone().normalize())
     link.scale.x=delta.length()
   }
 }
 // A stubby cross driver. The bit withdraws along its own axis before
 // moving between screws. At rest its tip points just clear of the recess.
 const tool=group(upper.h),shaft=group(tool)
 rod(shaft,zinc,1.6,[0,0,1],[0,0,8],12)
 for(let j=0;j<4;j++){
   const fin=group(shaft);fin.rotation.z=j*pi/2
   const blade=sheet(fin,rim,[[0,0],[1.7,0],[2.65,3],[2.65,6],[0,6]],-.49,.98,.1)
   blade.rotation.x=pi/2
 }
 stud(shaft,steel,3,5,25,0,0,6)
 stud(shaft,navy,4,13,25,0,0,12)
 stud(shaft,gold,4.1,15,18,0,0)
 stud(shaft,rim,2.8,24,69,0,0,12)
 const handle=group(shaft,0,0,44)
 const grip=lathe(handle,blue,[[0,23],[5,23],[6,24],[6,31],[9,36],[10,39],[10,79],[8,85],[5,86],[0,86]],0,0,0,32)
 grip.rotation.x=pi/2
 stud(handle,navy,6.2,25,29,0,0)
 for(let j=0;j<8;j++){
   const a=j*pi/4
   box(handle,navy,2.8,2.8,38,1.35,9.1*Math.cos(a),9.1*Math.sin(a),59)
 }
 // Fingers curl around the grip. The wrist stays on the open side of
 // the shelf and rolls with the handle.
 const fist=group(tool,0,0,44)
 glove(knit,[[8,2,41,2,2],[12,3,45,10,11],[16,4,54,14,16],[18,6,72,17,20],
   [17,4,93,21,24],[13,1,113,24,23],[8,-3,139,26,23]],fist)
 for(let j=0;j<4;j++){
   const finger=group(fist,0,0,47+15*j)
   finger.rotation.x=pi/2
   const u=j===3?4:0
   glove(j===0?knit:gripRubber,[[-3,0,-15,1,1],[-9,0,-14,7,6],[-15,0,-9,8,7],
     [-16+u,0,1,8,8],[-13+u,0,11,8,8],[-3,0,15,9,8],[9,0,14,10,8],[18,0,7,8,7]],finger)
 }
 glove(knit,[[3,14,35,1,1],[2,14,38,7,6],[4,16,47,10,9],[10,19,58,11,10],
   [15,18,70,11,10],[20,13,78,10,8]],fist)
 const cuff=group(fist,8,-3,136)
 cuff.rotation.x=pi/2
 cyl(cuff,gold,27,14,0,0,0,24)
 cyl(cuff,navy,29,196,0,105,0,24)
 tool.traverse(o=>{o.userData.skip=true})
 const dust=group(upper.h)
 const crumbs=[]
 const ochre=mat(0xb16b2d,.84)
 for(let i=0;i<60;i++){
   const o=mesh(dust,new T.DodecahedronGeometry(.36+i%7*.094,0),i%3?wood:ochre)
   o.scale.set(.61,1.3,.67)
   crumbs.push(o)
 }
 // Local copies let a moving highlight travel over one chosen screw only.
 const heads=[upper.side,upper.depth,upper.height,...upper.mounts]
 const glazes=heads.map(head=>{
   const m=rim.clone()
   head.traverse(o=>{if(o.material===rim)o.material=m})
   return m
 })
 function drive(head,engage,light,slide){
   tool.visible=true
   const a=head===upper.height?-.02:.01
   const point=upper.h.worldToLocal(head.localToWorld(v(0,0,1.6)))
   if(slide!=null){
     const from=upper.h.worldToLocal(upper.mounts[1].localToWorld(v(0,0,1.6)))
     point.lerp(from,1-slide)
   }
   const away=1-engage
   tool.position.copy(point).add(v(1.2*away,-3*away,19*away))
   tool.rotation.set(.235*away+.042+upper.plate.rotation.x,a*away-.053,0)
   // Leave both alternative screws visible while the viewer chooses.
   if(head===upper.height||head===upper.side){
     const high=head===upper.height
     tool.position.x-=away*(high?6:10)
     tool.position.y-=away*(high?0:3)
     tool.rotation.y-=away*(high?.45:.57)
     tool.rotation.x+=away*(high?.41:.21)
   }
   shaft.rotation.z=slide==null?head.rotation.z:mix(upper.mounts[1].rotation.z,head.rotation.z-2*pi,slide)
   fist.rotation.z=.41*Math.sin(shaft.rotation.z+.3)
   glazes[heads.indexOf(head)].emissive.setRGB(.65*light,.44*light,.09*light)
 }
 const neutral=()=>({lean:0,low:0,proud:0,rock:0,slack:0,open:0,
   side:0,depth:0,height:0,second:0,top:0,bottom:0,lift:0})
 function fault(s,k,t){
   if(k==='height')s.low=1
   if(k==='side')s.lean=1
   if(k==='depth')s.proud=1
   if(k==='loose'){
     const u=tween(t,.25,1.35)-tween(t,2.18,3.53)
     s.slack=1;s.rock=.17+.83*u;s.lift=u;s.open=.161;s.lean=.52*u;s.low=.33-.64*u
   }
 }
 // Detents: move under load, pausing slightly part way through each turn.
 function turn(t,a,b){
   const f=tween(t,a,b)
   return f-.053*Math.sin(4*pi*f)
 }
 let kind='rest',id,mode,state=neutral(),base=neutral(),initial=base,control
 function pose(t,bad){
   const s={...initial}
   const [cause,action]=id.split('-')
   fault(s,cause,0)
   if(action==='find'){
     const target=bad?({height:'depth',depth:'side',side:'depth',loose:'side'})[cause]:cause
     const select=tween(t,.03,.52)
     const bump=turn(t,.66,1.33)-.57*turn(t,1.76,2.43)
     s.tip=target;s.press=select-tween(t,2.12,2.88)
     s.glow=select*(.42+.53*bump+.09*Math.sin(t*4))
     if(target==='loose'){
       s.lift=1.64*(tween(t,.36,1.25)-tween(t,1.38,2.31))
       s.rock=.18+.7*s.lift
       s.top-=bump
     }else s[target]+=.67*bump
   }
   if(action==='tighten'){
     const a=turn(t,.27,1.29),b=turn(t,1.96,3.08)
     s.bottom+=a*4;s.top+=bad?Math.max(0,t-1.91)*6:b*4
     s.slack=bad?1:1-b;s.lowerSlack=1-a
     s.low*=s.slack;s.rock=s.slack*(bad?.7+.21*Math.sin(t*12):.17)
     s.tip='loose';s.slide=tween(t,1.32,1.97)
     s.press=tween(t,.02,.28)-tween(t,1.29,1.68)+tween(t,1.68,1.98)-(bad?0:tween(t,3.1,3.52))
     s.glow=.32*s.press
     s.withdraw=0
     if(bad)s.dust=Math.max(0,t-2.22)
   }
   if(action==='turn'){
     const name=cause==='side'&&bad?'depth':cause
     const u=turn(t,.32,1.19)
     s[name]+=u*(cause==='depth'&&bad?4.3:1)
     s.tip=name;s.glow=.52*u;s.press=tween(t,.01,.29)-tween(t,1.22,1.65)
     s.withdraw=tween(t,1.19,1.52)
     s.pull=tween(t,1.48,2.88)
     s.close=tween(t,2.05,3.19)
     const effect=tween(t,2.71,3.63)
     if(cause==='height'){
       if(!bad){
         s.track=tween(t,1.14,1.95)
         s.second+=turn(t,1.96,2.55)
         s.pull=tween(t,2.58,3.47)
         s.close=tween(t,2.82,3.48)
         s.press=tween(t,0,.26)-tween(t,1.07,1.39)+tween(t,1.72,1.96)-tween(t,2.54,2.82)
         s.withdraw=.73*(tween(t,1.07,1.37)-tween(t,1.66,1.96))+tween(t,2.46,2.75)
       }
       s.low=1-(bad?.36*effect:tween(t,3.03,3.63));s.lean=bad?effect:0
     }
     if(cause==='depth'){
       s.proud=1-effect*(bad?1.16:1)
       if(bad)s.open=.243*tween(t,2.34,3.04)
     }
     if(cause==='side'){
       if(bad)s.proud=1.53*effect
       else s.lean=1-effect
     }
   }
   if(id==='door-check'||id==='height-check'){
     s.open=.54*(1-tween(t,.06,2.94))
     if(id==='height-check')s.low=bad?1:0
     else if(bad){
       s.lean=1.13;s.rub=tween(t,1.34,2.82)
       s.open+=.022*tween(t,1.87,2.46)
     }
   }
   return s
 }
 function applyHardware(s,t){
   for(const o of [upper,lower]){
     const up=o===upper
     const angle=up?s.height:s.second
     o.side.rotation.z=.27-(up?s.side:0)*pi/2
     o.depth.rotation.z=-.47-s.depth*pi/2
     o.height.rotation.z=.19-angle*pi/2
     o.carriage.position.y=1.84*Math.sin(angle*pi/2)
     o.arm.position.x=-1.81*Math.sin(s.depth*pi/2)
     o.side.position.z=15.92+(up?.78*Math.sin(s.side*pi/2):0)
     o.plate.rotation.x=up?.088*s.rock:0
     o.plate.position.z=up?3*s.rock:0
     o.mounts[0].position.z=3.5+(up?2.5*s.slack+4*s.lift:0)
     o.mounts[1].position.z=3.5+(up?2*(s.lowerSlack??s.slack):0)
     o.mounts[0].rotation.z=.54-(up?s.top:0)*pi/2
     o.mounts[1].rotation.z=-.24-(up?s.bottom:0)*pi/2
   }
   glazes.forEach(m=>m.emissive.set(0))
   tool.visible=false
   if(s.tip&&!(s.withdraw>=1)){
     const target=s.tip==='loose'?upper.mounts[0]:upper[s.tip]
     drive(target,s.press,s.glow,s.slide)
     // Draw the tool out past the shelf nosing before changing levels.
     const away=s.withdraw||0
     tool.position.z+=61*away
     if(s.track!=null&&s.track<1){
       tool.position.x-=107*away
       tool.rotation.y-=.31*away
     }else{
       tool.position.x-=35*away
       tool.position.y-=98*away
     }
     if(s.track){
       tool.position.y-=350*s.track
       shaft.rotation.z=mix(upper.height.rotation.z,lower.height.rotation.z,s.track)
     }
   }
   dust.visible=s.dust>0
   if(dust.visible)crumbs.forEach((o,i)=>{
     const u=(s.dust+i*.377)%1,a=i*13.6
     o.visible=u<s.dust*1.7
     o.position.set(39+Math.sin(a)*(7+u*12),23+u*(i%19)-98*u*u,10+u*(i%24))
     o.rotation.set(a+u*5,a*u,a)
   })
 }
 function start(k,key,m){kind=k;id=key;mode=m;initial=base}
 function reset(){base=neutral();start('rest')}
 function update(seconds,reduced){
   const loop=kind==='demo'||kind==='fault'
   let t=loop?seconds%4.8:Math.min(seconds,4.5)
   if(mode==='still')t=0
   else if(reduced)t=kind==='fault'?1.55:3.8
   let s={...base}
   if(kind==='fault')fault(s,id,t)
   if(kind==='control')s={...control}
   if(kind==='demo'||kind==='finish'){
     s=pose(t,mode==='wrong')
     if(kind==='finish'&&t>=3.65){
       // Persist mechanics only. A seek or extra draw at the end of a
       // finish must not add another quarter turn to the completed job.
       base=neutral()
       for(const k of Object.keys(base))base[k]=s[k]
     }
   }
   state=s;applyHardware(s,t)
   return !reduced&&mode!=='still'&&((kind==='demo')||(kind==='fault'&&id==='loose')||(kind==='finish'&&t<3.7))
 }
 // The stage's rig stores a point on Z=0 and a view direction. Keep its
 // drag/zoom and off-axis projection, and dolly the same camera used by
 // anchor() and the raycaster. Reconstruct from the unmodified pose on seek.
 const sockets=[...ctx.parts].filter(([k])=>k!=='door'&&k!=='neighbor').map(([k,a])=>[a,a.offset.clone()])
 let last,raw
 scene.onBeforeRender=(renderer,sc,camera)=>{
   if(last&&last.equals(camera.matrixWorld)){
     camera.position.copy(raw.position);camera.quaternion.copy(raw.quaternion)
   }
   raw={position:camera.position.clone(),quaternion:camera.quaternion.clone()}
   const n=v(0,0,1).applyQuaternion(camera.quaternion)
   const d=camera.position.z/n.z
   const center=camera.position.clone().addScaledVector(n,-d)
   const close=tween(center.y,12,165)
   const s=state,pan=(s.pull||0)*close
   const edge=id==='depth-turn',angled=id==='side-turn'&&mode==='wrong'
   const bind=edge&&mode==='wrong'
   const yaw=Math.atan2(n.x,n.z),pitch=Math.asin(n.y)
   const aim=center.clone()
   aim.z=-close*mix(15,26,clamp((center.x+332)/10))
   aim.y+=9*close*clamp((center.x+332)/10)
   const track=(s.track||0)*close
   aim.y-=350*track
   aim.lerp(v(edge?-199:angled?-56:0,bind?30:0,0),pan)
   const ratio=camera.aspect
   const units=1/(2*Math.tan(camera.fov*rad/2))
   const mountView=clamp((center.x+332)/10)
   const fit=d/(units*Math.max(mix(82,89,mountView),mix(117,84,mountView)/ratio))
   const far=units*Math.max(bind?888:edge?780:angled?792:704,(edge?732:876)/ratio)*fit
   const dir=v().setFromSphericalCoords(mix(d*(1+track*.38),far,pan)+pan*(1-pan)*.46*far,
     pi/2-mix(Math.min(pitch,(88-45*close)*rad),(bind?29:edge?16:angled?19:6)*rad,pan),
     mix(Math.max(yaw,mix(-61,36,close)*rad),(bind?-47:edge?-61:angled?-33:-6)*rad,pan))
   camera.position.copy(aim).add(dir);camera.lookAt(aim);camera.updateMatrixWorld()
   last=camera.matrixWorld.clone()
   const open=mix(s.open,1,close*(1-(s.close||0)))
   const dx=-13*Math.abs(s.lean)+(s.rub||0)*5.4
   leaf.position.set(-358+12*open+dx*(1-open),-29*s.low*(1-.94*open),5+27*s.proud*(1-open))
   leaf.rotation.set(0,-pi/2*open+.066*s.proud*(1-open),(.062-.055*open)*s.lean,'ZYX')
   const ghost=leaf.children[0].material.transparent
   const support=id==='loose'||id==='door-check'||id==='height-check'||s.pull!=null
   const drop=id==='loose'?0:s.pull!=null?tween(s.close,.5,.98):1-tween(open,.1,.28)
   hand.visible=support&&drop<1&&open>.03
   hand.position.y=-262.3-313*drop
   const show=open>.012||s.proud>.1||ghost
   upper.h.visible=lower.h.visible=upper.cup.visible=lower.cup.visible=show
   if(show)for(const o of [upper,lower])connect(o)
   leaf.updateMatrixWorld();upper.h.updateMatrixWorld();lower.h.updateMatrixWorld()
   // The shared anchor helper projects even when a front panel occludes a part.
   for(const [a,offset] of sockets){
     if(a.obj===upper.height||a.obj===lower.height)a.obj=track>.5?lower.height:upper.height
     if(open>.47||ghost)a.offset.copy(offset)
     else a.offset.copy(a.obj.worldToLocal(camera.position.clone().add(v(0,0,1))))
   }
 }
 return {views,steps,causes:['loose','height','depth','side'],reset,update,
   demo(k,m){start('demo',k,m)},finish(k){start('finish',k,'right')},
   symptom(k){if(!k)reset();else start('fault',k)},
   sim(k,value){
     control=kind==='control'?{...control}:neutral()
     const w=2*clamp(value)-1
     if(k==='side')Object.assign(control,{side:w,lean:-w})
     if(k==='depth')Object.assign(control,{depth:w,proud:-Math.min(w,.15),open:.14*Math.max(w,0)})
     if(k==='height')Object.assign(control,{height:w,second:w,low:-w})
     start('control',k)
   }}
}
