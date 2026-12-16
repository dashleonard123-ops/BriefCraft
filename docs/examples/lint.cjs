const {CON}=require('./load.cjs');
const words=s=>(s.replace(/\[[^\]]*\]/g,'x').match(/[A-Za-z0-9'’$%.\-]+/g)||[]).filter(w=>/[A-Za-z0-9]/.test(w)).length;
const BAN=/game[- ]?changer|you need this|i'?m obsessed|say goodbye|changed my life|run,? don'?t walk|let me introduce|link in (my )?bio|life[- ]?changing|you have to try|blew me away|hurry|limited|sold out|clinically|guarantee|perfect|always|never|instantly|best/i;
const EXP=/\b(i used to|i('ve| have) (been|always|used|had|tried)|my (usual|old|favou?rite)|last (week|night|month)|every (day|morning)|i always|i never|ever since|for (years|months|weeks))\b/i;
const TEST=/\b(customers?|people|everyone|reviewers?) (say|love|swear)|5[- ]stars?|best[- ]?sell|viral/i;
let bad=0;const out=[];
for(const [id,list] of Object.entries(CON)){
 if(list.length!==5){console.log('!! count',id,list.length);bad++}
 list.forEach((k,i)=>{
  let prev=0,w=0,issues=[];
  k.b.forEach((b,j)=>{
   if(b.s!==prev)issues.push('gap@'+j+' '+prev+'->'+b.s);prev=b.e;
   const longest=b.r?Math.max(...b.r.map(r=>words(r[1]))):0;
   w+=words(b.say)+longest;
   const all=b.say+' '+(b.r||[]).map(r=>r[1]).join(' ');
   if(BAN.test(all))issues.push('ban:'+(all.match(BAN)||[])[0]);
   if(EXP.test(all))issues.push('exp:'+(all.match(EXP)||[])[0]);
   if(TEST.test(all))issues.push('testimonial');
  });
  if(prev!==k.dur)issues.push('dur '+prev+' vs '+k.dur);
  const hw=words(k.b[0].say);
  if(hw>11)issues.push('hook words '+hw);
  const wps=(w/k.dur).toFixed(2);
  out.push(`${id}${i} ${k.chip.padEnd(26)} dur ${k.dur} words ${String(w).padStart(3)} wps ${wps} hook ${hw}w ${issues.length?'  <-- '+issues.join('; '):''}`);
  if(issues.length)bad++;
 });
}
console.log(out.join('\n'));console.log('flagged:',bad);
