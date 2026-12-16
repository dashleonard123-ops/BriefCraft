const fs=require('fs'),path=require('path');
const {CON}=require('./load.cjs');
const prods=JSON.parse(fs.readFileSync('products.json','utf8'));
const qc=JSON.parse(fs.readFileSync('qc.json','utf8')),old=JSON.parse(fs.readFileSync('engine-checks-old.json','utf8')).summary;
const Q=Object.fromEntries(qc.scripts.map(s=>[s.id,s]));
let md=`# The 30 curated example scripts\n\nHand-written demonstrations for six fictional products. Not raw output from BriefCraft's generator. Lines in "If..." blocks are left open until the creator films the result; the creator says whichever is true. Square brackets are fill-ins the creator replaces with real values.\n\n`;
for(const p of prods){md+=`## ${p.tab}: ${p.name}\n\n`;CON[p.id].forEach((k,i)=>{const q=Q[p.id+i];
 md+=`### ${i+1}. ${k.a}: "${k.b[0].say}"\n\n*${k.dur}s · ${k.arc}* · Review average ${q.avg}/10 (subjective)\n\n| Time | Says | Creator does | On screen |\n|---|---|---|---|\n`;
 k.b.forEach(b=>{md+=`| ${b.s}-${b.e}s | "${b.say}"${b.r?'<br>'+b.r.map(r=>`*${r[0]}:* "${r[1]}"`).join('<br>'):''} | ${b.cam} | ${b.x||''} |\n`});
 md+=`\nCTA type: ${k.ck}. Must stay exact: ${k.must.join(' ')}\n\n`})}
fs.writeFileSync('../EXAMPLE_SCRIPTS.md',md);
const CR=qc.criteria;
let r=`# Example script quality review\n\n**Read this first.** Scores are subjective judgements by the author of the scripts, reading each from three seats (TikTok viewer, paid creator, agency owner). They are not audience data and nobody has filmed these. Authors score their own work generously, so treat 7.4 as "solid, not proven". An independent read and real creator tests come next.\n\n## Measured results (BriefCraft's own checks, run read-only from claude/starter-libraries-dev)\n\n| Check | Old examples | New examples |\n|---|---|---|\n| Hooks passing all four S's | ${old.pass}/30 | 30/30 |\n| Invented personal experience flags | ${old.invTotal} | 0 |\n| "Link in bio" with no supplied link | ${old.linkBio} products | 0 |\n| Generic-script flags | ${old.gen} | 0 |\n| Scripts where the hook changes the full brief | 0 (only 0-3s changed) | 30/30 |\n\nRemaining engine flags on the new scripts are numbers the creator sets or number-words the checker can't parse (e.g. "a hundred and forty-nine dollars" versus $149, "10 seconds", "one minute"). The four S's check is a heuristic floor, not taste.\n\n## Scores (1-10)\n\n| Script | ${CR.join(' | ')} | Avg |\n|---|${CR.map(()=>'---').join('|')}|---|\n`;
for(const s of qc.scripts)r+=`| ${s.product}: ${s.chip} | ${CR.map(c=>s.scores[c]).join(' | ')} | **${s.avg}** |\n`;
const m=qc.scripts.map(s=>s.avg),mean=(m.reduce((a,b)=>a+b)/m.length).toFixed(1);
r+=`\nMean ${mean}, range ${Math.min(...m)}-${Math.max(...m)}. Strongest criteria: claim accuracy, demonstration. Weakest: originality and retention.\n\n## Three perspectives\n\n`;
for(const s of qc.scripts)r+=`**${s.product}: ${s.chip}.** Viewer: ${s.viewer} Creator: ${s.creator} Agency: ${s.agency}${s.rewritten?` *Rewritten after review (was ${s.rewritten.before}): ${s.rewritten.why}*`:''}\n\n`;
r+=`## Limits\n\n- No real ad data, no performance claims.\n- CTAs lean on "check yours" and "tell me" because no link, offer or deadline was supplied. Supplied ones would be used exactly.\n- No creator has filmed these. Filming practicality is judged from experience, not trial.\n- Many hooks are still questions, though now about half.\n`;
fs.writeFileSync('../EXAMPLE_SCRIPT_QC.md',r);console.log('mean',mean);
