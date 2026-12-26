import * as THREE from 'three';
import {TIER,tier,LITE} from './tier.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {unpack,U,META,H,M,grad,FROND,loadTex,clamp,lerp,ss,damp,dAng} from './core.js';
import {bakeAll,LightMap,initMaps,makeTerrain,makeIce} from './snow.js';
import {Post,Shadows,prep,sentinel} from './fast.js';import {FastTrails} from './iz.js';
const prepAll=()=>scene.traverse(o=>{if(o.geometry&&o.geometry.attributes.aCol)prep(o.geometry)});
import {Sky} from './sky.js';import {World} from './world.js';import {Hero,Dog,Deer,Sled,Balls,Train,Wishes,Birds} from './actors.js';import {Audio} from './audio.js';import {Kesif} from './kesif.js';
const $=i=>document.getElementById(i),V3=THREE.Vector3,PI=Math.PI;
const store={get(){try{return JSON.parse(localStorage.getItem('lapalapa.v1'))||{}}catch(e){return{}}},set(o){try{localStorage.setItem('lapalapa.v1',JSON.stringify(o))}catch(e){}}};
const save=store.get(),touch=matchMedia('(pointer:coarse)').matches,qs=new URLSearchParams(location.search);
const set=Object.assign({mus:.7,sfx:.8,snow:'oto',flow:true,inv:false},save.set||{},{q:tier,v:2});
const Q={...TIER[set.q]};if(qs.has('msaa'))Q.msaa=+qs.get('msaa');if(qs.has('h'))Q.maxH=+qs.get('h');
let R,scene,cam,comp,fin,post,shad,sky,W,tr,lm,terr,ice,hero,dog,deer,sled,balls,train,wishes,birds,K2;const aud=new Audio();
const G={mode:'title',t:0,yaw:0,pit:.12,dist:4.9,cy:0,free:0,fov:50,res:1,fade:1,fadeT:0,lampN:0,ui:true,spot:null,act:null,look:new V3(),cp:new V3(),shakeC:0,done:false};
const say=(t,s=3.2)=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>e.classList.remove('on'),s*1000)};
const place=t=>{const e=$('place');if(place.l===t)return;place.l=t;if(!t)return;e.textContent=t;e.classList.add('on');clearTimeout(place.t);place.t=setTimeout(()=>e.classList.remove('on'),3400)};

