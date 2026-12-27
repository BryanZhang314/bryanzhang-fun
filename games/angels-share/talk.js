/* What everyone says. Short and plain. {x} is another animal's name, {land} the last country they reached, {n} a number.
   more: extra lines for a moment that notes.js already has one line for. The rest are moments of their own:
   gap: the first fight after {x} fell. care: {x} was hit hard. low: nearly down. dim: the candle is dim or out. angel: an angel is in front of them. grown: they've just grown.
   dear: a friend has fallen. */
var TALK = {
  more: {
    cooper: { start: ["I'll go first.", "Stay close."], kill: ["Sorry.", "That's done."], hurt: ["I'm fine. Really.", "Ow."], lost: ["I wasn't quick enough."], win: ["Everyone still here?", "Sit down a minute."], back: ["I'm all right. Did you eat?"], home: ["I'll put the kettle on."], bar: ["Who needs a chair?", "I made this table."] },
    auditor: { start: ["Four of us. Good.", "I've read about these."], kill: ["Crossed out.", "Next."], hurt: ["I'll remember that.", "Mind the feathers."], lost: ["I had us down as four."], win: ["That went to plan.", "I'll write it down."], back: ["I'd like my pencil back."], home: ["I kept every receipt."], bar: ["Who ordered this?", "I'm off duty."] },
    ratter: { start: ["Can I go first?", "I can hear them."], kill: ["Got it!", "Too slow!"], hurt: ["That hurt!", "Hey!"], lost: ["Come back. Please."], win: ["Again!", "Did you see me?"], back: ["I'm not tired. I'm not."], home: ["I missed my blanket."], bar: ["Who's throwing something?", "I'm guarding the door."] },
    nun: { start: ["Stay in the light.", "I'm right here."], kill: ["Sleep now.", "There."], hurt: ["I'm all right.", "Oh!"], lost: ["I should have been closer."], win: ["We're all right.", "Mind the wax."], back: ["Is the candle still lit?"], home: ["I'd like to sleep now."], bar: ["It's nice and warm in here.", "One more, then bed."] },
    somm: { start: ["After you.", "My napkin, please."], kill: ["Take that away.", "Corked."], hurt: ["My good apron!", "How rude."], lost: ["That's one glass too many."], win: ["We've earned a drink.", "Very good, everyone."], back: ["Is there any soup?"], home: ["Nobody talk to me until lunch."], bar: ["Let it breathe.", "Who put ice in this?"] },
    turner: { start: ["Ready! Are you ready?", "Watch this one."], kill: ["Bang!", "That was me!"], hurt: ["Not the belly!", "Careful!"], lost: ["Get up. Get up!"], win: ["We did it!", "I feel fizzy."], back: ["Did I miss much?"], home: ["I'm not even sleepy."], bar: ["Watch me jump over that.", "Is it my turn?"] },
    hedger: { start: ["Let's get this over with.", "I'm in front."], kill: ["Told you.", "Good."], hurt: ["Is that all?", "Hm."], lost: ["Stupid. Stupid cellar."], win: ["My feet hurt.", "Nobody hug me."], back: ["I'm fine. Move over."], home: ["I'm having a bath."], bar: ["That's my chair.", "It's too loud in here."] },
    thief: { start: ["I'll go round the side.", "Nice cellar."], kill: ["Empty pockets.", "Bye."], hurt: ["That was my good side.", "Rude."], lost: ["No. Not that one."], win: ["Quick, before someone comes.", "Nobody saw me."], back: ["I kept my eyes shut. It helped."], home: ["I bought you all something. Bought it."], bar: ["What's in the back room?", "This was in my pocket."] },
    sealer: { start: ["Hello! We're here to fight you!", "Watch my belly."], kill: ["Boop.", "It fell over!"], hurt: ["My blubber!", "That tickled. No, it hurt."], lost: ["They can have my fibsh. All of it."], win: ["Who wants to slide?", "Clap for me!"], back: ["I napped. It was a good nap."], home: ["I'm going in the sea for a week."], bar: ["I'm being a banana.", "Does this look like a fibsh to you?"] },
    platy: { start: ["Are we fighting?", "Same as yours."], kill: ["I did it.", "Was that right?"], hurt: ["Ow. Do we say ow?", "No thank you."], lost: ["They were showing me something."], win: ["That was good.", "Now what?"], back: ["It was dark. Then it was Moritz."], home: ["Can I stay with one of you?"], bar: ["This chair spins.", "What are we laughing at?"] }
  },
  when: {
    cooper: { gap: "It's strange without {x}.", care: "{x}, get behind me.", low: "I can take one more.", dim: "Hold on to my apron.", angel: "It's smaller than I thought. No, it isn't.", grown: "Do I look different?", dear: "Not {x}." },
    auditor: { gap: "I keep counting {x}.", care: "{x}, that looked bad.", low: "I'm nearly out of ink.", dim: "I can't read my notes.", angel: "So that's where it all went.", grown: "I need a bigger book.", dear: "{x} was my friend. Write that down." },
    ratter: { gap: "I can still smell {x}.", care: "Leave {x} alone!", low: "I'm not scared.", dim: "I can smell them. It's fine.", angel: "It's big. I like big.", grown: "Look at me!", dear: "{x}! {x}!" },
    nun: { gap: "I'm holding the light for {x}, too.", care: "{x}, come into the light.", low: "I'm a little cold.", dim: "It's all right. I'm still here.", angel: "It looks sad.", grown: "I feel braver.", dear: "Wait for me, {x}." },
    somm: { gap: "{x} would have liked this one.", care: "{x}, you've gone pale.", low: "I don't feel well.", dim: "I'll do it by smell.", angel: "It has drunk the lot.", grown: "The apron still fits.", dear: "We were going to have dinner, {x}." },
    turner: { gap: "It's too quiet without {x}.", care: "{x}! Are you all right?", low: "I'm going flat.", dim: "Who turned it off?", angel: "Whoa.", grown: "I'm bigger! Am I bigger?", dear: "{x} said we'd go together." },
    hedger: { gap: "{x} talked too much. I miss it.", care: "Pick on me, not {x}.", low: "I'm not done.", dim: "I garden at night. I'm fine.", angel: "You should be ashamed.", grown: "About time.", dear: "You old fool, {x}." },
    thief: { gap: "I saved {x} a share.", care: "{x}, stay down a minute.", low: "Now would be a good time to leave.", dim: "This is when I do my best work.", angel: "I can't steal that.", grown: "More pockets.", dear: "I never gave {x} the thing back." },
    sealer: { gap: "I clapped for {x} anyway.", care: "Not {x}! {x} is nice!", low: "I'm a sad banana.", dim: "Who's that? Oh, it's me.", angel: "Do you want a stamp?", grown: "I'm a big seal now.", dear: "{x}, I had a fibsh for you." },
    platy: { gap: "What would {x} do?", care: "{x} is leaking.", low: "I want to go home.", dim: "Is it night?", angel: "Do I copy that?", grown: "Now I'm more.", dear: "{x} was teaching me." }
  },
  /* two animals who travel together. Three talks: the first time, once they're friends, and once they're close. The first is the pal line in notes.js where there is one */
  pairs: {
    "cooper|hedger": [0, ["I put a cushion on your chair.", "I noticed."], ["You're sitting next to me.", "It's the only chair."]],
    "auditor|thief": [0, ["The spoon is back.", "I got bored of it."], ["I saw you take that.", "Are you going to write it down?", "No."]],
    "ratter|nun": [0, ["Can I hold the candle?", "Both paws, then."], ["Are you scared of the dark?", "Yes. Are you?", "Not if you're there."]],
    "nun|sealer": [0, ["Is that my wax on your hat?", "It's our wax."], ["You sat with me the whole time.", "I was being a pillow."]],
    "somm|platy": [0, ["And this one?", "Red wine."], ["What do you taste?", "Pears.", "Pears! He said pears!"]],
    "turner|cooper": [0, ["Higher this time!", "Hold on to your crown."], ["Are you asleep?", "I was.", "Can I sit on your head?", "Go on."]],
    "hedger|somm": [0, ["I saved you the good chair.", "Hm. Thank you."], ["You remembered no ice.", "You take it no other way."]],
    "thief|sealer": [0, ["I got you a fibsh.", "Did you steal it?", "Do you want it?", "Yes."], ["Turn out your pockets.", "Why?", "I put a present in one."]],
    "sealer|ratter": [0, ["Race you to the wall!", "You're just rolling!"], ["You can chase my tail if you're sad.", "I'm not sad.", "You can still chase it."]],
    "platy|hedger": [0, ["Hm.", "Are you copying me?", "Hm."], ["You're in my chair.", "It's our chair.", "Fine."]],
    "cooper|auditor": [["Is this chair taken?", "Technically, no."], ["You always sit facing the door.", "So do you."], ["You stood in front of me again.", "I always will."]],
    "auditor|ratter": [["You're wagging on my papers.", "Sorry! Sorry."], ["How many did I get today?", "Seven.", "Seven!"], ["I wrote about you.", "Is it good?", "It's all true, so yes."]],
    "cooper|nun": [["Are you warm enough?", "I'm always warm. I have a candle."], ["You hum when you walk.", "Do I? Sorry.", "Don't stop."], ["I left the lamp on for you.", "I saw it from the stairs."]],
    "cooper|ratter": [["Do you have anything to throw?", "I have a cork."], ["Sit still for one minute.", "I did a minute already."], ["You ran back for me.", "Of course I did."]],
    "auditor|nun": [["You use a lot of candles.", "You use a lot of paper."], ["Would you read to me?", "It's mostly numbers.", "That's all right."], ["I put you both down as family.", "Who's the other one?", "The candle."]]
  },
  /* the angels. hi: the first time. again: it won last time. beat: you won last time. half: it's losing. won and lost: how it ended */
  angels: {
    angel: { hi: "Is there any more?", again: "Did you bring more this time?", beat: "I'm thirsty again.", half: "I'm not finished.", won: "Is that all of it?", lost: "I only wanted a sip." },
    burning: { hi: "Come closer. It's warm.", again: "You came back to the fire.", beat: "I've been relit.", half: "Don't blow on me.", won: "You were good company.", lost: "It's cold." },
    counting: { hi: "One, two, three, four.", again: "I'd already crossed you out.", beat: "I counted wrong last time.", half: "Wait. I lost my place.", won: "None. That's easy.", lost: "How many was that?" },
    frost: { hi: "Shut the door.", again: "You let the cold out last time.", beat: "I've frozen over again.", half: "I can feel my hands.", won: "Quiet again.", lost: "Is it spring?" },
    sparkling: { hi: "Is it a party?", again: "You left early last time.", beat: "I've been saving this.", half: "I feel sick.", won: "Don't go. It just started.", lost: "I've gone flat." },
    feasting: { hi: "Sit. There's room.", again: "I kept your chair.", beat: "You didn't stay for pudding.", half: "I couldn't eat another thing.", won: "Who's next?", lost: "I was never full." },
    first: { hi: "I taught the others.", again: "You know the way by now.", beat: "I woke up again.", half: "They didn't tell me you were this many.", won: "Go to sleep.", lost: "I'm so tired." }
  },
  /* what the first angel says as it gets up again */
  rise: { first2: "I was only resting my eyes.", first3: "Come back, all of you." },
  /* a letter home. won and gone (somebody fell, but they won) and fell (nobody came back). big: a hit of {n}. grew: {x} grew. met: {x} was saved. bye: the end */
  letters: {
    cooper: { to: "Dear Mother,", won: "We won, and everybody's home.", gone: "We won. {x} is still down there, so Moritz has gone to look.", fell: "We didn't make it. Moritz dug us out. I'm all right.", land: "{land} was cold, but I liked the casks.", big: "I heard a noise, and it was a hit of {n}.", grew: "{x} has grown. I nearly cried.", met: "{x} is with us now. I made another chair.", bye: "I'm eating enough. Barley" },
    auditor: { to: "To whom it may concern,", won: "Went down: four. Came back: everyone.", gone: "We won. {x} is late. I've left the page open.", fell: "We lost. I've checked it, and we did.", land: "{land}: very few receipts.", big: "Largest single hit: {n}.", grew: "{x} has grown. I've updated the list.", met: "New name on the list: {x}.", bye: "Yours, Maud" },
    ratter: { to: "Hello!", won: "We won! We won!", gone: "We won, but {x} isn't back. I'm waiting by the door.", fell: "I fell down. Moritz got me. I bit him by accident.", land: "{land} smells amazing.", big: "Somebody did {n} in one go!", grew: "{x} got big! I sniffed to check, and it's still {x}.", met: "{x} is my friend now.", bye: "I have to go, there's a noise. Tess" },
    nun: { to: "Dear sisters,", won: "We're all home, and the candle is still going.", gone: "We won. I've left a light on for {x}.", fell: "It went dark. Then I saw Moritz's lamp.", land: "It was very quiet in {land}.", big: "There was a bang. {n}, Maud said.", grew: "{x} has grown, and is being kind about it.", met: "We found {x} in the dark, and shared the candle.", bye: "Sleep well. Lucy" },
    somm: { to: "Dear Chef,", won: "All home. All hungry.", gone: "We won. I've set a place for {x}.", fell: "It was a disaster. Moritz gave me soup.", land: "{land} was better than the food.", big: "One hit did {n}. Very full-bodied.", grew: "{x} has aged well.", met: "{x} has joined us. One more for dinner.", bye: "Please feed my starter. Pinot" },
    turner: { to: "Hi hi hi,", won: "We WON!", gone: "We won, but it's not a party yet. {x} isn't back.", fell: "I popped too early. We all fell down.", land: "I jumped over a thing in {land}.", big: "There was a {n}! In one hit!", grew: "{x} got bigger. I'm next.", met: "{x} came with us! I showed off a bit.", bye: "Can I go again? Fizz" },
    hedger: { to: "To my sister,", won: "We won. My back hurts.", gone: "We won. {x} is still down there. I'm not worried. I'm not.", fell: "We lost. Don't fuss.", land: "{land} has terrible soil.", big: "Someone did {n} in one hit. Show-off.", grew: "{x} has grown. Eats more, too.", met: "We picked up {x}. Nobody asked me.", bye: "Water my roses. Hilda" },
    thief: { to: "Burn this after reading.", won: "Everyone got out. So did a few spoons.", gone: "We won. If {x} asks, I didn't touch anything.", fell: "We got caught. Well, buried.", land: "{land} has very bad locks.", big: "{n} in one hit. I was elsewhere.", grew: "{x} has grown. Bigger pockets.", met: "We let {x} out. I did the lock.", bye: "You never got this. W." },
    sealer: { to: "Dear the sea,", won: "We won! I clapped the whole way home.", gone: "We won. {x} is late, so I'm saving a fibsh.", fell: "We fell down a lot. Moritz carried me. He says I'm heavy.", land: "There was no fibsh in {land}.", big: "Somebody did a {n}. I did a banana.", grew: "{x} grew. I grew too, but sideways.", met: "{x} is here now! I stamped them.", bye: "Send fibsh. Selma" },
    platy: { to: "Dear you,", won: "We won. Everyone cheered, so I cheered.", gone: "We won. {x} isn't here. I don't like it.", fell: "We all lay down. Moritz said we could get up.", land: "I was in {land}. It was there.", big: "Someone did {n}. I did it too.", grew: "{x} is bigger. Will I be bigger?", met: "{x} is new. I was new once.", bye: "How do I end this? Plonk" }
  }
};
if (typeof module !== "undefined") module.exports = TALK;
