import re,sys
p='site/index.html';h=open(p).read()
def rep(a,b,cnt=1):
    global h
    n=h.count(a)
    if n!=cnt: print('FAIL',n,a[:70]); sys.exit(1)
    h=h.replace(a,b)

# ---------- CSS
css='''.prov{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 22px;padding:0;list-style:none}
.prov li{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.4;color:var(--mute)}
.prov b{display:block;color:var(--ink);font-size:13px;margin-bottom:2px}
.src{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;line-height:1;padding:5px 9px;border-radius:6px;margin-bottom:10px;white-space:nowrap}
.src::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.src.sup{background:var(--bg2);color:var(--mute);box-shadow:inset 0 0 0 1px var(--line2)}
.src.raw{background:var(--warnbg);color:var(--warn)}
.src.eng{background:var(--hypbg);color:var(--hyp)}
.src.hum{background:var(--okbg);color:var(--ok)}
.src.cur{background:var(--bg2);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line2)}
.ck{display:grid;grid-template-columns:260px minmax(0,1fr);gap:18px;align-items:start}
.cks{display:grid;gap:6px;position:relative}
.cks button{display:flex;gap:10px;align-items:center;text-align:left;width:100%;min-height:48px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--mute);font:600 14.5px/1.3 "Plus Jakarta Sans","Jakarta Fallback",sans-serif;cursor:pointer;flex-shrink:0}
.cks button .n{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;background:var(--bg2);color:var(--mute)}
.cks button[aria-selected=true]{color:var(--ink);border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}
.cks button[aria-selected=true] .n{background:var(--ink);color:var(--bg)}
.ckm{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:clamp(18px,2.4vw,28px);box-shadow:var(--sh2);min-height:390px}
.ckm h3{font-size:21px;margin:0 0 6px}.ckm p{color:var(--mute);margin:0 0 12px;max-width:68ch}
.ckm p.k{color:var(--ink)}
.qt{background:var(--bg2);border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:0 0 12px;font-size:15.5px;line-height:1.5}
.qt small{display:block;font-size:12px;font-weight:700;color:var(--mute);margin-bottom:4px}
.qt.raw{border-left:4px solid var(--warn)}.qt.eng{border-left:4px solid var(--hyp)}.qt.hum{border-left:4px solid var(--ok)}
.qt mark{box-shadow:inset 0 -.55em 0 color-mix(in srgb,var(--redf) 30%,transparent)}
.qt s{color:var(--mute)}
.meta{font-size:12.5px;color:var(--mute);margin:0 0 10px}
.opts{display:grid;gap:8px;margin:10px 0 12px}
.opts button{text-align:left;width:100%;min-height:48px;padding:10px 14px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 14.5px/1.4 "Plus Jakarta Sans","Jakarta Fallback",sans-serif;cursor:pointer;display:grid;gap:3px}
.opts button small{font-weight:600;color:var(--mute);font-size:12.5px}
.opts button[aria-pressed=true]{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}
.res{display:flex;gap:8px;align-items:flex-start;padding:10px 12px;border-radius:10px;font-size:14px;line-height:1.45}
.res.bad{background:var(--warnbg);color:var(--warn)}.res.good{background:var(--okbg);color:var(--ok)}.res.mid{background:var(--hypbg);color:var(--hyp)}
.rl{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:8px}
.rl li{display:flex;gap:10px;align-items:flex-start;font-size:14.5px;line-height:1.45;color:var(--mute)}
.rl li b{color:var(--ink)}
.rl .ic{margin-top:3px;color:var(--red)}
.ckn{display:flex;gap:10px;margin-top:14px}
.ckn button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid var(--line2);background:var(--card);color:var(--ink);font:700 14px "Plus Jakarta Sans","Jakarta Fallback",sans-serif;cursor:pointer}
.ckn button:disabled{opacity:.45;cursor:default}
.runs{margin-top:34px}
.runs h3{font-size:20px;margin:0 0 6px}.runs>p{color:var(--mute);max-width:70ch}
.rt{width:100%;border-collapse:collapse;font-size:14.5px;margin:12px 0}
.rt caption{text-align:left;font-size:13px;color:var(--mute);padding-bottom:6px}
.rt th,.rt td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line)}
.rt th{font-size:12.5px;color:var(--mute);font-weight:700}
.rt tr.last td{font-weight:800}
.rtw{overflow-x:auto}
.stt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.stt>div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px 18px 16px}
.stt h3{font-size:16px;margin:0 0 10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.stt ul{list-style:none;padding:0;margin:0;display:grid;gap:8px}
.stt li{font-size:14.5px;line-height:1.45;color:var(--mute);padding-left:18px;position:relative}
.stt li::before{content:"";position:absolute;left:2px;top:.62em;width:6px;height:6px;border-radius:50%;background:var(--line2)}
.stt .live li::before{background:#2a9d5c}
.lim{margin-top:18px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px 20px}
.lim h3{font-size:16px;margin:0 0 8px}.lim ul{margin:0;padding-left:18px;color:var(--mute);display:grid;gap:6px;font-size:14.5px}
.lim li b{color:var(--ink)}
.fcols{display:grid;grid-template-columns:1.3fr repeat(2,minmax(0,1fr));gap:24px;width:100%}
.fcols h2{font-size:12.5px;letter-spacing:.04em;text-transform:uppercase;color:#8d9099;margin:0 0 10px;font-weight:700}
.fcols ul{list-style:none;padding:0;margin:0;display:grid;gap:8px}
.fcols p{margin:0 0 8px;font-size:13.5px;line-height:1.5;color:#b4b7bf}
.fbase{width:100%;border-top:1px solid var(--darkline);padding-top:16px;font-size:12.5px;line-height:1.5;color:#b4b7bf}
@media(max-width:900px){.prov{grid-template-columns:repeat(2,minmax(0,1fr))}.ck{grid-template-columns:minmax(0,1fr)}.cks{grid-template-columns:repeat(2,minmax(0,1fr))}.stt{grid-template-columns:minmax(0,1fr)}.fcols{grid-template-columns:minmax(0,1fr)}}
@media(max-width:520px){.prov{grid-template-columns:minmax(0,1fr)}.cks{grid-template-columns:minmax(0,1fr)}}
'''
rep('.alts{margin-top:10px;',css+'.alts{margin-top:10px;')

