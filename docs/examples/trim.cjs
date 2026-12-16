const fs=require('fs');
const R=[
// skin0
['dur:36,li:`Window light, left`,ck:`Invite a result`','dur:40,li:`Window light, left`,ck:`Invite a result`'],
['B(0,3,`Will this serum pill under my moisturiser?`','B(0,3,`Will this serum pill under my moisturiser?`'],
['B(3,10,`Pilling is when products ball up into little crumbs on your skin. My call before we start: it won\'t. I could be wrong, and you\'ll see it either way.`','B(3,11,`Pilling is when products ball up into little crumbs. My call: it won\'t. I could be wrong, and you\'ll see either way.`'],
['B(10,18,`This is the Lumen Daily Hydrating Serum, a water-gel. Cleansed face, one dropper, pat it in. Nothing else yet.`','B(11,19,`This is the Lumen Daily Hydrating Serum. Cleansed face, one dropper, pat it in. Nothing else yet.`'],
['B(18,26,`Now the moisturiser on top. And I\'m going to rub in circles for a few seconds, to really try to make it ball up.`','B(19,28,`Now the moisturiser on top. I\'ll rub in circles for a few seconds, to really try to make it ball up.`'],
['B(26,33,`So. Here\'s what happened.`','B(28,36,`So. Here\'s what happened.`'],
['`Nothing balled up. That\'s one test on my skin, so don\'t take it as a promise.`','`Nothing balled up. That\'s one test on my skin, not a promise.`'],
['`It balled up. I called it wrong, and that\'s what you\'re looking at.`','`It balled up. I called it wrong.`'],
['B(33,36,`Try the rub test with your own routine and tell me what happens.`','B(36,40,`Try the rub test on your own routine and tell me what happens.`'],
// skin1
['dur:32,li:`Window light, left`,ck:`Check your own`','dur:34,li:`Window light, left`,ck:`Check your own`'],
['B(3,11,`It sits on plenty of ingredient lists. Some people avoid it, some don\'t mind. Either way, it\'s worth knowing before it goes on your face.`','B(3,11,`It\'s on plenty of ingredient lists. Some people avoid it, some don\'t mind. Worth knowing either way.`'],
['B(11,20,`Now the Lumen serum. The page says fragrance-free, so I\'m checking the bottle too, line by line.`','B(11,21,`Now the Lumen serum. The page says fragrance-free, so I\'m checking the bottle too.`'],
['`I don\'t see it anywhere on the list. That matches the page.`','`I don\'t see it on the list. That matches the page.`'],
['`I can\'t tell from this label, so I\'d ask the brand before calling it fragrance-free.`','`I can\'t tell from this label, so I\'d ask the brand first.`'],
['B(20,27,`The page also lists hyaluronic acid and four percent niacinamide. Those are the numbers on the page, so those are the numbers I\'ll say.`','B(21,28,`The page also lists hyaluronic acid and four percent niacinamide. Those are the page\'s numbers, so I\'ll use them.`'],
['B(27,32,`Read the back before the front. Check yours tonight, then check this one\'s page.`','B(28,34,`Read the back before the front. Check yours tonight.`'],
// skin2
['`Here\'s the rule. One dropper, filled once, no going back for more. Forehead, cheeks, nose, chin.`','`The rule: one dropper, filled once, no refills. Forehead, cheeks, nose, chin.`'],
['`Dots first. Forehead, both cheeks, chin. Then I\'ll pat it in, and we\'ll see if I run out before I get to my nose.`','`Dots first. Forehead, cheeks, chin. Then I pat it in and see if I run out.`'],
['`Still a little left in the dropper. For me, one dropper covered it. Your dropper might fill differently.`','`A little left in the dropper. For me, one dropper covered it.`'],
['`It ran out before I got to the chin. So I\'d need a second dropper, and that\'s worth knowing.`','`It ran out before the chin. So I\'d need a second dropper.`'],
['`It\'s thirty millilitres in the bottle. I\'m not going to guess how long that lasts. That depends on your dropper.`','`It\'s thirty millilitres in the bottle. How long that lasts depends on you, so I won\'t guess.`'],
// skin4
['`The page says serum goes after cleansing and before moisturiser. So that\'s my left hand. My right gets it the other way round, just to see.`','`The page says serum goes after cleansing, before moisturiser. That\'s my left hand. My right gets the opposite, just to see.`'],
['`That\'s one test on two hands. The order on the page is cleanse, serum, moisturiser. Check it there before you copy me.`','`That\'s one test on two hands. The page says cleanse, serum, moisturiser. Check it there before you copy me.`'],
// tech0
['`These are the Aero ANC headphones. Two modes: noise cancelling and transparency. I\'ll test both, and I\'ll say what I actually hear.`','`These are the Aero ANC headphones. Two modes: noise cancelling and transparency. I\'ll test both and say what I hear.`'],
['`They fold into a hard case, and they\'re a hundred and forty-nine dollars. Whatever pair you try, test the announcement first.`','`They\'re a hundred and forty-nine dollars. Whatever pair you try, test the announcement first.`'],
// tech1
['`A phone mic only records what\'s outside the headphones. So with the Aero ANC pair I\'ll use a scorecard. Three sounds, three ticks.`','`A phone mic only records what\'s outside the headphones. So with the Aero ANC pair, a scorecard. Three sounds.`'],
['`Noise cancelling off. I can hear the fridge, the traffic, the neighbours. Ticks in the Off column.`','`Noise cancelling off. I can hear the fridge, the traffic, the neighbours. Ticks in Off.`'],
// tech2
['`That was [your number] taps and clicks, and I never opened settings.`','`That was [your number] taps and clicks, and I didn\'t open settings.`'],
['`These are the Aero ANC headphones. The page says they connect to two devices at once. I\'ll count every tap and click, and I\'ll say if I have to open settings.`','`These are the Aero ANC headphones. The page says they connect to two devices at once. I\'ll count every tap, and say if I need settings.`'],
// tech3
['`Put your own commute in the sum before you decide. The Aero ANC headphones are a hundred and forty-nine dollars.`','`Put your own commute in the sum. The Aero ANC headphones are a hundred and forty-nine dollars.`'],
['`So here\'s the sum. Thirty hours divided by your daily time. Say it\'s an hour each way: that\'s two hours a day. Fifteen days.`','`The sum: thirty hours divided by your daily time. An hour each way is two hours a day. Fifteen days.`'],
// tech4
['dur:30,li:`Daylight`,ck:`Measure before you buy`','dur:34,li:`Daylight`,ck:`Measure before you buy`'],
['B(21,30,`These are the Aero ANC headphones, a hundred and forty-nine dollars. Take your own jacket to wherever you\'re buying and try the case.`,`Hold the jacket and the case.`','B(21,34,`These are the Aero ANC headphones, a hundred and forty-nine dollars. Take your own jacket and try the case before you buy.`,`Hold the jacket and the case.`'],
// food1
['B(0,3,`What does one glass of this cost? Let me do the maths.`','B(0,3,`What does one glass of this cost? Maths time.`'],
['`Fourteen dollars for five hundred millilitres. The label says one part concentrate to three parts water. So a quarter of every glass is the concentrate.`','`Fourteen dollars for five hundred millilitres. The label says one part concentrate to three parts water. So a quarter of each glass is concentrate.`'],
['`A quarter of that is [your number]. Five hundred divided by that is [your number] glasses. Fourteen dollars divided by that is [your price] a glass.`','`A quarter of that is [number]. Five hundred divided by that is [number] glasses. Fourteen dollars divided by that is [price] a glass.`'],
['`That\'s the concentrate only, before ice or milk. Do your own glass, then compare it with what you pay now.`','`That\'s concentrate only. Do your own glass, then compare it with what you pay now.`'],
// soft0
['dur:36,li:`Soft desk light`,ck:`Check your own`','dur:40,li:`Soft desk light`,ck:`Check your own`'],
['B(3,11,`I made this a minute ago in Tallyline, with a made-up client. Let\'s see how it looks to someone who has to pay it.`','B(3,11,`I made this in Tallyline a minute ago, with a made-up client. Let\'s see it the way a client would.`'],
['B(11,20,`The page says clients can pay by card or bank transfer from a payment link. So I\'ll open the link on this phone and look for both.`','B(11,21,`The page says clients pay by card or bank transfer from a payment link. I\'ll open the link and look for both.`'],
['B(20,29,`No real payment, obviously. It\'s all test data.`','B(21,31,`No real payment. It\'s all test data.`'],
['B(29,36,`If you send invoices, open your own payment link on a second phone once. It\'s the easiest way to know what your client sees.`','B(31,40,`If you send invoices, open your own payment link on a second phone once. That\'s how you know what they see.`'],
['`I can only see [which one]. I\'d check the account settings before promising your clients both.`','`I can only see [which one]. I\'d check settings before promising both.`'],
// soft2
['`A spreadsheet makes the invoice. It doesn\'t send it, collect the payment or remind anyone, not by itself. That\'s three jobs after the invoice exists.`','`A spreadsheet makes the invoice. It doesn\'t send it, collect payment or remind anyone by itself. Three jobs.`'],
['`Tallyline does all three. It sends from a template. Clients pay from a payment link by card or bank transfer. And it can schedule payment reminders. That\'s the page, not me testing every part.`','`Tallyline lists all three: sending from a template, a payment link for card or bank transfer, and scheduled reminders. That\'s the page, not me testing every part.`'],
['`So is it worth twelve dollars a month? Honestly, if you send a couple of invoices a month, the spreadsheet might be enough.`','`Worth twelve dollars a month? If you send a couple of invoices a month, the spreadsheet might be enough.`'],
// soft3
['`I\'m setting this up with a made-up client and a test invoice. The page says Tallyline can schedule automatic payment reminders, so let\'s look.`','`Made-up client, test invoice. The page says Tallyline can schedule automatic payment reminders, so let\'s look.`'],
['`I can\'t show you a late client without waiting, so I won\'t pretend. What I can show is that the reminder is scheduled before I need it.`','`I can\'t show you a late client without waiting, so I won\'t pretend. I can show the reminder is scheduled.`'],
// home1
['dur:32,li:`Window light, side`,ck:`Try the test`','dur:36,li:`Window light, side`,ck:`Try the test`'],
['`This is Haven\'s linen duvet cover. The idea is that linen is always creased. So: ten seconds scrunched in my fist, then let go.`','`This is Haven\'s linen duvet cover. The idea is that linen is a creased mess. So: ten seconds in my fist, then let go.`'],
['`The page says one hundred percent European flax linen, pre-washed. It doesn\'t say anything about creases, so I\'m not going to either, until you\'ve seen it.`','`The page says one hundred percent European flax linen, pre-washed. It says nothing about creases, so I won\'t either.`'],
['B(11,20,`The page','B(11,21,`The page'],
['B(20,27,`So here it is, ten seconds later.`','B(21,29,`So here it is, ten seconds later.`'],
['B(27,32,`Try it on whatever linen you own. Fist, ten seconds, let go.`','B(29,36,`Try it on whatever linen you own. Fist, ten seconds, let go.`'],
// home2
['dur:34,li:`Window light, side`,ck:`Check the detail`','dur:38,li:`Window light, side`,ck:`Check the detail`'],
['`The page says the ties in the corners hold the duvet in place. So the question is how well. I\'ll tie one corner and leave the other loose, then give it a shake.`','`The page says the corner ties hold the duvet. So how well? I\'ll tie one corner, leave the other loose, and shake.`'],
['B(12,21,`Now the shake test. I\'ll hold it by the top and shake, and watch the two corners at the bottom.`','B(12,22,`Shake test. I hold it by the top and watch the two bottom corners.`'],
['B(21,29,`What happened?`','B(22,31,`What happened?`'],
['B(29,34,`If you\'re buying a cover, check the corners. If there are no ties, ask how the duvet stays put.`','B(31,38,`If you\'re buying a cover, check the corners. No ties? Ask how the duvet stays put.`'],
// home3
['dur:30,li:`Window light, side`,ck:`Do this first`','dur:34,li:`Window light, side`,ck:`Do this first`'],
['B(20,26,`Then open the product page','B(20,29,`Then open the product page'],
['B(26,30,`Do that before you pick a colour.`','B(29,34,`Do that before you pick a colour.`'],
// home0
['B(0,3,`Is a duvet cover as hard to put on as it looks? One take.`','B(0,3,`Duvet cover, one take. How hard is it?`'],
// cloth4
['dur:32,li:`Window light, front`,ck:`Read your own label`','dur:36,li:`Window light, front`,ck:`Read your own label`'],
['B(28,32,`Next time a label says twill','B(28,36,`Next time a label says twill'],
['B(0,3,`What does brushed cotton twill actually mean?`','B(0,3,`What does brushed cotton twill actually mean?`'],
];
for(const f of ['concepts-a.js','concepts-b.js']){
 let t=fs.readFileSync(f,'utf8');
 for(const [o,n] of R){const c=t.split(o).length-1;if(c===1){t=t.replace(o,n)}else if(c>1){console.log('MULTI',f,o.slice(0,60))}}
 fs.writeFileSync(f,t);
}
// report not applied
const all=fs.readFileSync('concepts-a.js','utf8')+fs.readFileSync('concepts-b.js','utf8');
for(const [o,n] of R)if(o!==n&&all.includes(o)&&!all.includes(n))console.log('NOT APPLIED',o.slice(0,70));
