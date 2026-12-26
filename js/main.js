import{Cam}from'./cam.js';import{YERLER}from'./sahne.js';import{Ses}from'./ses.js';import{El}from'./el.js';import{paketle,ac,baslik}from'./yazi.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],cv=$('#cam'),Q=new URLSearchParams(location.search);
let C;try{C=new Cam(cv)}catch(e){console.error(e);$('#hata').hidden=false;$('#hata').textContent='Bu tarayıcı WebGL2 açamadı. Chrome, Safari ya da Firefox\'un güncel sürümüyle dene.';throw e}
const ses=new Ses(),az=matchMedia('(prefers-reduced-motion:reduce)').matches;
const A=Object.assign({yer:'bogaz',yag:32,sur:52,ses:1},(()=>{try{return JSON.parse(localStorage.getItem('bugu.v1'))||{}}catch(e){return{}}})());const sakla=()=>{try{localStorage.setItem('bugu.v1',JSON.stringify(A))}catch(e){}};
let W=1,H=1,ol=1,arac=0,cizgiler=[],oynat=null,foto=null,son=performance.now(),T0=son,islem=0,simdi=0;
const sz=()=>Math.max(.86,Math.min(1.5,Math.min(W,H)/760)),kal=a=>(a==1?66:a==2?110:14.5)*sz();
function boyut(){W=innerWidth;H=innerHeight;C.boyut(W,H,Q.has('dpr')?+Q.get('dpr'):devicePixelRatio||1,ol)}
addEventListener('resize',boyut);boyut();
// --- ipucu
let ipS;function ipucu(y,s=4200){const e=$('#ipu');e.textContent=y;e.classList.add('v');clearTimeout(ipS);if(s)ipS=setTimeout(()=>e.classList.remove('v'),s)}
const ipKapa=()=>{clearTimeout(ipS);$('#ipu').classList.remove('v')};
// --- çizim: her parmak/el/yazan için bir kalem
const kalem=new Map();
function indir(id,x,y,a,w){const k={x,y,lx:x,ly:y,mx:x,my:y,a,w,yol:0,su:0,hiz:0,sd:0,kay:a<2?{t:a,w,p:[[x,y]],z:simdi}:null,t:simdi,bek:[]};kalem.set(id,k);if(k.kay&&id!='yazar'){cizgiler.push(k.kay);if(cizgiler.length>300)cizgiler.shift()}if(a<2){C.cizgi(x,y,x+.01,y,w*.94,a);C.su.supur(x,y,x+.01,y,w)}return k}
function surt(id,x,y){const k=kalem.get(id);if(!k)return;const d=Math.hypot(x-k.x,y-k.y);if(d<.6)return;
  if(k.a==2){k.x=x;k.y=y;return}
  // orta noktalardan geçen eğri: köşeler yumuşar
  const mx=(k.x+x)/2,my=(k.y+y)/2,n=Math.max(1,Math.min(14,Math.ceil(d/(k.a?22:5))));let px=k.mx,py=k.my;
  for(let i=1;i<=n;i++){const t=i/n,u=1-t,X=u*u*k.mx+2*u*t*k.x+t*t*mx,Y=u*u*k.my+2*u*t*k.y+t*t*my;C.cizgi(px,py,X,Y,k.w*(k.a?1:.94+.06*Math.sin(k.yol*.05+i)),k.a);px=X;py=Y}
  k.su+=C.su.supur(k.mx,k.my,mx,my,k.w)*.0025/sz()**3+d*k.w*(k.a?.00006:.00020)/sz()**2;k.yol+=d;k.hiz+=d;k.mx=mx;k.my=my;k.x=x;k.y=y;
  if(k.kay){const p=k.kay.p,l=p[p.length-1];if(Math.hypot(l[0]-x,l[1]-y)>3)p.push([x,y])}
  // kıyıda biriken su: ince boncuklar ve sonra süzülecek damlalar
  k.bek.push([mx,my]);if(k.bek.length>40)k.bek.shift();const S=sz();
  if(Math.random()<d*(k.a?.10:.055)){const a=Math.atan2(y-k.ly,x-k.lx)+(Math.random()<.5?1:-1)*Math.PI/2,r=k.w*(1.02+Math.random()*.10);C.su.dur(mx+Math.cos(a)*r,my+Math.sin(a)*r,(.5+Math.random()**2*1.5)*S)}
  if(k.su>1){k.su=0;const q=k.bek[Math.random()*k.bek.length|0];C.su.bekle(q[0]+(Math.random()-.5)*k.w*.8,q[1]+k.w*.92,(3.3+Math.random()*1.9+(k.a?1.4:0))*S,1.2+Math.random()*5)}
  k.lx=x;k.ly=y}