# ---------- nav
rep('<a href="#examples">Examples</a><a href="#creator">Creator view</a>','<a href="#examples">Examples</a><a href="#claims">Claim check</a><a href="#creator">Creator view</a>',2)
rep('data-account="start">Start free</button>\n    <div class="acts">','data-account="start">Start free</button>\n    <div class="acts">',0) if False else None
h=h.replace('>Start free</button>','>Free brief at launch</button>')
h=h.replace('data-account="signin">Sign in</button>','data-account="signin">Sign in (soon)</button>')

# ---------- hero
rep('Paste a product link. Briefcraft checks the facts, then writes five hooks, a timed script and a shot list your creator can film from their phone.','Paste a product link. Briefcraft labels every fact by where it came from, then drafts five hooks, a timed script and a shot list for you to review before a creator films from their phone.')
rep("$('#hlede').textContent='Paste a product link. Get five hooks, a timed script and a shot list, with every product claim checked against its source.'","$('#hlede').textContent='Paste a product link. Get five hooks, a timed script and a shot list, with every fact labelled by its source.'")
rep('<p class="fine">Example briefs work now. Accounts open at launch, with your first full brief free.</p>','<p class="fine">Example briefs work on this page now. Generating from your own link isn\'t open yet. <a href="#status">See what works today</a>.</p>')
rep('<div class="url">app.briefcraft.com/new</div><span class="tag"><i></i>Example · sped up</span>','<div class="url">Example · not a live app</div><span class="tag"><i></i>Example · sped up</span>')
rep('<p class="cap">Fictional product. Sped up for this demo: real briefs take longer.</p>','<p class="cap">Fictional product, sped up. In our latest saved test run a brief took about a minute and a half to generate.</p>')
rep("writes five hooks, picks the strongest, assembles a timed script","drafts five hooks, selects a lead hook, assembles a timed script")
rep('$(\'#exurl\').textContent=\'app.briefcraft.com/briefs/\'+p.name.toLowerCase().replace(/[^a-z0-9]+/g,\'-\').replace(/-$/,\'\');',"$('#exurl').textContent='Example brief · '+p.name;")

