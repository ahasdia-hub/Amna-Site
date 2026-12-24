/* shared by every section: sounds, Arabic voice, stars, Amouna's reactions */
const $=s=>document.querySelector(s),el=(t,c='',h='')=>{const e=document.createElement(t);if(c)e.className=c;e.innerHTML=h;return e};
const rnd=n=>Math.floor(Math.random()*n),mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a},pickN=(a,n)=>mix(a).slice(0,n),wait=ms=>new Promise(r=>setTimeout(r,ms));
const BASE=document.currentScript.src.replace(/shared\/core\.js.*/,''),IMG=BASE+'shared/img/',low=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* reading settings are the same ones the book saves */
let S={read:true,music:true,rate:.85,voice:'auto'};try{Object.assign(S,JSON.parse(localStorage.getItem('ammouna')||'{}'))}catch{}
const saveS=()=>{try{const o=JSON.parse(localStorage.getItem('ammouna')||'{}');localStorage.setItem('ammouna',JSON.stringify({...o,read:S.read,music:S.music,rate:S.rate,voice:S.voice}))}catch{}};
let STARS={};try{STARS=JSON.parse(localStorage.getItem('amna-stars')||'{}')}catch{}
const addStar=k=>{STARS[k]=1;try{localStorage.setItem('amna-stars',JSON.stringify(STARS))}catch{}};
/* ---- sounds ---- */
let ac,out,mg,talking=false;const bufs={};
const buf=n=>bufs[n]??=fetch(BASE+'shared/snd/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>new Promise((y,x)=>ac.decodeAudioData(b,y,x))).catch(()=>null);
const duck=()=>{if(ac)mg.gain.setTargetAtTime(S.music&&!window.QUIET?(talking?.04:.15):0,ac.currentTime,.25)};
const syn=window.speechSynthesis;
function audio(){
 if(ac){if(ac.state!='running')ac.resume();return}
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
 ac=new C();out=ac.createGain();out.connect(ac.destination);mg=ac.createGain();mg.gain.value=0;mg.connect(out);ac.resume();
 for(const n of['pop','ok','no','win'])buf(n);
 buf('music').then(b=>{if(!b)return;const m=ac.createBufferSource();m.buffer=b;m.loop=true;m.loopStart=.05;m.loopEnd=22.13;m.connect(mg);m.start(0,.05);duck()});
 if(syn&&!syn.speaking)try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;syn.speak(u)}catch{}
}
async function sfx(n,v=.8){if(!ac)return;const b=await buf(n);if(!b)return;const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=v;s.buffer=b;s.connect(g).connect(out);s.start()}
addEventListener('pointerdown',audio,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();ac?.suspend()}else ac?.resume()});
/* ---- voice: an Arabic woman's voice when the device has one ---- */
let voices=[],job=0,told=false;
const FEM=/laila|layla|mariam|maryam|salma|zariyah|fatima|amina|hoda|sana|rana|amal|iman|rania|noura|aysha|layan|hala|yasmin|mouna|female|arz|arc/i,MAL=/maged|majed|tarik|naayf|hamed|shakir|taim|moaz|bassel|fahed|jamal|rami|hedi|\bali\b|omar|abdullah|saleh|ismael|laith|\bmale\b|-ard-|-are-/i;
const score=v=>(FEM.test(v.name+v.voiceURI)?4:MAL.test(v.name+v.voiceURI)?0:2)+(/natural|enhanced|premium|online/i.test(v.name)?1:0);
const loadV=()=>{voices=syn?syn.getVoices().filter(v=>/^ar/i.test(v.lang)).sort((a,b)=>score(b)-score(a)):[]};loadV();syn?.addEventListener?.('voiceschanged',loadV);
const est=t=>700+t.replace(/[\u064B-\u0670]/g,'').length*80/S.rate;
function hush(){job++;try{syn?.cancel()}catch{}talking=false;duck()}
function noVoice(){if(told)return;told=true;const n=el('div','','<span></span><button class="big g">حَسَنًا</button>');n.id='nv';n.querySelector('span').textContent=syn?'لم يُصدر الجهاز صوتًا عربيًا. ثبّتوا صوتًا عربيًا من إعدادات الهاتف: تحويل النص إلى كلام.':'القراءة الصوتية غير متاحة هنا. افتحوا الموقع في متصفح Chrome أو Safari.';n.querySelector('button').onclick=()=>n.remove();document.body.append(n)}
async function say(t){
 hush();if(!S.read)return true;const me=job,live=()=>me==job;talking=true;duck();if(!voices.length)loadV();
 const v=voices.find(v=>v.voiceURI==S.voice)||voices[0];
 if(!syn){noVoice();await wait(est(t))}else{await wait(60);if(!live())return false;
  await new Promise(r=>{let on=0;const u=window._u=new SpeechSynthesisUtterance(t),e=est(t);if(v){u.voice=v;u.lang=v.lang}else u.lang='ar';u.rate=S.rate;u.pitch=v&&MAL.test(v.name+v.voiceURI)?1.5:1.12;
   const a=setTimeout(()=>{if(!on&&live()){noVoice();r()}},Math.max(4000,e)),b=setTimeout(r,e*2.5+4000),end=()=>{clearTimeout(a);clearTimeout(b);r()};
   u.onstart=()=>{on=1;clearTimeout(a)};u.onend=end;u.onerror=x=>{clearTimeout(a);clearTimeout(b);if(live()&&!/cancel|interrupt|not-allowed/.test(x.error||''))noVoice();r()};syn.speak(u)})}
 if(!live())return false;talking=false;duck();return true;
}
/* ---- Amouna reacts: happy.webp jumps, sad.webp blinks and encourages ---- */
const YES=['أَحْسَنْتِ!','رائِعَة!','مُمْتازَة!','يا سَلام!','بَطَلَة!'],NO=['لا بَأْس، حاوِلي مَرَّةً أُخْرى!','اِقْتَرَبْتِ! جَرِّبي ثانِيَةً!'];
const mood={};const moodUrl=async n=>{mood[n]??=fetch(IMG+n+'.webp').then(r=>r.blob()).catch(()=>null);const b=await mood[n];return b?URL.createObjectURL(b.slice(0,b.size,'image/webp')):IMG+n+'.webp'};
setTimeout(()=>{moodUrl('happy');moodUrl('sad')},800);
let reN=0;async function react(good,text,ms){
 $('#re')?.remove();const k=++reN,u=await moodUrl(good?'happy':'sad');if(k!=reN)return;text??=good?YES[rnd(YES.length)]:NO[rnd(NO.length)];
 const r=el('div',good?'':'no',`<div class="who"><img alt="" src="${u}"></div><div class="say"></div>`);r.id='re';r.querySelector('.say').textContent=text;document.body.append(r);
 sfx(good?'ok':'no',.6);if(good)confetti(60);const t=Date.now(),sp=say(text.replace('!',''));await Promise.race([sp,wait(3200)]);await wait(Math.max(0,(ms||(good?2100:1700))-(Date.now()-t)));
 r.classList.add('out');setTimeout(()=>{r.remove();URL.revokeObjectURL(u)},260);
}
let conf=[],cfr=0;function confetti(n=110){if(low)return;let c=$('#cf');if(!c){c=el('canvas');c.id='cf';document.body.append(c)}const d=Math.min(2,devicePixelRatio||1);c.width=innerWidth*d;c.height=innerHeight*d;
 for(let i=0;i<n;i++)conf.push({x:c.width/2,y:c.height*.45,vx:(Math.random()-.5)*24*d,vy:-(5+Math.random()*17)*d,r:(5+Math.random()*7)*d,a:Math.random()*6,c:['#dd4b36','#ffc93c','#5a9c3b','#2f86ba','#e86aa6'][i%5]});
 if(cfr)return;const x=c.getContext('2d'),f=()=>{x.clearRect(0,0,c.width,c.height);conf=conf.filter(o=>{o.vy+=.42*d;o.vx*=.985;o.x+=o.vx;o.y+=o.vy;o.a+=.15;x.save();x.translate(o.x,o.y);x.rotate(o.a);x.scale(1,Math.cos(o.a*1.7));x.fillStyle=o.c;x.fillRect(-o.r,-o.r/2,o.r*2,o.r);x.restore();return o.y<c.height+40});cfr=conf.length?requestAnimationFrame(f):0};cfr=requestAnimationFrame(f)}
