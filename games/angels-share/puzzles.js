/* One-round puzzles, one for each grown form. team: [animal, path, grown, skills, how improved each is], in line order.
   foes, hp and aim go by place. tests/puzzles.js checks each can be won in one round, and can't without the grown form. */
var PUZZLES = {
  wall1: {"team":[["auditor","",0,["recount","redpen"]],["cooper","wall1",1,["wall","plug","mallet"],{"plug":1}],["ratter","",0,["terrier","hook"]]],"foes":["bat","pressman"],"hp":[17,4],"aim":[0,0],"candle":5},
  ram: {"team":[["ratter","",0,["hook","terrier"]],["cooper","ram",1,["mallet","roll","drive"],{"mallet":1,"roll":1}],["auditor","",0,["tally","redpen"]]],"foes":["weeper","skin","flaskling","bat"],"hp":[15,11,5,11],"aim":[1,1,0,1],"candle":5},
  exec: {"team":[["auditor","exec",1,["tally","redpen","writeoff"],{"redpen":1,"writeoff":1}],["ratter","",0,["terrier","hook"]],["cooper","",0,["mallet","roll"]]],"foes":["racker","rooster","corkling"],"hp":[18,18,16],"aim":[1,0,1],"candle":5},
  books: {"team":[["turner","",0,["pop","quarter"]],["cooper","",0,["mallet","roll"]],["auditor","books",1,["tally","recount"],{"recount":1}]],"foes":["weeper","corkling","cage","hollow"],"hp":[11,8,5,9],"aim":[0,0,1,0],"candle":5},
  nurse: {"team":[["hedger","",0,["bristle","dare"],{},1],["somm","nurse",1,["pour","salts"],{"pour":1},1],["ratter","",0,["terrier"],{},1]],"foes":["pressman","flaskling"],"hp":[11,4],"aim":[1,1],"candle":5},
  taste: {"team":[["turner","",0,["shards","rack"]],["nun","",0,["burn","psalm"]],["somm","taste",1,["goodyear","decant","corkscrew"],{"goodyear":1}]],"foes":["bat","widow","racker"],"hp":[8,17,4],"aim":[1,1,0],"candle":8},
  trap: {"team":[["cooper","",0,["mallet","roll"]],["ratter","trap",1,["bait","terrier","snare"],{"bait":1}],["thief","",0,["shell","siphon"]]],"foes":["skin","racker","corkling"],"hp":[13,17,10],"aim":[0,0,0],"candle":8},
  herd: {"team":[["cooper","ram",1,["mallet","roll"]],["auditor","",0,["tally","redpen"]],["ratter","herd",1,["terrier","hook","muster"],{"hook":1}]],"foes":["sardine","sardine","pressman","rooster"],"hp":[7,7,7,8],"aim":[0,1,0,0],"candle":5},
  saver: {"team":[["turner","saver",1,["quarter","rack","pop","shake"],{"quarter":1}],["auditor","",0,["recount","redpen"]],["nun","",0,["psalm","burn"]]],"foes":["hound","rooster","flaskling","hollow"],"hp":[10,7,7,7],"aim":[1,0,0,1],"candle":5},
  shaker: {"team":[["somm","",0,["decant","goodyear"]],["thief","",0,["slip","siphon"]],["turner","shaker",1,["corkshot","shards","spray"],{"corkshot":1}]],"foes":["hound","pressman","racker","weeper"],"hp":[12,9,9,9],"aim":[0,0,1,1],"candle":8},
  wild: {"team":[["nun","wild",1,["burn","burnall"],{"burn":1}],["ratter","",0,["terrier","hook"]],["auditor","",0,["tally","recount"]]],"foes":["corkling","bat","flaskling","widow"],"hp":[18,18,25,37],"aim":[1,1,0,0],"candle":6},
  keep: {"team":[["nun","keep",1,["psalm","relight"],{}],["turner","",0,["corkshot","shards"]],["hedger","",0,["charge"]],["cooper","",0,["mallet","roll"]]],"foes":["skin","skin","rooster"],"hp":[8,11,7],"aim":[1,1,1],"candle":5},
  bramble: {"team":[["hedger","bramble",1,["dare","bristle","hedge"],{"bristle":1}],["ratter","",0,["bait","terrier"]],["cooper","",0,["mallet","roll"]]],"foes":["snail","flaskling","racker","weeper"],"hp":[6,9,9,6],"aim":[1,0,0,1],"candle":8},
  roller: {"team":[["somm","",0,["decant","goodyear"]],["auditor","",0,["tally","redpen"]],["hedger","roller",1,["charge","quills","downline"],{"charge":1}]],"foes":["flaskling","hollow","sardine","sardine"],"hp":[15,11,7,9],"aim":[1,0,1,0],"candle":5},
  trick: {"team":[["ratter","",0,["whistle","terrier"]],["thief","trick",1,["misdirect","shell","cross"],{"misdirect":1}],["auditor","",0,["tally","recount"]]],"foes":["skin","racker","corkling"],"hp":[6,9,12],"aim":[0,0,0],"candle":8},
  drink: {"team":[["hedger","",0,["quills","charge"]],["somm","",0,["pour","goodyear"]],["thief","drink",1,["siphon","slip"],{"siphon":1}]],"foes":["cage","bat","hound"],"hp":[13,5,10],"aim":[0,1,1],"candle":5},
  breaker: {"team":[["sealer","breaker",1,["stamp","crack","smash"],{"crack":1}],["auditor","",0,["tally","redpen"]],["nun","",0,["burn","psalm"]]],"foes":["weeper","mustfly","fan","snail"],"hp":[6,7,12,8],"aim":[0,1,0,0],"candle":6},
  notary: {"team":[["ratter","",0,["terrier","hook"],{},7],["hedger","",0,["bristle","dare"],{"bristle":1},2],["sealer","notary",1,["stamp","hush"],{"stamp":1,"hush":1},4]],"foes":["hound","flaskling"],"hp":[12,8],"aim":[0,0],"candle":8},
  echo: {"team":[["nun","",0,["burn","psalm"]],["turner","",0,["shards","corkshot"]],["platy","echo",1,["mimic","again"],{"mimic":1}]],"foes":["pressman","snail","cage","mustfly"],"hp":[4,5,7,4],"aim":[0,1,0,0],"candle":4},
  sting: {"team":[["cooper","",0,["roll","mallet"]],["platy","sting",1,["spur","dose","sense"],{"spur":1}],["ratter","",0,["bait","terrier"]]],"foes":["corkling","rooster","hollow","widow"],"hp":[5,6,12,6],"aim":[0,0,1,0],"candle":6}
};
if (typeof module !== "undefined") module.exports = PUZZLES;
