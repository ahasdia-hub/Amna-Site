{
const $=s=>document.querySelector(s),el=(t,c='',h='')=>{const e=document.createElement(t);if(c)e.className=c;e.innerHTML=h;return e};
const rnd=n=>Math.floor(Math.random()*n),mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a},wait=ms=>new Promise(r=>setTimeout(r,ms));
const pad=n=>String(n).padStart(2,'0'),low=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- files: beside the page, or packed inside it (window.PACK) ---------- */
const MIME={mp4:'video/mp4',jpg:'image/jpeg',mp3:'audio/mpeg'},urls={};
const unpack=n=>{const b=atob(PACK[n]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const packed=n=>window.PACK&&PACK[n];
const bytes=async n=>packed(n)?unpack(n).buffer:(await fetch('m/'+n)).arrayBuffer();
const src=n=>packed(n)?urls[n]??=URL.createObjectURL(new Blob([unpack(n)],{type:MIME[n.split('.')[1]]})):'m/'+n;
const vids={},video=n=>vids[n]??=bytes(n).then(b=>URL.createObjectURL(new Blob([b],{type:MIME.mp4}))).catch(()=>{delete vids[n];return'm/'+n});
const face=a=>src(`a_${a}.jpg`);

/* ---------- saved state ---------- */
let S={page:0,stars:{},read:true,auto:false,music:true,rate:.85,voice:'auto'};
try{Object.assign(S,JSON.parse(localStorage.getItem('ammouna')||'{}'))}catch{}
const save=()=>{try{localStorage.setItem('ammouna',JSON.stringify(S))}catch{}};

/* ---------- sounds ---------- */
let ac,master,mg,mus;const bufs={};
const buf=n=>bufs[n]??=bytes(n+'.mp3').then(b=>new Promise((y,x)=>ac.decodeAudioData(b,y,x))).catch(()=>null);
function audio(){
 if(ac){if(ac.state!='running')ac.resume();return}
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
 ac=new C();master=ac.createGain();master.connect(ac.destination);mg=ac.createGain();mg.gain.value=0;mg.connect(master);ac.resume();
 for(const n of['pop','ok','no','page','win'])buf(n);
 buf('music').then(b=>{if(!b)return;mus=ac.createBufferSource();mus.buffer=b;mus.loop=true;mus.loopStart=.05;mus.loopEnd=.05+22.08;mus.connect(mg);mus.start(0,.05);duck()});
 if(syn)try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;syn.speak(u)}catch{}/* iPhone needs a first word inside a tap */
}
let talking=false;const duck=()=>{if(ac)mg.gain.setTargetAtTime(S.music?(talking?.05:.2):0,ac.currentTime,.25)};
async function sfx(n,v=.8){if(!ac)return;const b=await buf(n);if(!b)return;const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=v;s.buffer=b;s.connect(g).connect(master);s.start()}

/* ---------- narration: mother's recording > device voice > Claude voice ---------- */
const syn=window.speechSynthesis;let voices=[],ctts=null,job=0,cur=null;
const FEM=/laila|layla|mariam|maryam|salma|zariyah|fatima|amina|hoda|sana|rana|amal|iman|rania|noura|aysha|layan|hala|yasmin|mouna|female|arz|arc/i,MAL=/maged|majed|tarik|naayf|hamed|shakir|taim|moaz|bassel|fahed|jamal|rami|hedi|\bali\b|omar|abdullah|saleh|ismael|laith|\bmale\b|-ard-|-are-/i;
const score=v=>(FEM.test(v.name+v.voiceURI)?4:MAL.test(v.name+v.voiceURI)?0:2)+(/natural|enhanced|premium|online/i.test(v.name)?1:0);
const loadV=()=>{voices=syn?syn.getVoices().filter(v=>/^ar/i.test(v.lang)).sort((a,b)=>score(b)-score(a)):[]};
loadV();if(syn)syn.addEventListener?.('voiceschanged',loadV);
let refused=false;/* the viewer turned Claude's reading off: stay silent */
const cttsReady=window.claude?.use?claude.use('tts').then(t=>{ctts=t;t?.onLine?.(({id})=>cur?.line?.(+id))}).catch(()=>{}):Promise.resolve();
/* tell the parents why there is no reading voice, once per visit */
let told=false;const why=()=>syn?'لم يُصدر الجهاز صوتًا عربيًا. ثبّتوا صوتًا عربيًا من إعدادات الهاتف (تحويل النص إلى كلام)، أو أضيفوا تسجيلًا بصوتكم.':'القراءة الصوتية غير متاحة داخل هذا التطبيق. افتحوا الكتاب في متصفح Chrome أو Safari، أو أضيفوا تسجيلًا بصوتكم.';
function noVoice(){if(told||refused)return;told=true;$('#nv span').textContent=why();$('#nv').hidden=false}
const est=t=>900+t.replace(/[\u064B-\u0670]/g,'').length*85/S.rate;
let recAudio=null;
function hush(){job++;cur=null;try{syn?.cancel()}catch{}if(ctts?.active?.())ctts.stop().catch(()=>{});if(recAudio){recAudio.pause();recAudio=null}talking=false;duck();document.body.classList.remove('talk');setHear()}
function pick(){
 if(S.voice=='claude'&&ctts)return'claude';
 if(S.voice!='auto'&&S.voice!='claude'){const v=voices.find(v=>v.voiceURI==S.voice);if(v)return v}
 if(voices[0]&&score(voices[0])>=4)return voices[0];
 return ctts?'claude':voices[0]||null;
}
/* say(lines,{key,line(i),word(i,charIndex)}) resolves true when read to the end */
async function say(lines,o={}){
 hush();const me=job;lines=[].concat(lines);cur=o;talking=true;duck();setHear();const live=()=>me==job;
 const done=()=>{if(live()){talking=false;cur=null;duck();setHear();return true}return false};
 const blob=o.key&&await recGet(o.key);if(!live())return false;
 if(blob){
  const a=recAudio=new Audio(URL.createObjectURL(blob)),len=lines.map(t=>t.length),sum=len.reduce((x,y)=>x+y);let last=-1;
  a.ontimeupdate=()=>{if(!isFinite(a.duration)||!live())return;let p=a.currentTime/a.duration*sum,i=0;while(i<len.length-1&&p>len[i])p-=len[i++];if(i!=last)o.line?.(last=i)};
  o.line?.(0);try{await a.play();await new Promise(r=>{a.onended=r;a.onpause=r;a.onerror=r})}catch{}return done();
 }
 if(!voices.length)loadV();if(!voices.length&&!ctts)await Promise.race([cttsReady,wait(1500)]);if(!live())return false;loadV();
 let v=pick(),heard=0;
 if(v=='claude'){
  o.line?.(0);const L=lines.map((text,i)=>({text,id:String(i),voice:'airy',rate:Math.max(.7,S.rate)}));
  try{await ctts.speak(L);return done()}catch(e){if(!live())return false;if(e?.code=='not_granted'){ctts=null;refused=true}v=voices[0]||null}
 }
 for(let i=0;i<lines.length;i++){
  o.line?.(i);
  if(syn&&!refused){await wait(60);if(!live())return false;
   await new Promise(r=>{const u=window._u=new SpeechSynthesisUtterance(lines[i]);if(v&&v!='claude'){u.voice=v;u.lang=v.lang}else u.lang='ar';u.rate=S.rate;u.pitch=v&&MAL.test(v.name+v.voiceURI)?1.5:1.1;
    let on=0;const t0=setTimeout(()=>{if(!on&&live()){noVoice();r()}},Math.max(4000,est(lines[i]))),t=setTimeout(r,est(lines[i])*2.5+4000);u.onstart=()=>{on=1;heard=1;clearTimeout(t0)};u.onend=()=>{clearTimeout(t);clearTimeout(t0);r()};u.onerror=e=>{clearTimeout(t);clearTimeout(t0);if(live()&&!/cancel|interrupt/.test(e.error||'')){noVoice();setTimeout(r,on?0:est(lines[i]))}else r()};u.onboundary=e=>{if(live()&&e.name!='sentence')o.word?.(i,e.charIndex)};syn.speak(u)});
  }else{if(o.key||i==0)noVoice();await wait(est(lines[i]))}
  if(!live())return false;await wait(260);if(!live())return false;
 }
 return done();
}
/* home recordings live in this browser only */
let idb=null;const dbp=new Promise(r=>{try{const q=indexedDB.open('ammouna',1);q.onupgradeneeded=()=>q.result.createObjectStore('rec');q.onsuccess=()=>r(idb=q.result);q.onerror=()=>r(null)}catch{r(null)}});
const tx=(m,f)=>dbp.then(d=>d?new Promise(r=>{const q=f(d.transaction('rec',m).objectStore('rec'));q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}):null);
const recGet=k=>tx('readonly',s=>s.get(k)),canMic=!window.claude&&!!navigator.mediaDevices?.getUserMedia&&!!window.MediaRecorder;$('#rb').hidden=!canMic;$('#nx').onclick=()=>$('#nv').hidden=true;$('#nr').onclick=()=>{$('#nv').hidden=true;recMode()};

/* ---------- pages ---------- */
const pic=$('#pic'),im=$('#im'),vd=$('#vd'),hots=$('#hots'),book=$('#book');let P=0,onCover=true;
for(const[i,k]of Object.entries({home:'map',gear:'gear',back:'prev',go:'next',inf:'info',gm:'play',rb:'mic',rd:'trash',rx:'x'}))$('#'+i).innerHTML=ICON[k];
function setHear(){$('#hear').innerHTML=talking?ICON.stop:ICON.ear;$('#hear').setAttribute('aria-label',talking?'إيقاف القراءة':'اسمعي القصة')}
setHear();
const pct=(x,y)=>`left:${x/3.6}%;top:${y/6.4}%`;
function show(i,dir){
 const p=PAGES[i],n=pad(i+1);
 if(dir&&!low){$('#flip')?.remove();const f=el('div');f.id='flip';const c=pic.cloneNode(true);c.removeAttribute('id');c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));c.querySelector('video')?.remove();c.querySelectorAll('.hot,.pop').forEach(e=>e.remove());c.style.transform='';f.append(c);$('#stage').append(f);f.className=dir>0?'nx':'pv';f.onanimationend=e=>{if(e.target==f)f.remove()}}
 P=i;pic.style.setProperty('--f',p.f);im.src=src(n+'.jpg');im.alt=p.name;$('#bg').style.backgroundImage=`url(${src(n+'.jpg')})`;
 vd.classList.remove('on');vd.pause();
 video(n+'.mp4').then(u=>{if(P!=i)return;vd.src=u;vd.play().catch(()=>{})});
 if(PAGES[i+1])setTimeout(()=>{video(pad(i+2)+'.mp4');new Image().src=src(pad(i+2)+'.jpg')},900);
 hots.innerHTML='';
 for(const[x,y,w,h,t,r]of p.sign||[]){const s=el('div','sign');s.style.cssText=`left:${x/3.6}%;top:${y/6.4}%;width:${w/3.6}%;height:${h/6.4}%;transform:rotate(${r}deg)`;const lines=t.length>14&&w<100?2:1,c=t.replace(/[\u064B-\u0670]/g,'').length;s.innerHTML=`<span style="font-size:min(${lines>1?30:52}cqh,${Math.round(150/(lines>1?Math.ceil(c/2)+1:c))}cqw)"></span>`;s.firstChild.textContent=t;hots.append(s)}
 for(const[k,[x,y,r,snd,t]]of p.hot.entries()){const b=el('button','hot','<i></i>');b.style.cssText=pct(x,y)+`;width:${r*2/3.6}%;aspect-ratio:1`;b.firstChild.style.animationDelay=k*.8+1+'s';b.setAttribute('aria-label',t);b.onclick=()=>touch(b,x,y,snd,t);hots.append(b)}
 $('#txt').innerHTML='';$('#dots').innerHTML='';
 p.say.forEach((t,j)=>{const l=el('p','ln');let c=0;for(const w of t.split(' ')){const b=el('b');b.textContent=w;b.dataset.c=c;c+=w.length+1;l.append(b,' ')}l.onclick=()=>{if(!talking)line((j+1)%p.say.length)};$('#txt').append(l);$('#dots').append(el('i'))});
 line(0);$('#prog i').style.width=(i+1)/PAGES.length*100+'%';$('#iw').hidden=!p.facts;$('#go').classList.remove('wig');fxKind=p.fx;parts=[];
}
vd.onplaying=()=>vd.classList.add('on');
const line=i=>{for(const q of['.ln','#dots i'])document.querySelectorAll(q).forEach((e,j)=>e.classList.toggle('cur',j==i));document.querySelectorAll('.ln b.w').forEach(e=>e.classList.remove('w'))};
const word=(i,c)=>{let m;document.querySelectorAll('.ln')[i]?.querySelectorAll('b').forEach(b=>{b.classList.remove('w');if(+b.dataset.c<=c)m=b});m?.classList.add('w')};
function touch(b,x,y,snd,t){
 audio();hush();sfx(snd);hots.querySelectorAll('.pop').forEach(e=>e.remove());
 const s=$('#stage').getBoundingClientRect(),r=b.getBoundingClientRect(),pw=pic.getBoundingClientRect().width||1,q=el('div','pop');q.textContent=t;
 $('#stage').append(q);const w=q.offsetWidth/2+8;q.style.left=Math.min(s.width-w,Math.max(w,r.left-s.left+r.width/2))+'px';q.style.top=Math.max(118,r.top-s.top+r.height*.25)+'px';setTimeout(()=>q.remove(),1700);
 pic.style.transformOrigin=`${x/3.6}% ${y/6.4}%`;pic.style.transform='scale(1.13)';setTimeout(()=>pic.style.transform='',900);
}
async function read(){
 const i=P,ok=await say(PAGES[i].say,{key:'p'+i,line,word});if(!ok||P!=i||onCover)return;
 $('#go').classList.add('wig');
 if(S.auto&&i<PAGES.length-1&&!$('#layer').firstChild){await wait(1600);if(P==i&&!talking&&!$('#layer').firstChild)turn(1)}
}
function turn(d){
 audio();const n=P+d;if(n<0)return cover();if(n>=PAGES.length)return finale();
 hush();sfx('page');show(n,d);S.page=n;save();recUI();const i=P;setTimeout(()=>{if(P==i&&S.read&&!onCover&&$('#rec').hidden&&!$('#layer').firstChild)read()},700);
}
function cover(){hush();onCover=true;book.className='cv';show(0);$('#cont').hidden=!S.page}
function open(i){audio();onCover=false;book.className='on';show(i,0);S.page=i;save();recUI();if(S.read)read()}
$('#start').onclick=()=>open(0);$('#cont').onclick=()=>open(Math.min(S.page,PAGES.length-1));
$('#go').onclick=()=>turn(1);$('#back').onclick=()=>turn(-1);
$('#hear').onclick=()=>{audio();talking?hush():read()};
$('#inf').onclick=info;$('#gm').onclick=()=>game();$('#home').onclick=map;$('#gear').onclick=settings;
addEventListener('keydown',e=>{if($('#layer').firstChild){if(e.key=='Escape')close();return}if(onCover)return;if(e.key=='ArrowLeft')turn(1);if(e.key=='ArrowRight')turn(-1)});
let sx=null,sy;$('#stage').addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY});addEventListener('pointerup',e=>{if(sx==null||onCover){sx=null;return}const d=e.clientX-sx;if(Math.abs(d)>70&&Math.abs(e.clientY-sy)<60)turn(d>0?1:-1);sx=null});
$('#stage').style.touchAction='none';
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();ac?.suspend()}else{ac?.resume();vd.play().catch(()=>{})}});

