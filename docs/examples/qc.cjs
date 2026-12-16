// Subjective quality review of the 30 hand-written examples. One reviewer reading each script from three seats.
// Criteria (1-10): hook, dialogue, story, retention, product integration, demonstration, claim accuracy, filming practicality, CTA, originality.
const fs=require('fs'),path=require('path');
const {CON}=require('./load.cjs');
const prods=JSON.parse(fs.readFileSync(path.join(__dirname,'products.json'),'utf8'));
const eng=Object.fromEntries(JSON.parse(fs.readFileSync(path.join(__dirname,'engine-checks.json'),'utf8')).map(x=>[x.id,x]));
const CR=['Hook','Dialogue','Story','Retention','Product','Demo','Claims','Filming','CTA','Originality'];
// id: [scores..., viewer, creator, agency, firstPassNote]
const Q={
skin0:[[7,7,8,8,7,8,9,8,6,6],`The bet gives me something to wait for.`,`One take, easy rub. Fine.`,`Clean claims. CTA is generic.`],
skin1:[[7,7,7,6,7,6,9,9,7,7],`Label reading gets static in the middle.`,`Easiest shoot of the five.`,`Safe and exact on the page's numbers.`],
skin2:[[8,7,7,7,8,8,8,7,6,6],`Whole face on one dropper is a fair dare.`,`Dropper fill varies, so retakes likely.`,`CTA asks for a comment, not a next step.`],
skin3:[[7,7,7,6,8,7,8,7,6,7],`Cream-or-oil is clear. The three outcomes help.`,`Needs a cream and an oil you own.`,`No claims. Weak on conversion.`],
skin4:[[6,7,7,7,7,8,8,7,7,7],`Hook is vague alone. The two hands save it.`,`Hand marking needs care.`,`Fair order test, sourced to the page.`],
tech0:[[8,8,8,8,7,8,9,6,7,7],`Missing a stop is a real fear. I'd watch.`,`Needs a station, waiting for an announcement, staying safe.`,`Strongest tech angle. Result stays open.`],
tech1:[[7,8,7,7,7,7,9,8,7,9],`Admitting what video can't show is fresh.`,`Notepad scorecard is easy to film.`,`Builds trust. Not many product details.`],
tech2:[[6,7,7,6,8,8,8,7,6,7],`Hook is vague. Counting can drag.`,`Needs two devices paired first.`,`Tests the multipoint line honestly.`],
tech3:[[7,7,7,7,6,8,9,8,7,7],`Crossing off days is satisfying to watch.`,`Paper calendar, one overhead shot.`,`Battery numbers stay attributed. Not unique to this model.`],
tech4:[[7,7,6,6,7,7,9,9,6,6],`Small and relatable, a bit slight.`,`Very easy to film.`,`Honest, low risk. CTA is soft.`],
cloth0:[[7,7,7,8,7,8,9,8,8,6],`The vote keeps me to the end.`,`Three quick outfit changes, jump cuts allowed.`,`Clear CTA. Common structure.`],
cloth1:[[8,7,7,8,8,8,9,9,7,8],`Guessing along is fun. The phone moment pays off.`,`Table, three items, one pocket.`,`Product-specific and safe.`],
cloth2:[[6,7,7,7,7,8,9,8,7,6],`The finger test makes fit countable.`,`Needs a mirror and a real size.`,`Good sizing honesty. Hook is plain.`],
cloth3:[[7,7,7,7,6,7,8,7,7,8],`Stepping outside makes it real.`,`Weather decides the shoot date.`,`Tests warmth indirectly. Keep claims out.`],
cloth4:[[7,8,8,7,8,8,9,9,7,8],`I learned a fabric word. Satisfying.`,`Macro and daylight only.`,`Educational, no claims beyond the page.`],
food0:[[7,7,8,8,8,9,9,8,7,7],`Two glasses side by side make the gap obvious.`,`Easy pours, one small cup.`,`Teaches the ratio exactly as labelled.`],
food1:[[7,7,6,6,8,7,9,7,7,6],`Numbers on screen, so less lively.`,`Needs a jug and a measuring cup.`,`Useful but dry. Maths is correct.`],
food2:[[7,7,7,8,7,8,9,8,8,6],`Water or milk is an easy side to pick.`,`Two glasses, one take.`,`Clear comment prompt. Common format.`],
food3:[[7,8,7,6,9,7,9,9,8,8],`A tip I'd use. Low drama.`,`Tape, marker, fridge. Trivial.`,`Uses the label well. Won't go viral alone.`],
food4:[[7,7,7,7,6,6,9,9,6,7],`Honest first sip is a good promise.`,`Must truly be a first sip.`,`Could be any drink. Weak product link.`],
soft0:[[7,7,8,7,8,8,9,7,7,7],`Seeing what a client sees is the point.`,`Two phones, test data, careful.`,`Strong for software. Needs both options visible.`],
soft1:[[7,7,7,6,8,9,9,7,7,6],`Stopwatch is a promise. Typing can drag.`,`Screen recording plus timer.`,`Clean, no speed claims.`],
soft2:[[6,7,7,7,7,6,9,8,8,6],`Hook is a price question I've heard before.`,`Easy to film at a desk.`,`Honest about who it's not for. Brave.`],
soft3:[[8,7,7,6,8,6,9,7,6,7],`Late invoice is a relatable fear.`,`Can't show the late email, so it ends soft.`,`Honest about the limit. Weak payoff.`],
soft4:[[8,7,8,7,7,7,9,8,9,7],`Three steps is easy to follow.`,`Everything is a screen.`,`Best software CTA: a safe trial.`],
home0:[[7,7,7,8,8,9,9,7,7,6],`One take with no cuts is satisfying.`,`Top-down rig, 40 seconds, real time.`,`Shows closure and ties. Common format.`],
home1:[[8,8,8,8,7,9,9,9,7,7],`Fist, ten seconds, let go. I'd watch.`,`Needs one hand and one fabric.`,`Turns a doubt into a test, no claim.`],
home2:[[8,7,8,8,9,8,9,8,7,8],`I didn't know why they were there.`,`Two corners, one shake. Easy.`,`Most product-specific of the set.`],
home3:[[7,7,7,6,6,7,9,9,8,7],`The guess gives a dull task a small bet.`,`Tape measure, label, page.`,`A real purchase check. Still modest on retention.`],
home4:[[7,7,7,7,6,8,9,7,7,7],`Same frame twice makes the change easy to judge.`,`Needs a tripod and an evening shot.`,`Addresses a real colour doubt. Not linen-specific.`],
};
const first={skin3:{s:[7,6,6,6,8,7,8,7,6,7],n:`Reviewers found the verdict a blank to fill with no outcomes to aim at. Rewritten with three possible results.`},cloth2:{s:[6,7,6,6,7,7,9,8,7,6],n:`Reviewers found it plain: a fit check with nothing countable. Added the finger test.`},home3:{s:[7,7,6,5,6,6,9,9,8,6],n:`Reviewers found it flat and utilitarian. Reframed as a guess-then-measure bet.`},tech3:{s:[6,7,6,5,6,5,9,8,6,6],n:`Reviewers found it dry: a calculator on screen, no visual. Rewritten as a calendar that fills up.`},
 home4:{s:[6,6,6,6,6,5,8,6,7,6],n:`Reviewers found it thin: placeholder-heavy, needed three colours, no demonstration. Rewritten as one locked-off frame by day and by lamp.`},
 food1:{s:[7,6,6,5,8,6,9,7,7,6],n:`Reviewers found the sum too number-heavy with no visual measure. Rewritten with a measuring-cup pour.`}};
const avg=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length*10)/10;
const out=[];
for(const p of prods){CON[p.id].forEach((k,i)=>{const id=p.id+i,q=Q[id];if(!q)throw new Error('missing '+id);
 out.push({id,product:p.tab,concept:k.a,chip:k.chip,hook:k.b[0].say,dur:k.dur,scores:Object.fromEntries(CR.map((c,j)=>[c,q[0][j]])),avg:avg(q[0]),viewer:q[1],creator:q[2],agency:q[3],fourS:eng[id].four,rewritten:first[id]?{before:avg(first[id].s),why:first[id].n}:null})})}
fs.writeFileSync(path.join(__dirname,'qc.json'),JSON.stringify({criteria:CR,scripts:out},null,1));
const all=out.map(o=>o.avg),mean=avg(all);
const byCrit=CR.map(c=>[c,avg(out.map(o=>o.scores[c]))]);
console.log('mean',mean,'min',Math.min(...all),'max',Math.max(...all));console.log(byCrit.map(x=>x.join(' ')).join(' | '));
console.log(out.sort((a,b)=>b.avg-a.avg).slice(0,6).map(o=>o.id+' '+o.avg).join(', '));console.log(out.slice(-6).map(o=>o.id+' '+o.avg).join(', '));