async function boot(){
  const bar=v=>{$('bar').style.setProperty('--p',v)},nx=()=>new Promise(r=>setTimeout(r,16));
  R=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:qs.has('test')});R.shadowMap.enabled=!LITE;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;R.info.autoReset=false;R.setClearColor(0x0a1430,1);
  if(!R.extensions.get('EXT_color_buffer_float')&&!R.extensions.get('EXT_color_buffer_half_float'))throw Error('float');R.extensions.get('OES_texture_float_linear');
  await nx();await unpack(bar);const fr=await loadTex(FROND);await nx();
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(50,1,.12,5200);initMaps(R);if(LITE){fr.colorSpace=THREE.SRGBColorSpace;fr.generateMipmaps=true;fr.minFilter=THREE.LinearMipmapLinearFilter;fr.flipY=false;fr.needsUpdate=true;U.uFrond.value=fr;bakeAll(R)}tr=new FastTrails(R,Q.trail);lm=new LightMap(R);bar(.68);await nx();
  sky=new Sky(scene,Q,R);sky.h=save.h??18.2;sky.snowing=.5;terr=makeTerrain(Q);scene.add(terr);ice=makeIce(Q);scene.add(ice);bar(.75);await nx();
  W=new World(R,scene,Q,tr,lm,sky,fr);bar(.85);await nx();
  hero=new Hero(W);dog=new Dog(W);sled=new Sled(W);balls=new Balls(W);train=new Train(W);wishes=new Wishes(W);birds=new Birds(W);deer=[[-95,-20,.95],[-100,-26,.85],[-20,95,.95],[-128,-62,.9],[96,-58,.95]].map(a=>new Deer(W,...a));
  if(save.lamps)save.lamps.forEach(i=>i<W.lamps.length&&W.setLamp(i,1,true));else[0,1,2,3].forEach(i=>W.setLamp(i,1,true));G.lampN=W.lamps.filter(l=>l.on).length;G.done=G.lampN>=W.lamps.length;K2=new Kesif({W,scene,store:save,hero,dog,sled,balls,train,deer,sky,aud,tr,cam,G,say,setMode,save:()=>persist(),git:travel,kapandi:()=>{persist();cv.focus()}});
  try{if(save.men)balls.load(save.men)}catch(e){console.warn(e)}
  // son görüntü: ışıma, ton eşleme, hafif kararma ve tane
  if(LITE){post=new Post(R,Q);fin=post;scene.add(sentinel(post));document.body.classList.add('lite');shad=new Shadows(R);for(const l of W.SH)shad.ss.add(l.m);for(const l of W.IL)if(l.sg)shad.inst(l);
    // önce dünya (duranlar), sonra oyuncular (hareketliler)
    W.scene.updateMatrixWorld(true);const mv=new Set();for(const g of[...K2.movers,hero.root,hero.lamp,...hero.sc.map(q=>q.m),dog.root,sled.root,sled.rope,...deer.map(d=>d.root),...train.cars])g.traverse(o=>mv.add(o));scene.traverse(o=>{if(mv.has(o)||!o.isMesh||!o.castShadow||o.userData.tree)return;shad.proxy(o,shad.ss,o.userData.sg)});shad.scan(scene,false);prepAll();
    const no=new Set([...W.IL.flatMap(l=>l.m)]);scene.traverse(o=>{if(!no.has(o))o.layers.enable(3)});scene.matrixWorldAutoUpdate=false;iceQuery()}
  else{
  const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:Q.msaa});comp=new EffectComposer(R,rt);comp.addPass(new RenderPass(scene,cam));const bl=new UnrealBloomPass(new THREE.Vector2(256,256),.36,.72,1.0);bl.enabled=!Q.bloomOff;comp.addPass(bl);
  fin=new ShaderPass(new THREE.ShaderMaterial({uniforms:{tDiffuse:{value:null},e:{value:1},t:{value:0},f:{value:0},w:{value:0},as:{value:1}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform float e,t,f,w,as;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
     vec3 tm(vec3 x){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
     void main(){vec2 c=v-.5;vec3 k=texture2D(tDiffuse,v).rgb;if(w>.01){float q=dot(c,c);vec2 d=c*w*q*.055;float j=h(gl_FragCoord.xy+t);vec3 s=vec3(0.);for(int i=0;i<7;i++)s+=min(texture2D(tDiffuse,v-d*(float(i)+j)/3.5).rgb,vec3(4.));k=mix(k,s/7.,smoothstep(.02,.12,q));}
      float r=dot(c*vec2(mix(1.,as,.5),1.),c*vec2(mix(1.,as,.5),1.));k*=e*(1.-r*.62);k=tm(k*1.32);float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,1.10);k=mix(k,k*k*(3.-2.*k),.14);k=pow(max(k,0.),vec3(1./2.2));k+=(h(v*917.+fract(t))-.5)*.016;gl_FragColor=vec4(k*(1.-f),1.);}`}));comp.addPass(fin);G.bloom=bl;}
  addEventListener('resize',size);size();bar(.93);await nx();
  // açılış sahnesi: köye yeni varmış yolcu, ardında kendi izleri
  {const a=[21,34.2],b=[31,26.3],n=22;let l=null;for(let k=0;k<=n;k++){const t=k/n,x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t)+Math.sin(k*.4)*.2;hero.x=x;hero.z=z;hero.yaw=2.2;if(k<n)foot(k%2?1:-1,0,false);if(l&&k<n-3)for(const q of[-.17,.17])tr.stamp(l[0]+q,l[1]+q*1.2,x+q,z+q*1.2,.055,.6,.5,.6);l=[x,z]}
   hero.x=b[0];hero.z=b[1];hero.y=H(...b);hero.yaw=G.yaw=1.75;sled.x=29.4;sled.z=27.6;sled.yaw=2.2;dog.x=32.9;dog.z=27.3;dog.y=H(32.9,27.3);dog.yaw=1.4}
  frame(1/60);await nx();bar(1);
  $('load').classList.add('off');$('title').classList.add('on');G.fadeT=0;ui();
  if(!qs.has('test')){let l=performance.now();const loop=n=>{requestAnimationFrame(loop);if(Q.cap&&n-l<1000/Q.cap-6)return;const d=(n-l)/1000;l=n;if(document.hidden)return;const t0=G.fp?performance.now():0;frame(Math.min(.05,Math.max(d,.001)));if(G.fp)G.cpu=(G.cpu||0)+performance.now()-t0;perf(d);if(G.fp){G.fn=(G.fn||0)+1;G.fs=(G.fs||0)+d;if(G.fs>.5){$('fps').textContent=Math.round(G.fn/G.fs)+' kare/sn · '+(LITE?post.w+'×'+post.h+' · hedef '+Q.cap+' · işlemci '+(G.cpu/G.fn).toFixed(1)+' ms':R.domElement.width+'×'+R.domElement.height);G.cpu=0;G.fn=G.fs=0}}};requestAnimationFrame(loop);setInterval(persist,6000);addEventListener('pagehide',persist)}
  else Object.assign(window,{G,step:(n,dt=1/30)=>{for(let i=0;i<n;i++)frame(dt,i<n-1)},game:{hero,dog,deer,sled,balls,train,wishes,W,sky,tr,lm,K2,U,R,cam,scene,set,H,M,aud,ice,comp,Q,post,shad,terr,setStep},act,key});window.READY=true}
function size(){const w=innerWidth,h=innerHeight;cam.aspect=w/h;const p=LITE?Q.maxH/Math.min(h,w):Math.min(devicePixelRatio||1,Q.px)*G.res;R.setPixelRatio(p);R.setSize(w,h,false);if(LITE){post.k=G.res;post.setSize(R.domElement.width,R.domElement.height);return}comp.setPixelRatio(p);comp.setSize(w,h);G.bloom.setSize(w*p*.6,h*p*.6);fin.uniforms.as.value=w/h}
// kare hızı düşerse çözünürlük sessizce uyarlanır
let pf=0,pn=0;const EASE=[()=>{Q.refl=Math.min(Q.refl,.3)},()=>{Q.lod0=Math.min(Q.lod0,13);Q.lod1=Math.min(Q.lod1,64)},()=>{Q.refl=0;W.LF.g.instanceCount*=.6},()=>{Q.lod0=6;Q.lod1=42;for(const f of sky.flakes)f.geometry.setDrawRange(0,1800)}];
function perf(d){if(d>.25)return;if(LITE)return pace(d);pf+=d;if(++pn<70)return;const a=pf/pn;pf=pn=0;const o=G.res;if(a>.0225)G.res=Math.max(.6,G.res*.87);else if(a<.0172&&G.res<1&&!G.ease)G.res=Math.min(1,G.res*1.06);if(Math.abs(o-G.res)>.01)size();
  // çözünürlük yetmiyorsa yansıma ve ağaç ayrıntısı kademe kademe azalır
  if(G.res<.75&&a>.0225){G.slow=(G.slow||0)+1;if(G.slow>1&&EASE.length){EASE.shift()();G.ease=1;G.slow=0}}}
// Pi: hedef 60. Kareler gerçekten geç kalıyorsa iç çözünürlük bir basamak iner, rahatlayınca geri çıkar.
// En alt basamakta bile yetişmiyorsa titrek 40-50 yerine tam çözünürlükte sabit 30'a geçilir (P ile yeniden denenir).
const STEP=[1,.9,.8,.7];let pw=0,pl=0,bad=0,good=0,ix=0,wait=8,flo=0;
function setStep(i){ix=i;G.res=STEP[i];post.setScale(G.res)}
function pace(d){if(d>.2||G.mode==='title'&&G.t<5||document.hidden)return;pw++;if(d>1.45/Q.cap)pl++;if(pw<45)return;const late=pl/pw;pw=pl=0;
  if(late>.2){good=0;if(++bad<(late>.6?1:2))return;bad=0;if(ix<STEP.length-1){setStep(ix+1);wait=Math.min(60,wait*1.6)}else if(Q.cap===60&&late>.4&&++flo>3){flo=0;Q.cap=30;G.oto30=1;setStep(0)}}
  else{bad=0;flo=0;if(late<.03&&ix>0&&++good>wait){good=0;setStep(ix-1)}}}
// göl görünmüyorsa yansıması da çizilmez: buzun ekranda tek pikseli kalıp kalmadığı donanıma sorulur
function iceQuery(){const gl=R.getContext(),D=ice.userData;D.seen=3;let q=null,on=false;ice.onBeforeRender=r=>{if(q||r.getRenderTarget()!==post.rt||G.F%4)return;q=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,q);on=true};ice.onAfterRender=()=>{if(on){on=false;gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE)}};
  D.poll=()=>{if(!q||!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return;D.seen=gl.getQueryParameter(q,gl.QUERY_RESULT)?3:Math.max(0,D.seen-1);gl.deleteQuery(q);q=null}}
function persist(){if(!W)return;store.set({set,h:sky.h,lamps:W.lamps.filter(l=>l.on).map(l=>l.i),men:balls.save(),d:K2.d,seen:1})}

// ================================================================ girdi
const K={},J={x:0,y:0,on:false};const gm=()=>!['title'].includes(G.mode)&&!$('menu').classList.contains('on')&&!K2?.acik();
function key(c,down){if(K[c]&&down)return;K[c]=down;if(!down)return;if(K2?.acik()){if(['Escape','Tab','KeyJ','KeyN'].includes(c))K2.defter();return}if(G.mode==='scope'&&(c==='Escape'||c==='Space')){K2.scopeOff();return}if(c==='Escape'||c==='Tab'){if(G.mode!=='title')menu();return}if(!gm())return;
  ({KeyG:()=>K2.at_(),KeyV:()=>K2.cek_foto(),KeyJ:()=>K2.defter(),KeyN:()=>K2.defter(),KeyE:act,Space:sledKey,KeyF:ballKey,KeyQ:ropeKey,KeyL:()=>{hero.lampOn^=1;aud.thud(.05)},KeyC:()=>{G.ui=!G.ui;document.body.classList.toggle('clean',!G.ui);if(!G.ui)say.t&&$('toast').classList.remove('on')},KeyP:()=>{G.fp=G.fp?0:1;if(LITE&&G.fp&&G.oto30){G.oto30=0;Q.cap=60;pw=pl=bad=flo=0}$('fps').classList.toggle('on',!!G.fp)},KeyM:()=>{set.mus=set.mus>0?0:.7;ui();say(set.mus?'Müzik açık':'Müzik kapalı',1.5)}}[c]||(()=>{}))()}
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey)return;if(['Space','Tab','ArrowUp','ArrowDown'].includes(e.code)&&G.mode!=='title'&&!$('menu').classList.contains('on'))e.preventDefault();key(e.code,true)});addEventListener('keyup',e=>K[e.code]=false);addEventListener('blur',()=>{for(const k in K)K[k]=false});
const turn=(dx,dy,k)=>{if(G.mode==='scope'){K2.scopeTurn(dx,dy,k);return}G.yaw-=dx*k;G.pit=clamp(G.pit+dy*k*(set.inv?-1:1),-.32,1.25);G.free=3.2};
const cv=$('c');cv.addEventListener('click',()=>{if(gm()&&!touch&&!document.pointerLockElement){try{const p=cv.requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch(e){}}else if(gm()&&document.pointerLockElement===cv&&G.mode!=='scope')K2.at_()});
let drag=null;cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){if(e.clientX<innerWidth*.42&&!J.on){J.on=true;J.id=e.pointerId;J.x0=e.clientX;J.y0=e.clientY;const s=$('stick');s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.classList.add('on')}else drag={id:e.pointerId,x:e.clientX,y:e.clientY}}else drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(document.pointerLockElement===cv){turn(e.movementX,e.movementY,.0023);return}if(J.on&&e.pointerId===J.id){let x=(e.clientX-J.x0)/54,y=(e.clientY-J.y0)/54;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}J.x=x;J.y=y;$('knob').style.transform=`translate(${x*34}px,${y*34}px)`}else if(drag&&e.pointerId===drag.id){turn(e.clientX-drag.x,e.clientY-drag.y,.0052);drag.x=e.clientX;drag.y=e.clientY}});
const up=e=>{if(J.on&&e.pointerId===J.id){J.on=false;J.x=J.y=0;$('stick').classList.remove('on');$('knob').style.transform=''}if(drag&&drag.id===e.pointerId)drag=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('wheel',e=>{if(G.mode==='scope'){K2.zoom=clamp(K2.zoom*(1+Math.sign(e.deltaY)*.14),.9,26);e.preventDefault();return}G.dist=clamp(G.dist*(1+Math.sign(e.deltaY)*.09),2.6,11);e.preventDefault()},{passive:false});
function inp(){let x=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+J.x,y=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-J.y;if(!gm())x=y=0;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}return{x,y,l:Math.min(1,l),run:K.ShiftLeft||K.ShiftRight||J.on&&l>.96}}

// ================================================================ eylemler
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function find(){ // en yakın yapılabilir şey
  if(G.mode==='lift')return null;if(G.mode==='scope')return{l:'Bırak',f:()=>K2.scopeOff()};if(G.mode==='sit')return G.spot?.fish&&K2.f.s===2?{l:'Çek!',f:()=>K2.cek()}:{l:'Kalk',f:stand};if(G.mode==='train')return train.inTun(train.s-19)||train.inTun(train.s)?null:{l:'Trenden in',f:hopOff};if(G.mode!=='walk')return null;
  if(balls.cur){const t=balls.target();return t?{l:t.balls.length===2?'Başını koy':'Üstüne koy',f:()=>{setMode('place',.95);G.after=()=>{const d=balls.stack(t,hero);aud.thud(.3);puffAt(t.x,t.top||hero.y+1,t.z,10,.5);if(d){aud.joy();say('Kardan adamın hazır.');dog.wag=4;aud.bark(3);persist()}}}}:{l:'Kar topunu bırak',f:()=>{balls.drop();aud.thud(.2);if(balls.men.length<2)say('İkinci topu yuvarla, bunun yanına getir.')}}}
  let b=null,bd=9;const c=(d,o)=>{if(d<bd){bd=d;b=o}};
  for(const l of W.lamps)if(!l.on){const d=Math.min(dist(l,hero),Math.hypot(l.bx-hero.x,l.bz-hero.z));if(d<1.9)c(d*.5,{l:'Feneri yak',f:()=>light(l)})}
  if(train.wait>1.5&&train.near(hero))c(.4,{l:'Trene bin',f:board});
  for(const s of W.spots){const d=dist(s,hero);if(d<s.r)c(d*(s.t==='wish'?.95:.8),s.t==='wish'?{l:s.l,f:wish}:s.t==='sit'?{l:s.l,f:()=>sit(s)}:{l:s.l,f:()=>K2.spot(s)})}K2.find(c);
  {const d=dist(dog,hero);if(d<1.35&&hero.sp<.6)c(d*1.05,{l:'Karabaş’ı sev',f:()=>{setMode('pet',2.6);dog.wag=4;setTimeout(()=>aud.bark(2),700)}})}
  if(!sled.att&&dist(sled,hero)<1.9)c(dist(sled,hero),{l:'Kızağın ipini al',f:ropeKey});return b}
function act(){const a=find();if(a)a.f()}
function setMode(m,t=0){G.mode=m;G.mt=t;hero.setPose({train:'walk',scope:'walk',lift:'sit'}[m]||m)}
function light(l){W.setLamp(l.i,1);G.lampN++;aud.chime(G.lampN);puffAt(l.x,l.y+.3,l.z,4,.2);$('cnt').textContent=G.lampN+' / '+W.lamps.length;$('lampc').classList.add('hit');setTimeout(()=>$('lampc').classList.remove('hit'),900);persist();
  if(G.lampN>=W.lamps.length&&!G.done){G.done=true;setTimeout(festival,1800)}}
function festival(){say('Vadideki bütün fenerler yandı. Göle bak.',7);aud.joy();sky.boost=1.6;for(let i=0;i<120;i++){const a=Math.random()*6.28,r=Math.sqrt(Math.random())*44;wishes.add(-42+Math.cos(a)*r,.4,34+Math.sin(a)*r*.8,Math.random()*30)}}
function wish(){setMode('wish',2.2);G.after=()=>{};const p=new V3(0,2.05,.28).applyMatrix4(hero.root.matrixWorld);wishes.add(p.x,p.y-.15,p.z,.5);aud.chime(4+Math.random()*4|0);if(!G.w1){G.w1=1;say('Dileğini tut.')}}
function sit(s){G.spot=s;setMode('sit');hero.x=s.x;hero.z=s.z;hero.y=s.y+.08;hero.yaw=s.a;hero.sp=0;hero.vx=hero.vz=0;G.sitT=0;G.dist0=G.dist;if(s.tea)say('Çay hazır.',2.4)}
function stand(){const s=G.spot;if(s&&s.out){hero.x=s.out[0];hero.z=s.out[1]}else if(s){hero.x+=Math.sin(s.a)*(s.pier||s.fire?-.0:.75);hero.z+=Math.cos(s.a)*(s.pier||s.fire?0:.75);if(s.pier)hero.x+=.6;if(s.fire){hero.x-=Math.sin(s.a)*.85;hero.z-=Math.cos(s.a)*.85}if(s.spa){hero.x-=Math.sin(s.a)*2;hero.z-=Math.cos(s.a)*2}}G.spot=null;setMode('walk');hero.y=W.ground(hero.x,hero.z,hero.y+.5)}
function board(){setMode('train');hero.train=true;hero.sp=0;hero.yaw=train.carAt(2).a+PI*.8;G.yaw=train.carAt(2).a+.62;G.pit=.14;G.free=2;say('Yol bir tur sürer. İstediğin yerde inebilirsin.',4.5);aud.thud(.12)}
function hopOff(){hero.train=false;const c=train.carAt(2),sx=Math.cos(c.a),sz=-Math.sin(c.a),k=(62-c.x)*sx+(22-c.z)*sz>0?1:-1,o=new V3(-4.4,0,0).applyMatrix4(train.cars[2].matrixWorld);const st=train.wait>0;hero.x=o.x+sx*k*(st?2.5:2.8);hero.z=o.z+sz*k*(st?2.5:2.8);const p={x:hero.x,z:hero.z};W.collide(p,.3,0);hero.x=p.x;hero.z=p.z;hero.y=W.ground(hero.x,hero.z,1e3);setMode('walk');dog.x=hero.x+sx*k*1.3;dog.z=hero.z+sz*k*1.3;dog.y=hero.y;puffAt(hero.x,hero.y,hero.z,8,.3);aud.thud(.25);tr.stamp(hero.x-.1,hero.z,hero.x+.1,hero.z,.24,.9,.8)}
function sledKey(){if(G.mode==='sled'){if(Math.abs(sled.v)<4){const c=Math.cos(sled.yaw),s=Math.sin(sled.yaw);hero.x=sled.x-c*.55;hero.z=sled.z+s*.55;hero.y=W.ground(hero.x,hero.z,hero.y+.5);hero.vx=s*sled.v;hero.vz=c*sled.v;hero.yaw=sled.yaw;sled.v=0;setMode('walk')}else say('Önce biraz yavaşla (S).',1.8);return}
  if(G.mode!=='walk'||balls.cur)return;if(!sled.att&&dist(sled,hero)>2.4){say('Kızağın burada değil.',1.8);return}
  setMode('sled');sled.att=true;const f=grad(hero.x,hero.z,1.5),sl=Math.hypot(...f);if(dist(sled,hero)<2.6){sled.x=lerp(sled.x,hero.x,.5);sled.z=lerp(sled.z,hero.z,.5)}sled.yaw=hero.yaw;if(sl>.12&&Math.cos(dAng(hero.yaw,Math.atan2(-f[0],-f[1])))>0)sled.yaw=Math.atan2(-f[0],-f[1])*1;sled.v=2.4;sled.vy=0;sled.air=0;sled.lx=null;aud.thud(.15);G.free=0;if(!save.seen&&!G.s1){G.s1=1;say(touch?'Çubukla yön ver, geriye çekince fren.':'A / D yön, S fren, Boşluk inmek için.',4)}}
function ropeKey(){if(G.mode!=='walk')return;if(sled.att){sled.att=false;say('Kızağı bıraktın.',1.6)}else if(dist(sled,hero)<2.4)sled.att=true;else{const d=Math.round(dist(sled,hero));say(`Kızağın ${d} m uzakta.`,1.8)}}
function ballKey(){if(G.mode!=='walk')return;if(balls.cur){act();return}if(H(hero.x,hero.z)<.02&&M(hero.x,hero.z,1)>.4||W.onP||M(hero.x,hero.z,0)<.3){say('Burada yeterince kar yok.',1.8);return}sled.att=false;balls.start(hero);aud.thud(.12);if(!G.b1){G.b1=1;say('Yürüdükçe büyür. Üç top üst üste kardan adam olur.',4.2)}}
function puffAt(x,y,z,n,s){for(let i=0;i<n;i++)sky.puff(x+(Math.random()-.5)*s,y+Math.random()*.2,z+(Math.random()-.5)*s,(Math.random()-.5)*1.4,.4+Math.random()*.9,(Math.random()-.5)*1.4,.08,.35+Math.random()*.45,.9+Math.random()*.6,.42,0,2.2)}
const EV={land(a,v){aud.thud(clamp(.15+v*.05,.1,.6));puffAt(sled.x,sled.y,sled.z,Math.min(26,8+v*3|0),1);G.shakeC=clamp(v*.05,0,.45)},bump(h,v){aud.thud(.35);puffAt(sled.x,sled.y+.2,sled.z,16,.8);G.shakeC=.3;if(h.tree&&W.shake(h.tree,1))aud.thud(.3)}};

// ================================================================ yürüyüş
let lastF=[null,null];const ctx={};
function walk(dt){const i=inp(),h=hero,b=!!balls.cur,onIce=H(h.x,h.z)<.02&&M(h.x,h.z,1)>.4&&!W.onP,dp=W.onP||onIce?0:M(h.x,h.z,0);let v=(b?1.55:i.run?4.3:2.25)*i.l*(1-.14*dp);const [gx,gz]=W.onP?[0,0]:grad(h.x,h.z,.8);
  const a=Math.atan2(-i.x,i.y)+G.yaw;let tx=0,tz=0;if(i.l>.06){tx=Math.sin(a)*v;tz=Math.cos(a)*v;const up=gx*Math.sin(a)+gz*Math.cos(a);if(up>.25){const k=up>1.7?0:clamp(1-(up-.25)*.75,.22,1);tx*=k;tz*=k}h.yaw+=dAng(h.yaw,a)*Math.min(1,dt*(b?2.6:onIce?4:8))}
  const k=onIce?(i.l>.06?1.25:.42):9,os=h.sp;h.vx=damp(h.vx,tx*(onIce?1.45:1),k,dt);h.vz=damp(h.vz,tz*(onIce?1.45:1),k,dt);const px=h.x,pz=h.z;h.x+=h.vx*dt;h.z+=h.vz*dt;const p={x:h.x,z:h.z};const hit=W.collide(p,.24,h.y);if(train.collide(p,.25)){}h.x=p.x;h.z=p.z;if(hit){const q=1/Math.max(dt,1e-3);h.vx=damp(h.vx,(h.x-px)*q,20,dt);h.vz=damp(h.vz,(h.z-pz)*q,20,dt);if(hit.tree&&os>1.6&&W.shake(hit.tree,i.run?1:.55))aud.thud(.32)}
  h.sp=Math.hypot(h.vx,h.vz);const g=W.ground(h.x,h.z,h.y+.3);W.onP=W.onPlat;h.sink=damp(h.sink,W.onP||H(h.x,h.z)<0&&M(h.x,h.z,1)>.4?0:.04+.20*M(h.x,h.z,0),7,dt);const ty=g-h.sink;h.y=ty<h.y-.6?Math.max(ty,h.y-6*dt):damp(h.y,ty,16,dt);
  ctx.ice=onIce&&h.sp>0;ctx.push=i.l>.06;ctx.depth=dp;ctx.acc=(h.sp-os)/Math.max(dt,.001)*.4;ctx.ball=b;ctx.pull=sled.att&&!b;ctx.step=(side,fw)=>foot(side,fw,i.run);
  if(onIce&&h.sp>.5){const c=Math.cos(h.yaw),s=Math.sin(h.yaw);for(const q of[-1,1]){const X=h.x+c*q*.11,Z=h.z-s*q*.11,l=lastF[(q+1)/2];if(l&&Math.hypot(X-l[0],Z-l[1])<1){if(Math.hypot(X-l[0],Z-l[1])>.14){if(Math.sin(hero.ph)*q>-.3||!ctx.push)tr.stamp(l[0],l[1],X,Z,.05,.5,0,.3);lastF[(q+1)/2]=[X,Z]}}else lastF[(q+1)/2]=[X,Z]}}
  if(b){const d=balls.roll(dt,h);G.rl=(G.rl||0)+d;if(G.rl>.45){G.rl=0;aud.play(aud.on?aud.cr[Math.random()*7|0]:null,.16,.5,0,900,0)}const m=balls.target()}
  G.skate=onIce?clamp(h.sp/3)*(ctx.push?1:.6):0}
function foot(side,fw,run){const h=hero,s=Math.sin(h.yaw),c=Math.cos(h.yaw),x=h.x+c*side*-.105+s*fw*.7,z=h.z-s*side*-.105+c*fw*.7;if(W.onP){aud.step('wood',run?1:0,side);return}if(H(x,z)<.02&&M(x,z,1)>.4){aud.step('ice',0,side);return}
  const e=.095;tr.stamp(x-s*e,z-c*e,x+s*e,z+c*e,.082,.92,.62,.8);const i=side>0?1:0,l=lastF[i];if(l&&Math.hypot(l[0]-x,l[1]-z)<2.2)tr.stamp(l[0]+s*.15,l[1]+c*.15,x-s*.12,z-c*.12,.062,.36,.25,1.2);lastF[i]=[x,z];aud.step('snow',run?1:0,side);if(run||M(x,z,0)>.6)for(let k=0;k<(run?4:1);k++)sky.puff(x,h.y+.18,z,-s*.4+(Math.random()-.5)*.8,.5+Math.random()*.7,-c*.4+(Math.random()-.5)*.8,.04,.16+Math.random()*.2,.6,.4,0,2.4)}

// ================================================================ kamera
const tgt=new V3(),cpos=new V3(),vA=new V3();
function camera(dt){if(sky.uMk)sky.uMk.value=damp(sky.uMk.value,G.mode==='scope'?.24:1,4,dt);if(G.mode==='scope'){K2.scopeCam(cam,dt);hero.root.visible=hero.lamp.visible=false;return}if(W.K2v!==G.mode){W.K2v=G.mode}let D=G.dist*(innerWidth<innerHeight?1.3:1),hh=1.28,fov=50,side=.34;const m=G.mode,h=hero;G.free=Math.max(0,G.free-dt);
  if(m==='title'){const t=G.t*.035;const a=-1.02+Math.sin(t)*.10;cpos.set(23.6+Math.sin(t*.8)*.9,H(24,30)+2.0+Math.sin(t*1.1)*.12,30.6+Math.cos(t*.7)*.7);cam.position.copy(cpos);const pr=innerWidth<innerHeight;tgt.set(pr?60:55,H(62,22)+(pr?1:4.4),pr?19:6);cam.fov=innerWidth<innerHeight?62:44;cam.updateProjectionMatrix();cam.lookAt(tgt);G.cam0=true;return}
  if(m==='walk'&&h.sp>.5&&G.free<=0)G.yaw+=dAng(G.yaw,h.yaw)*Math.min(1,dt*(balls.cur?1.6:.75))*clamp(h.sp/2);
  if(m==='sled'){G.yaw+=dAng(G.yaw,sled.yaw)*Math.min(1,dt*(G.free>0?.5:3.2));D=D*1.02+clamp(Math.abs(sled.v)*.10,0,1.9);hh=1.15;fov=50+clamp((Math.abs(sled.v)-3)*1.25,0,17);side=0;if(G.free<=0)G.pit=damp(G.pit,.20-clamp(sled.pit*.5,-.15,.32),1.8,dt)}
  if(m==='sit'){G.sitT+=dt;hh=.95;side=0;if(G.free<=0&&G.sitT>2.5)G.yaw+=dt*.035;if(G.spot?.far){D*=1.0;hh=1.1}}
  if(m==='train'){D=D*1.0+.6;hh=1.2;side=0;const c=train.carAt(2).a;if(G.tl!==undefined)G.yaw+=dAng(G.tl,c);G.tl=c;}else G.tl=undefined;if(m==='lift'){D=D+1.4;hh=.85;side=0}
  tgt.set(h.x,h.y+(m==='walk'?h.sink*.6:0)+hh,h.z);if(m==='walk'&&balls.cur){tgt.x+=Math.sin(h.yaw)*.4;tgt.z+=Math.cos(h.yaw)*.4}
  if(G.cam0){G.look.copy(tgt);G.cam0=false;G.dd=D}G.look.x=damp(G.look.x,tgt.x,m==='sled'||m==='train'||m==='lift'?30:14,dt);G.look.z=damp(G.look.z,tgt.z,m==='sled'||m==='train'||m==='lift'?30:14,dt);G.look.y=damp(G.look.y,tgt.y,m==='train'||m==='lift'?30:8,dt);
  const cp=Math.cos(G.pit),bx=-Math.sin(G.yaw)*cp,bz=-Math.cos(G.yaw)*cp,by=Math.sin(G.pit),rx=-Math.cos(G.yaw)*side,rz=Math.sin(G.yaw)*side;let L=D;
  // evlerin içine girmez
  for(let s=.6;s<D;s+=.35){const x=G.look.x+bx*s,z=G.look.z+bz*s,y=G.look.y+by*s;for(const c of W.near(x,z))if(c.hw&&!c.top){const dx=x-c.x,dz=z-c.z,sn=Math.sin(c.a),cs=Math.cos(c.a);if(Math.abs(dx*cs-dz*sn)<c.hw&&Math.abs(dx*sn+dz*cs)<c.hd&&y<H(c.x,c.z)+5){L=Math.min(L,Math.max(1.2,s-.35))}}if(L<D)break}
  if(K2.cave>.2){const fy=K2.K.mag.fy;for(let s=.5;s<L;s+=.3){const x=G.look.x+bx*s,z=G.look.z+bz*s,y=G.look.y+by*s;if(H(x,z)>fy+.9||y>fy+3.4){L=Math.max(.8,s-.3);break}}}
  G.dd=damp(G.dd??L,L,L<G.dd?14:3,dt);cpos.set(G.look.x+bx*G.dd+rx,G.look.y+by*G.dd,G.look.z+bz*G.dd+rz);const op=W.onPlat,gy=Math.max(W.ground(cpos.x,cpos.z,h.y+.8),H(cpos.x,cpos.z)<0?0:-9)+.38;W.onPlat=op;if(cpos.y<gy)cpos.y=gy;
  G.shakeC=damp(G.shakeC,0,6,dt);if(G.shakeC>.004){cpos.y+=Math.sin(G.t*53)*G.shakeC*.12;cpos.x+=Math.sin(G.t*41)*G.shakeC*.08}
  cam.position.copy(cpos);vA.set(G.look.x+rx*.75,G.look.y+.06,G.look.z+rz*.75);cam.lookAt(vA);if(m==='sled')cam.rotateZ((sled.steer||0)*.045*clamp(sled.v/8));G.fov=damp(G.fov,fov*(innerWidth<innerHeight?1.18:1),3,dt);if(Math.abs(cam.fov-G.fov)>.01){cam.fov=G.fov;cam.updateProjectionMatrix()}}

// ================================================================ döngü
const SN={oto:null,yok:0,hafif:.32,lapa:.95};let hudT=0;
function frame(dt,skip){G.t+=dt;U.uT.value+=dt;const T=G.t,h=hero;const paused=$('menu').classList.contains('on')||K2.acik();
  if(set.flow&&G.mode!=='title')sky.h=(sky.h+dt*(G.mode==='sit'?.05:.022)*(paused?0:1))%24;if(G.hTo!==undefined){let d=((G.hTo-sky.h)%24+24)%24;const v=Math.min(d,dt*Math.max(2.2,d*1.1));sky.h=(sky.h+v)%24;if(d<.03)G.hTo=undefined}
  const st=SN[set.snow]??clamp(.40+.42*Math.sin(T*.013+1)+.12*Math.sin(T*.041));sky.snowing=damp(sky.snowing,st,.5,dt);const wind=clamp(.30+.25*Math.sin(T*.07)+.14*Math.sin(T*.23+1)+sky.snowing*.18);
  if(!paused){
    if(G.mode==='walk')walk(dt);else if(G.mode==='sled'){const i=inp(),dk=Math.hypot(dog.x-sled.x,dog.z-sled.z)<9;h.kos=dk&&i.y>.2&&sled.v<7.7&&sled.v>-1;const r=sled.ride(dt,{x:i.x,y:i.y,k:dk},EV);h.x=sled.x;h.z=sled.z;h.y=sled.y+.30;h.yaw=sled.yaw;h.sp=Math.abs(sled.v);ctx.steer=sled.steer;ctx.lean=clamp(-.12-sled.v*.012+(i.y<0?.3:0),-.4,.25);ctx.air=r.air>.12;ctx.acc=0;h.root.rotation.x=0;
      if(h.sp>3&&r.air<.05&&!r.ice)for(let k=0;k<2;k++)if(Math.random()<dt*Math.min(30,h.sp*5)){const q=(Math.random()<.5?-1:1)*.3,c=Math.cos(sled.yaw),s=Math.sin(sled.yaw);sky.puff(sled.x+c*q-s*.4,sled.y+.06,sled.z-s*q-c*.4,s*h.sp*.35+c*q*3+(Math.random()-.5),.7+Math.random()*1.3+Math.abs(sled.steer),c*h.sp*.35-s*q*3+(Math.random()-.5),.10,.45+Math.random()*.6,.8,.44,0,2.4)}G.skate=r.ice?clamp(h.sp/8):0}
    else if(G.mode==='sit'){const i=inp();if(i.l>.5&&G.sitT>.4)stand();h.sp=0;ctx.tea=G.spot?.tea;ctx.dangle=G.spot?.pier||G.spot?.spa}else if(G.mode==='train'){const i=inp();h.sp=0;if(i.l>.1)h.yaw+=dAng(h.yaw,Math.atan2(-i.x,i.y)+G.yaw)*Math.min(1,dt*5)}
    else if(G.mt){G.mt-=dt;h.sp=0;h.vx=h.vz=0;if(G.mode==='pet')h.yaw+=dAng(h.yaw,Math.atan2(dog.x-h.x,dog.z-h.z))*Math.min(1,dt*6);if(G.mode==='place'&&G.mt<.45&&G.after){G.after();G.after=null}if(G.mt<=0){G.mt=0;setMode('walk')}}
    if(G.mode!=='sit'){ctx.tea=ctx.dangle=false}if(G.mode!=='sled'){ctx.steer=0;ctx.air=false}if(G.mode!=='walk'){ctx.ball=ctx.pull=ctx.ice=false;ctx.depth=0}
    K2.update(dt);train.update(dt,h,sky,aud);if(G.mode==='train'){const p=train.seat();h.x=p.x;h.y=p.y;h.z=p.z;const c=train.carAt(2);h.yaw+=G.tl!==undefined?dAng(G.tl,c.a):0}
    ctx.look=G.mode==='walk'&&h.sp<.3?clamp(dAng(h.yaw,G.yaw),-1,1)*.6:0;ctx.acc=ctx.acc||0;ctx.step=ctx.step||(()=>{});h.update(dt,ctx);
    if(G.mode==='lift')K2.carry(dt,aud);else{if(G.mode!=='sled'){if(sled.att&&G.mode!=='train')sled.pull(dt,h);else{sled.settle(dt);sled.place();sled.lx=null}}sled.drawRope(h,sled.att&&G.mode==='walk'&&!balls.cur);
    if(G.mode==='train'){sled.att=false;const p=vA.set(-4.4,.92,-.62).applyMatrix4(train.cars[2].matrixWorld);dog.x=p.x;dog.z=p.z;dog.y=p.y;dog.yaw=train.carAt(2).a+PI*.9;dog.update(dt,h,'train',0,aud);dog.root.position.copy(p);dog.root.rotation.set(0,dog.yaw,0);dog.body.position.y=.38;dog.body.rotation.x=-.42;dog.legs.forEach(l=>{l.rotation.x=l.f<0?-1.35:.42;l.lo.rotation.x=l.f<0?1.35:0})}
    else dog.update(dt,h,G.mode,0,aud);if(G.mode==='sled')sled.kosum(dog,h.kos)}
    const nz=G.mode==='sled'?20:G.mode==='sit'?3:h.sp>3?13:6;for(const d of deer)d.update(dt,h,nz);wishes.update(dt);birds.update()}
  camera(dt);sky.update(paused?0:dt,cam,wind);sky.follow(G.mode==='title'?vA.set(52,4,26):vA.set(h.x+Math.sin(G.yaw)*10,h.y,h.z+Math.cos(G.yaw)*10));
  const cc=G.mode==='title'?cam.position:h;W.update(paused?0:dt,G.mode==='title'?cam.position:h,cam);lm.center(cc.x,cc.z);if(LITE)lm.teal(cc.x,cc.z);lm.update();tr.update(cc.x,cc.z,dt,sky.snowing);terr.userData.ctr.set(G.mode==='title'?cam.position.x:lerp(h.x,cam.position.x,.35),G.mode==='title'?cam.position.z:lerp(h.z,cam.position.z,.35));
  const tn=G.mode==='train'&&(train.inTun(train.s-14)||train.inTun(train.s-24));G.fadeT=tn?.985:0;G.fade=damp(G.fade,G.fadeT,tn?3.5:1.6,dt);
  let fd=99;for(const f of W.fires)fd=Math.min(fd,Math.hypot(f.x-h.x,f.z-h.z));aud.update(dt,{night:sky.night,wind:wind+(G.mode==='sled'?clamp(h.sp/16)*.7:0)+(H(h.x,h.z)>30?.25:0),sled:G.mode==='sled'?h.sp:0,air:ctx.air,skate:G.skate||0,fire:fd,train:G.mode==='train'?0:train.hd,tv:train.v,ride:G.mode==='train',tun:tn,spa:Math.hypot(W.spring.x-h.x,W.spring.z-h.z)});G.skate=0;
  hudT-=dt;if(hudT<0&&G.mode!=='title'){hudT=.12;hud()}
  U.uHero.value.set(h.x,h.y+1.0,h.z,G.mode==='title'?0:1);if(skip)return;const pb=R.getDrawingBufferSize(new THREE.Vector2()).y;sky.px.value=pb/(2*Math.tan(cam.fov*PI/360));cam.updateMatrixWorld();
  if(LITE){const F=G.F=(G.F||0)+1,D=ice.userData,t=terr.userData;R.info.reset();t.cull(cam);W.fc=Math.cos(Math.min(1.5,Math.atan(Math.tan(cam.fov*PI/360)*cam.aspect)/Math.max(.35,Math.cos(Math.abs(G.pit)))+.18));scene.updateMatrixWorld();const c=G.mode==='title'?vA.set(cam.position.x+16,cam.position.y,cam.position.z-6):vA.set(h.x+Math.sin(G.yaw)*12,h.y,h.z+Math.cos(G.yaw)*12);if(F%12===1&&scene.children.length!==G.scn){G.scn=scene.children.length;shad.scan(scene,false);prepAll()}
    t.tick(R,tr.dirty);tr.dirty=false;shad.update(c,dt||.016,f=>W.shadowTrees(f),!G.warm);
    // hareketlilerin gölge kutusu, yakındaki en uzak canlıyı içine alacak kadar açılır
    {let e=6;const far=(o,m,r)=>{const d=Math.hypot(o.x-h.x,o.z-h.z)+r;if(d<m)e=Math.max(e,d)};far(dog,20,1.4);far(sled,20,1.6);for(const d of deer)if(d.root.visible)far(d,26,1.8);if(G.mode==='train'||train.hd<30)e=Math.max(e,Math.min(38,train.hd+10));const S=[8,13,20,28,38],q=S.find(x=>x>=e)||38;G.dyn=q>(G.dyn||8)||e<(G.dyn||8)*.55?q:G.dyn||8;shad.dyn(vA.set(h.x,h.y,h.z),G.dyn)}
    D.poll();const p=cam.position,on=p.x>-142&&p.x<32&&p.z>-37&&p.z<107&&H(h.x,h.z)<1.2;ice.renderOrder=on?1.5:3;if(on)D.seen=3;
    if(!G.warm||D.seen&&!(F&1)){W.refl(true);t.refl(true);D.reflect(R,scene,cam,[],Q.refl>0);t.refl(false);W.refl(false)}G.warm=1;
    const u=post.uniforms;u.e.value=sky.expo*(1-.24*K2.cave);u.t.value=T%1*61;u.f.value=1-G.fade;u.w.value=G.mode==='sled'?clamp((h.sp-7)/9):0;post.render(scene,cam);K2.kare(R.domElement);return}
  R.info.reset();if(G.warm)ice.userData.reflect(R,scene,cam,sky.flakes,Q.refl>0);G.warm=1;
  const u=fin.uniforms;u.e.value=sky.expo*(1-.24*K2.cave);u.t.value=T;u.f.value=G.fade;u.w.value=G.mode==='sled'?clamp((h.sp-7)/9):0;comp.render(dt);K2.kare(R.domElement)}
function hud(){const a=find();$('act').classList.toggle('on',!!a&&G.ui);if(a&&$('actl').textContent!==a.l)$('actl').textContent=a.l;
  const h=hero,near=(x,z,r)=>Math.hypot(h.x-x,h.z-z)<r;place(near(62,22,15)?'Meydan':near(W.spring.x,W.spring.z,14)?'Kaplıca':near(12,-126,14)?'Tepe':near(W.station.position.x,W.station.position.z,11)?'Kar Durağı':H(h.x,h.z)<0&&M(h.x,h.z,1)>.8?(near(-66,52,9)?'Balıkçı kulübesi':'Donmuş göl'):K2.yerAdi()||(place.l&&(near(62,22,24)||H(h.x,h.z)<.6&&M(h.x,h.z,1)>.2||near(W.spring.x,W.spring.z,22)||near(12,-126,22)||near(W.station.position.x,W.station.position.z,18))?place.l:null))}
// ================================================================ arayüz
function menu(){const m=$('menu'),o=m.classList.toggle('on');if(o){document.exitPointerLock&&document.exitPointerLock();$('mclose').focus()}else{persist();cv.focus()}}
function ui(){$('cnt').textContent=G.lampN+' / '+W.lamps.length;for(const b of document.querySelectorAll('[data-q]'))b.setAttribute('aria-pressed',b.dataset.q===set.q);for(const b of document.querySelectorAll('[data-s]'))b.setAttribute('aria-pressed',b.dataset.s===set.snow);$('mus').value=set.mus*100;$('sfx').value=set.sfx*100;$('flow').checked=set.flow;$('inv').checked=set.inv;aud.vm=set.mus*.9;aud.vs=set.sfx}
$('go').onclick=()=>{aud.start();aud.vm=set.mus*.9;aud.vs=set.sfx;$('title').classList.remove('on');document.body.classList.add('play');G.fade=1;setMode('walk');G.cam0=true;G.yaw=hero.yaw;setTimeout(()=>touch?say('Solda sürükle: yürü. Sağda sürükle: çevrene bak.',6):$('help').classList.add('on'),900);setTimeout(()=>$('help').classList.remove('on'),save.seen?9000:24000);if(!touch)try{const p=cv.requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch(e){}cv.focus&&cv.focus()};
$('mopen').onclick=menu;$('mclose').onclick=menu;$('mus').oninput=e=>{set.mus=e.target.value/100;ui()};$('sfx').oninput=e=>{set.sfx=e.target.value/100;ui()};$('flow').onchange=e=>{set.flow=e.target.checked};$('inv').onchange=e=>{set.inv=e.target.checked};
for(const b of document.querySelectorAll('[data-h]'))b.onclick=()=>{G.hTo=+b.dataset.h};for(const b of document.querySelectorAll('[data-s]'))b.onclick=()=>{set.snow=b.dataset.s;ui()};
for(const b of document.querySelectorAll('[data-q]'))b.onclick=()=>{if(b.dataset.q===set.q)return;set.q=b.dataset.q;ui();persist();location.reload()};
function travel(x,z){if(G.mode==='scope')K2.scopeOff();if(balls.cur)balls.drop();hero.train=false;G.spot=null;K2.wait=null;K2.sl=false;K2.sm=undefined;setMode('walk');const p={x:x+3,z:z+3};for(let i=0;i<14;i++)W.collide(p,.5,0);hero.x=p.x;hero.z=p.z;hero.y=W.ground(p.x,p.z);hero.vx=hero.vz=0;dog.x=p.x+1.4;dog.z=p.z+1.2;dog.y=hero.y;sled.x=p.x-1;sled.z=p.z+1.6;sled.y=hero.y;sled.v=0;sled.att=true;sled.lx=null;G.cam0=true;G.fade=1}
$('home').onclick=()=>{travel(47,24);menu()};$('bdef').onclick=()=>K2.defter();$('bfoto').onclick=()=>gm()&&K2.cek_foto();$('bkar').onclick=()=>gm()&&K2.at_();
$('act').onclick=()=>{act();cv.focus()};for(const [i,f] of[['bsled',sledKey],['bball',ballKey],['blamp',()=>key('KeyL',true)||(K.KeyL=false)]])$(i).onclick=()=>gm()&&f();if(touch)document.body.classList.add('touch');
boot().catch(e=>{console.error(e);$('load').innerHTML='<p>Oyun bu tarayıcıda açılamadı. Güncel bir Chrome, Edge, Firefox ya da Safari ile, donanım hızlandırma açıkken tekrar dene.</p>'});
