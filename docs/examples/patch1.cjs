const fs=require('fs');const f='site/index.html';let h=fs.readFileSync(f,'utf8');
let fails=0;
function rep(o,n,all){const c=h.split(o).length-1;if(c===0||(c>1&&!all)){console.log('FAIL('+c+')',o.slice(0,80));fails++;return}h=all?h.split(o).join(n):h.replace(o,()=>n)}
function repLine(prefix,n){const L=h.split('\n');const i=L.findIndex(l=>l.startsWith(prefix));if(i<0||L.filter(l=>l.startsWith(prefix)).length!==1){console.log('FAILLINE',prefix);fails++;return}L[i]=n;h=L.join('\n')}

// --- state + derived view
repLine('const cur=()=>P[pi],hk=()=>cur().hooks[lead[pi]];',
`const K=(i=pi)=>P[i].c[lead[i]],dk=()=>pi+'.'+lead[pi];
const view=(i=pi)=>{const p=P[i],k=p.c[lead[i]];return {...p,k,dur:k.dur,obj:k.obj,idea:k.idea,hooks:p.c.map(c=>[c.a,c.b[0].say,c.b[0].cam,c.chip]),check:k.chk,dos:k.dos,donts:k.donts,must:k.must,claims:k.cl,
 shotList:k.b.map(b=>[b.s+'–'+b.e+'s',b.fr||'',b.cam,b.li||k.li,b.x||''])}};
const cur=()=>view(),hk=()=>cur().hooks[lead[pi]];`);
repLine('const beats=()=>',`const beats=()=>{const k=K();return k.b.map(b=>({s:b.s,e:b.e,say:b.say,cam:b.cam,x:b.x||'',fr:b.fr||'',li:b.li||k.li,r:b.r||null}))};`);
repLine('const spoken=()=>',`const spoken=()=>beats().reduce((n,b)=>n+words(b.say)+(b.r?Math.max(...b.r.map(r=>words(r[1]))):0),0);
const resultCount=()=>beats().filter(b=>b.r).length;
const resHtml=r=>\`<div class="alts" aria-label="Say whichever is true after filming">\${r.map(a=>\`<p><b>\${esc(a[0])}</b>\${esc(a[1])}</p>\`).join('')}</div>\`;`);

// --- views
repLine('  hooks:p=>',
"  hooks:p=>head('Choose a creative concept','<span class=\"pill\">5 concepts</span>')+'<p class=\"hint\">Five different ways to film this product, not five openings. Pick one and the script, shots, on-screen text, call to action and phone view all change.</p>'+p.c.map((c,i)=>`<button class=\"hk\" data-h=\"${i}\" aria-pressed=\"${i==lead[pi]}\"><small><span>${esc(c.a)}</span>${i==lead[pi]?'<span style=\"color:var(--ink)\">Lead</span>':''}</small><span>\"${esc(c.b[0].say)}\"</span><em>${esc(c.b[0].cam)}</em></button>`).join('')+`<div class=\"opening\"><h4>What this concept changes</h4><div class=\"oc\"><div class=\"cell\"><small>Structure</small><b>${esc(p.k.arc)}</b><span>${esc(p.k.why)}</span></div><div class=\"cell\"><small>Opening shot</small><b>${esc(p.k.b[0].cam)}</b><span>${esc(p.k.b[0].fr)} · ${esc(p.k.li)}</span></div><div class=\"cell\"><small>On-screen text</small><b>${esc(p.k.b.map(b=>b.x).filter(Boolean).slice(0,4).join(' · '))}</b></div><div class=\"cell\"><small>Left open until you film</small><b>${resultCount()} result line${resultCount()==1?'':'s'}</b><span>You say whichever is true. Nothing is scripted as a verdict.</span></div><div class=\"cell\"><small>Call to action</small><b>\"${esc(p.k.b[p.k.b.length-1].say)}\"</b><span>${esc(p.k.ck)}</span></div><div class=\"cell ph\"><small>Creator's phone</small><b>Your opening line: \"${esc(p.k.b[0].say)}\"</b></div></div><div class=\"lk\"><button class=\"lnk\" data-sec=\"script\">See the full script ${ic('arrow-right',14)}</button><button class=\"lnk\" data-sec=\"shots\">See the shot list ${ic('arrow-right',14)}</button></div></div>`,");
repLine('  script:p=>',
"  script:p=>{const b=beats(),w=spoken();return head('Timed script',`<span class=\"hr\"><span class=\"pill\">${w} words · about ${Math.round(w/2.2)}s spoken</span><button class=\"cp\" id=\"cpy\">${ic('file-text',15)}<span>Copy script</span></button></span>`)+`<p class=\"hint\"><b>${esc(p.k.a)}.</b> ${esc(p.k.arc)}</p><div class=\"tl\">${b.map(x=>`<i style=\"flex:${x.e-x.s}\"></i>`).join('')}</div><div class=\"tls\"><span>0s</span><span>${p.dur}s</span></div>`+b.map(x=>`<div class=\"row\"><div class=\"t\">${x.s}–${x.e}s</div><div class=\"say\">\"${esc(x.say)}\"${x.r?resHtml(x.r):''}</div><div class=\"cam\">${esc(x.cam)}${x.x?`<b>On screen: ${esc(x.x)}</b>`:''}</div></div>`).join('')},");
repLine('  shots:p=>',
"  shots:p=>head('Shot list',`<span class=\"pill\">${p.shotList.length} shots · 9:16 · phone-friendly</span>`)+p.shotList.map((s,i)=>`<div class=\"shot\"><b>${i+1}</b><span class=\"t\">${s[0]}</span><span>${esc(s[2])}<br><span class=\"d\">${esc(s[1])}${s[4]?' · Text: '+esc(s[4]):''}</span></span><span class=\"d\">${esc(s[3])}</span></div>`).join(''),");
repLine('  hand:p=>',
"  hand:p=>head('Creator handoff','<span class=\"pill\">Page 1 of 3</span>')+`<div class=\"paper\"><h4>${p.name}</h4><div class=\"meta\">${p.plat} · ${p.dur} seconds · Concept: ${esc(p.k.a)} · Creator: not assigned</div><p class=\"l\"><span>Idea</span>${esc(p.k.idea)}</p>${beats().map(x=>`<p class=\"l\"><span>${x.s}–${x.e}s</span>\"${esc(x.say)}\"${x.r?resHtml(x.r):''}</p>`).join('')}<div class=\"dd\"><div><b>Do</b><ul>${p.dos.map(d=>`<li>${d}</li>`).join('')}</ul></div><div><b>Don't</b><ul>${p.donts.map(d=>`<li>${d}</li>`).join('')}</ul></div></div><div class=\"dd\"><div><b>Must stay exact</b><ul>${p.must.map(d=>`<li>${d}</li>`).join('')}</ul></div><div><b>Call to action</b><ul><li>${esc(p.k.ck)}</li><li>No link, code or deadline was supplied, so none is scripted.</li></ul></div></div><p class=\"foot\">Curated example. Written by hand for a fictional product, not raw output from the generator. Usage rights: not confirmed.</p></div>`");