/* ---------- panels ---------- */
let stopGame=()=>{};
function close(){stopGame();stopGame=()=>{};hush();$('#layer').innerHTML='';vd.play().catch(()=>{})}
function panel(html,label){audio();close();vd.pause();const o=el('div','ov'),s=el('div','sh',html);s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');s.setAttribute('aria-label',label);const c=el('button','rb s r cl',ICON.x);c.setAttribute('aria-label','إغلاق');c.onclick=close;s.prepend(c);o.append(s);$('#layer').append(o);return s}
function info(){
 const p=PAGES[P],s=panel(`<div class="hd"><div class="face" style="background-image:url(${face(p.id)})"></div><div><h2>${p.name}</h2><button class="rb y" aria-label="صوت الحيوان">${ART.note}</button></div></div><div class="facts">${p.facts.map(([i,t])=>`<button class="fact">${ART[i]}<span>${t}</span></button>`).join('')}</div><button class="big g" style="flex:none">${ICON.play}هَيّا نَلْعَب!</button>`,p.name);
 const F=[...s.querySelectorAll('.fact')],mark=i=>F.forEach((f,j)=>{f.classList.toggle('cur',j==i);if(j==i)f.scrollIntoView({block:'nearest',behavior:'smooth'})});
 s.querySelector('.hd button').onclick=()=>{hush();mark(-1);sfx(p.id)};
 F.forEach((f,i)=>f.onclick=()=>{sfx('pop',.5);mark(i);say(p.facts[i][1]).then(k=>k&&mark(-1))});
 s.querySelector('.big').onclick=()=>game();
 sfx(p.id,.6);const me=job;setTimeout(()=>{if(job==me&&s.isConnected&&S.read)say(p.facts.map(f=>f[1]),{line:mark}).then(k=>k&&mark(-1))},1900);
}
function map(){
 const s=panel(`<h2>خَريطَةُ الحَديقَة</h2><div class="mp">${PAGES.map((p,i)=>`<button class="${i==P?'now':''}"><span class="face" style="background-image:url(${face(p.face||p.id)})"></span>${p.name}${S.stars[p.id]?`<em>${ART.star}</em>`:''}</button>`).join('')}</div>`,'خريطة الحديقة');
 s.querySelectorAll('.mp button').forEach((b,i)=>b.onclick=()=>{close();sfx('page');open(i)});
}
function finale(){
 const n=Object.keys(S.stars).length,s=panel(`<div class="face" style="width:150px;aspect-ratio:1;background-image:url(${face('girl')})"></div><h2>النِّهايَة</h2><div class="row"><div style="width:62px">${ART.star}</div><h2>${n} / ${PAGES.length}</h2></div><h2 style="font-size:22px">${n==PAGES.length?'جَمَعْتِ كُلَّ النُّجومِ! أَنْتِ بَطَلَةُ الحَديقَةِ!':'في كُلِّ لُعْبَةٍ نَجْمَةٌ. هَيّا نَجْمَعُها كُلَّها!'}</h2><div class="row"><button class="big g">${ICON.map}الخَريطَة</button><button class="big">${ICON.again}مِنَ البِدايَة</button></div>`,'النهاية');
 const[b1,b2]=s.querySelectorAll('.big');b1.onclick=map;b2.onclick=()=>{close();S.page=0;save();cover()};sfx('win');confetti();
 if(S.read)say('اِنْتَهَتِ القِصَّةُ. شُكْرًا لَكِ يا صَديقَتي!');
}
function settings(){
 loadV();const nm=v=>v.name.replace(/^(Microsoft|Google) /,'')+(FEM.test(v.name+v.voiceURI)?' (اِمْرَأَة)':MAL.test(v.name+v.voiceURI)?' (رَجُل)':'');
 const s=panel(`<h2>لِلأَهْل</h2><div class="set">
 <label>صوت القراءة<select id="sv"><option value="auto">تلقائي (صوت امرأة إن وُجد)</option></select></label>
 <label>سرعة القراءة<select id="sr"><option value=".7">بطيئة</option><option value=".85">هادئة</option><option value="1">عادية</option></select></label>
 <div class="li"><span>جَرِّبوا الصوت</span><button class="rb s" id="st" aria-label="تجربة الصوت">${ICON.ear}</button></div>
 <label>قراءة كل صفحة عند فتحها<input type="checkbox" id="s1"></label>
 <label>قلب الصفحات تلقائيًا<input type="checkbox" id="s2"></label>
 <label>موسيقى هادئة<input type="checkbox" id="s3"></label>
 <div class="li"><span>أضيفوا القراءة بصوتكم</span><button class="rb s r" id="sc" aria-label="إضافة تسجيل">${ICON.mic}</button></div>
 <p id="nov"></p></div>`,'إعدادات للأهل');
 const sv=$('#sv');if(ctts)sv.add(new Option('صوت Claude','claude'));voices.forEach(v=>sv.add(new Option(nm(v),v.voiceURI)));sv.value=S.voice;if(sv.selectedIndex<0)sv.value='auto';
 $('#sr').value=String(S.rate).replace(/^0/,'');$('#s1').checked=S.read;$('#s2').checked=S.auto;$('#s3').checked=S.music;
 if(!voices.length&&!ctts)$('#nov').textContent=why();
 const test=()=>say('مَرْحَبًا! أَنا أَقْرَأُ لَكُمْ قِصَّةَ أَمُّونَةَ.');
 sv.onchange=()=>{S.voice=sv.value;save();test()};$('#sr').onchange=e=>{S.rate=+e.target.value;save();test()};$('#st').onclick=test;
 $('#s1').onchange=e=>{S.read=e.target.checked;save()};$('#s2').onchange=e=>{S.auto=e.target.checked;save()};$('#s3').onchange=e=>{S.music=e.target.checked;save();duck()};
 $('#sc').onclick=recMode;
}
/* recording mode: record here, or choose audio files (several at once fill the next pages in name order) */
function recMode(){close();if(onCover)open(0);hush();$('#rec').hidden=false;recUI()}
$('#ru').innerHTML=ICON.up;$('#ru').onclick=()=>$('#rf').click();
$('#rf').onchange=async e=>{const f=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})).slice(0,PAGES.length-P),p0=P;e.target.value='';if(!f.length)return;for(const[i,x]of f.entries())await tx('readwrite',s=>s.put(x,'p'+(p0+i)));recUI();say(PAGES[P].say,{key:'p'+P,line})};
let mr=null;
async function recUI(m){if($('#rec').hidden)return;const has=await recGet('p'+P);$('#rec span').textContent=m||(mr?'نُسَجِّلُ الآن…':`صفحة ${P+1}: `+(has?'مُسَجَّلَة':(canMic?'سجّلوا أو اختاروا ملفًا':'اختاروا ملف صوت')));$('#rd').hidden=!has||!!mr;$('#rb').innerHTML=mr?ICON.stop:ICON.mic;$('#rb').classList.toggle('live',!!mr)}
$('#rb').onclick=async()=>{if(mr){mr.stop();return}hush();try{const st=await navigator.mediaDevices.getUserMedia({audio:true}),k='p'+P,c=[];if(ac)mg.gain.value=0;mr=new MediaRecorder(st);mr.ondataavailable=e=>c.push(e.data);
 mr.onstop=async()=>{st.getTracks().forEach(t=>t.stop());const b=new Blob(c,{type:mr.mimeType});mr=null;await tx('readwrite',s=>s.put(b,k));recUI();if('p'+P==k)say(PAGES[P].say,{key:k,line})};
 mr.start();recUI();let i=0;const L=PAGES[P].say;for(;mr&&i<L.length;i++){line(i);await wait(est(L[i]))}}catch{mr=null;recUI('لا يمكن استخدام الميكروفون هنا')}};
