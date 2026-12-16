import re
R=[
# skin0
("Pilling is when products ball up into little crumbs. My call: it won't. I could be wrong, and you'll see either way.","Pilling is when products ball up into little crumbs. My call: it won't. I could be wrong."),
("Now the moisturiser on top. I'll rub in circles for a few seconds, to really try to make it ball up.","Now the moisturiser on top. I'll rub in circles, to really try to make it ball up."),
("Try the rub test on your own routine and tell me what happens.","Try the rub test on your own routine. Tell me what happens."),
# skin1
("It's on plenty of ingredient lists. Some people avoid it, some don't mind. Worth knowing either way.","It's on plenty of ingredient lists. Some people avoid it, some don't mind."),
("Those are the page's numbers, so I'll use them.","Those are its numbers, so I'll use them."),
# skin4
("That's my left hand. My right gets the opposite, just to see.","That's my left hand. The right gets the opposite."),
("Check it there before you copy me.","Check it there first."),
("Okay. I'm going to touch each one, and I'll say what I actually notice.","Okay. I'll touch each one and say what I notice."),
# tech0
("I'll test both and say what I hear.","I'll test both."),
("If I can follow it, I'll say so. If I can't, I'll say that too.","If I can follow it, I'll say so. If not, I'll say that too."),
("Noise cancelling on. I'm listening for the engine, the voices, the speaker.","Noise cancelling on. Listening for the engine, the voices, the speaker."),
# tech1
("A phone mic only records what's outside the headphones. So with the Aero ANC pair, a scorecard. Three sounds.","A phone mic only records what's outside the Aero ANC headphones. So: a scorecard. Three sounds."),
("Do this in a shop before you buy any pair. Three sounds, off, on. Your ears, not mine.","Do this in a shop before you buy any pair. Three sounds, off, on."),
("Noise cancelling off. I can hear the fridge","Noise cancelling off. I hear the fridge"),
# tech2
("The page says they connect to two devices at once. I'll count every tap, and say if I need settings.","The page says they connect to two devices at once. I'll count every tap."),
("Podcast on the phone. Listening. Count: zero.","Podcast on the phone. Count: zero."),
("Try that count on any pair that says it connects to two devices. It's a hundred and forty-nine dollars here.","Try that count on any pair that says two devices at once. It's a hundred and forty-nine dollars here."),
# tech3
("forty with it off. That's their number. I haven't tested it.","forty off. I haven't tested that."),
("gives about four hours. Another number I haven't tested.","gives about four hours. Also untested."),
# tech4
("Whether that fits a pocket depends on the pocket, so here's mine.","Whether that fits depends on the pocket, so here's mine."),
("For scale, here it is next to my phone.","For scale, next to my phone."),
("Try the case in your own jacket before you buy.","Try the case in your own jacket."),
# cloth2
("So this is one person in one size, not a rule.","One person, one size, not a rule."),
("Front. Side. Arms up, so you can see how much room there is in the shoulders and the sleeves.","Front. Side. Arms up, to see the room in the shoulders and sleeves."),
("If you're not sure of your size, check the page's size guide against something you already wear.","Not sure of your size? Check the page's size guide against something you own."),
# cloth4
("Two words. Twill is the weave. Look for the diagonal lines running corner to corner. Jeans have it too, so find it on yours.","Two words. Twill is the weave: look for diagonal lines running corner to corner. Jeans have it too."),
("Brushed is a finish. The surface gets brushed, so it's raised a little. Rub your thumb across it and tell me what you feel.","Brushed is a finish: the surface is brushed so it's slightly raised. Rub your thumb across it. What do you feel?"),
("find the diagonal. Read the labels you own tonight.","find the diagonal. Check the labels you own."),
# food0
("It's concentrate, so it's not a straight pour. I'll pour what looks right, no measuring. Then we check the label.","It's concentrate, so it's not a straight pour. I'll pour what looks right, no measuring. Then the label."),
("The label says one part concentrate to three parts water. This small cup is one part. Let's see how close I was.","The label says one part concentrate to three parts water. This small cup is one part."),
("Guess before you read the label, then tell me how far off you were.","Guess before you read the label. Tell me how far off you were."),
# food1
("Fourteen dollars for five hundred millilitres. The label says one part concentrate to three parts water. So a quarter of each glass is concentrate.","Fourteen dollars for five hundred millilitres. The label says one part concentrate, three parts water. So a quarter of each glass is concentrate."),
("First, how big is my glass? I filled it with water and poured it into this jug. It holds [your number] millilitres.","First, my glass. I filled it with water and poured it into this jug. It holds [number] millilitres."),
("That's concentrate only. Do your own glass, then compare it with what you pay now.","That's concentrate only. Do your own glass, then compare."),
# food3
("This is the Fernhill concentrate. The label says keep it refrigerated, and use it within fourteen days of opening. So the clock starts when you open it.","This is the Fernhill concentrate. The label says keep it refrigerated, and use within fourteen days of opening. So the clock starts when you open it."),
("Tape on the front, where you'll see it when you open the fridge.","Tape on the front, where you'll see it."),
# soft0
("I made this in Tallyline a minute ago, with a made-up client. Let's see it the way a client would.","I made this in Tallyline with a made-up client. Let's see it the way a client would."),
# soft2
("Tallyline lists all three: sending from a template, a payment link for card or bank transfer, and scheduled reminders. That's the page, not me testing every part.","Tallyline lists all three: sending from a template, a payment link for card or bank transfer, and scheduled reminders. That's the page, not a full test."),
("If chasing payments is the hard part, there's a free trial, fourteen days, no card. Test it on a fake invoice first.","If chasing payments is the hard part, there's a fourteen-day free trial, no card. Test it on a fake invoice."),
# soft3
("If the awkward email is the part you hate, find this setting in any tool you try.","If the awkward email is the part you hate, find this setting in any tool."),
# soft4
("Two: make a client that's you. Your own email, a made-up name. One invoice, one line, one dollar.","Two: make a client that's you. Your own email, a made-up name. One invoice, one line."),
("The price listed is twelve dollars a month. If step three feels clunky, that's your answer.","The price listed is twelve dollars a month. If step three feels clunky, that's your answer."),
("One: start the free trial. This is Tallyline, and the page says fourteen days, no card needed.","One: start the free trial. This is Tallyline. The page says fourteen days, no card needed."),
# home1
("This is Haven's linen duvet cover. The idea is that linen is a creased mess. So: ten seconds in my fist, then let go.","This is Haven's linen duvet cover. The idea is that linen is a creased mess. So: ten seconds in my fist."),
("It says nothing about creases, so I won't either.","It says nothing about creases, so I won't either."),
# home3
("That's the whole menu, so you need to know which one your duvet is.","That's the whole menu, so know which one your duvet is."),
("There's a label sewn into the duvet. Mine says [your size]. I'll measure it anyway, so I've got a number to compare.","The duvet has a label. Mine says [size]. I'll measure it anyway, for a number to compare."),
("Then open the product page and put the page's numbers next to yours. If they don't match, don't guess. Ask the brand.","Then put the product page's numbers next to yours. If they don't match, don't guess. Ask the brand."),
]
for f in ['concepts-a.js','concepts-b.js']:
    t=open(f).read()
    for a,b in R:
        a2=a.replace("'","'")
        if t.count(a2)==1: t=t.replace(a2,b)
        elif t.count(a2)>1: print('MULTI',a[:50])
    open(f,'w').write(t)