# ---------- how it works
rep('<p>Briefcraft reads the page, checks the facts, picks one creative idea and writes the hooks, script and shots.</p>','<p>Briefcraft reads the page and the details you supply, labels each fact by its source, picks one creative idea and drafts the hooks, script and shots.</p>')
rep('<p>Edit anything, approve the claims, set usage rights, then send the creator a document or phone link.</p>','<p>Read it aloud, approve or change the claims, set usage rights, then send the creator a document or phone link. <span class="tag"><i></i>Editor opens at launch</span></p>')
rep('<div class="bi"><h2>Every fact wears a label.</h2><p>Nothing reaches the creator\'s script without one.</p></div>','<div class="bi"><h2>Every fact gets a label.</h2><p>Today the engine works from what you supply. It does not do independent web research yet, so "Verified" needs a source page.</p></div>')
rep('<p>Kept out of the creator\'s lines until you approve it.</p>','<p>Flagged for your decision. The check is automatic and can miss things, so you still review.</p>')
rep('<p>Found on the product page or a cited source.</p>','<p>Matched to a quote on a product page you provide.</p>')

# ---------- claim section
sec='''<section class="band" id="claims" style="background:var(--bg2);border-block:1px solid var(--line)"><div class="wrap">
  <div class="shead"><div class="eyb">Claim check</div><h2>What happens when the AI says something it can't support</h2><p class="lede">One real sentence from a saved test run, the problem the engine's own review found, and the decision a person makes next. Nothing here was generated for this page.</p></div>
  <ul class="prov" aria-label="The kinds of content on this page">
    <li><span class="src raw">Raw AI output</span><b>Saved, unedited</b>Exactly as the engine wrote it in a saved test run.</li>
    <li><span class="src eng">Engine review</span><b>Saved, verbatim</b>The engine's own note about that run.</li>
    <li><span class="src hum">Human review</span><b>Illustration</b>An edit written by us to show the planned review step. Not a customer's.</li>
    <li><span class="src cur">Curated example</span><b>Hand-written</b>The example briefs above. Never generator output.</li>
  </ul>
  <div class="ck">
    <div class="cks" id="ckSteps" role="tablist" aria-label="Claim check steps" aria-orientation="vertical"></div>
    <div class="ckm" id="ckMain" role="tabpanel" aria-live="polite"></div>
  </div>
  <div class="runs">
    <h3>How our saved test runs went</h3>
    <p>Six test products (a serum, headphones, a chopping board, a tote bag, a travel mug and invoicing software), run through the engine seven times as we fixed problems. Supplied information only, no web research. These are our own tests, not customer results.</p>
    <div class="rtw"><table class="rt"><caption>Source: the reliability report on the engine's development branch. "In range" means the script reached its target spoken length.</caption>
    <thead><tr><th scope="col">Run</th><th scope="col">Briefs finished</th><th scope="col">Scripts in range</th><th scope="col">Mean time</th></tr></thead><tbody>
    <tr><td>Baseline</td><td>3 of 6</td><td>1 of 6</td><td>402 s</td></tr><tr><td>Run 1</td><td>6 of 6</td><td>0 of 6</td><td>81 s</td></tr><tr><td>Run 2</td><td>5 of 6</td><td>2 of 6</td><td>70 s</td></tr><tr><td>Run 3</td><td>6 of 6</td><td>1 of 6</td><td>80 s</td></tr><tr><td>Run 4</td><td>6 of 6</td><td>0 of 6</td><td>88 s</td></tr><tr><td>Run 5</td><td>5 of 6</td><td>2 of 6</td><td>76 s</td></tr><tr class="last"><td>Run 6 (latest)</td><td>6 of 6</td><td>3 of 6</td><td>97 s</td></tr></tbody></table></div>
    <p>What that means: briefs usually finish now, but half the scripts still miss their length target, and in one comparison on three fresh products our own review judged none of the three creator-ready, mainly because of unsupported call-to-action destinations and result claims. Treat a Briefcraft brief as a strong first draft that a person reads aloud, checks and edits.</p>
  </div>
</div></section>

'''
rep('<section class="band creator" id="creator">',sec+'<section class="band creator" id="creator">')

