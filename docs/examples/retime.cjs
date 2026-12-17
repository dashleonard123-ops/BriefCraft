// Extends beats so no non-hook beat is faster than 2.4 words a second; rewrites B(s,e,...) numbers and dur in the source files.
const fs=require('fs');const {CON}=require('./load.cjs');
const words=s=>(s.replace(/\[[^\]]*\]/g,'x').match(/[A-Za-z0-9'’\$%.\-]+/g)||[]).length;
const plan={};
for(const [id,l] of Object.entries(CON))l.forEach(k=>{let t=0;const nb=k.b.map((b,j)=>{const w=words(b.say)+(b.r?Math.max(...b.r.map(r=>words(r[1]))):0);const d=b.e-b.s;const nd=j==0?d:Math.max(d,Math.ceil(w/2.4));const o=[t,t+nd];t+=nd;return o});plan[k.chip]={dur:t,nb,old:k.dur}});
for(const f of ['concepts-a.js','concepts-b.js']){let src=fs.readFileSync(f,'utf8');
 for(const [chip,p] of Object.entries(plan)){const i=src.indexOf('chip:`'+chip+'`');if(i<0)continue;
  const m=/dur:(\d+)/.exec(src.slice(i));const ds=i+m.index;src=src.slice(0,ds)+'dur:'+p.dur+src.slice(ds+m[0].length);
  const j=src.indexOf('{a:`',i+10),k2=src.indexOf('\n];',i),end=Math.min(...[j,k2].filter(x=>x>0));
  let seg=src.slice(i,end),n=0;seg=seg.replace(/B\((\d+),(\d+),/g,()=>{const o=p.nb[n++];return `B(${o[0]},${o[1]},`});src=src.slice(0,i)+seg+src.slice(end)}
 fs.writeFileSync(f,src)}
const ch=Object.entries(plan).filter(([c,p])=>p.dur!==p.old);console.log('retimed',ch.length,'scripts; longest',Math.max(...Object.values(plan).map(p=>p.dur)),'s');
