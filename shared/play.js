/* menu + round runner for a section page */
{
const sec=document.body.dataset.s,D=SECTIONS[sec],G=$('#game'),M=$('#menu'),B=$('#b');let run=0,q='';window.QUIET=D.quiet;
const hill=(c,d)=>`<svg class="h" viewBox="0 0 400 120" preserveAspectRatio="none"><path fill="var(${c})" d="${d}"/></svg>`;
$('#sky').innerHTML=(sec=='think'||sec=='space'||sec=='sleep'?Array.from({length:34},(_,i)=>`<i style="left:${(i*37)%100}%;top:${(i*23)%64}%;animation-delay:${-i*.3}s"></i>`).join(''):sec=='sea'?Array.from({length:9},(_,i)=>`<i style="left:${(i*37+6)%94}%;animation-delay:${-i*1.1}s;scale:${.5+i%3*.4}"></i>`).join(''):sec=='music'?Array.from({length:9},(_,i)=>`<i style="left:${(i*41+6)%94}%;top:${(i*29+8)%66}%;animation-delay:${-i*.7}s;--a:#fff">${ART.note2}</i>`).join(''):[[6,0],[19,-22],[34,-44]].map(([t,d])=>`<i style="top:${t}%;animation-delay:${d}s"></i>`).join(''))+(sec=='cook'?hill('--h1','M0 10H400V120H0Z')+hill('--h2','M0 10H400V30H0Z'):hill('--h1','M0 60C60 10 120 20 190 50s130 30 210-14v90H0Z')+hill('--h2','M0 92C80 50 150 100 230 86s120-40 170-20v60H0Z'));
$('#back').innerHTML=ICON.prev;$('#ear').innerHTML=ICON.ear;
const speakQ=()=>{if(q)say(q)};$('#ear').onclick=()=>q?speakQ():say(D.hi);
$('#back').onclick=()=>{hush();if(G.hidden)location.href='../';else menu()};
function menu(){run++;q='';G.hidden=true;M.hidden=false;$('#pr').innerHTML='';$('#re')?.remove();
 M.innerHTML=`<div class="head"><img src="${IMG}jump.webp" alt="أمونة"><h1>${D.n}</h1></div><div class="acts">${D.acts.map((a,i)=>`<button class="act" data-i="${i}"><div class="pi">${a.pi}</div>${a.n}${STARS[sec+'-'+a.id]?`<em>${ART.star}</em>`:''}</button>`).join('')}</div>`;
 M.querySelectorAll('.act').forEach(b=>b.onclick=()=>{sfx('pop');start(+b.dataset.i)});M.scrollTop=0}
async function start(i){const a=D.acts[i],me=++run;M.hidden=true;G.hidden=false;const rounds=a.rounds||5;
 for(let n=0;n<rounds;n++){
  $('#pr').innerHTML=Array.from({length:rounds>6?0:rounds},(_,k)=>`<span class="${k<n?'on':''}">${ART.star}</span>`).join('');B.innerHTML='';B.style.cssText='';$('.pal2')?.remove();if(!a.full&&innerHeight>560){const m=el('div','pal2',`<img src="${IMG}jump.webp" alt="">`);G.append(m)}$('#q').hidden=true;
  await new Promise(done=>{const off=[];let fin=false;const alive=()=>me==run&&!fin;
   const c={n,b:B,alive,off:f=>off.push(f),ask(t,silent){q=t;$('#q').hidden=false;$('#q').textContent=t;return silent?0:say(t)},q(t){q=t;$('#q').hidden=true},
    no(t){react(0,t)},async ok(t,ms){if(!alive())return;fin=true;off.forEach(f=>f());await wait(350);if(me!=run)return;await react(1,t,ms);done()},skip(){if(alive()){fin=true;off.forEach(f=>f());done()}}};
   a.round(c,n);const w=setInterval(()=>{if(me!=run){clearInterval(w);off.forEach(f=>f())}else if(fin)clearInterval(w)},300)});
  if(me!=run)return}
 addStar(sec+'-'+a.id);win(i,me)}
function win(i,me){q='';$('#pr').innerHTML='';$('#q').hidden=true;B.innerHTML='';$('.pal2')?.remove();const w=el('div','',`<div class="st">${ART.star}</div><img src="${IMG}jump.webp" alt=""><h2>أَنْتِ نَجْمَة!</h2><div class="row"><button class="rb y" style="width:62px;height:62px" aria-label="مرة أخرى">${ICON.again}</button><button class="big g">${ICON.next}لُعْبَةٌ جَديدَة</button></div>`);w.id='win';B.append(w);sfx('win');confetti();say('أَحْسَنْتِ! أَنْتِ نَجْمَةٌ، وَأَمُّونَةُ فَرِحَةٌ بِكِ!');
 w.querySelector('.y').onclick=()=>start(i);w.querySelector('.big').onclick=()=>i+1<D.acts.length?start(i+1):menu()}
menu();const hi=()=>{removeEventListener('click',hi);if(!q&&!talking)say(D.hi)};addEventListener('click',hi);
}