function kaldir(id){const k=kalem.get(id);if(!k)return;kalem.delete(id);if(k.a<2){C.cizgi(k.mx,k.my,k.x,k.y,k.w*.94,k.a);if(k.yol>30){let e=k.bek[0]||[k.x,k.y];for(const q of k.bek)if(q[1]>e[1])e=q;C.su.bekle(e[0],e[1]+k.w*.92,(3.5+Math.random()*1.6)*sz(),.7+Math.random()*2.2)}}}
// --- dokunma ve fare
let ilk=false,cz;const basla=()=>{ses.basla();ses.ac_(!!A.ses);if(!ilk){ilk=true;oynat=null;kaldir('yazar');ipKapa()}};
cv.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();pan(null);const y=ilk;basla();cv.setPointerCapture(e.pointerId);if(oynat&&y){oynat=null;kaldir('yazar')}const gen=e.pointerType=='touch'&&e.width>4?Math.min(1.35,Math.max(.95,e.width/40)):1;indir(e.pointerId,e.clientX,e.clientY,arac,kal(arac)*(arac?1:gen));clearTimeout(cz);cz=setTimeout(()=>kalem.size&&document.body.classList.add('ciziyor'),140)});
cv.addEventListener('pointermove',e=>{im(e);if(!kalem.has(e.pointerId))return;const l=e.getCoalescedEvents?e.getCoalescedEvents():[e];for(const q of l.length?l:[e])surt(e.pointerId,q.clientX,q.clientY)});
const birak=e=>{kaldir(e.pointerId);if(![...kalem.keys()].some(k=>typeof k=='number')){clearTimeout(cz);cz=setTimeout(()=>document.body.classList.remove('ciziyor'),420)}};
cv.addEventListener('pointerup',birak);cv.addEventListener('pointercancel',birak);cv.addEventListener('contextmenu',e=>e.preventDefault());
const I=$('#im');function im(e){if(e.pointerType=='touch'){I.style.opacity=0;return}I.style.opacity=1;I.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;C.sahne.hx=e.clientX/W*2-1;C.sahne.hy=1-e.clientY/H*2}
cv.addEventListener('pointerleave',()=>I.style.opacity=0);
function aracSec(a){arac=a;$$('[data-a]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.a==a));const w=kal(a)*2;I.style.width=I.style.height=w+'px';I.style.margin=-w/2+'px'}aracSec(0);
$$('[data-a]').forEach(b=>b.onclick=()=>{basla();aracSec(+b.dataset.a);pan(null);if(arac==2)ipucu('Cama basılı tut, nefesin buğulasın.',3200)});
// --- paneller
function pan(id){$$('.pan').forEach(p=>p.hidden=p.id!=id);$$('[data-p]').forEach(b=>b.setAttribute('aria-expanded',b.dataset.p==id))}
$$('[data-p]').forEach(b=>b.onclick=()=>{basla();const id=b.dataset.p;if(id=='elk'&&el.acik){elKapat();return}const a=$('#'+id).hidden;if(id=='gonder'&&a&&!gonderHazirla())return;pan(a?id:null);ses.tik()});
addEventListener('keydown',e=>{if(e.target.tagName=='INPUT'&&e.key!='Escape')return;if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase();if(k=='escape')pan(null);else if('123'.includes(k)&&k)aracSec(+k-1);else if(k=='m'){const i=YERLER.findIndex(y=>y.id==A.yer);yerSec(YERLER[(i+1)%4].id)}else if(k=='p')$('#fps').hidden=!$('#fps').hidden;else if(k=='f')tamEkran();else if(k=='s')$('#bses').click()});
// --- manzara
const G=$('.yerler');for(const y of YERLER){const b=document.createElement('button');b.dataset.y=y.id;b.innerHTML='<span></span>';b.append(y.ad);const s=b.firstChild;if(y.id=='foto'){s.className='ek';s.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'}else {const r=new Image();let n=0;r.onload=()=>s.style.backgroundImage=`url(${r.src})`;r.onerror=()=>n++<3&&setTimeout(()=>r.src=`img/k_${y.id}.webp?t=${n}`,700*n);r.src=`img/k_${y.id}.webp`};b.onclick=()=>y.id=='foto'?$('#dosya').click():(yerSec(y.id),pan(null));G.append(b)}
let sira=0;async function yerSec(id,ilkmi){const s=++sira;const bul=!ilkmi;if(bul){C.hiz=0;C.nefes(W/2,H/2,Math.hypot(W,H),1);C.nefes(W/2,H/2,Math.hypot(W,H),1);C.nefes(W/2,H/2,Math.hypot(W,H),1);cizgiler=[]}
  try{await C.sahne.sec(id,foto)}catch(e){console.error(e);if(s==sira)ipucu('Manzara yüklenemedi. İnternetini kontrol edip yeniden seç.');return}
  if(s!=sira&&C.sahne.y.id!=id)return;if(id!='foto'){A.yer=id;sakla()}ses.yer=id;ses.kur();$$('[data-y]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.y==id))}
$('#dosya').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,2048/Math.max(b.width,b.height));const c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);foto=c;pan(null);await yerSec('foto')}catch(x){ipucu('Bu dosya açılamadı. JPG ya da PNG bir fotoğraf dene.')}};
// --- ayarlar
const yagAd=v=>v<2?'yok':v<22?'çise':v<50?'hafif':v<78?'orta':'sağanak',surS=v=>8*Math.pow(37.5,v/100),surAd=v=>{if(v>99)return'hiç';const s=surS(v);return s<60?Math.round(s)+' sn':(s/60).toFixed(s<570?1:0).replace('.',',').replace(',0','')+' dk'};
function uygula(){C.su.yag=C.sahne.yag=ses.yag=A.yag/100*1.05;C.sure=A.sur>99?1e9:surS(A.sur);$('#oyag').textContent=yagAd(A.yag);$('#osur').textContent=surAd(A.sur);$('#bses').setAttribute('aria-pressed',!!A.ses);ses.kur()}
$('#ryag').value=A.yag;$('#rsur').value=A.sur;$('#ryag').oninput=e=>{A.yag=+e.target.value;uygula();sakla()};$('#rsur').oninput=e=>{A.sur=+e.target.value;uygula();sakla()};
$('#bses').onclick=()=>{A.ses=A.ses?0:1;ses.basla();ses.ac_(!!A.ses);uygula();sakla()};
function tamEkran(){const d=document,r=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement)(d.exitFullscreen||d.webkitExitFullscreen).call(d);else{const f=r.requestFullscreen||r.webkitRequestFullscreen;if(f)Promise.resolve(f.call(r)).catch(()=>ipucu('Tarayıcı tam ekrana izin vermedi.'));else ipucu('Bu tarayıcıda tam ekran yok. Ana ekrana eklersen çubuksuz açılır.')}}
$('#btam').onclick=tamEkran;document.addEventListener('fullscreenchange',()=>$('#btam').setAttribute('aria-pressed',!!document.fullscreenElement));
let fotoIste=false;$('#bfoto').onclick=()=>{fotoIste=true;pan(null);ses.klik()};
function fotoAl(){cv.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='bugu.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);ipucu('Fotoğraf kaydedildi.',2200)},'image/jpeg',.93)}
// mikrofona üfleyince buğulanır
let mik=null;$('#bmik').onclick=async()=>{const b=$('#bmik');if(mik){mik.ak.getTracks().forEach(t=>t.stop());mik=null;b.setAttribute('aria-pressed',false);return}
  try{const ak=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});ses.basla();const a=ses.ac.createAnalyser();a.fftSize=1024;ses.ac.createMediaStreamSource(ak).connect(a);mik={ak,a,d:new Uint8Array(a.frequencyBinCount),v:0};b.setAttribute('aria-pressed',true);pan(null);ipucu('Mikrofona üfle, cam buğulansın.')}catch(e){ipucu('Mikrofon açılamadı. Tarayıcıdan mikrofon izni ver.')}};