$('#rd').onclick=()=>tx('readwrite',s=>s.delete('p'+P)).then(()=>recUI());$('#rx').onclick=()=>{mr?.stop();$('#rec').hidden=true;duck()};

/* ---------- games ---------- */
function game(){
 const p=PAGES[P],g=p.game,s=panel(`<div class="gh"><button class="rb s" aria-label="اسمعي السؤال">${ICON.ear}</button><h2></h2></div><div class="gb"></div>`,'لعبة '+p.name),b=s.querySelector('.gb'),h=s.querySelector('h2');s.style.overflow='hidden auto';
 let q=g.q,dead=false,off=[];stopGame=()=>{dead=true;off.forEach(f=>f())};
 const K={p,g,b,n:0,alive:()=>!dead,off:f=>off.push(f),
  ask(t){q=t;h.textContent=t;say(t)},
  good(t){sfx('ok',.6);if(t)say(t)},
  bad(){sfx('no',.6);say(AGAIN[rnd(2)])},
  async win(){if(dead)return;await wait(650);if(dead)return;off.forEach(f=>f());off=[];S.stars[p.id]=1;save();sfx('win');confetti();
   const w=el('div','win',`<div class="st">${ART.star}</div><h2></h2><div class="row"><button class="rb y" aria-label="مرة أخرى">${ICON.again}</button><button class="big g">${ICON.next}نُكْمِلُ الزِّيارَة</button></div>`),t=PRAISE[rnd(4)];w.querySelector('h2').textContent=t;s.append(w);s.scrollTop=0;say(t);
   w.querySelector('.y').onclick=()=>game();w.querySelector('.big').onclick=()=>{close();turn(1)}}};
 s.querySelector('.gh button').onclick=()=>{say(q);if(g.snd)setTimeout(()=>sfx(g.snd),2600)};
 GAMES[g.t](K);if(q)K.ask(q);
}
const pos=(e,box)=>{const r=box.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
const counter=(K,n,art)=>{const c=el('div','cnt',`<span>${art}</span>`.repeat(n));K.b.append(c);return()=>{c.children[K.n].className='on';K.good(NUM[K.n]);return++K.n==n}};
const region=(k,[x,y,s])=>`background-image:url(${src(pad(k+1)+'.jpg')});background-size:${36000/s}% auto;background-position:${x/(360-s)*100}% ${y/(640-s)*100}%`;
const GAMES={
 choice(K){const{g,b}=K,left=[...g.ok];
  const tg=el('div','face tg'+(g.target?'':g.snd?' sp':''));if(g.target)tg.style.backgroundImage=`url(${face(g.target)})`;else if(g.snd){tg.innerHTML=ICON.ear;tg.onclick=()=>sfx(g.snd);setTimeout(()=>K.alive()&&sfx(g.snd),3300)}
  if(g.target||g.snd)b.append(tg);const ops=el('div','ops');b.append(ops);
  for(const it of mix(g.items)){const[k,n]=it.split(':'),o=el('button','op'+(k=='a'?' an':''),k=='p'?ART[n]:'');if(k=='a')o.style.backgroundImage=`url(${face(n)})`;o.setAttribute('aria-label',n);
   const give=()=>{const i=left.indexOf(it);if(i<0){o.classList.remove('bad');void o.offsetWidth;o.classList.add('bad');K.bad();return}
    left.splice(i,1);if(g.target){o.classList.add('gone');tg.classList.remove('yum');void tg.offsetWidth;tg.classList.add('yum');K.good(g.count?NUM[K.n++]:'')}else{o.classList.add('yes');K.good();sfx(n,.7)}if(!left.length)K.win()};
   let d=null;o.onpointerdown=e=>{if(o.matches('.gone,.yes')||!left.length)return;d=[e.clientX,e.clientY,0];o.setPointerCapture(e.pointerId)};
   o.onpointermove=e=>{if(!d||!g.target)return;const x=e.clientX-d[0],y=e.clientY-d[1];if(Math.hypot(x,y)>9)d[2]=1;if(d[2]){o.classList.add('drag');o.style.transform=`translate(${x}px,${y}px) scale(1.12)`}};
   o.onpointerup=e=>{if(!d)return;const m=d[2];d=null;o.classList.remove('drag');o.style.transform='';if(!m)return give();const r=tg.getBoundingClientRect();if(Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<r.width*.85)give()};
   o.onpointercancel=()=>{d=null;o.classList.remove('drag');o.style.transform=''};o.onclick=e=>{if(e.detail==0&&!o.matches('.gone,.yes')&&left.length)give()};ops.append(o)}
 },
 wash(K){const q=el('div','sq');q.style.cssText=region(P,[20,62,190]);const c=el('canvas'),t=el('div','tool',ART.sponge);t.style.cssText='left:80%;top:84%';q.append(c,t);K.b.append(q);c.width=c.height=400;const x=c.getContext('2d',{willReadFrequently:true});
  for(let i=0;i<120;i++){const a=rnd(400),d=rnd(400),r=26+rnd(34),g=x.createRadialGradient(a-r/4,d-r/4,2,a,d,r);g.addColorStop(0,'#9a6a3c');g.addColorStop(1,'#6e4522');x.fillStyle=g;x.beginPath();x.ellipse(a,d,r,r*.8,rnd(6),0,7);x.fill()}
  const total=clear();function clear(){const d=x.getImageData(0,0,400,400).data;let n=0;for(let i=3;i<d.length;i+=64)n+=d[i]>60;return n}
  let last=null,k=0,fin=false;const rub=e=>{if(fin)return;const[a,d]=pos(e,q);t.style.left=a*100+'%';t.style.top=d*100+'%';x.globalCompositeOperation='destination-out';x.lineWidth=92;x.lineCap='round';x.beginPath();x.moveTo(...(last||[a*400-1,d*400]));x.lineTo(a*400,d*400);last=[a*400,d*400];x.stroke();if(++k%14==1)sfx('splash',.35);
   if(k%8==0&&clear()<total*.12){fin=true;c.style.transition='opacity .5s';c.style.opacity=0;sfx('elephant');K.win()}};
  q.onpointerdown=e=>{q.setPointerCapture(e.pointerId);last=null;rub(e)};q.onpointermove=e=>{if(e.buttons)rub(e)};
 },
 spots(K){const q=el('div','sq');q.style.backgroundImage=`url(${face('croc')})`;const t=el('div','tool',ART.brush);t.style.cssText='left:22%;top:84%';let n=0;
  const S6=[[48,49],[64,55],[59,62],[73,68],[88,67],[85,50]].map(([a,d])=>{const s=el('div','spot');s.style.left=a+'%';s.style.top=d+'%';s.hp=5;q.append(s);return s});q.append(t);K.b.append(q);
  const rub=e=>{const[a,d]=pos(e,q);t.style.left=a*100+'%';t.style.top=d*100+4+'%';for(const s of S6)if(s.hp>0&&Math.hypot(a*100-parseFloat(s.style.left),d*100-parseFloat(s.style.top))<12){s.hp-=e.type=='pointerdown'?2:1;s.style.opacity=.3+s.hp*.14;if(s.hp<=0){s.classList.add('ok');K.good();if(++n==6){sfx('croc');K.win()}}}};
  q.onpointerdown=e=>{q.setPointerCapture(e.pointerId);rub(e)};q.onpointermove=e=>{if(e.buttons)rub(e)};
 },
 find(K){const{g,b}=K,[X,Y,W]=g.box,q=el('div','sq');q.style.cssText=region(P,g.box);b.append(q);let step=0,miss=0,open=true;const got=new Set();
  const list=()=>g.count?g.pts.map(([x,y],i)=>[x,y,i==4?26:17,i]):[[...g.steps[step].slice(1),step]];
  const ring=([x,y,r],c,t='')=>{const o=el('div','pt '+c);o.textContent=t;o.style.cssText=`left:${(x-X)/W*100}%;top:${(y-Y)/W*100}%;width:${r*2/W*100}%;aspect-ratio:1`;q.append(o);return o};
  q.onpointerdown=e=>{if(!open)return;const[a,d]=pos(e,q),px=X+a*W,py=Y+d*W;let m=list().filter(t=>!got.has(t[3])).map(t=>[Math.hypot(px-t[0],py-t[1])/t[2],t]).sort((u,v)=>u[0]-v[0])[0];
   if(!m)return;if(m[0]>1.25){K.bad();if(++miss>1){const h=ring(m[1],'hint');setTimeout(()=>h.remove(),1600)}return}
   miss=0;q.querySelectorAll('.hint').forEach(h=>h.remove());got.add(m[1][3]);if(g.count){ring(m[1],'ok',got.size);K.good(NUM[got.size-1]);if(got.size==g.pts.length)K.win()}
   else{open=false;const o=ring(m[1],'ok');K.good();sfx(K.p.id,.6);if(++step==g.steps.length)K.win();else setTimeout(()=>{if(!K.alive())return;o.remove();open=true;K.ask(g.steps[step][0])},1700)}};
  if(!g.count)setTimeout(()=>K.alive()&&K.ask(g.steps[0][0]),0);
 },
 puzzle(K){const{g,b}=K,q=el('div','sq pz');b.append(q);let o=[0,1,2,3],sel=-1,fin=false;while(o.some((v,i)=>v==i))o=mix(o);const[X,Y,W]=g.box,h=W/2;
  const draw=()=>[...q.children].forEach((c,i)=>{const v=o[i],x=X+(v%2?0:0)+(v%2)*h,y=Y+(v>>1)*h;c.style.cssText=region(P,[x,y,h]);c.className=i==sel?'sel':''});
  for(let i=0;i<4;i++){const c=el('button');c.setAttribute('aria-label','قطعة '+(i+1));c.onclick=()=>{if(fin)return;if(sel<0)sel=i,sfx('pop',.5);else{if(sel!=i){[o[i],o[sel]]=[o[sel],o[i]];sfx(o[i]==i||o[sel]==sel?'ok':'pop',.5)}sel=-1}draw();if(o.every((v,i)=>v==i)){fin=true;q.style.gap=0;sfx('bird');K.win()}};q.append(c)}q.dir='ltr';draw();
 },
 catch(K){const{g,b}=K,q=el('div','sq sky');q.style.cssText=region(P,[0,0,359]);b.append(q);const add=counter(K,5,ART[g.p]);let fin=false;const col=['#e5533d','#2f8fc4','#f6b021','#6db347','#d9508c'];
  const drop=()=>{if(fin||q.children.length>4)return;const f=el('button','fl'+(g.up?' up':''),ART[g.p]);f.setAttribute('aria-label',g.p);f.style.left=rnd(77)+'%';f.style.setProperty('--c',col[rnd(5)]);f.style.animationDuration=4.6+Math.random()*1.6+'s';f.onpointerdown=()=>{if(fin||f.hit)return;f.hit=1;f.classList.add('hit');sfx('pop');setTimeout(()=>f.remove(),260);if(add()){fin=true;K.win()}};f.onclick=e=>{if(e.detail==0)f.onpointerdown()};f.onanimationend=()=>f.remove();if(low){f.style.top=10+rnd(60)+'%'}q.append(f)};
  drop();const t=setInterval(drop,1050);K.off(()=>clearInterval(t));
 },
 holes(K){const{b}=K,q=el('div','sq hl');b.append(q);const add=counter(K,5,ART.paw);let at=-1,fin=false,t;
  const H=[...Array(6)].map((_,i)=>{const h=el('button','hole','<b></b>');h.setAttribute('aria-label','بيت الأرنب '+(i+1));h.firstChild.style.backgroundImage=`url(${face('rabbit')})`;h.onclick=()=>{if(fin||!h.classList.contains('up')||h.hit)return;h.hit=1;sfx('rabbit');h.classList.remove('up');if(add()){fin=true;K.win()}else{clearTimeout(t);t=setTimeout(next,700)}};q.append(h);return h});
  const next=()=>{if(fin||!K.alive())return;H.forEach(h=>h.classList.remove('up'));let n;do n=rnd(6);while(n==at);at=n;H[n].hit=0;H[n].classList.add('up');t=setTimeout(next,2900)};t=setTimeout(next,900);K.off(()=>clearTimeout(t));
 },
 trace(K){const q=el('div','sq tr'),D=[[14,82],[42,88],[72,70],[44,50],[20,32],[56,18]];let n=0;
  const seg=['M14 82C22 92 32 92 42 88','C56 84 74 84 72 70','C70 56 56 54 44 50','C28 46 12 44 20 32','C28 18 42 24 56 18'],path=k=>seg.slice(0,k).join('');
  q.innerHTML=`<svg viewBox="0 0 100 100"><path d="${path(5)}" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".7"/><path class="a" fill="none" stroke="#3f7a22" stroke-width="13" stroke-linecap="round"/><path class="a" fill="none" stroke="#8fd03f" stroke-width="10" stroke-linecap="round"/><path class="a" fill="none" stroke="#dcf59a" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7"/><g class="h" visibility="hidden"><path d="M76 13q8-1 12-5M76 13q8 1 13 1" stroke="#dd4b36" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="65" cy="15" rx="14" ry="10" fill="#8fd03f" stroke="#3f7a22" stroke-width="1.800" transform="rotate(-10 65 15)"/><circle cx="64" cy="11" r="3.600" fill="#fff"/><circle cx="65" cy="11" r="1.900" fill="#2b1a10"/><path d="M67 19q5 0 8-3" stroke="#3f7a22" stroke-width="1.600" fill="none" stroke-linecap="round"/></g></svg>`;
  K.b.append(q);const N=D.map(([x,y],i)=>{const o=el('button','nm');o.textContent=i+1;o.style.left=x+'%';o.style.top=y+'%';o.onclick=()=>hit(i,1);q.append(o);return o});N[0].classList.add('nx');
  const hit=(i,tap)=>{if(n>5)return;if(i!=n){if(tap&&i>n)K.bad();return}N[i].classList.remove('nx');N[i].classList.add('ok');K.good(NUM[i]);q.querySelectorAll('.a').forEach(a=>a.setAttribute('d',i?path(i):'M14 82h.1'));if(++n==6){N.forEach(o=>o.style.opacity=0);q.querySelector('.h').setAttribute('visibility','visible');sfx('snake');K.win()}else N[n].classList.add('nx')};
  q.onpointermove=e=>{if(!e.buttons&&e.pointerType=='mouse')return;const[a,d]=pos(e,q);const t=D[n];if(t&&Math.hypot(a*100-t[0],d*100-t[1])<9)hit(n)};
 },
 memory(K){const q=el('div','mm');K.b.append(q);let a=null,busy=false,n=0;
  for(const k of mix([...K.g.set,...K.g.set])){const c=el('button','cd',`<i>${ART.paw}</i>`);c.setAttribute('aria-label','بطاقة');c.style.backgroundImage=`url(${face(k)})`;
   c.onclick=async()=>{if(busy||c.classList.contains('op1'))return;c.classList.add('op1');sfx('pop',.6);if(!a){a=c;a.k=k;return}const b=a;a=null;if(b.k==k){b.classList.add('ok');c.classList.add('ok');K.good();sfx(k,.6);if(++n==3)K.win()}else{busy=true;await wait(1100);b.classList.remove('op1');c.classList.remove('op1');busy=false}};q.append(c)}
 }
};

/* ---------- floating bits over the picture, and confetti ---------- */
let fxKind='leaf',parts=[],conf=[];const fx=$('#fx'),fc=fx.getContext('2d'),cf=$('#cf'),cc=cf.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1);
const fit=()=>{for(const c of[fx,cf]){c.width=c.clientWidth*dpr;c.height=c.clientHeight*dpr}};new ResizeObserver(fit).observe(fx);addEventListener('resize',fit);fit();
const RATE={leaf:.02,snow:.16,drop:.10,fly:.012,dust:.08},LC=['#d98a2b','#c25e23','#8fae3a','#e3ad3b'],BC=['#ff8a5c','#5aa9e6','#ffd23f','#e86aa6'];
function confetti(){if(low)return;for(let i=0;i<110;i++)conf.push({x:cf.width/2,y:cf.height*.45,vx:(Math.random()-.5)*22*dpr,vy:-(5+Math.random()*17)*dpr,r:(5+Math.random()*7)*dpr,a:Math.random()*6,c:['#dd4b36','#ffc93c','#5a9c3b','#2f86ba','#e86aa6'][i%5],t:0});loopOn()}
let prev=0,run=false;const loopOn=()=>{if(!run){run=true;requestAnimationFrame(tick)}};
function tick(ts){
 const d=Math.min(3,(ts-prev)/16.7||1);prev=ts;const W=fx.width,H=fx.height,busy=$('#layer').firstChild;
 if(!busy&&!low){fc.clearRect(0,0,W,H);
  if(parts.length<46&&Math.random()<RATE[fxKind]*d){const k=fxKind,z=(.6+Math.random()*.8)*dpr;parts.push(k=='drop'?{k,z,x:W*(.55+Math.random()*.4),y:H*.12,vx:(Math.random()-.3)*2*dpr,vy:0,t:0}:k=='fly'?{k,z:z*1.1,x:Math.random()<.5?-20:W+20,y:H*(.35+Math.random()*.45),t:0,c:BC[rnd(4)]}:k=='dust'?{k,z,x:Math.random()*W,y:Math.random()*H,t:0}:{k,z,x:Math.random()*W,y:-20,t:Math.random()*9,c:LC[rnd(4)]});const l=parts.at(-1);l.s=l.x<0?1:-1}
  parts=parts.filter(o=>{o.t+=.016*d;const z=o.z;fc.save();
   if(o.k=='snow'){o.y+=1.1*z*d;o.x+=Math.sin(o.t*2)*.5*d;fc.globalAlpha=.85;fc.fillStyle='#fff';fc.beginPath();fc.arc(o.x,o.y,2.6*z,0,7);fc.fill()}
   else if(o.k=='leaf'){o.y+=.9*z*d;o.x+=Math.sin(o.t*1.6)*1.3*d;fc.translate(o.x,o.y);fc.rotate(Math.sin(o.t*1.8)*1.2);fc.scale(z,z*Math.abs(Math.cos(o.t*1.3))*.7+z*.3);fc.fillStyle=o.c;fc.beginPath();fc.moveTo(-9,0);fc.quadraticCurveTo(0,-8,10,0);fc.quadraticCurveTo(0,8,-9,0);fc.fill();fc.strokeStyle='#0003';fc.beginPath();fc.moveTo(-12,0);fc.lineTo(8,0);fc.stroke()}
   else if(o.k=='drop'){o.vy+=.09*dpr*d;o.x+=o.vx*d;o.y+=o.vy*d;fc.globalAlpha=.75;fc.fillStyle='#d9f3ff';fc.beginPath();fc.arc(o.x,o.y,2.8*z,0,7);fc.fill()}
   else if(o.k=='fly'){o.x+=o.s*1.1*dpr*d;o.y+=Math.sin(o.t*3)*1.1*dpr*d;fc.translate(o.x,o.y);fc.rotate(o.s*.35);const w=.35+.65*Math.abs(Math.sin(o.t*9));fc.scale(z*1.1,z*1.1);for(const s of[-1,1]){fc.save();fc.scale(s*w,1);for(const[f,q]of[['#4a2c17',1],[o.c,.82],['#fff8',.3]]){fc.fillStyle=f;fc.beginPath();fc.ellipse(9,-6,10*q,7.5*q,-.6,0,7);fc.fill();fc.beginPath();fc.ellipse(6.5,6,6.5*q,6*q,.6,0,7);fc.fill()}fc.restore()}fc.strokeStyle=fc.fillStyle='#4a2c17';fc.beginPath();fc.ellipse(0,0,1.7,8,0,0,7);fc.fill();fc.lineWidth=1;fc.beginPath();fc.moveTo(0,-7);fc.quadraticCurveTo(-2,-13,-6,-14);fc.moveTo(0,-7);fc.quadraticCurveTo(2,-13,6,-14);fc.stroke()}
   else{o.y-=.25*d;fc.globalAlpha=Math.sin(Math.min(1,o.t/5)*Math.PI)*.75;fc.fillStyle='#ffe9a8';fc.beginPath();fc.arc(o.x,o.y,1.9*z,0,7);fc.fill()}
   fc.restore();return o.y<H+30&&o.x>-40&&o.x<W+40&&!(o.k=='dust'&&o.t>5)&&o.t<30})}
 if(conf.length){cc.clearRect(0,0,cf.width,cf.height);conf=conf.filter(o=>{o.t+=d;o.vy+=.42*dpr*d;o.vx*=.985;o.x+=o.vx*d;o.y+=o.vy*d;o.a+=.15*d;cc.save();cc.translate(o.x,o.y);cc.rotate(o.a);cc.scale(1,Math.cos(o.a*1.7));cc.fillStyle=o.c;cc.fillRect(-o.r,-o.r/2,o.r*2,o.r);cc.restore();return o.y<cf.height+40});if(!conf.length)cc.clearRect(0,0,cf.width,cf.height)}
 requestAnimationFrame(tick);
}
if(!low)loopOn();
cover();
}
