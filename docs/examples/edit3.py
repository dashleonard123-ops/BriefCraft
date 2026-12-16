R=[
# hooks
("B(0,3,`Will this serum pill under my moisturiser?`","B(0,3,`I'm betting this serum won't pill under moisturiser.`"),
("Pilling is when products ball up into little crumbs. My call: it won't. I could be wrong.","Pilling is when products ball up into little crumbs. It's a bet, so I could be wrong, and you'll see either way."),
("`Pill, or no pill?`),","`The bet: no pilling`),"),
("B(0,3,`Can one dropper cover my whole face?`","B(0,3,`One dropper. Whole face. No refills.`"),
("`One dropper. Whole face?`),","`Can one dropper do it?`),"),
("B(0,3,`Water-gel. What does that actually feel like?`","B(0,3,`Is water-gel closer to cream or oil?`"),
("chip:`Water-gel, explained`","chip:`Cream or oil?`"),
("`Cream sits on top. Oil spreads and stays slippery. And this one...`","`Cream first. Now the oil. Slowly, thumb and finger. And now this one.`"),
("B(0,3,`How many commutes is thirty hours of battery?`","B(0,3,`Thirty hours of battery. Let's turn that into commutes.`"),
("B(0,3,`Will the case fit in my jacket pocket?`","B(0,3,`This case needs to fit my jacket pocket.`"),
("B(0,3,`What does relaxed fit actually look like on a person?`","B(0,3,`What does relaxed fit look like on a person?`"),
("B(0,3,`This is what your client sees when you send an invoice.`","B(0,3,`Here's what your client sees when you invoice them.`"),
("B(0,3,`Test an invoice app without risking a real client. Three steps.`","B(0,3,`Test an invoice app without risking a client.`"),
("B(0,3,`Why are there ties in the corners of a duvet cover?`","B(0,3,`Why do duvet covers have ties in the corners?`"),
("B(0,3,`Measure your duvet before you order a duvet cover.`","B(0,3,`Measure your duvet before you buy a cover.`"),
("B(0,3,`Oat, sage or clay? Pick one before I show mine.`","B(0,3,`Oat, sage or clay? Pick before I show mine.`"),
# body fixes
("Noise cancelling off. I hear the fridge, the traffic, the neighbours. Ticks in Off.","Noise cancelling off. I hear [sound one], [sound two], [sound three]. Ticks in Off."),
("`The traffic is quieter, the fridge is still there. That's the score.`","`[Sound two] is quieter, [sound one] is still there. That's the score.`"),
("Listening for the engine, the voices, the speaker.","Listening for the engines, the voices, the speaker."),
("B(16,23,`...`","B(16,23,`Okay. First impression.`"),
("`Oat is [what you see]. Sage is [what you see]. Clay is [what you see]. Which one goes with your room?`","`Same wall, same light. Oat. Sage. Clay. Decide as I go.`"),
("`Hold each against a wall or the bed. For colours you don't have, hold the phone to the wall.`","`Hold each colour against the same wall, a few seconds each. For colours you don't have, hold the phone with the product page against the wall and say so.`"),
]
for f in ['concepts-a.js','concepts-b.js']:
    t=open(f).read()
    for a,b in R:
        n=t.count(a)
        if n==1: t=t.replace(a,b)
        elif n>1: print('MULTI',a[:60])
    open(f,'w').write(t)
allt=open('concepts-a.js').read()+open('concepts-b.js').read()
for a,b in R:
    if a not in allt and b not in allt: print('LOST',a[:60])
    if a in allt: print('NOT APPLIED',a[:60])
