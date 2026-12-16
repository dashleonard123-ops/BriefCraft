const fs=require('fs');const h=fs.readFileSync('../../site/index.html','utf8');
const a=h.indexOf('const P=[');const b=h.indexOf('];\nconst ST=');
const P=new Function(h.slice(a,b+2).replace('const P=','return '))();
const keep=['id','tab','name','brand','plat','viewer','facts'];
const out=P.map(p=>{const o={};keep.forEach(k=>o[k]=p[k]);return o});
fs.writeFileSync('products.json',JSON.stringify(out,null,1));console.log(out.length,'products');
