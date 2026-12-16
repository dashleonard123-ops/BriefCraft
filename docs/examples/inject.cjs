// Builds the example data block for site/index.html from products.json + concepts-a/b.js
const fs=require('fs'),path=require('path');
const {CON}=require('./load.cjs');
const prods=JSON.parse(fs.readFileSync(path.join(__dirname,'products.json'),'utf8'));
const P=prods.map(p=>({...p,c:CON[p.id].map(k=>({...k,b:k.b.map(b=>{const o={s:b.s,e:b.e,say:b.say,cam:b.cam};if(b.fr)o.fr=b.fr;if(b.x)o.x=b.x;if(b.r)o.r=b.r;if(b.li)o.li=b.li;return o})}))}));
const block='/*EX:START*/const P='+JSON.stringify(P)+';/*EX:END*/';
const f=path.join(__dirname,'../../site/index.html');let h=fs.readFileSync(f,'utf8');
if(h.includes('/*EX:START*/')){h=h.replace(/\/\*EX:START\*\/[\s\S]*?\/\*EX:END\*\//,()=>block)}
else{const a=h.indexOf('const P=[');const b=h.indexOf('];\nconst ST=')+2;h=h.slice(0,a)+block+h.slice(b)}
fs.writeFileSync(f,h);console.log('injected',block.length,'bytes');