# ---------- status section before pricing
st='''<section class="band" id="status"><div class="wrap">
  <div class="shead"><div class="eyb">Where things stand</div><h2>What works today, and what doesn't yet</h2><p class="lede">Briefcraft is an early-stage product in preview. This is the plain list.</p></div>
  <div class="stt">
    <div class="live"><h3><span class="tag live"><i></i>Works on this page</span></h3><ul><li>Six interactive example briefs, with five creative concepts each</li><li>Creator phone view with teleprompter and shot checklist</li><li>The claim check above, built from saved test output</li></ul></div>
    <div><h3><span class="tag"><i></i>Built, not public</span></h3><ul><li>The generation engine, tested offline on six test products</li><li>Fact labels and a claim review step</li><li>Reading a readable product page, with safe-fetch limits</li></ul></div>
    <div><h3><span class="tag"><i></i>Planned for launch</span></h3><ul><li>Accounts, saved briefs and billing</li><li>An editor with claim approvals</li><li>Word and PDF export, shareable creator links</li></ul></div>
  </div>
  <div class="lim"><h3>What the AI can and can't do</h3><ul>
    <li><b>It drafts. You decide.</b> No brief is guaranteed creator-ready, and none should go to a creator unread.</li>
    <li><b>It can get things wrong.</b> It can misread a page, invent a personal story, or state a result nobody has seen. The review step catches some of this, and in our saved runs it also missed things.</li>
    <li><b>It only knows what you give it.</b> Independent web research isn't built yet, so facts are labelled "You told us" unless they match a page you provide.</li>
    <li><b>Thin input means more flags.</b> The less you supply, the more it marks "needs confirmation" and the more generic the script can get.</li>
    <li><b>Not tested on regulated products.</b> Treat output for health, financial or similar categories as a draft for your own compliance review.</li></ul></div>
  <div class="lim"><h3>Business pages we're still preparing</h3><p style="margin:0;color:var(--mute);font-size:14.5px">Contact and support details, a privacy policy, terms of service, subscription terms and cancellation terms will be published here before accounts open. We aren't linking placeholder pages, and no sign-up or payment is possible until they exist.</p></div>
</div></section>

'''
rep('<section class="band price" id="pricing">',st+'<section class="band price" id="pricing">')

