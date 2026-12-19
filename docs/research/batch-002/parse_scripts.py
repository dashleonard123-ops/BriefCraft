import re,json
t=open('/tmp/gen/b2/scripts.txt').read()
pages=t.split('\f'); hs={}
for p in pages:
    m=re.search(r'(BC-UGC-\d{3})',p)
    if m: hs.setdefault(m.group(1),[]).append(p)
def clean(s): return re.sub(r'\s+',' ',s).strip()
def sect(text,start,end):
    a=text.find(start)
    if a<0: return ''
    a+=len(start); b=text.find(end,a) if end else len(text)
    return text[a:b if b>0 else len(text)]
out=[]
for hid,(p1,p2) in sorted(hs.items()):
    m=re.search(r'FICTIONAL CONCEPT\s*/\s*(\d+) SECONDS\s+(.+?)\n\s+(.+?)\n',p1)
    secs=int(m.group(1)); product=clean(m.group(2)); first=clean(m.group(3))
    assumptions=clean(sect(p1,'PRODUCT ASSUMPTIONS             /   VERIFY FIRST','VIEWER AND OBJECTIVE'))
    viewer=clean(sect(p1,'VIEWER AND OBJECTIVE','WHY CHOOSE THE FIRST HOOK'))
    why=clean(sect(p1,'WHY CHOOSE THE FIRST HOOK','Take'))
    hooks=[]; pick=0
    for ln in sect(p1,'Opening options        /     use one only','FULL SPOKEN TAKE').splitlines():
        mm=re.match(r'\s*(\d\d)\s+(Pick\s+)?(.+)$',ln)
        if mm:
            if mm.group(2): pick=len(hooks)+1
            hooks.append(clean(mm.group(3)))
    spoken=clean(sect(p1,'WORDS\n','COMMERCIAL CLOSE')) if 'WORDS\n' in p1 else ''
    mw=re.search(r'FULL SPOKEN TAKE\s*/\s*(\d+) WORDS',p1); words=int(mw.group(1))
    spoken=clean(p1[mw.end():p1.find('COMMERCIAL CLOSE')])
    close=clean(sect(p1,'COMMERCIAL CLOSE','Use the close only'))
    insp=re.search(r'INSPIRATION AND DIFFERENCE\s*/\s*(S\d+V)\s+(.+?)RELATED TECHNIQUES',p1,re.S)
    related=re.findall(r'BC-[A-Z]{2}-\d{3}',sect(p1,'RELATED TECHNIQUES TO TEST SEPARATELY','Original creator handoffs'))
    # production table
    hdr=[l for l in p2.splitlines() if 'Spoken line' in l and 'Overlay' in l][0]
    c1=hdr.index('Spoken line'); c2=hdr.index('Phone, action'); c3=hdr.index('Overlay')
    body=p2[p2.index(hdr)+len(hdr):p2.index('SET AND PERFORMANCE')]
    rows=[]
    for ln in body.splitlines():
        if not ln.strip(): continue
        mt=re.match(r'\s*(\d+[–-]\d+)\s',ln)
        cols=[clean(ln[:c1]),clean(ln[c1:c2]),clean(ln[c2:c3]),clean(ln[c3:])]
        if mt: rows.append(cols)
        elif rows:
            for i in range(4):
                if cols[i]: rows[-1][i]=(rows[-1][i]+' '+cols[i]).strip()
    filming=[dict(seconds=r[0],spoken=r[1],picture=r[2],onScreen=r[3]) for r in rows]
    setp=clean(sect(p2,'SET AND PERFORMANCE','EDITING AND PACE'))
    edit=clean(sect(p2,'EDITING AND PACE','RELEASE CHECKLIST'))
    fail=re.search(r'EDITING AND PACE.*?\n\n\s{3,}(.+?)\n\nRELEASE CHECKLIST',p2,re.S)
    failure=clean(fail.group(1)) if fail else ''
    edit=clean(re.sub(r'\n\s{3,}.+$','',sect(p2,'EDITING AND PACE','RELEASE CHECKLIST').strip()))
    release=clean(sect(p2,'RELEASE CHECKLIST','Original creator handoffs'))
    out.append(dict(id=hid,product=product+' — '+first,description=assumptions,audience=viewer,psychology=why,hooks=hooks,recommendedHook=pick,plannedSeconds=secs,script=spoken,lineage=related,sourceAd=insp.group(1),filming=filming,camera=setp,edit=edit,verification=release,closing=close,plannedWords=words,inspiration=clean(insp.group(2)),failureLine=failure))
    r=out[-1]; wc=len(r['script'].split())
    print(hid,r['product'][:40],'| hooks',len(hooks),'pick',pick,'| words',words,wc,'| rows',len(filming),'| rel',related,'| fail',failure[:50])
json.dump({"schemaVersion":"1.0.0","batchId":"BC-BATCH-002","kind":"exemplars","note":"Fictional creator handoffs transcribed from BriefCraft-002-Scripts.pdf by a script (docs/research/batch-002/parse_scripts.py). Products, copy and footage are invented. The PDF states that each exercise is separate from benchmarks and is not approved advertising. They are never shown to a model and are not teaching examples.","sourceFile":"docs/research/batch-002/BriefCraft-002-Scripts.pdf","disclosure":"Confirm the real variant and approved use, permissions, paid disclosure, result and CTA.","exemplars":out},open('/home/user/briefcraft/src/engine/research/exemplars/BC-BATCH-002.json','w'),indent=1,ensure_ascii=False)
