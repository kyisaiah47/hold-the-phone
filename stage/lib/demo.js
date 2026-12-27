import {createStage} from '../dist/stage.js'
const $=id=>document.querySelector('#'+id)
const repair=$('repair'),view=$('view'),cause=$('cause'),step=$('step')
function options(select,list){select.replaceChildren(...list.map(x=>new Option(x,x)))}
options(repair,await (await fetch('./dist/repairs.json')).json())
repair.value='toilet'
let s
async function load(){
 s?.dispose()
 window.stage=s=createStage(document.querySelector('main'),{repair:repair.value})
 await s.ready
 options(view,s.views);options(cause,['healthy',...s.causes]);options(step,Object.keys(s.steps))
 s.onPick(id=>document.querySelector('output').value=id)
}
repair.onchange=load
view.onchange=()=>s.look(view.value)
cause.onchange=()=>s.symptom(cause.value==='healthy'?null:cause.value)
function show(mode){
 view.value=s.steps[step.value];s.look(view.value)
 if(mode==='finish')s.finish(step.value)
 else s.demo(step.value,mode)
}
step.onchange=()=>show('still')
for(const b of document.querySelectorAll('button'))b.onclick=()=>{
 const name=b.textContent
 if(name==='reset'){cause.selectedIndex=0;s.reset();view.value='whole';s.look('whole')}
 else if(name==='flush')s.sim(name,1)
 else show(name)
}
for(const name of ['turn','slack'])$(name).oninput=e=>s.sim(name,+e.target.value/100)
await load()
