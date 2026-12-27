import make from 'qrcode-generator';
export function qr(text){const q=make(0,'M');q.addData(text);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;return `<svg viewBox="-2 -2 ${n+4} ${n+4}" role="img" aria-label="QR code for the call screen"><path fill="#14213d" d="${d}"/></svg>`}
