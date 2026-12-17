import re,sys
p='site/index.html';h=open(p).read()
def rep(a,b,cnt=1):
    global h
    n=h.count(a)
    if n!=cnt: print('FAIL',n,a[:80]); sys.exit(1)
    h=h.replace(a,b)
def cut(start,end):
    global h
    a=h.index(start);b=h.index(end,a)+len(end);s=h[a:b];h=h[:a]+h[b:];return s

# ---- nav
rep('<button class="txt" data-account="signin">Sign in (soon)</button>\n      <button class="btn pri" data-account="start">Free brief at launch</button>','<a class="btn pri navcta" href="#examples" data-evt="cta_nav_try_example">Try an example brief</a>')
rep('<div class="acts"><button class="btn sec" data-account="signin">Sign in (soon)</button><button class="btn pri" data-account="start">Free brief at launch</button></div>','<div class="acts"><a class="btn pri" href="#examples" data-evt="cta_menu_try_example">Try an example brief</a></div>')
rep('<a href="#examples">Examples</a><a href="#claims">Claim check</a><a href="#creator">Creator view</a>','<a href="#examples">Examples</a><a href="#creator">Creator view</a><a href="#claims">Trust</a>',2)
rep('<a href="#pricing">Pricing</a><a href="#faq">FAQ</a></div>\n    <div class="end">','<a href="#pricing">Pricing</a><a href="#faq">FAQ</a></div>\n    <div class="end">')

# ---- hero
rep('Paste a product link. Briefcraft labels every fact by where it came from, then drafts five hooks, a timed script and a shot list for you to review before a creator films from their phone.','Paste a product link and a short description. Briefcraft drafts the research, five hooks, a timed script, a shot list and the creator handoff, with every fact labelled, for you to review.')
rep('<a class="btn pri big" href="#examples">Try an example brief <span data-ic="arrow-right" data-s="18"></span></a><button class="btn sec" data-account="start">Free brief at launch</button>','<a class="btn pri big" href="#examples" data-evt="cta_hero_try_example">Try an example brief <span data-ic="arrow-right" data-s="18"></span></a><a class="btn sec" href="#creator" data-evt="cta_hero_creator_view">See what your creator gets</a>')
rep('<p class="fine">Example briefs work on this page now. Generating from your own link isn\'t open yet. <a href="#status">See what works today</a>.</p>','<p class="fine">No sign-up needed. The examples work now. Generating from your own link isn\'t open yet. <a href="#status">See what works today</a>.</p>')

# ---- dialog removal
cut('<dialog id="acct"','</dialog>')
a=h.index("const dlg=$('#acct');");b=h.index("dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});")+len("dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});")
h=h[:a]+h[b:]
rep("if(e.target.closest('a')||e.target.closest('[data-account]'))setMenu(false)","if(e.target.closest('a'))setMenu(false)")

# ---- mobile bar
rep("const lbl=past?'Start free':'Try an example brief';\n if(mb.textContent!=lbl){mb.textContent=lbl;past?mb.setAttribute('data-account','start'):mb.removeAttribute('data-account')}}","const lbl=past?'See the pricing':'Try an example brief';\n if(mb.textContent!=lbl){mb.textContent=lbl;mb.dataset.t=past?'pricing':'examples'}}")
rep("mb.addEventListener('click',()=>{if(!mb.dataset.account)$('#examples').scrollIntoView({behavior:reduce?'auto':'smooth'})});","mb.addEventListener('click',()=>$('#'+(mb.dataset.t||'examples')).scrollIntoView({behavior:reduce?'auto':'smooth'}));")
rep("SIDS=['how','examples','creator','pricing','faq']","SIDS=['how','examples','creator','claims','pricing','faq']")
rep('<button class="btn pri" id="mbtn">Try an example brief</button>','<button class="btn pri" id="mbtn" data-evt="cta_mobilebar">Try an example brief</button>')

# ---- remove features section + js
cut('<section class="band" id="features">','</section>\n')
rep('<a class="nx" href="#features">See what sits behind it <span data-ic="arrow-right" data-s="16"></span></a>','<a class="nx" href="#brief">See everything in one brief <span data-ic="arrow-right" data-s="16"></span></a>')
a=h.index("const F=[['search'");b=h.index("$('#feat').innerHTML=");b=h.index("\n",b)
h=h[:a]+h[b+1:]

