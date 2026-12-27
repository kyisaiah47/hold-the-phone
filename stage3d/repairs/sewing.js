// Millimetres. The needle meets the cloth at the origin, feeding towards -Z.
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const views={
 whole:[95,111,0,484,425,22,13],
 foot:[14,22,2,94,81,22,12],
 discs:[48,155,45,72,83,26,14],
 lever:[2,195,48,62,66,-13,9],
 bobbin:[0,-2,43,84,81,-6,53],
 under:[0,-6,-23,90,66,65,-61]
}
const steps={'foot-up':'foot',rethread:'discs','pull-test':'foot','wheel-up':'lever',
 'lever-thread':'lever','bobbin-kind':'bobbin','bobbin-find':'bobbin','bobbin-turn':'bobbin','bobbin-slot':'bobbin',
 'sew-test':'under',trace:'under'}

export function build(ctx){
 const {T,scene,part,group,mesh,mat,cyl,tor,lathe,rod,path,bend,shadow,texture,v,mix,tween,clamp}=ctx
 const {sin,cos,PI}=Math, tau=2*PI,H=PI/2
 const block=(p,m,w,h,d,r,...xyz)=>mesh(p,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,...xyz)
 function panel(p,m,shape,depth,b,...xyz){
   return mesh(p,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:!!b,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:8}),m,...xyz)
 }
 const front=(p,m,r,d,...xyz)=>{const a=cyl(p,m,r,d,...xyz);a.rotation.x=H;return a}
 const rim=(p,m,r,d,...xyz)=>{const a=tor(p,m,r,d,...xyz);a.rotation.x=0;return a}
 const ivory=mat(0xfffcf4,.32),trim=mat(0xe4daca),gap=mat(0x998e78),navy=mat(0x132c51),
 dark=mat(0x0b1828),grey=mat(0x435777),yellow=mat(0xffc410,.32),
 steel=mat(0xbfcad5,.26,.82),chrome=mat(0xe2e9f1,.16,.89),alloy=mat(0x85909a,.34,.78),
 blue=mat(0x0059ff),gold=mat(0xffb301),glass=mat(0xacddff,.12,.33,{transparent:true,opacity:.27,depthWrite:false})
 const bed=group(scene),body=group(scene),head=group(scene),face=group(scene)
 face.userData.part='head'
 const bounce=new T.DirectionalLight(0xfff7e9,1.8)
 bounce.position.set(1,-3,-2);scene.add(bounce)
 const plate=part('plate',group(bed),12,[39,-1,26])
 const fabric=part('fabric',group(scene),20,[-40,0,-9])
 const needle=part('needle',group(scene),6,[0,20,0])
 const foot=part('foot',group(scene),11,[5,3,7])
 const lift=group(scene,25,54,0);lift.userData.part='foot'
 const discs=part('discs',group(head,48,155,30),18,[0,0,16])
 const dial=part('dial',group(body,105,187,50),22,[0,0,16])
 const lever=part('lever',group(head,0,201,54),9)
 const wheel=part('wheel',group(body,278,183,-5),43,[15,0,0])
 const bobbin=part('bobbin',group(plate,0,-10.8,43),17,[0,9,0])
 const screw=part('bobbinscrew',group(plate,23,-4,53),4)
 const thread=part('thread',group(scene),8,[48,188,48])
 const spool=group(thread,174,256,-14)
 const scratch=texture(512,(c,r,n)=>{
   c.fillStyle='#e9ebf0';c.fillRect(0,0,n,n)
   for(let i=0;i<5200;i++){
     c.strokeStyle='rgba(63,65,71,'+r()*.31+')'
     const x=r()*n,y=r()*n
     c.lineWidth=r()*.85;c.beginPath();c.moveTo(x,y)
     c.lineTo(x+r()*92,y+(r()-.5)*(i%29?1:117));c.stroke()
   }
 })
 scratch.repeat.set(.015,.015)
 const brushed=mat(0xc4ced6,.32,.78,{map:scratch,bumpMap:scratch,bumpScale:.14})
 const twist=texture(128,(c,r,n)=>{
   c.fillStyle='#d9dfef';c.fillRect(0,0,n,n)
   for(let i=-128;i<256;i++){
     const q=187+Math.floor(43*sin(i*PI/16)+r()*25)
     c.strokeStyle='rgb('+q+','+q+',255)';c.lineWidth=1.3
     c.beginPath();c.moveTo(i,0);c.lineTo(i+128,128);c.stroke()
   }
 })
 const wind=texture(512,(c,r,n)=>{
   c.fillStyle='white';c.fillRect(0,0,n,n)
   for(let i=-60;i<580;i++){
     c.strokeStyle='rgba(11,32,52,'+r()*.57+')';c.lineWidth=r()*1.4
     c.beginPath();c.moveTo(0,i);c.lineTo(512,i+(i%4===0?-1:1)*45);c.stroke()
   }
 })
 const wound=(color,k)=>{
   const map=wind.clone();map.repeat.set(1,k);map.needsUpdate=true
   return mat(color,.72,0,{map,bumpMap:map,bumpScale:.35})
 }
 const yarn=(color,n)=>{
   const map=twist.clone();map.repeat.set(n,1);map.needsUpdate=true
   return mat(color,.66,0,{map,bumpMap:map,bumpScale:.48})
 }
 const weave=texture(512,(c,r,n)=>{
   c.fillStyle='#a49479';c.fillRect(0,0,n,n)
   for(let y=0;y<n;y+=4)for(let x=0;x<n;x+=4){
     const a=(x+y)%8===0
     c.fillStyle='rgba(255,253,244,'+(.52+.45*r())+')'
     c.fillRect(x,y,a?3.55:4.4,a?4.4:3.55)
   }
   for(let i=0;i<3000;i++){
     c.fillStyle='rgba(146,98,47,'+r()*.17+')';c.fillRect(r()*n,r()*n,1,r()*19)
   }
 })
 weave.repeat.set(3,4);weave.anisotropy=4
 shadow(bed,567,275,.35,95,-53,0)
 shadow(bed,488,224,.45,95,-52,0)
 block(bed,navy,382,14,167,7,92,-45,0)
 block(bed,trim,391,30,177,11,92,-31,0)
 block(bed,gap,390,3,176,1,92,-22,0)
 const table=new T.Shape()
 table.moveTo(-97,-82).lineTo(281,-82).lineTo(281,82).lineTo(-97,82).closePath()
 const recess=new T.Path()
 recess.moveTo(-41,-79).lineTo(-41,-8).lineTo(41,-8).lineTo(41,-79).closePath()
 table.holes.push(recess)
 panel(bed,ivory,table,11,6,0,-18.5,0).rotation.x=-H
 // Radiused inner arch and head, a separate moulding at the front
 const frame=new T.Shape()
 frame.moveTo(-40,79).lineTo(-40,196).quadraticCurveTo(-40,217,-15,217)
 frame.lineTo(230,217).quadraticCurveTo(267,217,268,182)
 frame.lineTo(276,8).lineTo(169,8).lineTo(169,85)
 frame.bezierCurveTo(169,127,150,143,114,143)
 frame.lineTo(91,143).quadraticCurveTo(66,143,66,114)
 frame.lineTo(66,79).quadraticCurveTo(66,71,56,71)
 frame.lineTo(-29,71).quadraticCurveTo(-40,71,-40,79)
 panel(body,ivory,frame,51,9,0,0,-51)
 block(body,ivory,112,19,121,8,222,5,-3)
 block(body,ivory,201,90,40,12,170,181,29)
 block(body,ivory,106,165,43,15,220,91,29)
 block(head,navy,114,150,16,7,12,150,3)
 block(face,trim,37,159,6,2,-30,145,12)
 block(face,ivory,37,161,41,9,-30,145,33)
 block(face,ivory,18,128,28,6,22,161,41)
 block(face,ivory,12,158,44,5,73,145,30)
 block(head,grey,31,135,5,2,0,153,16)
 for(const x of [33,64]){
   block(head,grey,2,134,18,1,x,155,19)
   block(head,steel,1.4,62,2,.6,x,155,29)
 }
 block(face,trim,1,142,2,.5,-37,145,53)
 for(const y of [83,210]){
   front(face,trim,3,1,-20,y,53.5)
   front(face,gap,1.6,1,-20,y,53.6)
 }
 block(face,ivory,108,19,33,8,15,74,37)
 block(face,ivory,32,66,19,5,-3,121,49)
 for(const sign of [-1,1]){
   const d=group(discs,sign*4,0,0)
   d.rotation.z=-sign*H
   lathe(d,steel,[[0,0],[14,0],[18,1.6],[20,3.4],[20,4.6],[18,6],[10,6],[9,8],[0,8]])
 }
 rod(discs,alloy,4,[-19,0,0],[19,0,0])
 for(const d of discs.children.slice(0,2)){
   tor(d,chrome,19.4,.58,0,4.6)
   tor(d,alloy,13,.51,0,6)
   cyl(d,chrome,7,4,0,9,0,24)
 }
 for(let i=0;i<4;i++){
   const spring=tor(discs,chrome,5,.67,12+1.65*i,0,0)
   spring.rotation.set(0,H,0)
 }
 front(dial,navy,22,19)
 front(dial,ivory,13,7,0,0,10)
 rod(wheel,navy,43,[-12,0,0],[7,0,0],64)
 rod(wheel,ivory,41,[-6,0,0],[14,0,0],64)
 rod(wheel,yellow,15,[12,0,0],[17,0,0])
 cyl(spool,wound(0x0062ff,1),17,51)
 for(const i of [-1,1])cyl(spool,ivory,19,3,0,i*26)
 mesh(lever,new T.TorusGeometry(7,2.5,12,56,tau-.54),chrome).rotation.z=.27
 path(lever,steel,4,[[-5,-5,0],[-6,-12,-4],[-5,-23,-24],[0,-29,-42]])
 // Shell joint, free arm release and ruler on the extension table
 block(body,trim,310,5,98,2,110,224,-4)
 block(body,gap,304,1.1,99,.5,110,222,-4)
 block(body,navy,109,3,107,1,221,14,-2)
 block(body,trim,122,2,91,1,13,64,-3)
 for(const x of [80,157])block(body,trim,1,71,2,.4,x,182,48.3)
 block(bed,trim,1.2,8,168,.5,104,-5,0)
 block(bed,navy,1.2,31,1,.4,104,-25,88.3)
 block(bed,navy,38,5,4,2,69,-31,88)
 block(body,yellow,110,5,4,2,216,148,49)
 block(body,navy,81,116,10,5,218,129,52)
 block(body,grey,73,1,2,.3,218,141,57)
 const ink=texture(512,(c,r,n)=>{
   c.fillStyle='#112849';c.fillRect(0,0,n,n)
   c.lineWidth=5;c.strokeStyle='#fffaf0'
   for(let i=0;i<10;i++){
     c.beginPath()
     for(let j=0;j<=10;j++){
       const x=60+i%5*98+(i===0?0:(j%2-.5)*44*(i===2?sin(j*.35):1))
       const y=48+Math.floor(i/5)*246+j*17
       if(i===0&&j%2===0)c.moveTo(x,y)
       else c.lineTo(x,y)
       if(i>2&&j%3===1){c.lineTo(x+30,y);c.lineTo(x,y)}
     }
     c.stroke()
   }
 })
 mesh(body,new T.PlaneGeometry(67,37),mat(0xffffff,.46,0,{map:ink}),218,163,57.2)
 front(body,dark,30,5,218,106,57)
 front(body,trim,28,11,218,106,63)
 front(body,ivory,26,4,218,106,69)
 block(body,navy,5,15,2,1,218,122,71)
 block(body,navy,38,35,5,2,219,39,52)
 block(body,yellow,30,18,12,5,219,43,59).rotation.x=-.22
 // Raised graduations and the moulded index on the tension dial
 const scale=texture(512,(c,r,n)=>{
   c.fillStyle='#122949';c.fillRect(0,0,n,n)
   c.translate(256,256);c.font='bold 61px sans-serif';c.textAlign='center'
   for(let i=0;i<10;i++){
     c.save();c.rotate((i-4)*tau/10);c.fillStyle=i===4?'#ffc611':'white'
     c.fillText(String(i),0,-167);c.fillRect(-4,-251,8,24);c.restore()
   }
 })
 mesh(dial,new T.CircleGeometry(21.9,64),mat(0xffffff,.45,0,{map:scale}),0,0,9.6)
 block(dial,yellow,4,8,4,1,0,26,2)
 for(let i=0;i<36;i++){
   const a=i*tau/36
   block(dial,grey,1.4,1.5,11,.4,22*sin(a),22*cos(a),1).rotation.z=-a
   block(wheel,trim,17,2.2,3,.9,4,40.7*cos(a),40.7*sin(a)).rotation.x=a
 }
 rod(wheel,navy,26,[13,0,0],[15,0,0],40)
 rod(wheel,steel,6,[16,0,0],[18,0,0])
 block(wheel,yellow,23,4,8,1.5,5,40,0)
 cyl(spool,steel,3,71)
 cyl(spool,navy,14,3,0,-29)
 tor(spool,trim,12,.8,0,27.5)
 for(const y of [243,238])cyl(head,steel,6,2,48,y,6)
 cyl(head,chrome,3,18,48,234,6)
 // Recessed guide trough, polished runners and thread return
 for(const x of [-11,31,66])block(head,alloy,1.8,130,13,.8,x,156,30)
 for(const y of [117,191])front(head,alloy,3,3,47,y,25)
 front(head,alloy,15,20,26,107,34)
 front(head,navy,16,5,26,107,47)
 front(head,steel,6,2,26,107,50)
 block(head,grey,15,96,6,3,0,172,23)
 block(head,alloy,3,95,3,1,-7,172,27)
 block(head,alloy,3,95,3,1,7,172,27)
 mesh(lever,new T.TorusGeometry(8.6,1,8,48,tau-.67),steel,0,0,-1.1).rotation.z=.3
 path(lever,chrome,1.5,[[5,6,0],[9,8,0],[10,12,-1]],12)
 // Presser bar, split sole, sprung hinge and yellow lifter
 const bolt=(p,x,y,z,r)=>{
   front(p,alloy,r*1.16,1,x,y,z)
   front(p,chrome,r,1.5,x,y,z+.6)
   block(p,dark,r*1.65,r*.26,.26,.1,x,y,z+1.4).rotation.z=.43
 }
 cyl(head,alloy,6,15,0,60,-10)
 cyl(foot,steel,4,60,0,42,-10)
 block(foot,alloy,11,19,10,2,0,13,-10)
 rod(foot,chrome,3,[-10,8,-9],[10,8,-9])
 rod(foot,navy,2.25,[10,8,-9],[11,8,-9])
 block(foot,steel,18,5,11,1.5,0,3,-10)
 const toe=new T.Shape()
 toe.moveTo(-7,0).lineTo(13,0).quadraticCurveTo(20,0,20,6).lineTo(17,6)
 toe.quadraticCurveTo(16,3,12,3).lineTo(-7,5).closePath()
 for(const s of [-1,1]){
   const t=panel(foot,chrome,toe,4.6,.55,6*s+2.3,1,0)
   t.rotation.y=-H
   block(foot,alloy,2.7,1.2,11,.55,6*s,4.8,-4).rotation.x=.11
 }
 front(head,navy,9,18,25,54,-4)
 block(head,ivory,21,19,19,6,25,62,-10)
 front(lift,steel,6,6,0,0,7)
 bolt(lift,0,0,10,3)
 block(lift,navy,7,25,8,3,0,-13,5)
 block(lift,yellow,16,15,19,5,0,-29,8)
 for(let i=0;i<3;i++)block(lift,yellow,11,1.2,2,.55,0,-25-i*3.4,17)
 cyl(head,alloy,7,17,0,59,0)
 cyl(needle,chrome,4,51,0,57)
 block(needle,alloy,15,10,10,2,2,34,0)
 rod(needle,steel,3,[8,34,0],[14,34,0])
 rod(needle,navy,5,[13,34,0],[17,34,0])
 bolt(needle,0,34,5,3)
 path(needle,alloy,.8,[[-6,32,4],[-6,28,5],[-1,27,5],[1,29,5]],14)
 const shank=group(needle,0,30,0)
 cyl(shank,chrome,1,19,0,-9)
 rim(shank,steel,1.07,.45,0,-20,0).scale.y=1.65
 mesh(shank,new T.ConeGeometry(.94,5,12),chrome,0,-24,0).rotation.x=PI
 // Throat plate over a well with a recessed horizontal rotary hook
 const throat=new T.Shape()
 throat.moveTo(-54,-77).lineTo(54,-77).lineTo(54,37).lineTo(-54,37).closePath()
 const cut=new T.Path()
 cut.moveTo(-33,-72).lineTo(-33,-15).lineTo(33,-15).lineTo(33,-72).closePath()
 throat.holes.push(cut)
 panel(plate,brushed,throat,2,.32,0,-3,0).rotation.x=-H
 block(plate,navy,67,1,58,.4,0,-12,43)
 for(const x of [-29,29])block(plate,navy,8,8,56,1,x,-6,43)
 for(const z of [17,69])block(plate,navy,57,7,5,1,0,-6,z)
 for(const x of [-13,-9,9,13]){
   block(plate,dark,3.4,.6,23,.28,x,-.38,0)
   for(let i=0;i<6;i++)block(plate,alloy,2.7,1,2,.37,x,-.35,-9+i*3)
 }
 block(plate,dark,12,.44,4,.2,0,-.33,0)
 for(let i=0;i<6;i++)block(plate,grey,.33,.08,i%2?31:50,0,22+i*4,-.63,-5)
 for(const x of [-42,42]){
   cyl(plate,alloy,4,.5,x,-.5,-13)
   block(plate,dark,5.5,.2,1,0,x,-.2,-13).rotation.y=.8
 }
 cyl(plate,dark,25,1,0,-18,43)
 tor(plate,alloy,22,1.8,0,-3.1,43)
 tor(plate,grey,19,.95,0,-2.5,43)
 cyl(plate,alloy,5,2,23,-3,53)
 cyl(screw,chrome,3.75,3)
 block(screw,dark,6,.5,1,0,0,1.5,0)
 const lid=group(plate,0,-.2,43)
 block(lid,glass,65,1.5,56,.7)
 for(const x of [-31,31])block(lid,alloy,1.6,1.4,56,.6,x,0,0)
 block(lid,ivory,14,1.5,4,.65,20,.3,25)
 const spin=group(bobbin)
 cyl(spin,wound(0xffc400,.41),15,14)
 for(const s of [-1,1]){
   cyl(spin,glass,17,1.4,0,7.7*s)
   tor(spin,chrome,16.6,.45,0,8*s)
   cyl(spin,glass,6,2,0,8*s)
   cyl(spin,navy,3.4,2.1,0,8*s)
 }
 cyl(spin,steel,2,20)
 // Blue pin on the upper flange, radial drive slots underneath
 cyl(spin,navy,2.6,1,11,8.4,0)
 cyl(spin,blue,1.6,1,11,9,0)
 for(const x of [-10,10])block(spin,navy,8,1.2,3,.6,x,-8.6,0)
 const clothMat=mat(0xfff0cd,.96,0,{map:weave,bumpMap:weave,bumpScale:.22,side:T.DoubleSide})
 const cloth=new T.PlaneGeometry(161,239,70,90)
 cloth.rotateX(-H);cloth.translate(-18,.16,-8)
 const cp=cloth.attributes.position
 for(let i=0;i<cp.count;i++){
   const x=cp.getX(i),z=cp.getZ(i),edge=tween(Math.abs(x),18,84)
   cp.setY(i,.16+edge*(1.7+1.1*sin(x*.21+z*.08)+.55*cos(z*.17)))
   if(i%71===0||i%71===70)cp.setX(i,x+sin(i*27)*.58)
 }
 cloth.computeVertexNormals()
 mesh(fabric,cloth,clothMat)
 const stripe=mat(0x79b4d4,.86,0,{map:weave,side:T.DoubleSide})
 for(const x of [16,18,19]){
   const line=mesh(fabric,new T.PlaneGeometry(x===16?.4:.68,239),stripe,x,.22,-8)
   line.rotation.x=-H
   const back=line.clone();back.position.y=.1;fabric.add(back)
 }
 const contact=shadow(scene,34,57,.77,0,.33,0)
 const ambient=shadow(scene,88,107,.28,0,.29,-4)
 shadow(body,155,146,.54,211,0,0)
 const bobShade=shadow(plate,45,49,.72,1,-15,43)
 const bevel=mat(0xab8953,.43,.6)
 path(plate,steel,1.28,[[-23,-2,40],[-21,-2,54],[-14,-2,62],[-6,-2,65],[-4,-2,68]],32)
 path(plate,bevel,1.1,[[-15,-1,58],[-11,-1,61],[-6,-1,62],[-3,-1,61]],18)
 cyl(plate,steel,2.7,2,-22,-1,47)
 block(plate,dark,3.7,.4,.74,0,-22,0,47).rotation.y=-.57
 const bobThread=path(plate,yarn(0xffb600,10),.81,[[0,0,0],[0,0,1]],85,8)
 bobThread.userData.part='bobbin'
 const satin=mat(0xffd619,.61)
 for(let i=0;i<9;i++)tor(spin,i%3?gold:satin,5.1+1.08*i,.58,0,7,0)
 // The lower seam travels with the swatch. Each loop grows out of a
 // penetration between stitches and returns to the next lock.
 const seam=group(scene),knots=[],stitches=[]
 seam.userData.part='thread'
 const bright=yarn(0x007afa,13),fine=yarn(0x0050ed,13),bobGold=yarn(0xffb500,1)
 const indent=mat(0x77624b,.93)
 const pitch=5, count=10
 let seed=8271
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const fluff=new T.LineBasicMaterial({color:0x4a96ff,transparent:true,opacity:.42})
 for(let i=0;i<count;i++){
   const stitch=group(seam,0,0,i*pitch)
   stitches.push(stitch)
   cyl(stitch,indent,.81,.46,0,.08,0,10)
   path(stitch,bobGold,.53,[[0,.13,0],[0,-.29,.8],[.09,-.31,4.2],[0,.12,5]],12,8)
   path(stitch,fine,.47,[[0,-.33,0],[0,.55,1],[0,.53,4],[0,-.31,5]],12,8)
   path(stitch,fine,.42,[[-.48,.11,0],[0,-.62,0],[.48,.11,0]],9,7)
   const nest=group(stitch),hairs=[]
   knots.push(nest)
   const loops=4+Math.floor(rand()*3)
   const points=[[0,-.4,0]]
   for(let j=0;j<loops;j++){
     const radius=5+rand()*11,depth=4+rand()*16,phase=rand()*tau
     const shift=rand()*13-6,skew=rand()*2-1
     for(let k=0;k<12;k++){
       const a=tau*k/12,u=(j+k/12)/loops
       const x=shift+radius*cos(phase+a)
       const y=-1.5-depth*(.51-.49*cos(a))*(.88+.12*sin(a*3+phase))
       const z=5*u+radius*.59*sin(a+phase)+skew*x*.45
       points.push([x,y,z])
       hairs.push(x,y,z,x+rand()*2-1,y+rand()*2-1,z+rand()*2-1)
     }
   }
   points.push([0,-.3,5])
   const strand=path(nest,i%3?fine:bright,.34+rand()*.14,points,loops*43,7)
   const net=strand.geometry.attributes.position
   for(let j=0;j<net.count;j++)net.setY(j,Math.min(-.02,net.getY(j)))
   const fuzz=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(hairs,3)),fluff)
   nest.add(fuzz)
   const shade=shadow(nest,44,42,.26,0,.02,2)
   shade.rotation.x=H
   strand.castShadow=false
 }
 const top=path(thread,yarn(0x005cff,85),1.14,[[0,0,0],[1,0,0]],500,9)
 const tail=path(thread,yarn(0x005cff,8),.71,[[0,0,0],[1,0,0]],100,8)
 const whiskers=new T.LineSegments(new T.BufferGeometry(),fluff)
 const fibers=new T.Float32BufferAttribute(new Float32Array(6*500),3)
 whiskers.geometry.setAttribute('position',fibers)
 whiskers.frustumCulled=false;thread.add(whiskers)
 const rest=()=>({up:0,miss:0,bypass:0,low:0,turn:0,pull:0,feed:0,open:0,out:0,spin:0,flip:0,
   screw:0,slot:1,extent:1,travel:0,nest:0,uneven:false,needle:0})
 let kind,id,mode,base,live,control,clock=0,trace=false
 function start(k,key,m){kind=k;id=key;mode=m}
 function reset(){base=rest();live={...base};start('rest')}
 reset()
 function sew(s,n,fail){
   const phase=n%1
   s.travel=Math.floor(n)+tween(phase,.67,1)
   s.needle=(1-cos(phase*tau))*.5
   s.low=(1-cos(phase*tau-.39))*.5
   s.turn=n*tau
   s.spin=n*(fail==='bobbin'?-.66:.66)
   s.nest=fail?1:0;s.uneven=fail==='bobbin'
   s.miss=fail==='tension'?1:0;s.bypass=fail==='takeup'?1:0
   s.flip=+s.uneven
 }
 function pose(t,bad){
   const s={...base}
   const a=tween(t,.22,1.37),b=tween(t,1.1,2.55),c=tween(t,2.1,3.55)
   switch(id){
     case 'foot-up':
       s.up=bad?0:a;s.miss=1;s.extent=bad?1:1-tween(t,1.12,3.29)
       s.feed=bad?b:0
       break
     case 'rethread':
       s.up=bad?0:1;s.miss=bad?1:1-tween(t,.71,1.65)
       s.extent=tween(t,.15,3.4)
       break
     case 'pull-test':
       s.extent=1;s.miss=+bad;s.up=1-tween(t,.1,.88)
       s.pull=tween(t,.86,1.65)-.54*tween(t,1.66,2.12)+.54*tween(t,2.2,2.82)
       s.feed=bad?(.54*b+.46*c):0
       break
     case 'wheel-up':{
       const f=tween(t,.45,bad?1.63:2.86)
       s.turn=f*PI*(bad?.5:1);s.low=1-tween(s.turn/PI,.53,1)
       s.needle=s.low;s.bypass=1
       break
     }
     case 'lever-thread':
       s.up=1;s.low=0;s.bypass=bad?1:1-tween(t,.75,2)
       s.extent=.64+.36*tween(t,.1,3.38)
       break
     case 'bobbin-find':{
       s.open=a;s.out=bad?0:tween(t,1.47,3.12)
       const turns=b*4
       s.screw=bad?(Math.floor(turns)+tween(turns%1,.44,.94))*.59:0
       s.slot=0;break
     }
     case 'bobbin-turn':
       s.open=1;s.out=1-tween(t,.59,1.71);s.slot=0
       s.flip=bad?tween(t,.03,.8):0
       s.spin=(bad?-1:1)*tween(t,1.55,3.63)*5.3
       break
     case 'bobbin-slot':
       s.open=1;s.out=0;s.slot=bad?0:tween(t,.28,3.28)
       s.spin=(bad?-.5:1.18)*b;s.feed=0
       break
     case 'sew-test':
       Object.assign(s,rest())
       sew(s,Math.min(count,Math.max(0,t-.14)*2.75),bad?'tension':null)
       break
     case 'trace':
       Object.assign(s,rest(),{travel:10,nest:1,miss:1,open:bad?c:0})
       break
   }
   return s
 }
 function arrange(s,t){
   const {up,low,bypass,miss,turn,pull,feed,extent,travel}=s
   const drop=15*s.needle,deflect=2.35*pull*(1-miss)*(1-up)
   const leverY=201-low*66,leverZ=54-17*tween(low,.3,.91)
   foot.position.y=13*up
   lift.rotation.z=1.07*up+(id==='foot-up'&&mode==='wrong'?.15*(tween(t,.2,.65)-tween(t,.85,1.44)):0)
   contact.material.opacity=.74-.6*up
   needle.position.y=-drop
   shank.rotation.z=deflect/20
   lever.position.set(0,leverY,leverZ)
   // Missed yarn only trembles with feed. The eye passes it on every stroke.
   const skipped=kind==='fault'&&id==='takeup'
   const high=skipped?187+sin(turn)*3:leverY,reach=skipped?53:leverZ
   discs.children[0].position.x=-.82-4.1*up
   discs.children[1].position.x=.82+4.1*up
   wheel.rotation.x=turn
   spool.rotation.y=turn*.09+feed*3+extent*1.4
   const wiggle=sin(t*5)*.9
   const points=[[174,241,3],[110,240,5],[51,240,7],[47,237,11],[48,229,38],[48,222,46],
     [48,198,47],[48+miss*14,180,47+miss*12],[48+miss*(12+wiggle),157,44+miss*17],
     [48-miss*7,137,46+miss*14],[46,111,44],[41,98,44],[27,90,44],[13,95,44],[7,111,44]]
   const eyeX=17*bypass
   points.push([7+12*bypass,131,43+bypass*20],[7+17*bypass,high-13,reach-10+bypass*17],
     [3+eyeX,high-2,reach-5+bypass*17],[eyeX,high,reach+bypass*14],
     [-4+eyeX,high-4,reach+6+bypass*8],[-5+bypass*(13+wiggle),high-17,62+bypass*7],
     [-5+bypass*22,102,62+bypass*18],[-5,75,62],[-6,65,56],[-5,59,38],[-4,55,19])
   const slack=feed*15+miss*3+bypass*4
   points.push([-6+slack,42-drop*.45,8+slack],[-5,28-drop,5],
     [-3.1+slack*.65,19-drop,3+slack],[deflect,10-drop,1.5],[deflect,10-drop,0])
   bend(top,points)
   const g=top.geometry
   // Draw only the portion that has been threaded so the end travels along
   // the same spline even while the contact points are moving.
   const len=Math.round(500*(.23+.77*extent))
   g.setDrawRange(0,len*54)
   const pos=g.attributes.position,norm=g.attributes.normal
   for(let i=0;i<len;i++){
     const k=i*10+(i*7%9),p=v().fromBufferAttribute(pos,k)
     fibers.setXYZ(i*2,p.x,p.y,p.z)
     p.addScaledVector(v().fromBufferAttribute(norm,k),.22+.48*sin(i*89)**2)
     fibers.setXYZ(i*2+1,p.x+.28*sin(i),p.y+.6*cos(i),p.z)
   }
   fibers.needsUpdate=true;whiskers.geometry.setDrawRange(0,len*2)
   tail.visible=extent>.995
   const eyeY=10-drop
   if(pull>0||feed>0){
     const end=15+pull*18+feed*11
     bend(tail,[[deflect,eyeY,0],[deflect,eyeY,-2],[5,eyeY+1,0],
       [end*.48,eyeY+1-5*feed,12+22*feed],[end*.8,eyeY+2+feed*8,19+14*feed],[end,eyeY+3,24]])
   }else bend(tail,[[deflect,eyeY,0],[0,eyeY,-1.9],[0,eyeY*.45,-1],[0,0,0],[0,-.4,-.6]])
   lid.position.set(0,-.75+s.open*1.9,43+89*s.open)
   screw.rotation.y=s.screw-.5;screw.position.y=-3+s.screw*.42
   bobbin.position.set(-s.out*11,-10.8+32*s.out,43+s.out*13)
   spin.rotation.order='YXZ';spin.rotation.set(PI*s.flip,s.spin,.47*s.out)
   bobShade.material.opacity=.66-.39*s.out
   const u=s.slot,f=s.flip,x=bobbin.position.x,y=bobbin.position.y,z=bobbin.position.z
   const loose=1-u,side=2*f-1,draw=Math.min(1,Math.abs(s.spin)/5)
   const slip=id==='bobbin-slot'&&mode==='wrong'?sin(PI*tween(t,.21,2.82)):0
   bend(bobThread,[[x+side*14,y+3+15*sin(f*PI),z+2],[x+side*13,y+8+11*sin(f*PI),z+10],
     [side*(11-4*u),-1+4*loose+s.out*12,59],[mix(side*9,-5,u),-1+loose*6,63],
     [-13*u+loose*side*16+9*slip,1+loose*9,62+loose*9-6*slip],
     [-21*u+loose*side*(20+draw*5)-6*slip,1.1+loose*7,49+loose*30-12*slip],
     [-20*u+loose*side*(8+draw*21),1+loose*2,31+loose*53],
     [-11*u+loose*side*(6+draw*27),1.3,15+loose*75],[-3*u+loose*side*(22+draw*21),1,1+loose*101]])
   fabric.position.z=-22-travel*pitch
   seam.position.z=-travel*pitch
   for(let i=0;i<count;i++){
     const grow=tween(travel,i,i+1)
     stitches[i].visible=grow>0
     knots[i].scale.setScalar(Math.max(.002,grow*(s.uneven?.25+.32*sin(i*34)**2:1)))
   }
 }
 // The stage only exposes the camera during rendering. Save its orbit so
 // a seek is absolute and the next ordinary look can reclaim it.
 const original=scene.onBeforeRender,after=scene.onAfterRender
 // Retain the yarn dye and metal sheen when the app pales neighbouring
 // components. The toolkit caches a clone per material and focus state.
 const sources=new Map(),adjusted=new WeakSet()
 scene.traverse(o=>{
   if(!o.isMesh)return
   sources.set(o,o.material)
   // A window-sized source washes out the shadows of fine surface details.
   if(o.geometry.index?.count<90||o.geometry.attributes.position.count<80)o.castShadow=false
 })
 function soften(m,source){
   if(adjusted.has(m)||!m.emissive)return
   adjusted.add(m)
   m.emissive.multiplyScalar(.34)
   m.color.lerp(source.color,source.map?.source===twist.source ? .86:.57)
   m.metalness=source.metalness*.72
 }
 let saved,last,overrides=[]
 const pale=new Map()
 function fade(root,amount){
   if(amount<=0)return
   root.traverse(o=>{
     if(!o.isMesh||o.userData.skip)return
     const src=o.material
     overrides.push([o,src])
     const key=src.uuid+root.uuid
     let m=pale.get(key)
     if(!m){
       m=src.clone();m.transparent=true;m.depthWrite=false
       m.color.lerp(new T.Color(0xe8f1ff),.44)
       m.metalness*=.3
       pale.set(key,m)
     }
     m.opacity=src.opacity*(1-amount)
     o.material=m
   })
 }
 function restore(){
   for(const [o,m] of overrides)o.material=m
   overrides=[]
 }
 scene.onAfterRender=restore
 const route=new T.CatmullRomCurve3([[0,-6,-23],[0,-4,-7],[0,12,3],[-4,47,18],[-5,98,62],
   [0,190,55],[5,191,48],[8,107,44],[29,91,46],[47,112,49],[48,155,46]].map(p=>v(...p)))
 scene.onBeforeRender=(renderer,world,cam)=>{
   for(const [o,m] of sources)if(o.material!==m)soften(o.material,m)
   const dir=cam.getWorldDirection(v())
   if(last&&cam.position.equals(last)){
     cam.position.copy(saved.position);cam.quaternion.copy(saved.quaternion)
     cam.updateMatrixWorld();cam.getWorldDirection(dir)
   }
   last=null
   const aim=(name)=>v(...views[name].slice(0,3))
   const aligned=name=>v().subVectors(aim(name),cam.position).cross(dir).length()<.1
   const fromBelow=aligned('under')
   const inspect=aligned('bobbin')
   const wheelShot=id==='wheel-up'&&aligned('lever')&&clock<2.83
   const pullShot=id==='pull-test'&&aligned('discs')&&clock>.42
   const pathShot=id==='rethread'&&aligned('discs')&&clock>1.26&&clock<3.83
   const wholeTrace=trace&&aligned('whole')
   const follow=trace&&(fromBelow||wholeTrace)
   const mistaken=follow&&mode==='wrong'
   const progress=tween(clock,.34,4.83)
   if(follow||wheelShot||pullShot||pathShot||fromBelow&&dir.y<0){
     saved={position:cam.position.clone(),quaternion:cam.quaternion.clone()}
     const key=wheelShot?'lever':pullShot||pathShot?'discs':wholeTrace?'whole':'under'
     const angle=2*Math.tan(cam.fov*PI/360)
     const distance=(w,h)=>Math.max(w/cam.aspect,h)/angle
     const factor=cam.position.distanceTo(aim(key))/distance(views[key][3],views[key][4])
     let target,yaw,pitch,d
     if(pullShot){
       const u=tween(clock,.42,1.75)
       target=aim('discs').lerp(aim('foot'),u)
       yaw=mix(26,22,u);pitch=mix(14,12,u)
       d=distance(mix(72,94,u)+sin(u*PI)*70,mix(83,81,u)+sin(u*PI)*90)
     }else if(pathShot){
       const u=tween(clock,1.26,2.07),w=tween(clock,2.04,2.93),h=tween(clock,2.87,3.83)
       target=aim('discs').lerp(v(26,113,45),u).lerp(v(19,154,48),w).lerp(aim('discs'),h)
       yaw=26-22*u*(1-h);pitch=14-9*u*(1-h)
       d=distance(72+45*u*(1-h),83+(27*u+54*w)*(1-h))
     }else if(wheelShot){
       const u=tween(clock,.87,2.83)
       target=v(277,184,0).lerp(aim('lever'),u)
       yaw=mix(59,-13,u);pitch=mix(15,9,u)
       d=distance(mix(151,62,u)+sin(u*PI)*219,mix(133,66,u)+sin(u*PI)*90)
     }else{
       const u=follow?progress:0
       target=route.getPoint(u)
       yaw=65-73*tween(u,0,.42)+34*tween(u,.61,1)
       pitch=-61+70*tween(u,.02,.33)+5*tween(u,.6,1)
       d=distance(90-18*u,66+17*u+36*sin(u*PI))
       if(!follow){
         yaw=Math.atan2(-dir.x,-dir.z)*180/PI
         pitch=-Math.max(9,Math.min(80,Math.asin(-dir.y)*180/PI))
       }
       if(mistaken){
         const w=tween(u,.04,.87)
         yaw=65-71*w;pitch=-61+114*w
         target=aim('under').lerp(aim('bobbin'),w)
         d=distance(90-6*w,66+15*w+38*sin(w*PI))
       }
     }
     cam.position.setFromSphericalCoords(d*factor,(90-pitch)*PI/180,yaw*PI/180).add(target)
     cam.lookAt(target);cam.updateMatrixWorld();cam.getWorldDirection(dir)
     last=cam.position.clone()
   }
   const below=tween(-cam.position.y,-20,2)
   bed.visible=below<1
   const uncover=mistaken?tween(progress,.25,.49):+inspect
   fabric.visible=uncover<1
   lid.visible=!inspect||id==='bobbin-find'||id==='bobbin-kind'
   bobThread.visible=inspect||mistaken
   contact.visible=ambient.visible=!uncover&&bed.visible
   if(uncover<1)fade(fabric,uncover)
   if(bed.visible&&below>0)fade(bed,below)
   // The bed entirely occludes the nest in ordinary sewing views.
   seam.visible=!inspect&&(!mistaken||progress<.44)
   for(const [i,knot] of knots.entries()){
     knot.visible=below>0&&live.nest>0&&(!live.uneven||i%3!==0)
   }
   bounce.intensity=2.22*below
   if(inspect&&cam.position.z<100)fade(body,.91)
   const ghost=discs.children[0].children[0].material.transparent||lever.children[0].material.transparent
   if(follow&&!mistaken){
     const amount=tween(progress,.05,.28)
     fade(body,.55*amount);fade(face,.88*amount)
     fade(head,.44*amount*(1-tween(progress,.78,1)))
     fade(foot,.45*amount)
   }else if(ghost)fade(face,.87)
   const anchor=ctx.parts.get('thread')
   anchor.offset.set(48,185,48)
   if(fromBelow||cam.position.y<0)anchor.offset.set(0,-live.nest*6,-live.travel*2.5)
   if(aligned('foot'))anchor.offset.set(-5,28-live.needle*15,5)
   if(aligned('lever'))anchor.offset.set(-5+live.bypass*22,177,62+live.bypass*18)
   if(aligned('discs'))anchor.offset.set(48+(12+.9*sin(clock*5))*live.miss,157,44+17*live.miss)
   if(follow&&!mistaken)anchor.offset.copy(route.getPoint(progress))
   if((!follow&&!fromBelow||follow&&progress>.2)&&!mistaken){
     // Snap the hint to the nearest drawn cross-section, including the
     // travelling end during removal and insertion.
     const guess=anchor.offset.clone(),p=v(),meshPos=top.geometry.attributes.position
     let best=Infinity
     for(let j=0;j<=top.geometry.drawRange.count/54;j++){
       p.fromBufferAttribute(meshPos,j*10)
       const d=p.distanceToSquared(guess)
       if(d<best){anchor.offset.copy(p);best=d}
     }
   }
   ctx.parts.get('needle').offset.set(shank.rotation.z*11,19,0)
 }
 function update(seconds,reduced){
   const loop=kind==='demo'||kind==='fault'
   trace=id==='trace'
   const end=trace?4.9:3.94
   clock=mode==='still'?0:reduced?end:loop?seconds%(trace?5.65:4.8):Math.min(seconds,end)
   let state={...base}
   if(kind==='rest')state.travel=10
   if(kind==='control')state=control
   if(kind==='fault'){
     state=rest()
     sew(state,Math.min(10,clock*2.38),id)
   }
   if(kind==='demo'||kind==='finish'){
     state=pose(clock,mode==='wrong')
     if(kind==='finish'&&clock>=end&&!trace)base={...state,pull:0,feed:0}
   }
   live=state;arrange(state,clock)
   return !reduced&&mode!=='still'&&(loop||kind==='finish'&&seconds<end)
 }
 return {views,steps,causes:['tension','takeup','bobbin'],update,reset,
   demo(key,m){start('demo',key,m)},finish(key){start('finish',key,'right')},
   symptom(key){if(key)start('fault',key);else reset()},
   sim(key,value){
     const u=clamp(value)
     control={...live}
     if(key==='foot')control.up=1-u
     if(key==='pull'){control.pull=u;control.feed=u*Math.max(control.up,control.miss)}
     start('control',key)
   },
   dispose(){
     scene.onBeforeRender=original;scene.onAfterRender=after
     for(const m of pale.values())m.dispose()
     fluff.dispose();wind.dispose();twist.dispose()
   }}
}