// --- gönder
function gonderHazirla(){const ks=cizgiler.filter(c=>c.p.length>1||c.t==0),ta=[];let n=0;for(let i=ks.length;i--&&n<4000;){n+=ks[i].p.length;ta.unshift(ks[i])}if(!ta.length){ipucu('Önce cama bir şey yaz ya da çiz.');return false}
  const y=Math.max(0,YERLER.findIndex(q=>q.id==A.yer)),u=location.href.split('#')[0].split('?')[0]+'#y='+paketle(ta,W,H,y);$('#link').value=u;$('#gyaz').textContent='Linki açan kişi, yazdığını buğulu camda kendi kendine çizilirken görür.'+(C.sahne.y&&C.sahne.y.id=='foto'?' Fotoğrafın linke eklenmez, arkada manzara olur.':'');$('#bpay').hidden=!navigator.share;return true}
$('#bkop').onclick=async()=>{const u=$('#link').value;try{await navigator.clipboard.writeText(u)}catch(e){$('#link').select();document.execCommand('copy')}$('#bkop').textContent='Kopyalandı';setTimeout(()=>$('#bkop').textContent='Linki kopyala',1800)};
$('#bpay').onclick=()=>navigator.share({title:'Buğu',text:'Sana buğulu cama bir şey yazdım.',url:$('#link').value}).catch(()=>{});
// --- kendi kendine yazan parmak
function yazdir(c,hiz=1,bek=.6){oynat={c,i:0,j:0,b:bek,hiz:Math.max(330,Math.min(1500,c.reduce((t,q)=>t+q.p.reduce((s,p,i)=>i?s+Math.hypot(p[0]-q.p[i-1][0],p[1]-q.p[i-1][1]):s,0),0)/9))*hiz}}
function yaz(dt){const o=oynat;if(!o)return;if(o.b>0){o.b-=dt;return}let y=o.hiz*dt;while(y>0&&oynat){const s=o.c[o.i];if(!s){oynat=null;o.bitti&&o.bitti();return}
    if(o.j==0){const k=indir('yazar',s.p[0][0],s.p[0][1],s.t,s.w);o.j=1;if(!o.kay){}else cizgiler.push(k.kay);continue}
    if(o.j>=s.p.length){kaldir('yazar');o.i++;o.j=0;o.b=.13;return}
    const k=kalem.get('yazar'),p=s.p[o.j],d=Math.hypot(p[0]-k.x,p[1]-k.y);if(d<=y){surt('yazar',p[0],p[1]);o.j++;y-=Math.max(d,.5)}else{surt('yazar',k.x+(p[0]-k.x)*y/d,k.y+(p[1]-k.y)*y/d);y=0}}}