# ---- move claims + status after anatomy; build anatomy
claims=cut('<section class="band" id="claims"','</section>\n\n')
status=cut('<section class="band" id="status">','</section>\n\n')
pricing=cut('<section class="band price" id="pricing">','</section>\n\n')

anat='''<section class="band" id="brief"><div class="wrap">
  <div class="shead"><div class="eyb">One complete brief</div><h2>Everything a creator needs, in one brief</h2><p class="lede" id="anLede"></p></div>
  <div class="an" id="an"></div>
  <p class="exnote"><span data-ic="info" data-s="16"></span><span>The "helps with" lines are our hypotheses about why teams brief this way. They are not measured results. Counts above come from the curated example you have selected.</span></p>
  <a class="nx" href="#examples" data-evt="cta_brief_open_example">Open this brief in the examples <span data-ic="arrow-right" data-s="16"></span></a>
</div></section>

'''
price='''<section class="band price" id="pricing"><div class="wrap">
  <div class="shead"><div class="eyb">Pricing</div><h2>One plan, proposed at $9.99 a month</h2><p class="lede">Nothing is for sale yet. This is the plan we intend to launch with, so you can judge the value now. Final terms will be published before accounts open.</p></div>
  <div class="pg">
    <div class="pb">
      <h3>How the price breaks down</h3>
      <table class="pt"><caption class="sr">Cost per brief at different usage levels</caption><tbody>
        <tr><th scope="row">Monthly price</th><td>$9.99 USD</td></tr>
        <tr><th scope="row">Full briefs included</th><td>30 a month</td></tr>
        <tr><th scope="row">Cost per brief, all 30 used</th><td><b>about $0.33</b></td></tr>
        <tr><th scope="row">Cost per brief, 15 used</th><td>about $0.67</td></tr>
        <tr><th scope="row">Cost per brief, 5 used</th><td>about $2.00</td></tr></tbody></table>
      <p class="pn">The $0.33 figure only holds if you use all 30 briefs. It is $9.99 divided by briefs used, before any tax, which hasn't been decided.</p>
      <div class="p2">
        <div><h4><span data-ic="check" data-s="16"></span>Proposed for launch</h4><ul><li>30 full briefs a month</li><li>Five concepts, timed script and shot list in each</li><li>Claims labelled by source, unsupported ones flagged</li><li>Word, PDF and creator-link exports</li><li>Saved briefs and a brief library</li><li>Cancel any time from your account, with access until the paid period ends</li></ul></div>
        <div><h4><span data-ic="clock" data-s="16"></span>Not decided yet</h4><ul><li>A free first brief</li><li>Whether unused briefs roll over</li><li>What happens after 30 briefs</li><li>Tax and refund terms</li></ul></div>
      </div>
    </div>
    <div class="plan">
      <h3>Briefcraft Pro <span class="tag" style="color:#5b5e65;background:#fff"><i></i>Proposed</span></h3>
      <div><span class="amt">$9.99</span> <span style="color:#5b5e65">USD / month</span></div>
      <p class="small" style="margin:6px 0 0;font-size:14.5px;color:#121316">30 full briefs a month. About $0.33 each if you use all 30.</p>
      <p class="small">Not available yet. You can't buy this today, and no payment details are collected anywhere on this page.</p>
      <a class="btn" href="#examples" data-evt="cta_pricing_try_example">Try an example brief</a>
      <a class="nx2" href="#brief">See what one brief contains</a>
    </div>
  </div>
  <div class="ob"><h3>Before you decide</h3><div class="obg">
    <div><h4>Will a brief be ready to film?</h4><p>It is a strong first draft, not a finished one. Read it aloud, check the claims and edit. <a href="#claims">See our test results</a>.</p></div>
    <div><h4>What if I don't use all 30?</h4><p>The cost per brief rises, as the table shows. Whether unused briefs roll over isn't decided yet.</p></div>
    <div><h4>Can I leave?</h4><p>The proposal is to cancel any time from your account and keep access until the period ends. Nothing can be bought yet.</p></div>
    <div><h4>What happens to my product details?</h4><p>This page collects none. Our privacy policy, covering the AI provider and retention, will be published before accounts open. <a href="#faq">Read the FAQ</a>.</p></div>
  </div></div>
</div></section>

'''
start='''<section class="band" id="start"><div class="wrap">
  <div class="shead"><div class="eyb">Getting started</div><h2>What happens when you get started</h2><p class="lede">Accounts aren't open yet. This is the planned path, so you know what to expect.</p></div>
  <ol class="gs">
    <li><b>Paste your product</b><span>A link and a short description. Everything else is optional.</span><span class="tag"><i></i>At launch</span></li>
    <li><b>Review the draft</b><span>Research with labelled facts, five concepts, a timed script and a shot list.</span><span class="tag live"><i></i>Try it in the examples</span></li>
    <li><b>Approve the claims</b><span>Decide what is said before a creator sees it.</span><span class="tag"><i></i>At launch</span></li>
    <li><b>Send the creator a handoff</b><span>A phone link with teleprompter and checklist, or a document.</span><span class="tag live"><i></i>Phone view works now</span></li>
  </ol>
  <div class="ea"><div><h3>There is no sign-up yet, on purpose</h3><p>We aren't collecting email addresses until a privacy policy and a working sign-up exist. Until then, everything on this page works without an account, so you can judge the output first.</p></div><a class="btn pri" href="#examples" data-evt="cta_start_try_example">Try an example brief</a></div>
</div></section>

'''
rep('<section class="band" id="faq">',anat+claims+status+price+start+'<section class="band" id="faq">')