# ---------- pricing
rep('<h2>One plan. Cancel any time.</h2>\n    <p class="lede">Every new account gets one full brief free, with no card needed. Upgrade when it\'s useful.</p>','<h2>Planned pricing</h2>\n    <p class="lede">Nothing is for sale yet. This is the plan we intend to launch with, and the final terms will be published before accounts open.</p>')
rep('<div class="a"><h3><span class="tag live"><i></i>Preview</span>Works on this page today</h3>','<div class="a"><h3><span class="tag live"><i></i>Preview</span>Works on this page today</h3>')
rep('Lead hook switching across script and shots</li>','Concept switching across script, shots and phone</li>')
rep('<h3>Briefcraft Pro</h3>\n    <div><span class="amt">$9.99</span> <span style="color:#5b5e65">USD / month</span></div>','<h3>Briefcraft Pro <span class="tag" style="color:#5b5e65;background:#fff"><i></i>Planned</span></h3>\n    <div><span class="amt">$9.99</span> <span style="color:#5b5e65">USD / month, planned</span></div>')
rep('<li>30 full briefs a month</li>\n      <li>Five hooks, timed script and shot list</li>\n      <li>Source-checked product claims</li>\n      <li>Word, PDF and creator-link exports</li>\n      <li>Brand kit, templates and brief library</li>','<li>30 full briefs a month</li>\n      <li>Five hooks, timed script and shot list</li>\n      <li>Claims labelled by source, unsupported ones flagged</li>\n      <li>Word, PDF and creator-link exports</li>\n      <li>Saved briefs and a brief library</li>')
rep('<button class="btn" data-account="start">Free brief at launch</button>\n    <p class="small">First brief free when accounts open. Billed monthly through Stripe once you upgrade. Cancel from your account; you keep access until the end of the period.</p>','<button class="btn" data-account="start">What opens at launch</button>\n    <p class="small">Planned: first brief free with no card, then billed monthly through Stripe, with cancellation from your account\'s billing page and access until the end of the paid period. None of this is live, no guarantees are offered, and the published terms will govern.</p>')

# ---------- features
rep("['search','Start from a link, not a blank page','Reads your product page and public sources, links each fact to where it came from, and ends in one clear idea.',0]","['search','Start from a link, not a blank page','Reads the product page you link and the details you supply, labels where each fact came from, and ends in one clear idea. Web research is not built yet.',0]")
rep("['shield-check','Know which claims you can say','Every claim is verified, supplied by you, or marked needs confirmation. Unconfirmed claims stay out of the creator\\'s lines.',1]","['shield-check','Know which claims need a decision','Each claim is labelled verified, supplied by you, or needs confirmation. The check is automatic, so unsupported lines can slip through. See the claim check above.',1]")
rep("['download','Usage rights written down','Editable terms for organic, paid and Spark Ads, with Word and PDF export and shareable creator links.',0]","['download','Usage rights written down','A record of the terms you agree: organic or paid use, licence length and more. It is not a contract. Word and PDF export and creator links are planned.',0]")

# ---------- final CTA + footer
rep('<p class="lede">Accounts open at launch. Your first brief is free, with no card needed.</p>','<p class="lede">Accounts aren\'t open yet. The example briefs and the claim check work now.</p>')
foot='''<footer><div class="wrap">
  <div class="fcols">
    <div><a class="logo" href="#top" style="color:#f2f1ed"><i style="background:#f2f1ed"></i>Briefcraft</a>
      <p style="margin-top:12px">An early-stage product in preview. Briefcraft drafts UGC creator briefs from a product link and short description.</p>
      <p>Company details, contact, privacy policy, terms and subscription and cancellation terms will be published here before accounts open.</p></div>
    <nav aria-label="Footer"><h2>Explore</h2><ul><li><a href="#how">How it works</a></li><li><a href="#examples">Example briefs</a></li><li><a href="#claims">Claim check</a></li><li><a href="#creator">Creator view</a></li></ul></nav>
    <nav aria-label="Footer, honesty and pricing"><h2>Plainly</h2><ul><li><a href="#status">What works today</a></li><li><a href="#pricing">Planned pricing</a></li><li><a href="#faq">Questions answered</a></li></ul></nav>
  </div>
  <p class="fbase">Preview build. Accounts, generation from your own link and checkout are not live. Example briefs are curated demonstrations for fictional products. No customers, reviews or results are shown on this page, and it collects no personal data.</p>
</div></footer>'''
h=re.sub(r'<footer>.*?</footer>',lambda m:foot,h,flags=re.S)

