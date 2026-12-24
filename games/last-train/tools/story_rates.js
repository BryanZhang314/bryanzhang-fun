// node story_rates.js order | impatient: how often each story scene turns up, and how often the plane is missed (40 seconds)
const G=require("../engine.js"),B=require("../bots.js");const mode=process.argv[2];
const ids=['secret','piperasks','piperagain','theex','detour','platform','makeup','bell','whogets','rooftop','bakery','diner','gate','lategate','lastride'];const c={};let win=0,miss=0,nye=0,gate=0,door={},t0=Date.now();
for(let i=1;Date.now()-t0<40000&&i<400;i++){const s=G.newGame(i*31+7);let k=0;const seen=new Set();let sd=i*97;const R=()=>(sd=(sd*1103515245+12345)%2147483648)/2147483648;let ord=[],night=0;
while(s.phase!=='end'&&k++<3000){if(s.night!==night){night=s.night;ord=G.ALL.slice().sort(()=>R()-.5);}if(s.phase==='event')seen.add(s.ev.id);if(s.phase==='over'){if(s.night===3)nye+=G.ALL.filter(f=>s.fr[f].st==='lost').length;if(s.night===4){const p=G.tally(s);if(p.how==='missed')miss++;}G.nextNight(s,s.pock.find(x=>x!=='cake'));continue;}
 let g=G.goals(s);if(mode==='order')g=ord.filter(f=>g.includes(f));if(mode==='nearest'||mode==='impatient')g=g.slice().sort((a,b)=>s.fr[a].until-s.fr[b].until);
 if(s.phase==='event'&&mode!=='careful'){const o=G.evOpts(s).map((x,j)=>[x,j]).filter(x=>!x[0].off);G.choose(s,o[Math.floor(R()*o.length)][1]);continue;}
 B.step(s,mode==='careful'?B.plan?B.plan(s,'best',{R}):g:g,{R});}
win++;seen.forEach(x=>c[x]=(c[x]||0)+1);}
console.log(mode,win,'missed flight',miss,'lost NYE per winter',(nye/win).toFixed(2),ids.map(x=>x+' '+Math.round(100*(c[x]||0)/win)).join(', '));