// --- kamerayla el
const im2=$$('.im2'),el=new El($('#ben video'),$('#ben canvas'),(q,m)=>{let id=q.id||(q.id='el'+Math.random());const x=q.x*W,y=q.y*H,a=m=='ciz'?0:m=='avuc'?1:-1,k=kalem.get(id);if(k&&k.a!=a){kaldir(id);q.d=false}if(a>=0){if(!kalem.has(id)){indir(id,x,y,a,a?kal(1)*1.05:kal(0));q.d=true;if(!ilk)basla()}else surt(id,x,y)}});
const elAd={ciz:'Çiziyor',avuc:'Siliyor',gez:'Geziniyor',dur:'Bekliyor'};
function elGoster(){im2.forEach((e,i)=>{const q=el.iz[i];if(!q||!el.acik){e.style.opacity=0;return}const w=q.m=='avuc'?kal(1)*2:q.m=='ciz'?22:30;e.style.opacity=q.m=='dur'?.35:.95;e.style.width=e.style.height=w+'px';e.style.margin=-w/2+'px';e.style.background=q.m=='ciz'?'rgba(255,217,160,.55)':'none';e.style.transform=`translate(${q.x*W}px,${q.y*H}px)`});const y=!el.acik?'':el.iz.length?elAd[el.iz[0].m]:'Elini göster',b=$('#ben b');if(b.textContent!=y)b.textContent=y}
$('#elac').onclick=async()=>{const b=$('#elac');b.disabled=true;b.textContent='Hazırlanıyor…';$('#ben').hidden=false;try{await el.basla();pan(null);ipucu('İşaret parmağını kaldır ve çiz.');$('[data-p=elk]').setAttribute('aria-pressed',true)}catch(e){$('#ben').hidden=true;if(e.message=='kapandı'){b.disabled=false;b.textContent='Kamerayı aç';return}console.error('el',e);const n=e&&e.name;ipucu(n=='NotAllowedError'?'Kamera izni kapalı. Adres çubuğundan izin verip yeniden dene.':n=='NotFoundError'||e.message=='kamera-yok'?'Kamera bulunamadı.':'El takibi yüklenemedi. İnternetini kontrol edip yeniden dene.',6000)}b.disabled=false;b.textContent='Kamerayı aç'};
function elKapat(){el.kapat();$('#ben').hidden=true;$('[data-p=elk]').setAttribute('aria-pressed',false);elGoster()}$('#belkapa').onclick=elKapat;
// --- döngü ve ölçüm
let sN=0,sT=0,sC=0,kotu=0,iyi=0,tavan=1,dene=0,fpsY=0;const D=[1,.88,.77,.67];let di=0;
function olcum(dt,c){sN++;sT+=dt;sC+=c;if(sT<1)return;const f=sN/sT,cp=sC/sN;if(!$('#fps').hidden)$('#fps').textContent=`${f.toFixed(0)} kare  ${cv.width}×${cv.height}  işlemci ${cp.toFixed(1)} ms  damla ${C.say.damla||0}${el.acik?'  el '+(el.ms||0).toFixed(0)+' ms':''}`;
  if(!Q.has('sabit')&&!document.hidden&&simdi>4){ // yetişemezse çözünürlük biraz iner, rahatlayınca bir kez geri dener
    if(f<54&&cp<11){iyi=0;if(++kotu>=2&&di<D.length-1){di++;kotu=0;ol=D[di];boyut()}}else{kotu=0;if(f>58&&di>0&&++iyi>(12<<Math.min(4,dene))){iyi=0;dene++;di--;ol=D[di];boyut()}}}
  sN=sT=sC=0}
