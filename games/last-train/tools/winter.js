// node winter.js 11 kind out.txt ['["hazel","rocco","piper","cal"]']  plays one winter through the page and writes down every screen as a player sees it
const [,,seedA='11',style='kind',out='winter.txt',known='']=process.argv;const {boot}=require('./play.js');const fs=require('fs');
let sd=+seedA;const R=()=>(sd=(sd*1103515245+12345)%2147483648)/2147483648;const st=known?{'lasttrain-known-v1':known}:{};
const {w}=boot(st,x=>{x.Math.random=()=>(+seedA*7919%1000)/1000;});const d=w.document,o=[];let taps=0,first=0,words=0;const T=e=>(e?e.textContent:'').replace(/\s+/g,' ').trim();
const scr=()=>{const s=w.LTUI.s,m=d.getElementById('main');const pic=[...d.querySelectorAll('#stage [aria-label]')].map(x=>x.getAttribute('aria-label')).filter(Boolean)[0]||'';const c=m.cloneNode(true);c.querySelectorAll('button').forEach(b=>b.remove());c.querySelectorAll('p,li,div,h2,h3,small,span,br').forEach(e=>e.append(' '));const txt=T(c);words+=txt.split(' ').length;o.push(`\n[${s?`night ${s.night}, ${s.phase}${s.ev?' '+s.ev.id:''}`:'title'}${s&&s.phase==='station'?', '+T(d.getElementById('sky')||d.getElementById('bar')).slice(0,70):''}] (picture: ${pic})\n${txt}`);};
const tap=(b,why)=>{const bs=[...d.querySelectorAll('#main button')].filter(x=>!x.disabled&&!x.dataset.p&&x.id!=='pp').map(x=>T(x)).filter(Boolean);if(bs.length>1)o.push('   buttons: '+bs.join(' | '));o.push('   > '+(T(b)||'(tap)'));taps++;b.onclick();};
scr();tap(d.getElementById('go'));
while(taps<900){const s=w.LTUI.s;if(!s||s.phase==='end'&&!d.querySelector('#main .nx'))break;scr();const h=d.querySelector('.hold');if(h){o.push('   > (holds the button for six seconds)');taps++;for(let i=0;i<12&&d.querySelector('.hold');i++)d.querySelector('.hold').onclick();continue;}
 const nx=d.querySelector('#main .nx'),opts=[...d.querySelectorAll('#main .opt')].filter(b=>!b.disabled),chip=[...d.querySelectorAll('.chip:not([data-k])')],two=[...d.querySelectorAll('[data-two][aria-pressed=false]')],go=d.getElementById('go');
 if(s.phase==='split'){if(go&&!go.disabled)tap(go);else tap(two[Math.floor(R()*two.length)]);continue;}
 if(nx){tap(nx);continue;}if(chip.length){tap(chip[Math.floor(R()*chip.length)]);continue;}
 if(s.phase==='over'){const g=[...d.querySelectorAll('#main #go,#main .btn')].filter(b=>!b.disabled);tap(g[g.length-1]||opts[0]);continue;}
 if(opts.length){if(!first&&s.phase==='station')first=taps;let b;if(s.phase==='station')b=opts[0];else if(s.phase==='leaving')b=style==='kind'?opts[0]:R()<.45?opts[0]:opts[opts.length-1];else b=opts[Math.floor(R()*opts.length)];tap(b);continue;}
 if(go){tap(go);continue;}const any=d.querySelector('#main button:not([disabled])');tap(any);}
scr();o.push('\n'+T(d.getElementById('main')));fs.writeFileSync(out,`${taps} taps, ${words} words read, ${first} taps before the first train choice\n`+o.join('\n'));console.log(seedA,style,known?'known':'',taps,words,first,w.LTUI.s.phase);process.exit();
