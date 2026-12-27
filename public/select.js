// Scores are ranking signals, not calibrated probabilities.
export function select({results,target}) {
  const whole = results.filter(r=>r.label!==target);
  const rival = r => whole.find(o=>Object.keys(r.box).every(k=>o.box[k]===r.box[k]))?.score ?? 0;
  const best = results.find(r=>r.label===target && r.score>.1 && r.score>rival(r));
  if (!best || best.score < 1.6*rival(best)) return null;

  const {xmin,ymin,xmax,ymax} = best.box;
  const x=(xmin+xmax)/2, y=(ymin+ymax)/2;
  const area=(xmax-xmin)*(ymax-ymin);
  if (!(x>=0 && x<=1 && y>=0 && y<=1 && xmax>xmin && ymax>ymin && area<=.35)) return null;
  // Reject boxes that mostly reproduce an object detection, even at a nearby scale.
  for(const o of whole){
    if(o.score<.1 || o.score*1.6<best.score) continue;
    const b=o.box;
    const intersection=Math.max(0,Math.min(xmax,b.xmax)-Math.max(xmin,b.xmin)) *
      Math.max(0,Math.min(ymax,b.ymax)-Math.max(ymin,b.ymin));
    if(intersection/(area+(b.xmax-b.xmin)*(b.ymax-b.ymin)-intersection)>.75) return null;
  }
  return {x,y,score:best.score};
}

// A second object far from the first makes a name alone ambiguous.
export function focus({results,target}) {
  const objects=results.filter(r=>r.label!==target);
  const first=objects[0];
  if(!first || first.score<.12) return null;
  const {xmin,ymin,xmax,ymax}=first.box;
  const w=xmax-xmin,h=ymax-ymin;
  if(!(w>0 && h>0)) return null;
  for(const other of objects.slice(1)){
    if(other.score<first.score*.7) break;
    const b=other.box, x=(b.xmin+b.xmax)/2, y=(b.ymin+b.ymax)/2;
    if(x<xmin || x>xmax || y<ymin || y>ymax) return null;
  }
  return {xmin,ymin,xmax,ymax,w,h};
}