# ---------- dialog
rep('<h3 id="acctT">Accounts aren\'t open yet</h3>','<h3 id="acctT">Accounts aren\'t open yet</h3>')
rep("dlg.showModal()","dlg.showModal()")
# ---------- script: dialog text + FAQ + claim section
a=h.index("$('#acctP').textContent=")
b=h.index("\n",a)
h=h[:a]+"$('#acctP').textContent=s?'Briefcraft is in preview, so there are no accounts to sign in to yet. Nothing on this page is saved or charged, and no personal data is collected. The examples and the claim check are fully interactive.':'Account creation, brief generation from your own link and billing aren\\'t switched on, so nothing here is saved or charged. There is no waitlist because we aren\\'t collecting personal data until a privacy policy is published. The examples and the claim check work now.';"+h[b:]

faq='''const FQ=[
['Is Briefcraft live yet?','No. This page is a preview. The example briefs, teleprompter, checklist and claim check work. Accounts, generating a brief from your own link, saved briefs and billing are not open, and nothing you do here is saved or charged.'],
['Are the example briefs real output?','No. The 30 example scripts are curated demonstrations, written by hand for fictional products to show the format. The claim check is different: its AI sentence is real saved engine output, labelled as such.'],
['How much editing will scripts need?','Expect to edit. In our latest saved test run all six test briefs finished, but only three of six scripts reached their target length, and in one comparison our own review judged none of three fresh products creator-ready. Read every script aloud, check each claim and check each shot before it goes to a creator.'],
['What happens if I give very little information?','Briefcraft works from what you supply, labels what it assumes, and marks more claims "needs confirmation". Thin input tends to give more generic scripts, so add the details a creator could actually show: parts, sizes, how it is used.'],
['Which product categories does it handle?','We have tested six products so far: a skincare serum, headphones, a chopping board, a tote bag, a travel mug and invoicing software. Other physical products and software with a product page should work in principle. We have not tested regulated categories such as supplements, medicines or financial products, so treat those drafts as input to your own compliance review.'],
['Are the scripts original?','Each brief is written fresh from your product details, using writing structures rather than copied scripts, and the engine checks against copying its own writing examples. We do not run a check against the wider internet, so we can\\'t promise that no phrase resembles another video.'],
['Where does product information come from?','What you type, and the product page you link when it can be read. Independent web research isn\\'t built yet. Each fact is labelled by origin: Verified, You told us, Hypothesis or Needs confirmation. "Verified" needs a matching quote on a page you provide.'],
['Can I trust the AI with my product information?','Trust it to draft, not to approve. It can misread details, invent a personal story or state a result nobody has seen. Facts you supply are labelled "You told us", not "Verified", so you can see what rests on your word. A person should approve every claim.'],
['What happens when the AI gets something wrong?','A review step looks for unsupported claims and invented details, flags them and tries a fix. It is not perfect. In the saved run shown in the claim check, the review described a problem correctly, but its recorded fix pointed at a different line and the claim stayed in the script. That is why claim approval by a person is part of the plan. The editor that does this opens at launch.'],
['What happens to my information?','This page has no forms, accounts or sign-up, and collects no personal data. Your theme choice is stored in your own browser. At launch, the product details you enter will be sent to an AI model provider to generate your brief. Our retention rules will be written in the privacy policy, published before accounts open.'],
['What exactly will I pay for?','Planned: one plan at $9.99 USD a month with 30 full briefs, exports and a brief library, and one full brief free with no card. This is a plan, not an offer. Nothing is for sale yet, and the published terms will govern.'],
['How will the subscription work?','Planned: monthly billing through Stripe. Subscription terms, including renewals and any taxes, will be published before accounts open.'],
['How will cancellation work?','Planned: cancel from your account\\'s billing page at any time and keep access until the end of the period you paid for. There is nothing to cancel today because nothing can be bought.'],
['What will I receive for each brief?','Planned at launch: five hooks, a timed script split into spoken lines and filming directions, a shot list, on-screen text, a filming checklist, labelled facts and claims, and a usage-rights record. Today you can see the same structure in the curated examples.'],
['How do creator handoffs work?','Planned: you send the creator a Word or PDF document, or a phone link with the script, teleprompter, shot checklist and requirements. The phone view on this page is a working preview, and shareable links open with accounts.'],
['Who do I contact if something goes wrong?','Support and contact details will be published before accounts open. We aren\\'t showing an address until someone is monitoring it.'],
['Does it handle usage rights?','It will record the terms you agree between brand and creator, such as organic or paid use, licence length and territory. It is not a contract, and no term is assumed by default.']];'''
a=h.index("const FQ=[")
b=h.index("$('#faqs').innerHTML=FQ.map")
h=h[:a]+faq+"\n"+h[b:]