# final
rep('<div class="ctas"><a class="btn pri on-dark" href="#examples">Try an example brief <span data-ic="arrow-right" data-s="16"></span></a><button class="btn sec on-dark" data-account="start">Free brief at launch</button></div>','<div class="ctas"><a class="btn pri on-dark" href="#examples" data-evt="cta_final_try_example">Try an example brief <span data-ic="arrow-right" data-s="16"></span></a></div>')
rep('<h2>Give your next creator a brief they can film.</h2>','<h2>See a complete brief before you decide.</h2>')

# creator section nx + fine
rep('<p class="fine"><span class="tag"><i></i>Preview</span> Shareable creator links open with accounts.</p>','<p class="fine"><span class="tag"><i></i>Preview</span> Shareable creator links open with accounts.</p>')

# ---- css
css='''.navcta{min-height:44px;padding:0 16px;font-size:14.5px}
.an{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.an>div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 16px 14px;display:flex;flex-direction:column;gap:6px;transition:border-color .2s,transform .2s}
.an>div:hover{border-color:var(--line2);transform:translateY(-2px)}
.an .ico{width:34px;height:34px;border-radius:9px;background:var(--bg2);display:grid;place-items:center;color:var(--red);box-shadow:inset 0 0 0 1px var(--line)}
.an h3{font-size:16px;margin:4px 0 0}.an .v{font-size:14.5px;line-height:1.45;color:var(--ink);font-weight:600}.an .hp{font-size:12.5px;color:var(--mute);margin-top:auto;padding-top:6px}.an .tag{align-self:flex-start;margin-top:4px}
.an .cc{display:flex;flex-wrap:wrap;gap:4px}.an .cc span{font-size:12px;font-weight:700;padding:3px 7px;border-radius:6px;background:var(--bg2);color:var(--mute);box-shadow:inset 0 0 0 1px var(--line)}
.price .wrap{display:block}
.price .shead .lede{color:var(--darkmute)}
.pg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,420px);gap:clamp(24px,5vw,64px);align-items:start}
.pb h3{font-size:18px;color:#f2f1ed;margin:0 0 10px}
.pt{width:100%;border-collapse:collapse;font-size:15.5px}
.pt th,.pt td{padding:11px 0;border-bottom:1px solid var(--darkline);text-align:left;font-weight:500;color:#d1d3d9}
.pt td{text-align:right;font-variant-numeric:tabular-nums;color:#f2f1ed}.pt td b{font-weight:800}
.pn{font-size:13.5px;color:#a9acb4;margin:10px 0 22px}
.p2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.p2 h4{display:flex;gap:8px;align-items:center;font-size:13.5px;color:#f2f1ed;margin:0 0 10px}
.p2 ul{list-style:none;padding:0;margin:0;display:grid;gap:8px}.p2 li{font-size:14.5px;color:#d1d3d9;padding-left:16px;position:relative}
.p2 li::before{content:"";position:absolute;left:1px;top:.62em;width:5px;height:5px;border-radius:50%;background:#6c707a}
.p2 div:first-child .ic{color:#5fd08f}.p2 div:last-child .ic{color:#a9acb4}
.plan .btn{margin-top:6px;text-decoration:none;display:flex}
.nx2{display:block;text-align:center;margin-top:12px;font-size:14px;font-weight:700;color:#121316;min-height:44px;line-height:44px}
.ob{margin-top:clamp(32px,5vw,56px);padding-top:28px;border-top:1px solid var(--darkline)}
.ob>h3{color:#f2f1ed;font-size:20px;margin-bottom:14px}
.obg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.obg>div{border:1px solid var(--darkline);border-radius:12px;padding:14px 16px}
.obg h4{font-size:15px;color:#f2f1ed;margin:0 0 6px}.obg p{font-size:14px;color:#b4b7bf;margin:0}.obg a{color:#f2f1ed}
.gs{list-style:none;padding:0;margin:0 0 22px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;counter-reset:g}
.gs li{counter-increment:g;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:8px;font-size:14.5px;color:var(--mute)}
.gs li::before{content:counter(g);width:28px;height:28px;border-radius:50%;background:var(--ink);color:var(--bg);display:grid;place-items:center;font-weight:800;font-size:13px}
.gs li b{color:var(--ink);font-size:16px}.gs .tag{align-self:flex-start;margin-top:auto}
.ea{display:flex;gap:20px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:var(--bg2);border:1px solid var(--line);border-radius:14px;padding:20px 22px}
.ea h3{font-size:18px;margin:0 0 4px}.ea p{margin:0;color:var(--mute);max-width:62ch;font-size:14.5px}
@media(max-width:1000px){.an,.obg,.gs{grid-template-columns:repeat(2,minmax(0,1fr))}.pg{grid-template-columns:minmax(0,1fr)}}
@media(max-width:560px){.an,.obg,.gs,.p2{grid-template-columns:minmax(0,1fr)}}
'''
rep('.alts{margin-top:10px;',css+'.alts{margin-top:10px;')

