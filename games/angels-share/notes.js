/* The words on the Rules, About and Tips pages. Keep them short. */
var NOTES = {
rules: [
{ k: "run", t: "A run", pics: [], more: `<ul><li>A run is three countries, then the first angel in Georgia. Each country is one cellar with an angel at the bottom.</li><li>You see the first country before you choose your four. You pick the next two yourself.</li><li>Your skills, bottles, coins and things come with you. An animal that falls is gone for the run.</li></ul>` },
{ k: "map", t: "Finding your way", pics: ["save"], more: `<ul><li><b>The loud way</b> has fights, a guardian and the most coins. <b>The quiet way</b> has twice the lessons. <b>The wine way</b> has bottles. Few bridges join them.</li><li><b>Your candle lights the map,</b> one row for every 3 wax. Rooms you've seen stay on it.</li><li><b>Tap a fight</b> to see who's inside and what you'd win.</li><li><b>A struck-out badge</b> means a creature there is bad for one way of playing, such as guarding or hitting many times. Each country has two of these, and most of its creatures fit them.</li><li><b>A horned skull</b> is a hard fight. It pays more, and you can go around it.</li><li><b>A face</b> means someone is locked in a cask in that fight. You have three rounds to break it open, and they can join you on your next run.</li></ul>` },
{ k: "turn", t: "Combat: a round", pics: ["swap"], more: `<ul><li><b>Every blow is shown first.</b> Arrows run to the places it will hit, with the size on them. A dashed arrow takes nerve. A faint one is stopped by guard.</li><li><b>Everyone acts once,</b> in any order.</li><li><b>One swap is free</b> each round, between neighbors.</li><li><b>Pick a skill</b> and every target shows what would happen. Nothing is spent until you tap one.</li><li><b>Undo</b> as much as you like until you end the round. Nothing inside a round is left to luck.</li></ul>` },
{ k: "place", t: "Combat: places", pics: ["places", "push", "home", "still", "kick"], more: `<ul><li><b>Place 1 is the front.</b> The dots on a skill show where it works from and what it reaches.</li><li><b>Your place 1</b> gets 2 guard each round and hits for 2 more. <b>Place 4</b> gets back 1 nerve.</li><li><b>Some blows go through guard.</b> The creature's card says so.</li></ul>` },
{ k: "foes", t: "Combat: finishing them", pics: ["cask", "wine", "thirst"], more: `<ul><li><b>Leftover wine:</b> red gives everyone 2 health, white gives 2 guard and 1 nerve, and sparkling adds 2 to the next hit of anyone who hasn't acted.</li><li><b>Finishing two in one round pays 6 coins</b> if others are still standing. A third pays 12 more, and a fourth 18.</li></ul>` },
{ k: "body", t: "Health, nerve and the candle", pics: ["nerve", "wound", "light"], more: `<ul><li><b>Health.</b> At zero they're gone for the run, and everyone else loses 3 nerve.</li><li><b>Nerve.</b> A blow of 5 or more costs 2. Finishing a creature gives everyone 1 back.</li><li><b>Guard</b> stops damage until the end of the round.</li><li><b>Wounds</b> cost 2 health each until they heal between fights.</li><li><b>The candle</b> starts each cellar at 8. It burns 1 for each room, 1 every second round, and more for some skills.</li></ul><table class="glows"><tr><td><b>Bright,</b> 6 or more</td><td>Your hits do 1 more</td></tr><tr><td><b>Steady,</b> 4 or 5</td><td>Nothing changes</td></tr><tr><td><b>Dim,</b> 3 or less</td><td>Their blows do 1 more, and a win pays double</td></tr><tr><td><b>Out</b></td><td>The same as dim, and everyone loses health and nerve each round</td></tr></table><p>The 1 becomes 2 in the second cellar and 3 after that.</p>` },
{ k: "rooms", t: "Rooms between fights", pics: [], more: `<ul><li><b>A paw print or a laid table</b> has four spots. Whoever stands in place 1 does the first thing, and so on.</li><li><b>A dusty rack</b> has a bottle, and ages the ones you've laid down by one win.</li><li><b>Moritz</b> sells bottles, lessons, things, mending and wax. He charges more the deeper you are, and more for each thing or bottle you've had from him.</li></ul>` },
{ k: "grow", t: "Getting stronger", pics: [], more: `<ul><li><b>Paths.</b> An animal's first lesson is a path for the run. It picks one of two. Each has two skills of its own, closes off the other's and improves one skill straight away.</li><li><b>Second improvements.</b> You may be able to make a skill stronger or make it work differently. A skill marked +* works differently.</li><li><b>Growing.</b> At its third improvement an animal grows, and learns a skill only that path has.</li><li><b>Things to carry.</b> Two each: plain, fine or rare. Red ones are cursed, which means strong at a cost. Move them around between fights.</li></ul>` },
{ k: "bottles", t: "Wine", pics: ["age"], more: `<ul><li><b>Open a bottle now,</b> or lay it down and open it stronger. You can lay down three at a time.</li><li><b>Three wins after its best</b> a wine is worth nothing. Madeira, Vin Jaune and Pedro Ximénez keep for good.</li><li>A country's wines are only found in its own cellar. The wines are real and the labels are made up.</li></ul>` },
{ k: "angel", t: "The angel", pics: [], more: `<ul><li>It wants a share before the fight, and uses what you give it against you. Win and you get it back.</li><li>Give it something else <b class="perm">permanently</b> and you get a rare bottle.</li><li>The first angel, in Georgia, has a move from each of the three you beat.</li></ul>` },
{ k: "after", t: "Between runs", pics: ["corks"], more: `<ul><li><b>Jobs for Moritz</b> start after your first run. You have three at a time, and each pays two corks and is replaced when you finish it. What you've done carries over to the next run, except for wines open and coins held, which start again. You can see them in the Menu during a run. They stop once everything in his crates is out.</li><li><b>Friends:</b> animals who go on three runs together become friends. It changes how they talk, not how they fight.</li><li><b>Puzzles</b> open when an animal grows. You get one round to beat everyone without losing anyone, and two corks the first time.</li><li><b>Levels.</b> Winning opens the next one, up to six.</li><li><b>The score</b> pays for fights, angels, finishing several at once and winning.</li><li><b>A win is graded like a wine year,</b> on animals lost, rounds taken, hard fights won and rounds where you finished 3.</li></ul>` }
],

/* the About page on the site. plan is the one for testers */
about: `
<h2>About Angels' share</h2>
<p>The angels' share is the real name for the part of every barrel that evaporates. Here, the angels have drunk all of it.</p>
<p>Every run is different and you'll probably lose the first one. Each run adds more to find on the next.</p>
<h2>Good to know</h2>
<ul>
<li>Your progress is kept in this browser only. A private window loses it.</li>
<li>The wines are real. The labels are made up, and so are the angels.</li>
<li>Every picture and sound is made in code.</li>
<li><b>Keys:</b> numbers pick a skill, arrows pick a target, Enter uses it. S is Steady, M is Step, [ and ] swap, U undoes, E ends the round.</li>
</ul>
`,
plan: `
<h2>About this test</h2>
<p>This is an early version, and you're one of the first to play it. The angels' share is the real name for the part of every barrel that evaporates.</p>
<p>You'll probably lose your first run. Every run adds more to find on the next.</p>
<h2>How to help</h2>
<ul>
<li>Say what confused you, especially in the first half hour.</li>
<li>Say when you got bored, and when you wanted one more run.</li>
<li>Send anything that looks broken. "Send feedback" copies your words and where you were, so you can paste them into a message.</li>
</ul>
<h2>Good to know</h2>
<ul>
<li>Progress is kept in this browser only. A private window loses it.</li>
<li>It's been tested in Chrome. Nobody has checked Safari or Firefox properly.</li>
<li><b>Keys:</b> numbers pick a skill, arrows pick a target, Enter uses it. S is Steady, M is Step, [ and ] swap, U undoes, E ends the round.</li>
</ul>
<h2>New in this version</h2>
<ul>
<li>Angels open their eyes for their second stage, and the last one isn't finished when you finish it.</li>
<li>The animals have more to say and make friends, the angels talk and remember you, and each run ends with a letter home.</li>
<li>Moritz explains his jobs, and they're in the Menu during a run.</li>
<li>Puzzles: one round to beat everyone, one for each grown form, for extra corks.</li>
<li>The cellar book says what each creature is bad for and where it lives.</li>
<li>Every country is now bad for two ways of playing, and you see which before you choose your four.</li>
<li>The wine bar remembers your last run.</li>
<li>Everyone who makes it home has something to say about it.</li>
<li>Wanda is harder to find.</li>
<li>Every animal has a better voice.</li>
<li>Animals pick their path before they improve anything, so nothing you've improved gets closed off.</li>
</ul>
`,
tips: [
"Read the arrows first. Every blow is shown before it lands.",
"Push or drag a creature to change what it does. It often beats guarding.",
"Finish one creature at a time, but hurt the others a little. One you leave alone hits harder every round.",
"Move whoever is about to be hit. Some blows do more to anyone standing still.",
"Look at what the first country is bad for before you choose your four, and again whenever the tunnel splits.",
"Put improvements into two or three animals. Three improvements is enough for one to grow.",
"Lay wine down early, and drink it before it turns.",
"Save some candle for the angel.",
"Spend your coins before the last fight."
],
/* what each of them says. start, kill, hurt, lost (somebody else has fallen) and win are for fights, bar is for the wine bar,
   back is for the bar after they've fallen, home is for the walk home when you win,
   and pal is something they say to one friend there, with the answer */
lines: {
cooper: { start: "Get behind me, please. There's room.", kill: "I'm sorry, but you started it.", hurt: "I'm all right. See to the others first.", lost: "I should have been in front.", win: "Is everyone here? I'm counting.", back: "It's only a bump. How is everyone else?", home: "I'm going to make new casks for all of it.", bar: ["Moritz, your third barrel leaks. I can fix it tonight.", "I'll have whatever's open."], pal: ["hedger", "You can lean on me if you're tired.", "I'd go straight through your apron."] },
auditor: { start: "Give me a moment. I'm counting them.", kill: "That's one less. I'll cross it out.", hurt: "That was my good wing.", lost: "I won't cross that name out.", win: "The coins are all here. I checked twice.", back: "I've written it down as a short rest.", home: "From now on I'll write down who drinks what.", bar: ["I only came in to check the bill.", "There are more corks on this floor than there should be."], pal: ["thief", "There was a silver spoon on this table.", "You took it. I watched you."] },
ratter: { start: "I smelled these from the stairs.", kill: "Got it! Is there another one?", hurt: "It bit me! I do the biting.", lost: "Stay close to me, all of you.", win: "I looked behind the casks. Nobody's hiding.", back: "I had it by the tail. I nearly had it.", home: "I can smell home from here. Race you to the door!", bar: ["If you drop a cork, I'll get it.", "This one smells of cherries and wet stairs."], pal: ["nun", "I'll walk you home. It's dark out.", "I have the candle, Tess. I'll walk you."] },
nun: { start: "Don't mind the dark. I brought the candle.", kill: "Good night, little one.", hurt: "Please be careful of the candle.", lost: "I'll leave a light on for them.", win: "There. It's quiet now.", back: "It was very dark, and then Moritz had a lamp.", home: "You can blow the candle out now. We don't need it.", bar: ["I lit the tables. Does anything else need lighting?", "I only take a small glass. Then I take another small one."], pal: ["sealer", "Do you have any wax to spare?", "Have this bit. I keep it in my hat."] },
somm: { start: "Shall we begin with the one in front?", kill: "I wouldn't serve that to anyone.", hurt: "That was uncalled for.", lost: "I'll keep a glass aside for them.", win: "Everybody drink something. I insist.", back: "I hope I fell with some dignity.", home: "Let's open something we didn't have to fight for.", bar: ["Hold it by the stem. Thank you.", "I'm getting pears. Is anybody else getting pears?"], pal: ["platy", "And what do you taste?", "Wine."] },
turner: { start: "Nobody shake me. I'm saving it up.", kill: "Did you see how far that went?", hurt: "Ow! I nearly went off.", lost: "That isn't fair. That isn't fair at all.", win: "Can we do that again?", back: "I went off too early. It happens.", home: "When do we go again? Is it tomorrow?", bar: ["I gave every bottle up there a quarter turn.", "I can hold my breath for a whole glass."], pal: ["cooper", "Throw me up to the lamp!", "You got stuck there last time."] },
hedger: { start: "Go on, then. Hit me.", kill: "It should have kept off me.", hurt: "I've had worse from brambles.", lost: "I told them to stand behind me.", win: "Good. I'm going to sit down.", back: "Stop fussing and pass me that glass.", home: "My roses will be dead. I'm glad I came, though.", bar: ["I'm not asleep. I'm resting.", "The roses want cutting back. I'll do it tomorrow."], pal: ["somm", "You're standing in my spot.", "Madam, I was keeping it warm."] },
thief: { start: "Watch their pockets for me.", kill: "It had nothing on it. I looked.", hurt: "Who told it where I was?", lost: "I'll look after their things. I'll give them back, too.", win: "Who dropped this? Nobody? Then it's mine.", back: "I was only pretending. I still have its buttons.", home: "I have a few things to put back. Don't ask how many.", bar: ["Is anybody drinking that?", "I paid. Ask Moritz. Actually, don't ask Moritz."], pal: ["sealer", "How would I open one of your seals without breaking it?", "You lick it. Go on, lick it."] },
sealer: { start: "Hold still! I'm going to stamp your nose.", kill: "I clapped for that. Did you see me clap?", hurt: "Right in the blubber!", lost: "I'll save them a fibsh. I'll try really hard not to eat it.", win: "Everybody clap! No, like this.", back: "Does anyone want to see my bump? It's a good one.", home: "Is it fibsh for supper? I was promised fibsh.", bar: ["Is there any fibsh? What about a cork shaped like a fibsh?", "I sealed the front door shut. Was anybody using it?"], pal: ["ratter", "I stamped your tail. You're official now.", "So that's why I smell of candles."] },
platy: { start: "I'll do what you do.", kill: "Like that?", hurt: "I didn't like that one.", lost: "Who do I copy now?", win: "Did we win?", back: "I lay down because you lay down.", home: "Is this home? I'll go where you go.", bar: ["I'm having the same.", "It's wet. I like it."], pal: ["hedger", "I'm not asleep. I'm resting.", "That's mine. Get your own."] },
moritz: { shop: ["Mind your heads. I dug this for moles.", "Bring the empty bottles back. I use them again."], poor: "Have a look. Looking is free.", last: "This is as far as I dare to dig. The rest is up to you.", bar: ["I washed these glasses this week.", "I can't read the labels, but I know the smells.", "Everybody trips on that rug once."], pour: "Say when. I can't see the glass." }
},
animals: {
cooper: ["Mallet whatever is biting from place 2. One place back and it can't.", "In place 2 he takes 2 off every blow on whoever's in front of him."],
auditor: ["Tally first, then have everyone hit the same creature.", "Write off finishes anything on 5 health or less, through guard."],
ratter: ["Long hook drags a creature to the front. Dash in reaches anywhere.", "From place 2, everything she hits is poisoned."],
nun: ["Burn reaches anywhere, and costs no candle from place 3.", "Trim the wick wins some candle back. Use it before the angel."],
somm: ["Corkscrew goes straight through guard.", "Finish a black mold before he mends anyone. Healing feeds it."],
hedger: ["Put her in front and let them hit her. It hurts them.", "Dare pulls a blow meant for somebody weaker."],
sealer: ["Stamp one creature two or three times, then crack all its seals.", "She puts on an extra seal from place 1."],
thief: ["Misdirect sends a blow one place back. Past place 4 it hits nobody.", "From place 2, the first blow on her each round does half."],
turner: ["Build pressure for a few rounds, then Pop.", "Leave him in place 4, where he gains 1 every round."],
platy: ["Have him go right after your best hit. He copies it, and it costs no candle.", "Spur is there for when nothing is worth copying."]
}
};
