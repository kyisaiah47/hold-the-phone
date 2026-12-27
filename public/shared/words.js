// Plain word matcher. Used when the AI is off, out of its daily allowance, or slow. Understands less, never guesses.
import {repairs} from './repairs.js';
import {NOT,UNSURE} from './brain.js';
const has=(t,...w)=>w.some(x=>new RegExp(`\\b(${x})\\b`,'i').test(t));
// "No water goes into the tall tube" means a dry tube. "No, the water goes over" does not.
const NONE=/\b(nothing|none|without|never|no (?!the\b|it\b|its\b|it's\b|i\b|my\b|there\b|that\b)\w)/;
export const DRY=/\b(nothing|none|never|no (?!the\b|it\b|its\b|it's\b|i\b|my\b|there\b|that\b)\w+|not|isn't|doesn't|don't)\b[^.,;]{0,30}\b(over|into|down)\b (the )?(top|rim|edge|tall|thick|open|big|middle|overflow|tube)/i;
const seen={
 toilet:{spill:[/(over|into|out of|down) (the )?(top|tall tube|open tube|overflow|big pipe)|spill|overflowing/i,/(below|under) the (top|rim)|not (going|spilling) over|tube is dry/i],
  dip:[/hose.*(under|in the water|pushed down|deep)|under ?water/i,/hose.*(clipped|above|in the air|out of)/i],taut:[/chain.*(tight|caught|stuck|trapped|short)/i,/chain.*(loose|slack|fine)/i]},
 cabinet:{wobble:[/(hinge|plate).*(loose|wobbl|moves)|wobbl/i,/(hinge|hinges|it).*(solid|firm|don't move|doesn't move)/i],lower:[/(lower|higher) than|too (low|high)|whole door (sits|hangs) (low|high)/i,/lines up|same height/i],
  sticks:[/(stick|pok|jut)(s|es|ing)? out|stands? (out|away)|not flush/i,/\bflush\b/i],taper:[/(wider|bigger|narrower) at (the )?(top|bottom)|crooked|slanted|leans?|tilted|uneven|(rub|scrap|catch|hit)\w* [^.!?]*\b(at|near) the (top|bottom)/i,/gap is even|even gap/i]},
 sewing:{under:[/under(neath|side)?|on the back|below/i,/on (the )?top/i],drag:[/(pulls? back|resist|tight)/i,/(slides?|loose|no resistance|nothing holding)/i],lever:[/through the (arm|lever|hook)/i,/(missed|not (through|in)) the (arm|lever|hook)/i]}};
// Ways people name each part. A sentence that fits two parts counts for neither, so the caller is asked again.
const named={
 toilet:{overflow:/(big|fat|thick|open|tall|middle|wide) (open )?(pipe|tube)|(pipe|tube) in the middle|overflow/,hose:/hose|straw|(thin|skinny|small|little|bendy) (rubber )?tube/,screw:/screw|knob on top/,float:/float|cup|ball/,flapper:/flapper|\bflap\b|rubber (flap|plug|thing)/,chain:/chain/,lever:/(flush|metal) (lever|handle|arm)/,supply:/shut ?off|on the wall|by the floor|blue handle|valve (behind|below|under)/},
 cabinet:{side:/\bfront\b|(nearest|next to|closest to|by) the door/,depth:/\bback (screw|one)|at the back|rear|(furthest|away) from the door/,height:/height|round (one|screw)|(one|single|round) (screw )?on the plate/,mount:/into the (wood|cabinet)|through the plate|mounting|holds? the plate/,release:/lever|\btab\b|clip/,cup:/\bcup\b|(sunk|screws?) in(to)? the door/},
 sewing:{bobbinscrew:/(tiny|little|small)? ?screw/,bobbin:/bobbin(?! case screw)|small spool/,dial:/dial/,discs:/discs?/,wheel:/wheel/,needle:/needle/}};
// A phrase counts only when nothing before or inside it turns it round, such as "the chain is not tight".
const says=(re,t)=>{const x=t.match(re);if(!x)return false;const own=/^(not|no|missed|below|under)\b/.test(x[0])||/(don't|doesn't) move/.test(x[0]);return own||![NOT,NONE].some(n=>n.test(t.slice(0,x.index).split(/[,.;]|\bbut\b/).pop()+x[0]))};
// "It's dead quiet" is a yes when quiet is what the step is waiting for. Steps that ask for two things at once are left alone.
const states=[/\b(quiet|silent|stopped)\b/,/\bclean\b/,/\b(straighter|straight|more even|evener|even now)\b/,/\bflush\b/,/\bsnug\b/,/\bsmooth\b/,/\bempty\b/,/\bflat\b/];
// "It is higher now" is bad news in a toilet tank, not a yes.
export const RISING=/\b(higher|going up|rising|rose|went up)\b/i;
const waits=[/quiet|stopped/,/clean/,/even/,/flush/,/snug/,/smooth/,/empty/,/flat/];
export function reached(text,step){
 const t=text.toLowerCase().replace(/’/g,"'");if(!step?.ask||/ and /.test(step.ask)||/[?]|\b(but|though|except|still|worse|if|when|less|supposed|should)\b/.test(t)||NOT.test(t)||UNSURE.test(t))return false;
 return states.some((re,i)=>re.test(t)&&waits[i].test(step.ask.toLowerCase()));
}
export function match(text,state){
 const t=text.toLowerCase().replace(/’/g,"'"),unsure=UNSURE.test(t),m={intent:'unclear',repair:null,clues:[],touching:null,next:null,lead:null};
 const kinds={toilet:/toilet|flush|cistern/,cabinet:/cabinet|cupboard|kitchen door|hinge/,sewing:/sewing|bobbin|stitch|thread nest|machine.*thread/};
 for(const k in kinds)if(k!==state.repair&&kinds[k].test(t)&&!(state.repair&&!/actually|instead|different/.test(t)))m.repair=k;
 const id=m.repair||state.repair;
 if(id&&!/^(why|how)\b|[?]/.test(t))for(const [k,[y,n]] of Object.entries(seen[id])){const v=unsure?null:says(n,t)||k==='spill'&&DRY.test(t)?'no':says(y,t)?'yes':null;if(v&&(state.phase!=='step'))m.clues.push({id:k,value:v,quote:text})}
 // "I'm not holding the hose" names no part, and neither does a guess.
 if(state.phase==='step'&&!unsure){const u=t.replace(/(\b(not|never|instead of|isnt|dont|cant|havent)\b|n't\b)[^,.;]*/g,''),p=repairs[state.repair].parts;for(const k in p)if(!['door','arm','water'].includes(k)&&u.includes(p[k].name)){m.touching=k;break}
  const fit=Object.entries(named[state.repair]).filter(([k,x])=>p[k]&&x.test(u));if(!m.touching&&fit.length===1&&!/\?|^(which|where|what|is)\b/.test(t))m.touching=fit[0][0]}
 const r=repairs[state.repair],step=state.phase==='step'&&r?.steps[r.causes[state.cause]?.steps[state.step]];
 if(m.repair)m.intent='describe';
 else if(step&&reached(text,step))m.intent='yes';
 else if(has(t,'stop','wait','hold on','pause','hang on'))m.intent='stop';
 else if(has(t,'why'))m.intent='why';
 else if(has(t,'go back','back up','previous'))m.intent='back';
 else if(has(t,'repeat','again','say that','what was that'))m.intent='repeat';
 else if(has(t,'different','doesn\'t look like','not the same'))m.intent='different';
 else if(has(t,'go on','continue','ready','carry on'))m.intent='go';
 else if(state.phase==='step'&&/\b(yes|yeah|yep|better|straight|below|closer|quiet|level)\b.*\b(but|though)\b.*\b(still|bit|little|hear|also|now)\b/.test(t))m.intent='but';
 else if(state.phase==='step'&&state.repair==='toilet'&&RISING.test(t)&&!NOT.test(t))m.intent='worse';
 else if(state.phase==='step'&&has(t,'worse','wrong way','wider','bigger'))m.intent='worse';
 else if(state.phase==='step'&&has(t,'the same','no change','no different','nothing changed'))m.intent='same';
 else if(has(t,'no','nope','not yet','still','didn\'t'))m.intent='no';
 else if(unsure||NOT.test(t)&&!/^\W*(yes|yeah|yep)\b/.test(t))m.intent='unclear';
 else if(has(t,'yes','yeah','yep')||/^\W*(it is|it did|it does|it has|they are|they do)( (now|sure|indeed))?\W*$/.test(t))m.intent='yes';
 else if(has(t,'ok','okay','done','sure'))m.intent='done';
 return m;
}