# ---- js: anatomy
js=r'''
/* ---------- one complete brief (driven by the selected example) ---------- */
function renderAnat(){const p=cur(),k=p.k,b=beats(),w=spoken(),xs=b.filter(x=>x.x).length,conf=p.facts.filter(f=>f[2]=='n').length,unc=p.claims.filter(c=>!c[1]).length,nv=cnt(p,'v');
 $('#anLede').innerHTML=`Showing the curated example for <b>${esc(p.name)}</b>, concept "${esc(k.a)}". Pick another in the examples and this changes with it.`;
 const T=[['search','Product research',`${p.facts.length} facts, each labelled: ${nv} verified, ${p.facts.length-nv-conf-p.facts.filter(f=>f[2]=='h').length} from you, ${p.facts.filter(f=>f[2]=='h').length} hypothesis, ${conf} to confirm`,'Fewer facts to chase',1],
 ['message-square','Five creative concepts',`<span class="cc">${p.c.map(c=>`<span>${esc(c.chip)}</span>`).join('')}</span>`,'A way past a blank page',1],
 ['clock','Timed spoken script',`${w} words, about ${Math.round(w/2.2)}s spoken, in ${b.length} beats. Spoken lines are kept apart from filming directions`,'Clearer lines to read aloud',1],
 ['video','Shot list',`${b.length} shots with framing, action and light`,'Less guessing on the day',1],
 ['file-text','On-screen text',`${xs} text overlays, placed beat by beat`,'Fewer edit notes',1],
 ['list-checks','Filming checklist',`${p.check.length} things to confirm before filming`,'Fewer reshoots',1],
 ['shield-check','Claims for approval',`${p.claims.length} claims listed, ${unc} marked for confirmation before use`,'Fewer revisions on claims',1],
 ['smartphone','Creator handoff','A phone link with teleprompter and checklist, or a Word or PDF document','Consistent instructions across creators',0]];
 $('#an').innerHTML=T.map(t=>`<div><div class="ico">${ic(t[0],18)}</div><h3>${t[1]}</h3><div class="v">${t[2]}</div><span class="tag${t[4]?' live':''}"><i></i>${t[4]?'Shown in the examples':'Phone view works now, links at launch'}</span><div class="hp">Helps with (hypothesis): ${t[3]}</div></div>`).join('')}
'''
rep("/* ---------- claim check (saved engine output) ---------- */",js+"\n/* ---------- claim check (saved engine output) ---------- */")
rep("if(typeof heroSync=='function')heroSync();","if(typeof heroSync=='function')heroSync();if(typeof renderAnat=='function')renderAnat();")
open(p,'w').write(h);print('ok')
