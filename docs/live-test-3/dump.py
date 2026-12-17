import json,sys
def dump(id):
    d=f'/home/user/briefcraft/docs/live-test-3/{id}/'
    s=json.load(open(d+'summary.json')); inp=json.load(open(d+'input.json'))
    b=json.load(open(d+'brief.json')); c=json.load(open(d+'calls.json'))
    o=[]
    P=o.append
    P(f"# {id}"); P(f"Source: {inp['source']}"); P("Input: "+json.dumps(inp['input'],ensure_ascii=False))
    P(f"Wall {s['wall_s']}s, calls {s['model_calls']}, in {s['prompt_tokens']}, out {s['completion_tokens']}, completed {s['completed']}, ready {s.get('ready')}")
    P("Stages: "+json.dumps({k:{kk:v.get(kk) for kk in ('attempts','ok','prompt_tokens','completion_tokens','ms','error')} for k,v in b['meta']['stages'].items()}))
    if b.get('product'): P("PRODUCT: "+json.dumps(b['product'],ensure_ascii=False))
    P("EVIDENCE:"); [P(f"  {e['id']} [{e['label']}] {e['fact']}  | \"{e['excerpt']}\"") for e in b.get('evidence',[])]
    P("ASSUMPTIONS: "+json.dumps(b.get('assumptions'),ensure_ascii=False))
    v=b['meta'].get('v2',{})
    P("SIGNALS: "+json.dumps(v.get('signals'))); P("FRAMEWORKS OFFERED: "+json.dumps(v.get('frameworks_offered'))); P("LESSONS OFFERED: "+json.dumps(v.get('lessons_offered'))); P("DERIVED: "+json.dumps([ (d['statement'],d['qualifications']) for d in v.get('derived',[])],ensure_ascii=False))
    for k in v:
        if k.endswith('_unresolved'): P(k+": "+json.dumps(v[k],ensure_ascii=False))
    if b.get('concept'):
        P("CONCEPTS:")
        for cc in [b['concept']]+b.get('alternates',[]): P("  "+("[SELECTED] " if cc['id']==b['concept']['id'] else "")+json.dumps(cc,ensure_ascii=False))
    P("HOOKS SHIPPED:"); [P(f"  {i+1}. {h['says']}  | camera: {h['camera']} | on-screen: {h['on_screen_text']} | angle {h['angle']}") for i,h in enumerate(b.get('hooks',[]))]
    P("HOOKS REJECTED: "+json.dumps(v.get('rejected_hooks'),ensure_ascii=False))
    if b.get('script'):
        P("SCRIPT:"); [P(f"  {x['start']}-{x['end']}s [{x['purpose']}/{x['delivery']}] SAYS: {x['says']!r} | CAMERA: {x['camera']} | ON-SCREEN: {x['on_screen_text']} | NOTES: {x['delivery_notes']}") for x in b['script']['beats']]
        P("SHOTS:"); [P(f"  {x['n']} {x['timestamp']} {x['purpose']} | {x['framing']} | {x['action']} | place: {x['product_placement']} | props {x['props']} | audio {x['audio']}") for x in b['shots']]
        P("CHECKLIST: "+json.dumps(b['filming_checklist'],ensure_ascii=False))
        P("CLAIMS: "+json.dumps(b['claims'],ensure_ascii=False))
        P("GUIDANCE: "+json.dumps(b['creator_guidance'],ensure_ascii=False,indent=1))
        P("COMPLIANCE: "+json.dumps(b['compliance'],ensure_ascii=False))
    P("STRATEGY/AUDIENCE: "+json.dumps({'audience':b.get('audience'),'strategy':b.get('strategy'),'tests':b.get('testing_recommendations')},ensure_ascii=False))
    P("FLAGS: "+json.dumps([(f['code'],f['severity'],f['target'],f['text']) for f in v.get('flags',[])],ensure_ascii=False))
    P("CRITIC: "+json.dumps(v.get('critic'),ensure_ascii=False))
    P("READY: "+str(b['meta'].get('creator_ready'))+" BLOCKERS: "+json.dumps(b['meta'].get('blockers'),ensure_ascii=False)+" RECOMMENDED: "+str(b['meta'].get('recommended_duration_s')))
    P("WARNINGS: "+json.dumps(b['meta']['warnings'],ensure_ascii=False))
    return "\n".join(o)
for i in sys.argv[1:]:
    open(f'/tmp/claude-0/s/398360834970/scratchpad/eval3/{i}.txt','w').write(dump(i))
