export const families=[
 ['mouse feet','Logitech G903',145878,'heat adhesive','Logitech G703',145864,'switch off'],
 ['battery','Canon Powershot SD750',3967,'slide right','Canon Powershot S200',5746,'slide grey latch'],
 ['watch strap','Polar M400',101175,'paper clip into holes','Samsung Gear S2',86097,'turn face down'],
 ['vacuum filter','Fanttik V8 Mate',165360,'dust cup button','iwoly V600',169578,'unplug'],
 ['ear pads','Sony WH-1000XM4',143667,'power off','Sennheiser Momentum 4',184969,'spudger in seam'],
 ['guitar string','Epiphone Les Paul',37720,'loosen string','Telecaster',142408,'unwind low E']
];
export const cases=families.flatMap(([part,a,i,x,b,j,y])=>[
 [a,part,true,i,x],[b,part,true,j,y],['',part,true,null,'ask model'],[a,part,false,null,'stop']
]);