function adim(dt){simdi+=dt;yaz(dt);if(el.acik){el.yokla();el.kare(dt)}elGoster();
  let hz=0,av=0,ho=0;for(const k of kalem.values()){hz=Math.max(hz,k.hiz/dt);if(k.a==1)av=1;k.hiz=0;if(k.a==2){ho=1;k.w=Math.min(kal(2)*2.3,k.w+dt*70*sz());C.nefes(k.x,k.y,k.w,dt*1.9)}}
  if(mik){mik.a.getByteFrequencyData(mik.d);let s=0;for(let i=1;i<9;i++)s+=mik.d[i];const v=Math.max(0,s/8/255-.62)/.3;mik.v+=(v-mik.v)*Math.min(1,dt*7);if(mik.v>.12){ho=1;C.nefes(W/2,H*.52,Math.min(W,H)*(.45+.35*mik.v),dt*2.2*Math.min(1,mik.v*1.6))}}
  ses.surt(hz,av);ses.hoh(ho);C.kare(dt,simdi);if(fotoIste){fotoIste=false;fotoAl()}}
function dongu(n){const dt=Math.min(.05,Math.max(.001,(n-son)/1000)),g=(n-son)/1000;son=n;const a=performance.now();adim(dt);olcum(Math.min(g,.5),performance.now()-a);requestAnimationFrame(dongu)}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>location.reload(),600)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const k of[...kalem.keys()])kaldir(k)}});
// --- açılış
uygula();ses.acik=!!A.ses;
let gelen=null;const h=/#y=([\w-]+)/.exec(location.hash);if(h)try{gelen=ac(h[1],W,H)}catch(e){console.warn('link',e.message)}
if(Q.has('yer'))A.yer=Q.get('yer');if(gelen&&YERLER[gelen.yer]&&gelen.yer<4)A.yer=YERLER[gelen.yer].id;if(!YERLER.slice(0,4).some(y=>y.id==A.yer))A.yer='bogaz';
await yerSec(A.yer,true);C.hiz=2.6;
if(gelen){yazdir(gelen.c,1,2.6);oynat.kay=1;oynat.bitti=()=>ipucu('Sen de üstüne yaz, sonra Gönder.',0)}
else{yazdir(baslik(W,H),az?9:1,2.4);oynat.bitti=()=>!ilk&&ipucu('Cama dokun ve çiz.',0)}
if(!Q.has('test'))requestAnimationFrame(n=>{son=n;dongu(n)});
window.bugu={C,adim,A,yerSec,indir,surt,kaldir,yazdir,ses,el,aracSec,uygula,get cizgiler(){return cizgiler},sure:()=>simdi};
