const A=require("../engine.js");let bad=0;const ok=(n,c)=>{if(!c)bad++;console.log(c?"ok  ":"BAD ",n);};
const F=(ids,foes)=>{const s=A.newRun(5,ids);s.phase="map";s.candle=5;const n=A.next(s)[0];s.map[0][n].t="fight";s.map[0][n].pack=foes;A.enter(s,n);if(s.phase!=="fight")throw Error(s.phase);s.candle=5;s.fight.foes.forEach(f=>{f.hp=f.max=90;f.mean=0;f.soft=1;f.ease=1;f.aim=0;f.guard=0;});s.party.forEach(p=>{p.hp=p.max=60;p.guard=0;p.nerve=p.nmax=20;});return s;};
const put=(s,id,i)=>{const P=s.party,j=P.findIndex(p=>p.id===id),h=P.splice(j,1)[0];P.splice(i-1,0,h);s.fight.stood=P.map(p=>p.id);return h;};
const dmg=(id,k,i,ids)=>{const s=F(ids,["weeper","weeper"]);put(s,id,i);const f=s.fight.foes[0];A.act(s,id,k,f.u);return [90-s.fight.foes.find(x=>x.u===f.u).hp,s,s.fight.foes.find(x=>x.u===f.u)];};
const T=["cooper","auditor","ratter","nun"];
ok("Maud +2 at 3",dmg("auditor","redpen",3,T)[0]===dmg("auditor","redpen",2,T)[0]+2);
ok("Tess poisons at 2",dmg("ratter","terrier",2,T)[2].sourN===2&&!dmg("ratter","terrier",3,T)[2].sour);
{const a=dmg("nun","burn",3,T)[1].candle,b=dmg("nun","burn",4,T)[1].candle;ok("Lucy free burn at 3",a===5&&b===4);}
const S=["cooper","sealer","platy","somm"];ok("Selma +1 seal at 1",dmg("sealer","stamp",1,S)[2].seal===2&&dmg("sealer","stamp",2,S)[2].seal===1);
ok("Plonk +2 at 4",dmg("platy","spur",4,S)[0]===dmg("platy","spur",3,S)[0]+2);
{const g=i=>{const s=F(S,["weeper"]);put(s,"somm",i);const q=s.party.find(p=>p.id==="cooper");q.hp=10;A.act(s,"somm","pour","cooper");return s.party.find(p=>p.id==="cooper").hp;};ok("Pinot +3 at 3",g(3)===g(4)+3);}
const H=["cooper","hedger","thief","turner"];const lose=(set,foe,id)=>{const s=F(H,[foe]);set(s);s.fight.foes[0].aim=0;const b=s.party.find(p=>p.id===id).hp;const e=A.forecast(s);const q=e.after.party.find(p=>p.id===id);return [b-q.hp,e.after,e.after.party.map(p=>p.id)];};
ok("Barley shields place 1",lose(s=>{put(s,"thief",1);put(s,"cooper",3);},"racker","thief")[0]===lose(s=>{put(s,"thief",1);put(s,"cooper",2);},"racker","thief")[0]+2);
ok("Wanda halves at 2",lose(s=>{put(s,"cooper",4);put(s,"thief",2);},"racker","thief")[0]===2);
ok("Hilda bites back at 1",lose(s=>put(s,"hedger",1),"racker","hedger")[1].fight.foes[0].hp===88);
{const s=F(H,["weeper"]);put(s,"turner",4);s.party.forEach(p=>p.press=0);A.endRound(s);ok("Fizz +1 pressure at 4",s.party[3].press===1);}
{const base=lose(s=>{put(s,"turner",1);put(s,"cooper",4);},"hound","turner")[0],s=F(H,["hound"]);put(s,"turner",1);put(s,"cooper",4);s.fight.foes[0].aim=0;A.freeSwap(s,s.party[0].id,s.party[1].id);const q=s.party[0].id,b=s.party[0].hp,x=A.forecast(s).after.party.find(p=>p.id===q);ok("Bite is 3 less after a swap "+base+"/"+(b-x.hp),base-(b-x.hp)===3);}
{const r=lose(s=>{},"hollow","cooper");ok("Swing knocks back one",r[2][1]==="cooper");}
console.log("bad",bad);
