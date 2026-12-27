export function baseline({results,target}){
  const best=results.find(r=>r.score>0.1 && r.label===target && !results.some(other=>
    other.label!==target && other.score>=r.score &&
    Object.keys(r.box).every(k=>r.box[k]===other.box[k])));
  if(!best) return null;
  const {xmin,ymin,xmax,ymax}=best.box;
  const x=(xmin+xmax)/2, y=(ymin+ymax)/2;
  if(!(x>=0 && x<=1 && y>=0 && y<=1) || (xmax-xmin)*(ymax-ymin)>.5) return null;
  return {x,y,score:best.score};
}
