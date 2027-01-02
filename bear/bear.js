/* أين دبدوب؟ – a tap-only story game for a 2.5 year old. No losing, no timer: a wrong tap gets a kind answer, silence gets a hint. */
{
const AR={stand:.5167,point:.6111,jump:.6844,hug:.5078,pj:.4956,bear:.7986,cat:.6438,duck:.6281,rabbit:.5645,duckling:.6333,bush:1.2594,tree:.9033,carrot:.5167,banana:1.1444,moon:.9405};
const st=$('#stage'),pics={},sps=new Set();let run=0,q='',bgEl,bgF=.5,hintOff=()=>{};
const load=n=>pics[n]??=new Promise(r=>{const i=new Image;i.onload=i.onerror=()=>r();i.src=`img/${n}.webp`});
/* ---- layout: the picture covers the screen; l = wide screens, p = phones held upright; 'w' pins to the background picture ---- */
const V=()=>{const w=innerWidth,h=innerHeight,P=w<h,s=Math.max(w/16,h/9),W=16*s,H=9*s;return{w,h,P,U:P?Math.min(h,w*1.9):Math.min(h,w/1.3),W,H,X:Math.min(0,Math.max(w-W,w/2-bgF*W)),Y:(h-H)*.75}};
function box(o){const v=V(),a=(v.P&&o.p)||o.l,[x,y,h,pin]=a;let H,cx,by;if(pin){H=h*v.H;cx=v.X+x*v.W;by=v.Y+y*v.H}else{H=h*v.U;cx=x*v.w;by=y*v.h}const w=H*o.ar;Object.assign(o.e.style,{left:cx-w/2+'px',top:by-H+'px',width:w+'px',height:H+'px'})}
function layBg(){if(!bgEl)return;const v=V();Object.assign(bgEl.style,{left:v.X+'px',top:v.Y+'px',width:v.W+'px',height:v.H+'px'})}
addEventListener('resize',()=>{layBg();sps.forEach(box);hintOff()});
function bg(n,fp=.5){hintOff();st.innerHTML='';sps.clear();bgF=fp;bgEl=el('div','',`<img src="img/${n}.webp" alt="">`);st.append(bgEl);layBg()}
function add(n,l,p,c='',html){const o={n,l,p,ar:AR[n]||1,e:el(/\btap\b/.test(c)?'button':'div','sp '+c,html??`<div class="sh"></div><div class="in"><img src="img/${n}.webp" alt=""></div>`)};o.in=o.e.querySelector('.in');if(o.e.tagName=='BUTTON')o.e.setAttribute('aria-label',NAMES[n]||n);st.append(o.e);sps.add(o);box(o);return o}
const NAMES={door:'الباب',bush:'الشجيرة',carrot:'جزرة',banana:'موزة',water:'الماء',duck:'البطة الكبيرة',duckling:'البطة الصغيرة',tree:'الشجرة',bear:'دبدوب',pj:'أمونة ودبدوب',moon:'القمر'};
const swap=(o,n)=>{o.n=n;o.ar=AR[n];o.in.querySelector('img').src=`img/${n}.webp`;box(o)};
const go=(o,l,p)=>{o.e.classList.add('mv');o.l=l;o.p=p;box(o);return wait(900)};
const rm=o=>{o.e.remove();sps.delete(o)};
const an=(o,k,d,x={})=>o.in.animate(k,{duration:d,easing:'ease-in-out',...x}).finished.catch(()=>{});
const hop=(o,h=18,d=520)=>an(o,[{transform:'none'},{transform:'scale(1.06,.9)',offset:.15},{transform:`translateY(-${h}%) scale(.97,1.05)`,offset:.5},{transform:'scale(1.06,.92)',offset:.86},{transform:'none'}],d);
const giggle=o=>an(o,[{transform:'none'},{transform:'rotate(-6deg)'},{transform:'rotate(6deg)'},{transform:'rotate(-5deg)'},{transform:'rotate(4deg)'},{transform:'none'}],800);
/* ---- small made-up sounds ---- */
function tone(f,d,type='sine',v=.25,at=0,lp=0){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;f.forEach((x,i)=>i?o.frequency.exponentialRampToValueAtTime(x,t+d*i/(f.length-1)):o.frequency.setValueAtTime(x,t));g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+d*.18);g.gain.exponentialRampToValueAtTime(.0001,t+d);let n=o;if(lp){const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=lp;b.Q.value=1.6;o.connect(b);n=b}n.connect(g).connect(out);o.start(t);o.stop(t+d+.05)}
const snd={meow:()=>tone([480,820,760,430],.65,'sawtooth',.45,0,1300),quack:()=>[0,.22].forEach(a=>tone([330,240],.16,'sawtooth',.5,a,1100)),peep:()=>[0,.15,.3].forEach(a=>tone([1500,2300],.09,'sine',.14,a)),boing:()=>tone([190,520,380],.35,'triangle',.3),twinkle:()=>[784,988,1319].forEach((f,i)=>tone([f,f],.35,'sine',.13,i*.1)),crunch:()=>[0,.17,.34].forEach(a=>tone([260,120],.08,'square',.16,a,900)),lull:()=>[659,523,587,392,440,523].forEach((f,i)=>tone([f,f*.998],.9,'sine',.13,i*.48))};
/* ---- pictures that fly off: sparkles, drops, hearts ---- */
const SH={heart:'<path d="M50 88C6 56 8 20 32 18c10 0 16 8 18 14 2-6 8-14 18-14 24 2 26 38-18 70Z" fill="#ef5d83" stroke="#fff" stroke-width="5"/>',drop:'<path d="M50 6c20 32 32 46 32 60a32 32 0 0 1-64 0C18 52 30 38 50 6Z" fill="#8fd0f5" stroke="#fff" stroke-width="5"/>',spark:'<path d="M50 4l11 35 35 11-35 11-11 35-11-35L4 50l35-11Z" fill="#ffe066" stroke="#fff" stroke-width="4"/>'};
function burst(kind,x,y,n=10,R=130,up=0){for(let i=0;i<n;i++){const s=24+rnd(26),d=el('div','fx',`<svg viewBox="0 0 100 100">${SH[kind]}</svg>`),a=up?-Math.PI*(.12+.76*Math.random()):Math.random()*7,r=R*(.5+Math.random()*.7);Object.assign(d.style,{left:x-s/2+'px',top:y-s/2+'px',width:s+'px',height:s+'px'});st.append(d);
 d.animate([{transform:'scale(.2)',opacity:1},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r}px) scale(1)`,opacity:1,offset:.55},{transform:`translate(${Math.cos(a)*r*1.25}px,${Math.sin(a)*r+(kind=='heart'?-60:70)}px) scale(.7)`,opacity:0}],{duration:900+rnd(500),easing:'cubic-bezier(.2,.7,.5,1)'}).onfinish=()=>d.remove()}}
const mid=(o,f=.5)=>{const r=o.e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height*f]};
/* ---- speaking and waiting for a tap ---- */
const ask=(t,silent)=>{q=t;$('#q').hidden=!t;$('#q').textContent=t;return t&&!silent?Promise.all([say(t),wait(900+t.replace(/[\u064B-\u0670]/g,'').length*55)]):0};
$('#ear').innerHTML=ICON.ear;$('#back').innerHTML=ICON.prev;$('#ear').onclick=()=>say(q||'أَيْنَ دَبْدوب؟');$('#back').onclick=()=>{run++;hush();location.href='../'};
const hand=o=>{const h=el('div','hand','<svg viewBox="0 0 100 100"><path d="M38 92C22 76 12 62 16 56s12 0 18 8V18c0-12 16-12 16 0v26c4-6 14-4 14 3 5-4 13-1 13 5 6-3 12 1 12 8 0 16-4 24-10 32Z" fill="#fff" stroke="#6b4020" stroke-width="5" stroke-linejoin="round"/></svg>'),[x,y]=mid(o,.55);h.style.left=Math.min(innerWidth-78,x-10)+'px';h.style.top=Math.min(innerHeight-80,y)+'px';st.append(h);return h};
/* resolves with the picture she touched. After 5 quiet seconds the right one wiggles, a hand shows, and the sentence repeats (at most 3 times). */
function tapOn(list,right){const me=run;list=[list].flat();right??=list[0];return new Promise(res=>{let done=0,idle=0,said=0,h;
 const clear=()=>{h?.remove();h=0;right.e.classList.remove('hint')};hintOff=()=>{clear();idle=0};
 const iv=setInterval(()=>{if(me!=run){clearInterval(iv);clear();return}if(talking||document.hidden){return}if(++idle==10){right.e.classList.add('hint');h=hand(right);if(said++<3)say(q)}else if(idle>24)hintOff()},500);
 list.forEach(o=>{const f=()=>{if(done||me!=run)return;done=1;clearInterval(iv);clear();hintOff=()=>{};list.forEach(x=>x.e.onpointerdown=x.e.onclick=null);res(o)};o.e.onpointerdown=f;o.e.onclick=f})})}
st.addEventListener('pointerdown',e=>{if(!e.target.closest('button')&&!$('#open')){burst('spark',e.clientX,e.clientY,4,46);sfx('pop',.35)}});
addEventListener('contextmenu',e=>e.preventDefault());
/* ---- the seven scenes ---- */
const GL=[.17,.95,.56],GP=[.27,.965,.36];
const SC=[
{im:['room','garden','stand','jump'],bg:['room',.86],async f(ok){
 const g=add('stand',[.36,.95,.56],[.27,.95,.42],'br'),cp='polygon(0 3.1%,99.3% 0,100% 100%,0 97.2%)';
 const hole=add('hole',[.867,.757,.671,'w'],0,'',`<div style="width:100%;height:100%;clip-path:${cp};background:url(img/garden.webp) 30% 60%/auto 120%"></div>`);hole.ar=(.158*16)/(.671*9);
 const d=add('door',[.867,.757,.671,'w'],0,'tap door',`<div class="in" style="--cp:${cp};transform-origin:100% 50%"><div class="lf" style="width:100%;height:100%;clip-path:${cp};background-image:url(img/room.webp)"></div></div>`);d.ar=hole.ar;box(hole);box(d);
 const fit=()=>{const r=d.e.getBoundingClientRect(),v=V();Object.assign(d.e.querySelector('.lf').style,{backgroundSize:`${v.W}px ${v.H}px`,backgroundPosition:`${v.X-r.left}px ${v.Y-r.top}px`})};fit();addEventListener('resize',fit);st.append(g.e);g.e.style.pointerEvents='none';
 const s=say('مَرْحَبًا يا أَمُّونَة! دَبْدوبٌ يَخْتَبِئُ. هَيّا نَبْحَثُ عَنْهُ! اِلْمَسي الباب.');ask('اِلْمَسي الباب!',1);hop(g);
 await tapOn(d);if(!ok())return;d.e.classList.add('open');sfx('pop');snd.twinkle();ask('هَيّا بِنا!');
 d.e.style.perspective='1400px';d.in.animate([{transform:'none'},{transform:'rotateY(72deg)'}],{duration:900,easing:'ease-in-out',fill:'forwards'});await wait(800);removeEventListener('resize',fit);
 swap(g,'jump');await go(g,[.9,.84,.44],[.68,.8,.3]);await wait(150)}},
{im:['garden','point','bush','cat','jump'],bg:['garden',.5],async f(ok){
 const g=add('point',GL,GP,'br'),c=add('cat',[.64,.84,.33],[.64,.74,.2]),b=add('bush',[.64,.93,.46],[.64,.83,.3],'tap rus');c.e.style.visibility='hidden';st.append(g.e);g.e.style.pointerEvents='none';
 ask('مَنْ يَخْتَبِئُ هُنا؟ اِلْمَسي الشُّجَيْرَة!');await tapOn(b);if(!ok())return;
 b.e.classList.remove('rus');sfx('pop');c.e.style.visibility='';snd.meow();c.e.classList.add('mv');go(c,[.64,.6,.38],[.64,.575,.25]);burst('spark',...mid(b,.1),8,120);await wait(700);hop(c,10);
 await ask('مِياو! هٰذِهِ قِطَّة! لَيْسَتْ دَبْدوبًا.');if(!ok())return;await ask('مَرْحَبًا يا قِطَّة!');hop(c,10);await wait(500)}},
{im:['garden','stand','rabbit','carrot','banana'],bg:['garden',.72],async f(ok){
 const r=add('rabbit',[.5,.9,.56],[.64,.72,.36],'br'),g=add('stand',[.14,.95,.54],[.19,.72,.3],'br');
 let a=[[.73,.9,.3],[.27,.955,.19]],b=[[.89,.9,.17],[.73,.945,.125]];if(rnd(2)){a=[[.87,.9,.3],[.73,.955,.19]];b=[[.71,.9,.17],[.27,.945,.125]]}
 const c=add('carrot',...a,'tap'),n=add('banana',...b,'tap');
 ask('الأَرْنَبُ جائِع. أَيْنَ الجَزَرَةُ البُرْتُقالِيَّة؟');
 for(;;){const t=await tapOn([c,n],c);if(!ok())return;if(t==c)break;snd.boing();giggle(n);giggle(r);ask('هٰذِهِ مَوْزَة! أَيْنَ الجَزَرَة؟');setTimeout(()=>{if(ok())giggle(c)},1200)}
 sfx('ok',.6);ask('نَعَمْ! جَزَرَة!');n.e.style.opacity=.35;c.e.style.zIndex=5;await go(c,[.5,.78,.22],[.64,.63,.14]);snd.crunch();await an(c,[{transform:'none'},{transform:'scale(.75)'},{transform:'scale(.5)'},{transform:'scale(0)'}],800,{fill:'forwards'});
 burst('heart',...mid(r,.3),8,120);hop(r,14);hop(g);await ask('هَمْ هَمْ! شُكْرًا يا أَمُّونَة!')}},
{im:['puddle','jump','stand'],bg:['puddle',.51],async f(ok){
 const w=add('water',[.507,.87,.2,'w'],0,'tap','<div class="in"></div>');w.ar=(.56*16)/(.2*9);box(w);
 const g=add('stand',[.5,.83,.5],[.5,.83,.4],'br');g.e.style.pointerEvents='none';
 ask('هَيّا نَقْفِزُ في الماء! اِلْمَسي الماء!');
 for(const t of['واحِد!','اِثْنان!','ثَلاثَة!']){await tapOn(w);if(!ok())return;snd.boing();swap(g,'jump');ask(t);
  await an(g,[{transform:'none'},{transform:'translateY(-34%)'},{transform:'none'}],760,{easing:'cubic-bezier(.3,.6,.6,1)'});if(!ok())return;swap(g,'stand');sfx('splash',.9);burst('drop',...mid(g,.97),18,190,1);await wait(350);if(t!='ثَلاثَة!')q='مَرَّةً أُخْرى! اِلْمَسي الماء!'}
 swap(g,'jump');hop(g);await wait(300);await ask('يا سَلام! ثَلاثُ قَفَزات!')}},
{im:['garden','point','duck','duckling'],bg:['garden',.3],async f(ok){
 const g=add('point',[.14,.93,.52],[.25,.7,.29],'br'),m=add('duck',[.8,.93,.56],[.72,.83,.37],'tap br'),d=add('duckling',[.45,.94,.25],[.26,.95,.17],'tap br');
 snd.peep();ask('أَيْنَ ماما؟ اِلْمَسي البَطَّةَ الكَبيرَة!');
 for(;;){const t=await tapOn([m,d],m);if(!ok())return;if(t==m)break;snd.peep();hop(d);ask('هٰذِهِ صَغيرَة! أَيْنَ الكَبيرَة؟');setTimeout(()=>{if(ok())giggle(m)},1200)}
 snd.quack();sfx('ok',.5);ask('نَعَمْ! هٰذِهِ ماما الكَبيرَة!');hop(m,8);an(d,[{transform:'none'},{transform:'translateY(-12%) rotate(-6deg)'},{transform:'none'},{transform:'translateY(-12%) rotate(6deg)'},{transform:'none'}],900);await go(d,[.64,.95,.25],[.5,.93,.17]);
 snd.peep();burst('heart',...mid(d,.2),10,140);hop(d);await wait(1700)}},
{im:['garden','point','tree','bear','hug'],bg:['garden',.5],async f(ok){
 const d=add('bear',[.745,.86,.26],[.71,.79,.175]),t=add('tree',[.66,.9,.84],[.6,.82,.62],'tap'),g=add('point',GL,GP,'br');g.e.style.pointerEvents='none';
 const peek=d.in.animate([{transform:'translateX(-26%) rotate(0)'},{transform:'translateX(0) rotate(9deg)',offset:.3},{transform:'translateX(0) rotate(9deg)',offset:.7},{transform:'translateX(-26%) rotate(0)'}],{duration:2600,iterations:1/0,easing:'ease-in-out'});d.e.style.pointerEvents='none';
 ask('أَرى أُذُنًا! مَنْ وَراءَ الشَّجَرَة؟ اِلْمَسيها!');await tapOn(t);if(!ok())return;
 peek.cancel();st.append(d.e);snd.boing();sfx('ok',.6);an(d,[{transform:'none'},{transform:'translateY(-45%) rotate(-8deg)'},{transform:'none'}],850);await go(d,[.5,.95,.42],[.68,.965,.3]);burst('spark',...mid(d),12,160);
 await ask('كوكو! وَجَدْتِني يا أَمُّونَة!');if(!ok())return;rm(d);swap(g,'hug');g.e.classList.remove('mv');await go(g,[.42,.95,.66],[.5,.96,.5]);burst('heart',...mid(g,.35),14,190);sfx('win');confetti();hop(g,8);await ask('أَحْسَنْتِ! وَجَدْنا دَبْدوبًا!');await wait(500)}},
{im:['garden','hug','cat','rabbit','duck','duckling','night','pj','moon'],bg:['garden',.5],async f(ok){
 const A=[add('rabbit',[.83,.84,.46],[.8,.68,.27]),add('cat',[.16,.86,.38],[.2,.67,.22]),add('duck',[.31,.93,.36],[.16,.9,.23]),add('duckling',[.69,.95,.2],[.85,.9,.13])],g=add('hug',[.5,.95,.62],[.5,.94,.42]);
 const party=setInterval(()=>ok()?A.forEach((o,i)=>setTimeout(()=>hop(o,12),i*130)):clearInterval(party),1000);confetti();sfx('win',.5);await ask('كُلُّ الأَصْدِقاءِ فَرِحون!');await wait(900);clearInterval(party);if(!ok())return;
 st.classList.add('off');await wait(460);if(!ok())return;bg('night',.38);window.QUIET=true;duck();st.classList.remove('off');
 const m=add('moon',[.38,.395,.185,'w'],0,'tap','<div class="in"><img src="img/moon.webp" alt=""></div>'),p=add('pj',[.62,.95,.6],[.56,.95,.44],'tap br');
 ask('وَقْتُ النَّوْم! اِلْمَسي دَبْدوبًا!');await tapOn(p);if(!ok())return;
 burst('heart',...mid(p,.35),12,170);snd.twinkle();an(p,[{transform:'none'},{transform:'scale(1.06)'},{transform:'none'}],1100);await ask('ما أَحْلى هٰذا الحِضْن!');if(!ok())return;
 m.e.classList.add('glow');ask('وَالآنَ اِلْمَسي القَمَر!');await tapOn(m);if(!ok())return;
 $('#dim').classList.add('on');snd.lull();await wait(1500);ask('تُصْبِحينَ عَلى خَيْرٍ يا أَمُّونَة. تُصْبِحُ عَلى خَيْرٍ يا دَبْدوب.');await wait(5200)}}
];
/* ---- play ---- */
async function play(from=0){const me=++run,ok=()=>me==run;window.QUIET=false;duck();$('#dim').classList.remove('on');$('#end')?.remove();
 for(let i=from;i<SC.length;i++){$('#pg').innerHTML=SC.map((_,k)=>`<span class="${k<i?'on':''}">${ART.star}</span>`).join('');
  st.classList.add('off');await Promise.all([...SC[i].im.map(load),wait(i>from?460:0)]);if(!ok())return;SC[i+1]?.im.forEach(load);ask('',1);bg(...SC[i].bg);st.classList.remove('off');const w=SC[i].f(ok);await w;if(!ok())return;sfx('ok',.3)}
 addStar('bear-find');$('#pg').innerHTML=SC.map(()=>`<span class="on">${ART.star}</span>`).join('');
 /* the game stops here by itself: it never restarts alone */
 const e=el('div','',`<button class="rb g" aria-label="إلى الخريطة">${ICON.next}</button><button class="rb y" aria-label="مرة أخرى">${ICON.again}</button>`);e.id='end';document.body.append(e);e.children[0].onclick=()=>$('#back').click();e.children[1].onclick=()=>{hush();play()}}
bg('garden',.5);SC[0].im.forEach(load);
$('#go').onclick=()=>{audio();$('#open').remove();sfx('pop');play()};
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
}