// --- renderEx
rep('<div><h4>Lead hook</h4><div class="lead">"${esc(hk()[1])}"</div></div>','<div><h4>Lead hook</h4><div class="lead">"${esc(hk()[1])}"</div><p class="cn">${esc(p.k.a)}: ${esc(p.k.arc)}</p></div>');
rep('<div class="chk"><i>${ic(\'check\',12)}</i>Every beat has a shot</div>','<div class="chk"><i>${ic(\'check\',12)}</i>Every beat has a shot</div><div class="chk"><i>${ic(\'check\',12)}</i>Hook reviewed against the 4 S\'s (by hand)</div><div class="chk"><i class="w">!</i>${resultCount()} result line${resultCount()==1?\'\':\'s\'} left for you to fill in after filming</div>');
rep(" renderPhone();renderCtl();\n if(m!='q')"," renderPhone();renderCtl();if(typeof heroSync=='function')heroSync();\n if(m!='q')");
rep("</div>`;\n renderPhone();renderCtl()","</div><p class=\"cur\">Curated demonstration. Hand-written for a fictional product, not raw generator output.</p>`;\n renderPhone();renderCtl()");

// --- copy
rep("const t=beats().map(x=>x.s+'-'+x.e+'s: '+x.say).join('\\n')","const t=beats().map(x=>x.s+'-'+x.e+'s: '+x.say+(x.r?'\\n   '+x.r.map(r=>'['+r[0]+'] '+r[1]).join('\\n   '):'')).join('\\n')");

// --- phone
rep("const dn=ph.done[pi]||(ph.done[pi]=new Set());","const dn=ph.done[dk()]||(ph.done[dk()]=new Set());");
rep("const dn=ph.done[pi],i=+c.dataset.i","const dn=ph.done[dk()],i=+c.dataset.i");
rep("New brief · example","Curated example brief");
rep('<div class="pcard"><small>Your opening line</small><b>"${esc(hk()[1])}"</b></div>','<div class="pcard"><small>Your opening line</small><b>"${esc(hk()[1])}"</b></div>\n  <div class="pcard"><small>Concept</small><b class="sm">${esc(p.k.a)}</b><ul><li>${esc(p.k.arc)}</li></ul><b class="sm">Call to action</b><ul><li>${esc(p.k.ck)}. No link or code was supplied, so none is scripted.</li></ul></div>');
rep("${p.shots.length+1} shots · 9:16 · phone-friendly","${p.shotList.length} shots · 9:16 · phone-friendly");
rep("${[['0–3s',p.s1[0],hk()[2],p.s1[1]],...p.shots].map((s,i)=>`<div class=\"fi\"><b>${i+1}</b><div><span class=\"t\">${s[0]}</span><strong>${esc(s[2])}</strong><small>${s[1]} · ${s[3]}</small></div></div>`).join('')}","${p.shotList.map((s,i)=>`<div class=\"fi\"><b>${i+1}</b><div><span class=\"t\">${s[0]}</span><strong>${esc(s[2])}</strong><small>${esc(s[1])} · ${esc(s[3])}${s[4]?' · Text: '+esc(s[4]):''}</small></div></div>`).join('')}");
rep("${b.map(x=>`<p><small>${x.s}–${x.e}s</small>${esc(x.say)}</p>`).join('')}","${b.map(x=>`<p><small>${x.s}–${x.e}s</small>${esc(x.say)}${x.r?`<span class=\"ra\">${x.r.map(r=>`<b>${esc(r[0])}</b>${esc(r[1])}`).join('')}</span>`:''}</p>`).join('')}");

