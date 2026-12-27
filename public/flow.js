export const jobs={
 shoe:{name:'Uneven laces',part:'Laces crossing a sneaker',source:'Nike',url:'https://www.nike.com/be/fr/types-de-lacage',steps:[
 'Take the shoe off. Loosen both ends back to the lowest row and center the lace there.',
 'Cross the ends and feed each through the next opposite hole. Repeat up the shoe, keeping both ends even.',
 'Tie your usual bow. Are both ends even and clear of the ground?']},
 glasses:{name:'Loose glasses',part:'Hinge screw on the arm',source:'Warby Parker',url:'https://www.warbyparker.com/learn/how-to-tighten-glasses',steps:[
 'Rest the glasses on a cloth. Check that the screw is present and a small eyeglass screwdriver fits exactly. Otherwise stop.',
 'Support the hinge. Turn gently clockwise just until snug. Stop if it slips or resists.',
 'Fold and reopen the arm. Does it move smoothly without wobbling? If not, see an optician.']},
 pack:{name:'Open bag clip',part:'Side-release clip on a bag',source:'Sea to Summit',url:'https://seatosummit.com/products/field-repair-buckle',steps:[
 'Use only an empty everyday bag. Check both prongs for cracks or bends. Stop if damaged.',
 'Straighten the strap. Line up both halves and press together until they click. Never force them.',
 'Give the closed clip a light tug. Does it stay shut with the strap flat? If not, replace it.']}
};
export class Guide{
 constructor(key,state='view'){
  if(!Object.hasOwn(jobs,key))throw Error('Unknown guide');
  this.key=key;this.job=jobs[key];this.state=state;
 }
 get message(){
  return {view:'Bring this part close and compare it with the drawing.',check:'Is that the same part? Check the shape before saying yes.',pause:'Stopped. Check the drawing again or choose another repair.',done:'You checked the result. All done.'}[this.state]??this.job.steps[Number(this.state)];
 }
 input(text){
  const s=String(text).trim().toLowerCase().replace(/[.!?,]/g,'');
  if(this.state==='done')return;
  if(/\b(no|wrong|stop|different|pause|wait|cancel|back)\b/.test(s))this.state='pause';
  else if(['restart','retry','start over'].includes(s))this.state='view';
  else if(this.state==='check'&&s==='yes')this.state='0';
  else if(['0','1'].includes(this.state)&&['next','done'].includes(s))this.state=String(+this.state+1);
  else if(this.state==='2'&&s==='yes')this.state='done';
  return this.message;
 }
 compare(result,manual=false){
  if(this.state==='view'&&(result==='possible'||manual))this.state='check';
  return this.message;
 }
}
