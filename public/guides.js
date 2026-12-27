// A unique title containing every token is a candidate, never proof of compatibility.
const tokens=s=>String(s).toLowerCase().replace(/\(s\)/g,'').match(/[a-z0-9]+/g)||[];
export function lookup(rows,model,part,present){
  const m=tokens(model),p=tokens(part);
  if(!present||!m.length||!p.length||m.join('').length<3) return null;
  const matches=rows.filter(([,title])=>{
    const t=tokens(title);
    return [...m,...p].every(w=>t.includes(w)) &&
      m.every((w,i)=>w===t[t.indexOf(m[0])+i]);
  });
  return matches.length===1?matches[0]:null;
}