// --- hero
rep("let hp=0,hstep=0","let hstep=0");
rep("$('#hpick').innerHTML=P.slice(0,3).map((p,i)=>`<button data-i=\"${i}\" aria-pressed=\"${i==0}\">${p.tab}</button>`).join('');","$('#hpick').innerHTML=P.map((p,i)=>`<button data-i=\"${i}\" aria-pressed=\"${i==pi}\">${p.tab}</button>`).join('');");
rep("const p=P[hp],h=p.hooks[0],b=p.beats;","const p=cur(),h=hk();");
rep("const rows=[{s:0,e:3,say:h[1],cam:h[2]},...b.slice(0,4).map(x=>({s:x[0],e:x[1],say:x[2],cam:x[3]}))];","const rows=p.k.b.slice(0,5);");
rep("const w=[{say:h[1]},...b].reduce((n,x)=>n+words(x.say||x[2]),0);","const w=spoken();");
rep("const L=[h[1],b[0][2],b[1][2]];","const L=[p.k.b[0].say,p.k.b[1].say,p.k.b[2].say];");
rep('<div class="lab">Five hooks, five different angles</div>','<div class="lab">Five concepts, five different structures</div>');
rep("<p class=\"why1\">Example reasoning: the footage can show the payoff in the first three seconds.</p>","<p class=\"why1\">Example reasoning: ${esc(p.k.why)}</p>");
rep("$$('#hpick button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.i==hp));","$$('#hpick button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.i==pi));");
rep("$('#typed').textContent=URLS[hp]","$('#typed').textContent=URLS[pi]");
rep("$$('.hh',s).forEach(e=>e.classList.toggle('sel',e.dataset.i==0))","$$('.hh',s).forEach(e=>e.classList.toggle('sel',e.dataset.i==lead[pi]))");
rep("const U=URLS[hp],t=$('#typed')","const U=URLS[pi],t=$('#typed')");
rep("hh[0].classList.add('sel')","hh[lead[pi]].classList.add('sel')");
rep("hp=+b.dataset.i;heroData();hauto=!reduce;setPP();hrun(reduce?5:0,hauto)","pi=+b.dataset.i;ph.stop();renderEx('q');heroData();hauto=!reduce;setPP();hrun(reduce?5:0,hauto)");
rep("{pi=hp;lead[hp]=0;sec='hooks';ph.stop();renderEx('q');","{sec='hooks';ph.stop();renderEx('q');");
rep("const keep=hp;for(let i=0;i<3;i++){hp=i;heroData();","const k0=pi,l0=lead.slice();for(let i=0;i<P.length;i++)for(let j=0;j<P[i].c.length;j++){pi=i;lead[i]=j;heroData();");
rep(" hp=keep;heroData();body.style.minHeight="," pi=k0;l0.forEach((v,i)=>lead[i]=v);heroData();body.style.minHeight=");
rep("heroData();fitHero();setPP();","heroData();fitHero();setPP();let hkey=dk();function heroSync(){if(dk()===hkey)return;hkey=dk();heroData();hfinish(hstep)}");

// --- copy text
rep("Pick an industry, choose one of five hooks and watch the script, opening shot and creator's phone follow.","Pick a product, then one of five creative concepts. The script, shots, on-screen text, call to action and creator's phone all follow.");
rep('<span class="tag"><i></i>Example</span>','<span class="tag"><i></i>Curated example</span>');
rep("These are examples written to show the format, for fictional products. Live brief generation from your own link isn't connected to this page yet.","These are curated demonstrations. Each script was written by hand for a fictional product to show the format. They are not raw output from Briefcraft's generator, and live generation from your own link isn't connected to this page yet.");
rep("const HN=['Paste a link','Product identified','Five hooks','Strongest hook','Timed script','Creator phone preview'];","const HN=['Paste a link','Product identified','Five concepts','Lead concept','Timed script','Creator phone preview'];");
fs.writeFileSync(f,h);console.log('fails',fails);
