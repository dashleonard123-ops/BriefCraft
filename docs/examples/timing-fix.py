R=[
("`The Marlow overshirt has two chest pockets and a button front. That's from the page. It doesn't say what goes in them, so I'll find out. My guess: keys yes, wallet yes, phone maybe.`","`The Marlow overshirt has two chest pockets. The page doesn't say what fits, so I'll find out. My guess: keys yes, phone maybe.`"),
("`Transparency on. Now the announcement. If I can follow it, I'll say so. If not, I'll say that too.`","`Transparency on. Now the announcement. If I can follow it, I'll say so.`"),
("`I could make out the announcement. That's one platform on one day, so test it where you ride.`","`I could follow it. One platform, one day, so test it where you ride.`"),
("`I couldn't follow it. Test that before you rely on it.`","`I couldn't follow it. Test that before you rely on it.`"),
("`Now noise cancelling on. Same room, same sounds. I tick what I can still hear.`","`Noise cancelling on. Same sounds. I tick what I still hear.`"),
("`I still hear all three. So I can't tell you it did anything in this room.`","`I still hear all three. I can't say it did anything here.`"),
("`It's [temperature] out right now. The Marlow overshirt is brushed cotton twill, not a coat. So I'll tell you what I feel, not what it's meant to do.`","`It's [temperature] out. This Marlow overshirt is brushed cotton twill, not a coat, so I'll just say what I feel.`"),
("`This is the Fernhill concentrate. The label says keep it refrigerated, and use within fourteen days of opening. So the clock starts when you open it.`","`This is the Fernhill concentrate. The label says keep it refrigerated and use within fourteen days of opening. The clock starts when you open it.`"),
("`The page says clients pay by card or bank transfer from a payment link. I'll open the link and look for both.`","`Clients pay by card or bank transfer from a link, says the page. I'll look for both.`"),
("`I can only see [which one]. I'd check settings before promising both.`","`I only see [which one]. I'd check settings first.`"),
("`Stopwatch running. This is Tallyline, the invoicing app. I'm starting from a template, with a made-up client, so there are no real names on screen.`","`Stopwatch running. This is Tallyline. I'm starting from a template, with a made-up client.`"),
("`If the awkward email is the part you hate, find this setting in any tool.`","`Hate the awkward email? Find this setting in any tool.`"),
("`It looks [warmer / greyer / darker] under the lamp. My camera adjusts too, so trust your eyes more than my video.`","`It looks [warmer / greyer / darker] under the lamp. My camera adjusts, so trust your eyes.`"),
("`It looks about the same to me. My camera adjusts, so check it in your own room.`","`About the same to me. My camera adjusts, so check your own room.`"),
]
for f in ['concepts-a.js','concepts-b.js']:
    t=open(f).read()
    for a,b in R:
        if t.count(a)==1: t=t.replace(a,b)
    open(f,'w').write(t)
allt=open('concepts-a.js').read()+open('concepts-b.js').read()
print([a[:40] for a,b in R if a!=b and a in allt])
