const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'concepts-a.js'),'utf8').replace(/if\(typeof module[^\n]*\n?/,'')+'\n'+fs.readFileSync(path.join(__dirname,'concepts-b.js'),'utf8')+'\nmodule.exports={B,CON};';
const m={exports:{}};new Function('module',src)(m);module.exports=m.exports;
