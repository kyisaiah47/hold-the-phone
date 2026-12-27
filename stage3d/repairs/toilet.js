// Millimetres, Y up, +Z faces the cut edge. Views specify target, safe width
// and height, then azimuth and elevation in degrees.
const views={
  whole:[0,63,0,535,515,-12,17],
  top:[0,133,0,535,340,-6,72],
  screw:[-108,212,0,181,157,28,42],
  tube:[46,190,-24,178,195,-20,30],
  seat:[45,32,16,150,150,29,60],
  chain:[58,123,10,197,307,-26,14],
  supply:[-124,-83,-9,192,175,22,13]
}
const steps={
 'high-find':'whole','high-match':'whole','high-turn':'top','high-check':'whole',
 'hose-find':'tube','hose-clip':'tube','hose-check':'tube','water-off':'supply',
 'chain-find':'tube','chain-slack':'chain','chain-check':'chain',drain:'whole',
 'seat-size':'seat','seat-clean':'seat','flap-hook':'seat','flap-mark':'whole','flap-shut':'supply','flap-check':'whole'
}
export function build(ctx){
 const {T,scene,part,group,mesh,mat,box,cyl,tor,lathe,rod,path,bend,shadow,texture,v,mix,tween,clamp}=ctx
 const PI=Math.PI, tau=2*PI
 const grain=texture(256,(c,r,n)=>{
   c.fillStyle='#f8f8f8';c.fillRect(0,0,n,n)
   for(let i=0;i<16000;i++){
     c.fillStyle='rgba(102,83,62,'+r()*.27+')'
     c.fillRect(r()*n,r()*n,r()*2,r()*2)
   }
 })
 const scale=texture(512,(c,r,n)=>{
   c.fillStyle='#fff';c.fillRect(0,0,n,n)
   for(let i=0;i<17000;i++){
     c.fillStyle='rgba(72,52,36,'+r()*.6+')'
     c.fillRect(r()*n,r()**3*n,r()*4,r()*4)
   }
 })
 const worn={map:grain,bumpMap:grain,bumpScale:.16}
 const ivory=mat(0xfaf8f2,.19),core=mat(0xcfc3a9,.59,0,worn),cream=mat(0xe4d8b5,.38,0,worn)
 const navy=mat(0x172f49,.39),blue=mat(0x0872d7,.32),gold=mat(0xffbc09,.34)
 const dark=mat(0x081521,.62),steel=mat(0xc2ccd1,.24,.91,worn),brass=mat(0xe8ac51,.33,.78,worn)
 const rubber=mat(0xe03020,.69,0,worn),edge=mat(0x8e2117,.62)
 const plastic=mat(0xeee2c9,.39,0,{...worn,side:T.DoubleSide})
 const tank=part('tank',group(scene),32,[190,131,58])
 // Continuous rolled porcelain U profile, inset biscuit at the saw cut.
 const profile=new T.Shape()
 profile.moveTo(-200,68);profile.lineTo(-200,-57);profile.quadraticCurveTo(-200,-87,-170,-87)
 profile.lineTo(170,-87);profile.quadraticCurveTo(200,-87,200,-57);profile.lineTo(200,68)
 profile.lineTo(183,68);profile.lineTo(183,-49);profile.quadraticCurveTo(183,-69,163,-69)
 profile.lineTo(-163,-69);profile.quadraticCurveTo(-183,-69,-183,-49);profile.lineTo(-183,68);profile.closePath()
 const wall=mesh(tank,new T.ExtrudeGeometry(profile,{depth:268,bevelThickness:2,bevelSize:1.8,bevelSegments:4}),ivory,0,-3,0);wall.rotation.x=-PI/2;wall.scale.y=-1
 box(tank,ivory,403,22,158,9,0,-11,-9)
 box(tank,core,382,12,1,.5,0,-10,70)
 for(const s of [-1,1]){
   box(tank,core,11,271,.9,.45,s*191.5,125,69.9)
 }
 shadow(tank,530,182,.28,0,-25,0)
 // Glaze deepens near the floor and in the rolled rear corners.
 ivory.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 ceramic;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nceramic=(modelMatrix*vec4(position,1.)).xyz;')
   shader.fragmentShader='varying vec3 ceramic;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float rear = 1.-smoothstep(0.,55.,abs(ceramic.z+67.));
     float ends = 1.-smoothstep(0.,40.,abs(abs(ceramic.x)-181.));
     float floorAO = 1.-smoothstep(0.,60.,abs(ceramic.y));
     float inset = 1.-smoothstep(57.,70.,ceramic.z);
     float contact = clamp((rear*ends+floorAO*(rear+ends))*.5,0.,.65);
     outgoingLight*=mix(vec3(1.),vec3(.41,.57,.67),
       inset*clamp(contact+.32*(1.-smoothstep(0.,270.,ceramic.y)),0.,1.));
     #include <opaque_fragment>`)
 }
 const stain=texture(512,(c,r,n)=>{
   for(let i=0;i<12000;i++){
     c.fillStyle='rgba(146,113,66,'+r()*.23+')'
     c.fillRect(r()*n,256+(r()-.65)*r()*495,r()*6,r()*37)
   }
 })
 const film=new T.MeshBasicMaterial({map:stain,transparent:true,depthWrite:false,opacity:.91})
 mesh(tank,new T.PlaneGeometry(330,14),film,0,181,-66.9)
 for(const s of [-1,1])mesh(tank,new T.PlaneGeometry(115,14),film,s*181,181,9).rotation.y=-s*PI/2
 path(tank,mat(0x555458),1.05,[[82,180,-66.7],[101,180.4,-66.7],[126,179.8,-66.7]],10,6)
 const valve=part('fillvalve',group(scene,-117,0,-8),21,[0,85,14])
 shadow(valve,123,112,.55,0,.5,0)
 cyl(valve,navy,17,221,0,111)
 cyl(valve,cream,25,15,0,9,8)
 tor(valve,dark,24,2,0,2)
 for(let i=0;i<12;i++)tor(valve,navy,17,1.2,0,21+i*5)
 lathe(valve,blue,[[18,201],[29,201],[34,205],[35,210],[35,226],[34,231],[31,235],[23,237],[0,238]])
 tor(valve,navy,34,1.7,0,213)
 tor(valve,blue,27,1.1,0,235)
 cyl(valve,navy,14,2,0,238)
 for(let i=0;i<14;i++){
   const a=i*tau/14
   box(valve,blue,4,11,4,1.7,34*Math.sin(a),222,34*Math.cos(a)).rotation.y=a
 }
 box(valve,navy,26,10,20,4,31,218,18)
 cyl(valve,cream,9,12,36,224,20)
 const screw=part('screw',group(valve,36,242,20),12)
 cyl(screw,brass,3,113,0,-61)
 const follower=cyl(valve,cream,2.8,1,36,120,20)
 const threadPoints=[]
 for(let i=0;i<=210;i++)threadPoints.push([3*Math.sin(i*.63),-9-i*.47,3*Math.cos(i*.63)])
 path(screw,brass,.85,threadPoints,219,6)
 lathe(screw,gold,[[0,-10],[9,-10],[11,-8],[11,5],[10,7],[0,7]])
 for(let i=0;i<16;i++){
   const a=i*tau/16
   cyl(screw,gold,1.1,12,10.9*Math.cos(a),-1,10.9*Math.sin(a),8)
 }
 box(screw,dark,17,.42,2.6,.2,0,7.1,0)
 box(screw,dark,2.6,.42,11,.2,0,7.1,0)
 cyl(screw,navy,1.6,.35,5,7.12,5,16)
 const float=part('float',group(valve,0,146,0),35)
 lathe(float,navy,[[19,-35],[32,-35],[37,-31],[39,-26],[40,25],[39,30],[36,32],[19,32],[19,-35]])
 tor(float,blue,39,2,0,25)
 tor(float,navy,39,1.2,0,-21)
 box(float,blue,18,15,15,3,36,18,20)
 cyl(float,cream,6,18,36,19,20)
 for(let i=0;i<12;i++){
   const a=i*tau/12
   box(float,navy,3,26,3,1.4,39*Math.sin(a),-5,39*Math.cos(a))
 }
 const overflow=part('overflow',group(scene,45,0,-36),20,[0,198,10])
 shadow(overflow,94,88,.48,0,.55,0)
 lathe(overflow,cream,[[0,0],[24,0],[25,3],[24,19],[21,22],[20,28],[0,28]])
 tor(overflow,cream,22,2,0,22)
 // Front inspection window exposes flow and a submerged hose tip.
 const shell=new T.LatheGeometry([[20,22],[20,203],[19.2,205],[16.2,205],[15.4,203],[15.4,22]].map(p=>new T.Vector2(...p)),48,1.02,tau-2.04)
 mesh(overflow,shell,plastic)
 const windowMat=mat(0xf9f0ce,.29,0,{transparent:true,opacity:.29,depthWrite:false})
 mesh(overflow,new T.CylinderGeometry(20,20,178,20,1,true,-1.02,2.04),windowMat,0,113).renderOrder=2
 tor(overflow,plastic,17.8,2.45,0,203)
 tor(overflow,cream,20,.85,0,179)
 const hose=part('hose',group(scene),12)
 let bendKey
 const line=path(hose,navy,5,[[-98,221,-24],[-57,250,-29],[3,248,-34],[40,232,-36],[45,218,-36]],42,14)
 const clip=group(hose,45,205,-36)
 path(clip,blue,2.7,[[-24,-13,0],[-23,2,0],[-19,5,0],[-11,4,0],[-10,-9,0]],20)
 rod(clip,blue,3,[-17,5,0],[-6,17,0])
 tor(clip,blue,5.7,2,0,17,0)
 const tip=tor(hose,navy,4.2,1)
 const seat=part('seat',group(scene,45,0,22),30,[0,10,20])
 shadow(seat,117,97,.52,0,.66,0)
 lathe(seat,cream,[[34,0],[34,7],[32,10],[26,10],[25,9],[25,0]])
 tor(seat,plastic,28,2,0,9)
 cyl(seat,dark,25.1,1,0,1)
 const grit=group(seat)
 for(let i=0;i<31;i++){
   const a=i*tau/31
   const o=cyl(grit,i%3?core:mat(0x98613f),1+Math.sin(a*9)*.7,1.2,28*Math.sin(a),11,28*Math.cos(a),6)
   o.scale.x=1.6
 }
 const pivot=group(scene,45,14,-17)
 const flap=part('flapper',group(pivot,0,0,39),33)
 lathe(flap,rubber,[[0,-6],[22,-6],[24,-4],[31,-4],[33,-2],[33,1],[31,3],[24,3],[21,7],[18,11],[12,13],[0,13]])
 tor(flap,edge,31.8,1.3,0,-2)
 tor(flap,mat(0xf27052,.72,0,{map:scale}),28,.73,0,3)
 const lime=texture(512,(c,r,n)=>{
   for(let i=0;i<3800;i++){
     const a=tau*r(),rad=193+(r()-.45)*r()*61+6*Math.sin(a*7)
     c.fillStyle='rgba(255,241,203,'+r()*.55+')'
     c.fillRect(256+rad*Math.cos(a),256+rad*Math.sin(a),r()*4,r()*3)
   }
 })
 const dust=mesh(flap, new T.RingGeometry(22,31,64),new T.MeshBasicMaterial({map:lime,transparent:true,opacity:.75,depthWrite:false}),0,3.15,0)
 dust.rotation.x=-PI/2
 box(flap,rubber,8,11,12,4,0,13,6)
 tor(flap,brass,4,1.4,0,19,6).rotation.x=0
 const ears=part('ears',group(pivot),9,[23,0,0])
 const tabs=[],arms=[]
 for(const s of [-1,1]){
   rod(overflow,cream,4,[s*8,14,19],[s*31,14,19])
   rod(overflow,cream,5,[s*29,14,19],[s*32,14,19])
   const tab=group(ears,s*22,0,0)
   arms.push(box(ears,rubber,7,7,28,3,s*22,0,17))
   tor(tab,rubber,5,2.6).rotation.set(0,PI/2,0)
   tabs.push(tab)
 }
 const lever=part('lever',group(scene,174,212,29),24,[22,0,54])
 box(lever,brass,126,10,5,2,-62,0,0)
 for(let i=0;i<4;i++)rod(lever,dark,2.25,[-123+i*9,0,2],[-123+i*9,0,2.7])
 rod(lever,steel,8,[0,0,0],[0,0,52])
 rod(tank,steel,16,[174,212,31],[174,212,45])
 box(lever,steel,56,16,15,7,21,0,53)
 box(lever,navy,35,6,2,1,25,0,60)
 const chain=part('chain',group(scene),10)
 const links=[]
 const linkShape=new T.TorusGeometry(3.2,1.05,7,14)
 for(let i=0;i<22;i++){
   const o=mesh(chain,linkShape,i%6?brass:steel)
   o.scale.y=1.77;links.push(o)
 }
 const hook=group(chain)
 path(hook,steel,1.35,[[4,-8,0],[6,0,0],[2,5,0],[-3,3,0],[-2,-7,0],[1,-14,0],[5,-11,0]],20)
 box(hook,blue,7,7,5,2,0,-7,0)
 const supply=part('supply',group(scene,-117,-117,-36),28,[0,0,68])
 const esc=group(supply,0,0,-48);esc.rotation.x=PI/2
 lathe(esc,steel,[[0,0],[39,0],[40,3],[37,6],[24,11],[14,12],[0,12]])
 tor(esc,steel,37,1.5,0,5)
 rod(supply,steel,12,[0,0,-41],[0,0,35])
 rod(supply,brass,6,[0,0,30],[0,0,68])
 for(const z of [-19,24])cyl(supply,steel,16,12,0,0,z,6).rotation.x=PI/2
 const braid=texture(128,(c,r,n)=>{
   c.fillStyle='#676d78';c.fillRect(0,0,n,n)
   for(let i=0;i<16;i++)for(let j=0;j<16;j++){
     c.save();c.translate(i*8,j*8);c.rotate((i+j)%2?PI/4:-PI/4)
     c.fillStyle='#e3e7e9';c.fillRect(-3,-6,6,12)
     c.fillStyle='#939aa2';c.fillRect(-2,-6,1,12);c.restore()
   }
 })
 braid.repeat.set(2,1)
 path(supply,mat(0xd7dde3,.35,.68,{map:braid,bumpMap:braid,bumpScale:.5}),8,[[0,10,0],[7,42,0],[0,70,28],[0,102,28]])
 for(const [y,z] of [[18,0],[86,28]]){
   cyl(supply,steel,14,16,0,y,z,6);tor(supply,brass,12,1.5,0,y-7,z)
 }
 const handle=group(supply,0,0,68)
 const wheel=tor(handle,steel,22,5);wheel.rotation.x=0;wheel.scale.set(1.37,.74,1)
 box(handle,steel,58,17,10,5)
 rod(handle,brass,7,[0,0,3],[0,0,7],6)
 box(handle,dark,8,1.5,.6,.25,0,0,7)
 box(handle,blue,15,7,2,1,18,0,5)
 const cloth=group(scene)
 const fabric=mat(0xffc124,.92,0,worn)
 for(let i=0;i<3;i++)box(cloth,fabric,25-i*2,5,18,2.4,i-1,i*4,0).rotation.y=i*.2
 box(cloth,blue,3,1,15,.5,-3,10.5,0).rotation.y=.38
 const water=part('water',group(scene),32)
 const uniforms={time:{value:0},height:{value:180},flow:{value:0},spill:{value:0},fade:{value:1}}
 function waterPlane(surface){
   const shader=new T.ShaderMaterial({
     uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
     defines:{SURFACE:surface?1:0},
     vertexShader:`
       uniform float time,height,flow,spill;
       varying vec3 p;
       varying float wave;
       void main(){
         p=position;
         float x=p.x,z=69.;
         #if SURFACE == 1
           z=-p.y;
         #endif
         float r=distance(vec2(x,z),vec2(-71.,15.));
         float d=distance(vec2(x,z),vec2(45.,-36.));
         wave=.55*sin(x*.12+time*2.+z*.08)+.35*sin(z*.21-time*1.7-x*.03)
           +flow*2.4*sin(r*.62-time*8.)*exp(-r*.024)+spill*sin(d*.56+time*6.+wave*.45)*exp(-d*.016);
         float lip=1.2*smoothstep(64.,69.,abs(z))+smoothstep(177.,181.,abs(x));
         p=vec3(x,height+wave+lip,z);
         #if SURFACE == 0
           p.y*=uv.y;
         #endif
         gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }`,
     fragmentShader:`
       uniform float time,height,fade,flow,spill;
       varying vec3 p;
       varying float wave;
       void main(){
         float d=distance(p.xz,vec2(45.,-36.));
         float r=distance(p.xz,vec2(-71.,15.));
         vec3 col=vec3(.018,.44,.92);
         float a=.19;
         #if SURFACE == 1
           if(d<20.-spill*5. || (height<11. && distance(p.xz,vec2(45.,22.))<34.)) discard;
           float ridge=abs(sin(p.x*.039+p.z*.061+sin(p.z*.073+time)*.33+wave*.36+time*.42));
           float sparkle=smoothstep(.978,1.,ridge)*(.15+.14*sin(p.z*.14+time));
           sparkle+=flow*smoothstep(.66,1.,sin(r*.62-time*8.))*exp(-r*.03);
           sparkle+=spill*.72*smoothstep(.61,1.,sin(d*.56+time*6.+wave*.45))*exp(-d*.033);
           float edge=max(smoothstep(65.,69.,abs(p.z)),smoothstep(177.,181.,abs(p.x)));
           col=mix(vec3(.015,.54,.94),vec3(.88,.99,1.),clamp(sparkle+edge,0.,1.));
           a=(.25+.42*sparkle+edge*.26)*smoothstep(2.,29.,height);
         #else
           float depth=height-p.y+wave;
           float band=1.-smoothstep(.5,4.,depth);
           float glass=sin(p.x*.045+sin(p.y*.05+time)*.28+time*.35);
           col=mix(vec3(.02,.61,.96),vec3(.012,.29,.74),clamp(depth/180.,0.,1.));
           col=mix(col,vec3(.82,.99,1.),1.-smoothstep(.05,1.1,abs(depth+.6)));
           a=.13+depth*.00045+band*.5+.037*smoothstep(.7,1.,glass);
         #endif
         gl_FragColor=vec4(col,a*fade);
         #include <colorspace_fragment>
       }`
   })
   const obj=mesh(water,new T.PlaneGeometry(362,138,90,surface?36:1),shader)
   obj.frustumCulled=false;obj.renderOrder=surface?4:5
   return obj
 }
 waterPlane(true);waterPlane(false)
 const pencil=rod(water,dark,1.7,[78,180,-67],[150,180,-67])
 const current=mat(0x16aef6,.17,.15,{transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide})
 const froth=mat(0xd2faff,.19,0,{transparent:true,opacity:.84,depthWrite:false})
 const curtain=group(water,45,0,-36)
 const filmWater=mat(0x3fbaf0,.11,.14,{transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide})
 const cascade=lathe(curtain,filmWater,[[13,20],[12,151],[14,198],[14.5,203],[15,205],[17,207],[21,208],[25,208]])
 cascade.renderOrder=1
 const strands=[]
 for(let i=0;i<18;i++){
   const a=i*2.4
   const streak=path(curtain,i%3?froth:current,.31+i%3*.31,[[0,0,0],[.6,6,0],[-.3,11,0],[.5,18+i%4*5,0]],6,5)
   streak.position.set(13*Math.sin(a),70,13*Math.cos(a))
   streak.renderOrder=1;strands.push(streak)
 }
 const jet=cyl(water,current,2.7,1)
 const fill=cyl(water,current,3,1)
 rod(valve,navy,5,[27,209,14],[46,209,23])
 const leak=group(water,45,0,22)
 const drips=[]
 for(let i=0;i<9;i++){
   const stream=path(leak,i%3?current:froth,1.12,[[0,18,38],[0,12,31],[0,12,26],[0,6,21],[0,-2,19]],12,6)
   stream.rotation.y=(i-4)*.12
   drips.push(stream)
 }
 const bubbles=[]
 const bead=new T.SphereGeometry(1,8,6)
 for(let i=0;i<24;i++)bubbles.push(mesh(water,bead,i%2?froth:current))
 function fluid(s,t){
   const {level,feed,tipY,trickle}=s,spill=clamp((level-205)/3)
   uniforms.height.value=level;uniforms.time.value=t;uniforms.flow.value=feed;uniforms.spill.value=spill
   ctx.parts.get('water').offset.set(-18,level*.68,68)
   curtain.visible=spill>.01
   curtain.scale.y=Math.min(1.01,level/208)
   for(const [i,o] of strands.entries())o.position.y=171-((t*(120+i*1.9)+i*39)%141)
   const stream=(obj,x,z,lo,hi,strength)=>{
     obj.visible=hi>lo&&strength>.01;obj.scale.set(strength,Math.max(.1,hi-lo),strength);obj.position.set(x,(hi+lo)/2,z)
   }
   stream(jet,45,-36,26,tipY,tipY<180?.57:feed)
   stream(fill,-71,15,level-2,210,feed)
   leak.visible=trickle>.01
   leak.rotation.y=s.warp?1.02:.17
   for(const [i,o] of drips.entries())o.visible=i<9*trickle&&Math.sin(i+11*t)>-.79
   for(const [i,b] of bubbles.entries()){
     const u=(t*1.48+i*.274)%1,a=i*7.13
     b.visible=false
     if(i<10&&feed>.01){
       b.position.set(-71+Math.sin(a)*u*21,level+Math.sin(u*PI)*6,15+Math.cos(a)*u*21)
     }else if(i>=10&&(spill||tipY<180||feed)){
       const r=spill?12:3
       b.position.set(45+r*Math.sin(a),mix(Math.min(tipY,201),26,u),-36+r*Math.cos(a))
     }else continue
     b.visible=true;b.scale.setScalar(.5+1.28*Math.sin(PI*u))
   }
 }
 const healthy=()=>({level:180,feed:0,closed:0,turn:0,lift:0,tipY:216,wiggle:0,rock:0,
   slack:1,angle:0,press:0,grab:0,trickle:0,warp:0,dirty:0,off:0,detached:0,size:1,wipe:0,swing:0,snag:0})
 function fault(id,t){
   const s=healthy()
   if(id==='high')Object.assign(s,{level:210,feed:1})
   if(id==='hose')Object.assign(s,{level:180-30*(tween(t,.1,3)-tween(t,3,4.7)),feed:tween(t,2.9,3.2)-tween(t,4.4,4.75),tipY:134})
   if(id==='chain')Object.assign(s,{level:180-45*tween(t,0,3.4)+45*tween(t,3.4,4.8),feed:tween(t,3.2,3.6),slack:0,angle:.24,trickle:1})
   if(id==='flapper')Object.assign(s,{level:180-31*tween(t,0,4)+31*tween(t,4,4.8),feed:tween(t,3.8,4.15),angle:.065,warp:.15,trickle:.48,dirty:1})
   return s
 }
 function flush(s,t,end,tap=false){
   const up=tween(t,.13,.64),down=tween(t,tap?.65:1.31,tap?.96:1.72)
   s.press=up-down
   s.angle=mix(s.angle,1.09,up-down)+.059*Math.abs(Math.sin(17*t))*down*(1-tween(t,1.72,2.16))
   s.level=mix(s.level,tap?90:4,tween(t,.34,tap?1.04:1.75))
   s.trickle=up-down
   s.swing=(up-tween(t,1.5,3.1))*Math.sin(t*7)
   if(end){
     s.level=mix(s.level,end,tween(t,1.64,3.43))
     s.feed=tween(t,1.45,1.83)-(end>205?0:tween(t,3.2,3.5))
   }
 }
 function pose(id,bad,t){
   const a=tween(t,.22,1.69),b=tween(t,1.22,2.65),c=tween(t,2,3.51)
   const peak=tween(t,.14,1)-tween(t,2.15,3.38)
   const s=healthy()
   switch(id){
    case 'high-find':
      s.level=208;s.feed=1
      break // nothing moves while they are only finding it
    case 'high-match':s.level=208;s.feed=1;break
    case 'high-turn':{
      const u=tween(t,.22,2.9)*4
      s.turn=(bad?-1:1)*(Math.floor(u)+tween(u%1,.08,.92))/4
      s.level=mix(206,bad?211:180,tween(t,.74,3.1))
      s.feed=bad?1:1-b
      break
    }
    case 'high-check':flush(s,t,bad?210:180);break
    case 'hose-find':
      s.tipY=134;break
    case 'hose-clip':
      s.tipY=134+(bad?-28:82)*a+(bad?0:15*peak)
      s.level-=bad?31*c:0
      break
    case 'hose-check':
      s.tipY=bad?112:216;s.feed=1-b
      s.level=110+70*tween(t,.1,2)-(bad?34*c:0)
      break
    case 'water-off':
      s.closed=bad?-.62*a:a;s.feed=bad?1:1-a
      s.level=96+65*(bad?b:.25*a);break
    case 'chain-find':
      s.slack=0;s.angle=.24;s.trickle=1
      break
    case 'chain-slack':
      s.slack=bad?.47*(1-a):a
      s.angle=.26*(1-s.slack);s.trickle=1-s.slack
      s.grab=12*peak;s.swing=Math.sin(6*t)*peak
      if(bad)s.level-=36*c
      break
    case 'chain-check':
      flush(s,t,180)
      if(bad){
        s.snag=tween(t,1,1.8);s.angle=Math.max(s.angle,.32*s.snag)
        s.trickle=Math.max(s.trickle,s.snag);s.level-=42*c
      }
      break
    case 'drain':s.closed=1;flush(s,t,0,bad);break
    case 'seat-size':
      s.closed=1;s.level=4;s.angle=1.18;s.size=1+(bad?.5*b:0);s.detached=1;break
    case 'seat-clean':
      s.closed=1;s.level=4;s.angle=bad?1.16*(1-tween(t,0,.55)+tween(t,2.72,3.52)):1.16*tween(t,.1,.5)
      s.detached=1;s.dirty=bad?1:1-tween(t,.4,2.83);s.wipe=tween(t,.21,3.02);break
    case 'flap-hook':
      s.closed=1;s.level=bad?4+24*c:4;s.angle=1.03*(1-c)+(bad?.23*c:0)
      s.detached=1-b;s.off=bad?1:1-a;s.warp=bad?.33*b:0;s.trickle=bad?.81*c:0;break
    case 'flap-mark':
      s.closed=1-a;s.level=4+(bad?110:176)*tween(t,.4,2.5)
      s.feed=tween(t,.29,.83)-(bad?0:tween(t,2.28,2.65));break
    case 'flap-shut':s.closed=bad?-.62*a:a;s.level=180;break
    case 'flap-check':
      s.closed=1;s.level=180-(bad?46*tween(t,.6,3.4):0)
      if(bad){s.angle=.11;s.warp=.19;s.trickle=.63}
      break
   }
   return s
 }
 const yAxis=v(0,1,0)
 const trapped=group(chain,39,21,51)
 const jam=tor(trapped,brass,4.2,1.6)
 jam.rotation.set(0,.3,-.52);jam.scale.y=1.76
 const catchLink=tor(trapped,brass,3.5,1.25,-2,8,-1)
 catchLink.rotation.set(.2,1.19,.26);catchLink.scale.y=1.8
 const tail=tor(trapped,steel,3.6,1.4,4,-6,1)
 tail.rotation.set(.37,1.2,.22);tail.scale.y=1.73
 function rigChain(s,t){
   lever.rotation.z=-s.press*.32
   const end=v(-123+10*(1-s.slack),0,2).applyQuaternion(lever.quaternion).add(lever.position)
   end.y+=s.grab;end.x+=s.grab*.96
   hook.position.copy(end)
   hook.rotation.z=s.grab*.033+s.swing*.13
   end.y-=12
   const start=v(0,19,45).applyQuaternion(pivot.quaternion).add(pivot.position)
   start.lerp(v(104,15,18),s.detached)
   trapped.visible=s.snag>.1;trapped.position.y=21+25*(1-s.snag)
   const mid=v()
   function onChain(u){
     const p=start.clone().lerp(end,u),bow=Math.sin(PI*u)
     p.x+=bow*(s.slack*31+s.swing*9+s.snag*12)
     p.z+=bow*(s.slack*13+6*s.swing)
     return p
   }
   for(const [i,o] of links.entries()){
     const u=i/(links.length-1)
     o.position.copy(onChain(u))
     const tangent=onChain(u+.01).sub(onChain(u-.01)).normalize()
     o.quaternion.setFromUnitVectors(yAxis,tangent);o.rotateY(i%2?1.18:-.38)
     if(i===11)mid.copy(o.position)
   }
   ctx.parts.get('chain').offset.copy(mid)
 }
 function apply(s,t,id,bad){
   screw.position.y=242+s.lift+4*s.turn
   screw.rotation.y=s.turn*PI*8 // four full turns, anticlockwise from above when right
   float.position.y=clamp(s.level-34-3*s.turn,53,166)
   follower.scale.y=Math.max(.1,131+s.lift-float.position.y-18)
   follower.position.y=float.position.y+18+follower.scale.y/2
   handle.rotation.z=-s.closed*PI*1.45
   overflow.rotation.z=s.rock
   const x=45-Math.sin(s.rock)*s.tipY, z=-36
   const free=clamp((s.tipY-193)/23)
   const high=Math.max(237,s.tipY+21)
   const points=[[-98,221,-24],[-59,249+s.wiggle,-29],[-5+s.wiggle*.48,high+9+s.wiggle*.6,-34],[x-9,high,z],[x,high-13,z],[x,s.tipY,z]]
   const shape=x+','+s.tipY+','+s.wiggle
   if(shape!==bendKey){bend(line,points);bendKey=shape}
   tip.position.set(x,s.tipY,z)
   ctx.parts.get('hose').offset.set(...points[2])
   clip.position.set(45-Math.sin(s.rock)*205,205+(1-free)*9,-36)
   clip.rotation.z=s.rock+(1-free)*.49
   pivot.rotation.set(-s.angle,0,s.warp)
   pivot.position.y=14+Math.abs(s.warp)*26
   flap.scale.set(s.size,1,s.size)
   tabs[1].rotation.z=-s.off*.56
   tabs[1].position.set(22+10*s.off,16*s.off,0)
   tabs[0].position.y=id==='flap-hook'?s.detached*9:0
   pencil.visible=id==='flap-check'||id==='flap-shut'||id==='flap-mark'&&t>2.7
   ctx.parts.get('ears').offset.copy(tabs[1].position)
   for(let i=0;i<2;i++){
     const from=tabs[i].position,to=v(i?18:-18,0,24)
     arms[i].position.lerpVectors(from,to,.5)
     arms[i].scale.z=from.distanceTo(to)/28
     arms[i].quaternion.setFromUnitVectors(v(0,0,1),to.sub(from).normalize())
   }
   grit.children.forEach((o,i)=>o.visible=i>=31*(1-s.dirty))
   cloth.visible=id==='seat-clean'&&s.wipe>0
   const a=s.wipe*tau
   cloth.position.set(45+Math.sin(a)*28,15,22+Math.cos(a)*28)
   if(bad){
     cloth.position.set(Math.sin(a)*15,14+36*(1-tween(t,.2,.6)),39+Math.cos(a)*15)
     cloth.position.applyQuaternion(pivot.quaternion).add(pivot.position)
     cloth.rotation.x=-s.angle
   }else cloth.rotation.x=0
   cloth.rotation.y=a
   rigChain(s,t)
   fluid(s,t)
   if(/^flap-(mark|check)$/.test(id))ctx.parts.get('water').offset.set(114,180,-67) // point at the pencil line
 }
 let kind='rest',id,mode,base=healthy(),live=healthy(),control,previous,committed
 function start(k,key,m){
   previous=committed&&committed!==key?base:null
   kind=k;id=key;mode=m
 }
 function reset(){committed=null;base=healthy();live=healthy();start('rest')}
 function update(seconds,reduced){
   const loop=kind==='demo'||kind==='fault',bad=mode==='wrong'
   let t=loop?seconds%4.8:seconds
   if(mode==='still')t=0
   else if(reduced)t=kind==='fault'?2:3.65
   let s={...base}
   if(kind==='fault')s=fault(id,t)
   if(kind==='demo'||kind==='finish'){
     s=pose(id,bad,t)
     // Carry the last completed pose across step boundaries. Interpolate
     // only properties needed by this move and keep the screw setting.
     if(previous){
       if(!id.startsWith('high-')||id==='high-check')s.turn=previous.turn
       for(const k in s)s[k]=mix(previous[k],s[k],tween(t,0,.6))
     }
     if(kind==='finish'&&t>=3.6){base={...s};committed=id}
   }
   if(kind==='control'){
     s={...control}
     if(id==='flush')flush(s,t,s.closed>0?0:control.level)
   }
   if(kind==='demo'&&t>4.06){
     const first=previous||pose(id,bad,0)
     for(const k in s)s[k]=mix(s[k],first[k],tween(t,4.06,4.8))
   }
   apply(s,t,id,bad)
   live=s
   return !reduced&&mode!=='still'&&(loop||((kind==='finish'||(kind==='control'&&id==='flush'))&&t<3.7)||!!(s.feed||s.trickle||s.level>205||s.tipY<180))
 }
 return {views,steps,causes:['high','hose','chain','flapper'],reset,update,
   symptom(key){if(!key)reset();else{committed=null;start('fault',key)}},
   demo(key,m){start('demo',key,m)},finish(key){start('finish',key,'right')},
   sim(key,value){
     control={...live}
     const u=clamp(value)
     if(key==='turn')Object.assign(control,{turn:u*2-1,level:180+(0.5-u)*72,feed:u<.153?1:0})
     if(key==='slack')Object.assign(control,{slack:u,angle:.31*clamp(1-u*2),trickle:clamp(1-u*2)})
     start('control',key)
   }}
}