# ---------- claim check JS
ck=r'''
/* ---------- claim check (saved engine output) ---------- */
{const INFO='30ml glass dropper bottle. Water-gel texture. Contains hyaluronic acid and niacinamide (4%). Fragrance-free. Use morning and night after cleansing, before moisturiser. Suitable for all skin types. Price $28.';
const CLAIM='Treated side feels hydrated, not heavy under moisturiser.';
const CK=['The product information','What the AI wrote','The claim it can\'t support','Why it needs confirmation','A safer line','The human review'];
let cs=0,alt=0,dec=-1;
const OPT=[
 {t:'The line as the AI wrote it',s:'Raw AI output',h:CLAIM+' I tap it to compare.',c:'raw',r:['bad','Blocked. It states a result before anyone has filmed it.']},
 {t:'The engine\'s own replacement wording',s:'Engine review, saved fix',h:'I tap both sides to compare how they feel.',c:'eng',r:['mid','Safe wording, but the saved fix was attached to the closing line, not to this one.']},
 {t:'A reviewer\'s edit',s:'Human review, illustration written by us',h:'Now I tap the treated side to compare how it feels under moisturiser. I\'ll tell you what I notice.',c:'hum',r:['good','Approved wording. The result stays open until the creator films it, then they say what is true.']}];
const DEC=[
 ['Keep it, and confirm with the brand','The line is held back from the creator until the brand supplies support for it. Status: needs confirmation.','mid'],
 ['Replace it with the safer line','The reviewer\'s wording goes to the creator, and the change is recorded against the claim.','good'],
 ['Remove the line','The beat is cut or rewritten. Nothing about the result reaches the creator.','good']];
const P6=()=>{switch(cs){
case 0:return `<span class="src sup">You told us · input to the saved run</span><h3>1. The original product information</h3><div class="qt"><small>Everything the customer supplied for the Lumen Daily Hydrating Serum test product</small>${esc(INFO)}</div><p>Seven facts, all supplied by the customer. Nothing here says how the serum feels, how it behaves under moisturiser or what it does to skin. Keep that in mind for the next step.</p>`;
case 1:return `<span class="src raw">Raw AI output · saved, unedited</span><h3>2. What the AI wrote</h3><p class="meta">Saved test run · 16 Dec 2026 · nvidia/nemotron-3.5-super-vl-120b-a12b · supplied information only, no web research · 130 s</p><div class="qt raw"><small>Beat 5 of 7, 24–31s</small>I press moisturiser over both sides to compare how each feels under it.</div><div class="qt raw"><small>Beat 6 of 7, 31–37s</small>${esc(CLAIM)} I tap it to compare.</div><p>This is the engine's output as saved, with no human edits.</p>`;
case 2:return `<span class="src eng">Engine review · saved, verbatim</span><h3>3. The claim it can't support</h3><div class="qt raw"><small>Beat 6 of 7, 31–37s, claim highlighted</small>Treated side <mark>feels hydrated, not heavy under moisturiser.</mark> I tap it to compare.</div><div class="qt eng"><small>The engine's own review note for this run</small>"Unsupported outcome claim that treated side feels hydrated."</div><p>The sentence describes a result. The creator hasn't filmed anything yet, so nobody knows how it feels.</p>`;
case 3:return `<h3>4. Why it needs confirmation</h3><ul class="rl"><li>${ic('info',16)}<span><b>It isn't in the supplied facts.</b> None of the seven facts describe how the serum feels or performs.</span></li><li>${ic('info',16)}<span><b>It is an outcome, not a fact.</b> Only footage can show it. If the creator says it before filming, the brand has published a result nobody observed.</span></li><li>${ic('info',16)}<span><b>Nothing is verified.</b> In this run the engine had no web research, so all seven facts carry the label "customer supplied", not "verified".</span></li><li>${ic('info',16)}<span><b>The review wasn't enough on its own.</b> It named the problem, but the fix it recorded targets the final line, beat 7, and the flagged sentence is still in the saved script.</span></li></ul><p style="margin-top:12px">That last point is the reason a person signs off.</p>`;
case 4:{const o=OPT[alt];return `<span class="src ${o.c}">${o.s}</span><h3>5. A safer line</h3><p>Choose a version to see how it reads and where it stands.</p><div class="opts" role="group" aria-label="Versions of the line">${OPT.map((x,i)=>`<button data-alt="${i}" aria-pressed="${i==alt}">${x.t}<small>${x.s}</small></button>`).join('')}</div><div class="qt ${o.c}"><small>Beat 6, 31–37s</small>${esc(o.h)}</div><div class="res ${o.r[0]}">${esc(o.r[1])}</div>`}
default:{const d=DEC[dec];return `<span class="src hum">Human review · illustration</span><h3>6. The human review</h3><p>A reviewer works through the claims in the brief. For this one, they decide:</p><div class="opts" role="group" aria-label="Reviewer decision">${DEC.map((x,i)=>`<button data-dec="${i}" aria-pressed="${i==dec}">${x[0]}</button>`).join('')}</div>${d?`<div class="res ${d[2]}">${esc(d[1])}</div>`:'<div class="res mid">Pick a decision to see what happens next.</div>'}<p style="margin:14px 0 6px" class="k"><b>Other things a reviewer would check in the same run</b></p><ul class="rl"><li>${ic('info',16)}<span>"My skin feels tight before moisturiser": a personal experience the product information never mentions. The saved review did not flag it.</span></li><li>${ic('info',16)}<span>"For all skin types": supplied by the customer and labelled that way, but an absolute claim worth asking the brand to support.</span></li><li>${ic('info',16)}<span>The closing call to action: the review flagged it for naming a destination the customer never supplied.</span></li></ul><p class="meta" style="margin-top:12px">The editor with claim approvals is planned for launch. Today this review is done by hand on saved output. The reviewer's wording above was written by us, not by a customer.</p>`}}};
function ckRender(f){$('#ckSteps').innerHTML=CK.map((t,i)=>`<button role="tab" data-k="${i}" aria-selected="${i==cs}" tabindex="${i==cs?0:-1}"><span class="n">${i+1}</span>${t}</button>`).join('');
 $('#ckMain').innerHTML=P6()+`<div class="ckn"><button data-n="-1" ${cs==0?'disabled':''}>Back</button><button data-n="1" ${cs==5?'disabled':''}>Next</button></div>`;if(f)$('#ckSteps [aria-selected=true]').focus({preventScroll:true})}
ckRender();
$('#ckSteps').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){cs=+b.dataset.k;ckRender(true)}});
$('#ckSteps').addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();cs=(cs+d+6)%6;ckRender(true)}});
$('#ckMain').addEventListener('click',e=>{const a=e.target.closest('[data-alt]'),d=e.target.closest('[data-dec]'),n=e.target.closest('[data-n]');
 if(a){alt=+a.dataset.alt;ckRender();$('#ckMain [data-alt="'+alt+'"]').focus({preventScroll:true})}
 else if(d){dec=+d.dataset.dec;ckRender();$('#ckMain [data-dec="'+dec+'"]').focus({preventScroll:true})}
 else if(n){cs=Math.max(0,Math.min(5,cs+ +n.dataset.n));ckRender();$('#ckSteps [aria-selected=true]').scrollIntoView({block:'nearest'})}});
}
'''
a=h.index("/* ---------- features + faq")
h=h[:a]+ck+"\n"+h[a:]
open(p,'w').write(h)
print('ok')
