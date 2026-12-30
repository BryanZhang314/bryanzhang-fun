/* The words on the Rules, About and Tips pages. Keep them short. */
var NOTES = {
/* the whole game in five lines, over the rules. The first word of each is a picture, by its name in GL */
gist: [["sword", "Arrows show who's about to get hit."], ["all", "Each animal acts once a round, in any order."], ["fwd", "Where you stand decides what you can do. Same for enemies."], ["heart", "At 0 health, an animal is out for the run."], ["candle", "Keep the candle lit."]],
rules: [
{ k: "run", t: "A run", pics: [], more: `<ul><li>Beat the angel in each of three countries, then the original angel in Georgia.</li><li>Skills, bottles, coins and things last the whole run.</li><li>At 0 health, an animal is out for the run.</li></ul>` },
{ k: "map", t: "The map", pics: ["save"], more: `<ul><li><b>Loud way:</b> fights and coins. <b>Quiet way:</b> lessons. <b>Wine way:</b> bottles.</li><li><b>Horned skull:</b> a hard fight that pays more.</li><li><b>Struck-out badge:</b> what doesn't work well on that enemy.</li><li>Each room uses 1 candle. Every 3 candle lights one more row.</li></ul>` },
{ k: "turn", t: "A round", pics: ["swap"], more: `<ul><li>Everyone acts once, in any order.</li><li>Arrows show every attack before it lands. Nothing in a round is luck.</li><li>Pick a skill to see what it would change, and undo as often as you like.</li><li>Between fights you can undo anything since the last one, except a story room once you've seen how it turns out, a bottle with no label or new stock from Moritz. Until a fight's first round ends, you can go back to the map to change your line or what they carry. You still have to fight it.</li></ul>` },
{ k: "place", t: "Places", pics: ["places", "push", "home", "still", "kick"], more: `<ul><li>The dots on a skill show where to stand and what it reaches.</li><li><b>Your place 1:</b> 2 guard a round, and hits do 2 more.</li></ul>` },
{ k: "foes", t: "Finished enemies", pics: ["cask", "wine", "thirst"], more: `<ul><li><b>Red wine:</b> heals everyone 2. <b>White:</b> 3 guard each. <b>Sparkling:</b> 2 more on the next hit of everyone still to act.</li><li>Finish 2 in one round for 6 coins, a third for 12 more, a fourth for 18.</li></ul>` },
{ k: "body", t: "Health and the candle", pics: ["wound", "light"], more: `<ul><li><b>Candle:</b> starts each cellar at 8. Burns 1 a room and 1 every second round.</li></ul><table class="glows"><tr><td><b>Bright,</b> 6 or more</td><td>Your hits do 1 more</td></tr><tr><td><b>Steady,</b> 4 or 5</td><td>Nothing changes</td></tr><tr><td><b>Dim,</b> 3 or less</td><td>Enemy attacks do 1 more. A win pays double</td></tr><tr><td><b>Out</b></td><td>Like dim, and you all lose health each round</td></tr></table><p>The 1 becomes 2 in the second cellar and 3 after that.</p>` },
{ k: "rooms", t: "Other rooms", pics: [], more: `<ul><li><b>Paw print or laid table:</b> four spots. Where you stand decides what you get.</li><li><b>Dusty rack:</b> a bottle.</li><li><b>Moritz:</b> sells things, bottles, lessons, mending and wax. Prices go up as you buy.</li></ul>` },
{ k: "grow", t: "Getting stronger", pics: [], more: `<ul><li><b>First lesson:</b> pick one of two paths for the run and give up the other one's skills.</li><li><b>Second improvement of a skill:</b> stronger (++) or different (+*).</li><li><b>Third improvement of an animal:</b> it grows and learns a new skill.</li><li><b>Things:</b> two each. Swap them between fights. Red ones are cursed. Once one is on, it can't come off.</li></ul>` },
{ k: "bottles", t: "Wine", pics: ["age"], more: `<ul><li>Open a bottle now, or lay it down to open stronger later. Three at a time.</li><li><b>3 wins after its best,</b> a wine is worth nothing. Madeira, Vin Jaune and Pedro Ximénez never go off.</li><li>Each country has its own wines.</li></ul>` },
{ k: "angel", t: "The angel", pics: [], more: `<ul><li>It takes something of yours before the fight and uses it. Win to get it back.</li><li>Give a second thing <b class="perm">permanently</b> for a rare bottle.</li></ul>` },
{ k: "after", t: "Between runs", pics: ["corks"], more: `<ul><li><b>Jobs:</b> three at a time, 2 corks each.</li><li><b>Puzzles:</b> a new one opens when an animal grows. 2 corks each.</li><li><b>Friends:</b> after three runs together, animals talk to each other differently.</li><li><b>Levels:</b> winning opens the next, up to 6.</li></ul>` }
],

/* the About page on the site. plan is the one for testers */
about: `
<h2>About Angels' share</h2>
<p>The angels' share is the real name for the part of every barrel that evaporates. Here, the angels have drunk all of it.</p>
<p>Every run is different, and you'll probably lose the first one. Each one adds more to find on the next.</p>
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
<li>Your progress is kept in this browser only. A private window loses it.</li>
<li>Not tested in Safari or Firefox yet.</li>
<li><b>Keys:</b> numbers pick a skill, arrows pick a target, Enter uses it. S is Steady, M is Step, [ and ] swap, U undoes, E ends the round.</li>
</ul>
<h2>New in this version</h2>
<ul>
<li>Pick a skill and you see where its damage comes from.</li>
<li>You choose what goes in the bag when both places are full.</li>
<li>Moritz's shop says what you can afford, and items say how rare they are.</li>
<li>The animals have new lines, and some of them draw.</li>
<li>Much less to read. Point at a colored word, or tap it, to see what it means.</li>
<li>Watch any skill: tap "Watch it", or hold the skill.</li>
<li>Puzzles start with a warm-up, and show a move after two tries.</li>
<li>Supper and the other rooms show the health you'd end up with.</li>
<li>Angels open their eyes for their second stage, and the last one isn't finished when you finish it.</li>
<li>The animals have more to say and make friends, the angels talk and remember you, and each run ends with a letter home.</li>
<li>Moritz explains his jobs, and they're in the Menu during a run.</li>
<li>Puzzles: one round to beat everyone, one for each grown form, for extra corks.</li>
<li>The cellar book says what each enemy is bad for and where it lives.</li>
<li>Every country is now bad for two ways of playing, and you see which before you choose your four.</li>
<li>The wine bar remembers your last run.</li>
<li>Everyone who makes it home has something to say about it.</li>
<li>Wanda takes some of your coins once you carry 250. Beat her in a fight and she joins you.</li>
<li>Every animal has a better voice.</li>
<li>Animals pick their path before they improve anything, so nothing you've improved gets closed off.</li>
</ul>
`,
tips: [
"Read the arrows first. They show every attack before it lands.",
"Push or pull an enemy to change what it does.",
"Move whoever is about to get hit."
],
/* what each of them says. start, kill, hurt, lost (somebody else has fallen) and win are for fights, bar is for the wine bar,
   back is for the bar after they've fallen, home is for the walk home when you win,
   and pal is something they say to one friend there, with the answer */
lines: {
cooper: { start: "Get behind me, please. There's room.", kill: "I'm sorry, but you started it.", hurt: "I'm all right. See to the others first.", lost: "I should have been in front.", win: "Is everyone here? I'm counting.", back: "It's only a bump. How is everyone else?", home: "I'm going to make new casks for all of it.", bar: ["Moritz, your third barrel leaks. I can fix it tonight.", "I'll have whatever's open."], pal: ["hedger", "You can lean on me if you're tired.", "I'd go straight through your apron."] },
auditor: { start: "Give me a moment. I'm counting them.", kill: "That's one less. I'll cross it out.", hurt: "That was my good wing.", lost: "I won't cross that name out.", win: "The coins are all here. I checked twice.", back: "I've written it down as a short rest.", home: "From now on I'll write down who drinks what.", bar: ["I only came in to check the bill.", "There are more corks on this floor than there should be."], pal: ["thief", "There was a silver spoon on this table.", "You took it. I watched you."] },
ratter: { start: "I smelled these from the stairs.", kill: "Got it! Is there another one?", hurt: "It bit me! I do the biting.", lost: "Stay close to me, all of you.", win: "I looked behind the casks. Nobody's hiding.", back: "I had it by the tail. I nearly had it.", home: "I can smell home from here. Race you to the door!", bar: ["If you drop a cork, I'll get it.", "This one smells of cherries and wet stairs."], pal: ["nun", "I'll walk you home. It's dark out.", "I have the candle, Tess. I'll walk you."] },
nun: { start: "Don't mind the dark. I brought the candle.", kill: "Good night, little one.", hurt: "Please be careful of the candle.", lost: "I'll leave a light on for them.", win: "There. It's quiet now.", back: "It was very dark, and then I saw Moritz with a lamp.", home: "You can blow the candle out now. We don't need it.", bar: ["I lit the tables. Does anything else need lighting?", "I only take a small glass. Then I take another small one."], pal: ["sealer", "Do you have any wax to spare?", "Have this bit. I keep it in my hat."] },
somm: { start: "Shall we begin with the one in front?", kill: "I wouldn't serve that to anyone.", hurt: "That was uncalled for.", lost: "I'll keep a glass aside for them.", win: "Everybody drink something. I insist.", back: "I hope I fell with some dignity.", home: "Let's open something we didn't have to fight for.", bar: ["Hold it by the stem. Thank you.", "I'm getting pears. Is anybody else getting pears?"], pal: ["platy", "And what do you taste?", "Wine."] },
turner: { start: "Nobody shake me. I'm saving it up.", kill: "Did you see how far that went?", hurt: "Ow! I nearly went off.", lost: "That isn't fair. That isn't fair at all.", win: "Can we do that again?", back: "I went off too early. It happens.", home: "When do we go again? Is it tomorrow?", bar: ["I gave every bottle up there a quarter turn.", "I can hold my breath for a whole glass."], pal: ["cooper", "Throw me up to the lamp!", "Last time I had to fetch a ladder."] },
hedger: { start: "Go on, then. Hit me.", kill: "It should have kept off me.", hurt: "I've had worse from brambles.", lost: "I told them to stand behind me.", win: "Good. I'm going to sit down.", back: "Stop fussing and pass me that glass.", home: "My roses will be dead. I'm glad I came, though.", bar: ["I'm not asleep. I'm resting.", "The roses want cutting back. I'll do it tomorrow."], pal: ["somm", "You're standing in my spot.", "Madam, I was keeping it warm."] },
thief: { start: "Watch their pockets for me.", kill: "It had nothing on it. I looked.", hurt: "Who told it where I was?", lost: "I'll look after their things. I'll give them back, too.", win: "Who dropped this? Nobody? Then it's mine.", back: "I was only pretending. I still have its buttons.", home: "I have a few things to put back. Don't ask how many.", bar: ["Is anybody drinking that?", "I paid. Ask Moritz. Actually, don't ask Moritz."], pal: ["sealer", "How would I open one of your seals without breaking it?", "You lick it. Go on, lick it."] },
sealer: { start: "Hold still! I'm going to stamp your nose.", kill: "I clapped for that. Did you see me clap?", hurt: "Right in the blubber!", lost: "I'll save them a fibsh. I'll try really hard not to eat it.", win: "Everybody clap! No, like this.", back: "Does anyone want to see my bump? It's a good one.", home: "Is it fibsh for supper? I was promised fibsh.", bar: ["Is there any fibsh? What about a cork shaped like a fibsh?", "I sealed the front door shut. Was anybody using it?"], pal: ["ratter", "I stamped your tail. You're official now.", "So that's why I smell of candles."] },
platy: { start: "I'll do what you do.", kill: "Like that?", hurt: "I didn't like that one.", lost: "Who do I copy now?", win: "Did we win?", back: "I lay down because you lay down.", home: "Is this home? I'll go where you go.", bar: ["I'm having the same.", "It's wet. I like it."], pal: ["hedger", "I'm not asleep. I'm resting.", "That's mine. Get your own."] },
moritz: { shop: ["Mind your heads. I dug this for moles.", "Bring the empty bottles back. I use them again."], poor: "Broke, are you? Looking is free.", last: "This is as far as I dare to dig. The rest is up to you.", bar: ["I washed these glasses this week.", "I can't read the labels, but I know the smells.", "Everybody trips on that rug once."], pour: "Say when. I can't see the glass." }
},
animals: {
cooper: ["Push an enemy back and it often can't reach you."],
auditor: ["Mark an enemy first, then have everyone hit it."],
ratter: ["Pull an enemy to the front, where everyone can hit it."],
nun: ["Burn reaches anywhere. Trim the wick before the angel."],
somm: ["Corkscrew ignores guard."],
hedger: ["Put her in front and let enemies hit her."],
sealer: ["Stamp one enemy two or three times, then crack the seals."],
thief: ["Move an attack past place 4 and it misses."],
turner: ["Build pressure for a few rounds, then Pop."],
platy: ["Have him go right after your best hit."]
}
};
