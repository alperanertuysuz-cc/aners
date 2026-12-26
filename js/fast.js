// Hızlı çizim yolu: Yüksek ayarın görüntüsü, zayıf ekran kartına (Raspberry Pi 5) göre yazılmış gölgelendiriciler.
// Fikir: her karede her pikselde yeniden hesaplanan ne varsa bir kez dokuya pişir, sonra yalnızca oku.
import * as THREE from 'three';
import {U,GEO,COMMON,FAR,FN,TS,CAR,RIM,clamp,thin,hook,LODS} from './core.js';
const HT=THREE.HalfFloatType,V3=THREE.Vector3;
const quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
const pass=(fs,un)=>{const m=new THREE.Mesh(tri,new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,uniforms:un,vertexShader:'in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;'+fs}));m.frustumCulled=false;const s=new THREE.Scene();s.add(m);s.matrixWorldAutoUpdate=false;return{s,u:m.material.uniforms,m:m.material}};
const draw=(r,p,rt)=>{r.setRenderTarget(rt);r.render(p.s,quadCam)};
const HASH=`float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
const VN=HASH+`float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
 float vp(vec2 p,vec2 T){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(mod(i,T)),h21(mod(i+vec2(1,0),T)),f.x),mix(h21(mod(i+vec2(0,1),T)),h21(mod(i+vec2(1,1),T)),f.x),f.y);}
 float fp(vec2 p,vec2 T){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vp(p,T);p=p*2.;T*=2.;a*=.5;}return s;}`;

// ================================================================ açılışta pişirme
export function bake(r){
  const n=256,b=new Uint8Array(n*n*2),fr=x=>x-Math.floor(x),h=(x,y)=>{let a=fr(x*.1031),c=fr(y*.1031),d=a;const k=a*(c+33.33)+c*(d+33.33)+d*(a+33.33);a+=k;c+=k;d+=k;return fr((a+c)*d)};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){b[(j*n+i)*2]=h(i,j)*255;b[(j*n+i)*2+1]=h((i+37)%n,(j+17)%n)*255}
  const t=new THREE.DataTexture(b,n,n,THREE.RGFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;U.uNz.value=t;
  const mk=(s,fs,un={},o={})=>{const rt=new THREE.WebGLRenderTarget(s,s,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,...o});rt.texture.anisotropy=4;const p=pass(fs,un);draw(r,p,rt);r.setRenderTarget(null);p.m.dispose();return rt.texture};
  // rüzgâr dalgacığı (20 m) + ince tane (5 m): eğim olarak
  U.uRip.value=mk(1024,VN+`float q(vec2 P){return vp(P*vec2(1.1,3.1)+vec2(vp(P*.35,vec2(7.))*3.,0.),vec2(22.,62.));}void main(){vec2 P=v*20.;float e=.05,a=q(P);o=vec4((vec2(q(P+vec2(e,0))-a,q(P+vec2(0,e))-a)/e*.030)*4.+.5,vp(P*3.,vec2(60.)),1.);}`);
  U.uGrn.value=mk(1024,VN+`float q(vec2 P){return vp(P*19.,vec2(95.))+.5*vp(P*43.6,vec2(218.));}void main(){vec2 P=v*5.;float e=.01,a=q(P);o=vec4((vec2(q(P+vec2(e,0))-a,q(P+vec2(0,e))-a)/e*.0022)*4.+.5,0.,1.);}`);
  // parıltı: her göz için rastgele yüzey yönü
  U.uSpk.value=mk(256,HASH+`void main(){vec2 c=floor(v*256.);float a=h21(c),b=h21(c+71.3),d=h21(c+19.7);o=vec4(a>.86?1.:0.,b,d,1.);}`,{},{generateMipmaps:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  // buz: üç katman çatlak + kırağı (100 m)
  U.uIce.value=mk(2048,VN+`float cr(vec2 p,vec2 T){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,T);float d=length(g+vec2(h21(c),h21(c+37.7))-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
    void main(){vec2 P=v*100.;vec2 w=vec2(vp(P*.5,vec2(50.)),vp(P*.5+9.,vec2(50.)))*1.4;o=vec4(clamp(cr(P*.16+w*.16,vec2(16.))*4.,0.,1.),clamp(cr(P*.36+w*.2,vec2(36.))*4.,0.,1.),clamp(cr(P*.24+w*.3,vec2(24.))*4.,0.,1.),fp(P*.22,vec2(22.)));}`);
  // buzun ince dalgası ve kırağı tanesi (20 m)
  U.uIcn.value=mk(1024,VN+`void main(){vec2 P=v*20.;vec2 a=vec2(vp(P*3.,vec2(60.)),vp(P*3.+vec2(7.),vec2(60.)))-.5,b=vec2(vp(P*14.,vec2(280.)),vp(P*14.+vec2(3.),vec2(280.)))-.5;o=vec4((a*.028+b*.012)*20.+.5,vp(P*7.,vec2(140.))*.5+vp(P*19.,vec2(380.))*.5,1.);}`);
  // karlı dal: dört kar seviyesi önceden karıştırılmış (tek okuma)
  U.uF4.value=mk(1024,VN+`uniform sampler2D fr;void main(){vec2 t=floor(v*2.),q=fract(v*2.);float am=(t.x+t.y*2.+1.)*.25;vec2 u=vec2(q.x*.985+.005,q.y*.485+.0075);vec4 b=texture(fr,u),s=texture(fr,u+vec2(0.,.5));float k=smoothstep(.30,.62,min(s.r,s.b))*smoothstep(1.02-am,1.12-am,.60+.65*vn(q*vec2(9.,7.)+t*13.)-.25*q.x);b.rgb*=vec3(1.10,1.12,.93);o=vec4(sqrt(mix(b.rgb,s.rgb,k)),mix(b.a,s.a,k));}`,{fr:{value:U.uFrond.value}},{wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping});
  // dağlar: kaya, kar ve orman örtüsü tek dokuda (yükseklikle birlikte 2 m ayrıntı)
  U.uFA.value=mk(2048,VN+`uniform sampler2D hf,nf;void main(){vec2 P=(v-.5)*${FAR}.;vec2 u=v*${(FN-1)/FN}+${.5/FN};float sl=length(texture(nf,u).rg);vec2 g=v*${FN-1}.;ivec2 i=ivec2(floor(g));vec2 f=fract(g);ivec2 m=ivec2(${FN-1});float y=mix(mix(texelFetch(hf,min(i,m),0).r,texelFetch(hf,min(i+ivec2(1,0),m),0).r,f.x),mix(texelFetch(hf,min(i+ivec2(0,1),m),0).r,texelFetch(hf,min(i+1,m),0).r,f.x),f.y);
    vec3 s=vec3(.80,.83,.875);float rk=smoothstep(.72,1.05,sl+(fb(P*.035)-.5)*.75);if(rk>0.){float st=vn(vec2(y*.11+fb(P*.02)*6.,P.x*.01+P.y*.013));s=mix(s,mix(vec3(.10,.105,.125),vec3(.24,.23,.235),st),rk*.92);}
    float fo=smoothstep(.44,.62,fb(P*.0125+3.)*.9+.12-(y-120.)*.0011)*(1.-smoothstep(230.,330.,y))*(1.-smoothstep(.95,1.3,sl))*smoothstep(500.,640.,length(P));float q=vn(P*.33)*.6+vn(P*.12)*.4;s=mix(s,mix(vec3(.030,.055,.065),vec3(.34,.41,.49),smoothstep(.45,.85,q)),fo*.86);o=vec4(sqrt(s),1.);}`,{hf:{value:U.uHF.value},nf:{value:U.uNF.value}},{wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping});
}
// ================================================================ ortak parçalar
export const FOGV=`uniform sampler2D uFo;vec4 fogV(vec3 wp){vec3 q=wp-cameraPosition;float d=length(q);q.y=max(q.y*.55,0.)+.015*d;vec2 p=q.xz/(abs(q.x)+q.y+abs(q.z));float x=d*uFog*exp2(-max((wp.y+cameraPosition.y)*.5-6.,0.)*.00794);return vec4(textureLod(uFo,vec2(p.x+p.y,p.x-p.y)*.489583+.5,0.).rgb,1.-exp2(-1.4427*x*sqrt(sqrt(sqrt(max(x,1e-8))))));}\n`;
// ufka göre sis rengi küçük bir haritada; ekran kartında çizilir (işlemciden doku yüklemek sıradaki kareyi beklettirir)
let fogP=null,fogT=null;
export function fogMap(r){if(!fogP){fogT=new THREE.WebGLRenderTarget(48,48,{type:HT,depthBuffer:false,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter});U.uFo.value=fogT.texture;
   fogP=pass(`uniform vec3 uZen,uHor,uGlow,uGDir;void main(){vec2 u=(gl_FragCoord.xy-.5)*${(2/47).toFixed(9)}-1.;vec3 n=vec3((u.x+u.y)*.5,0.,(u.x-u.y)*.5);n.y=1.-abs(n.x)-abs(n.z);n=normalize(n);float y=max(n.y,0.),g=max(dot(normalize(n.xz+1e-6),uGDir.xz)*.5+.5,0.);o=vec4(mix(uHor,uZen,1.-exp(-y*3.6))+uGlow*(pow(g,5.)*exp(-y*5.5)*.85+g*g*exp(-y*11.)*.35),1.);}`,{uZen:U.uZen,uHor:U.uHor,uGlow:U.uGlow,uGDir:U.uGDir})}
  const ac=r.autoClear;r.autoClear=false;draw(r,fogP,fogT);r.setRenderTarget(null);r.autoClear=ac}
export const SHV=`uniform mat4 uSMm,uDMm;varying vec3 vS,vD;\n`,SHVB=`{vec4 q=vec4(vW+NB*.06,1.);vS=(uSMm*q).xyz;vD=(uDMm*q).xyz;}\n`;
export const SHF=`uniform sampler2DShadow uSM,uDM;uniform vec3 uSunL,uHS,uHG;varying vec3 vS,vD;
 float shadow1(){vec2 a=abs(vS.xy-.5);float m=max(a.x,a.y);return m<.498?mix(texture(uSM,vec3(vS.xy,vS.z-.0009)),1.,clamp(m*17.24-7.586,0.,1.)):1.;}
 float shadow(){float s=shadow1();vec2 b=abs(vD.xy-.5);if(max(b.x,b.y)<.495)s=min(s,texture(uDM,vec3(vD.xy,vD.z-.0012)));return s;}
 vec3 hemi(float y){return mix(uHG,uHS,y*.5+.5);}\n`;
// ---- Blender nesneleri: sınıfa bağlı bütün sabitler köşede seçilir, pikselde dallanma kalmaz
// far: 24 m'den ötede görünmeyen her şey (ince kabartı, ikinci gürültü, hareketli gölge) baştan yazılmaz
export function fastSolid(o={},far=false){const {dust=.75,lit=false,uLit=null}=o;
  const ex={uDust:{value:dust},uLitU:uLit||{value:1}};
  const mk=far=>new THREE.ShaderMaterial({defines:{...(lit?{USE_LIT:1}:{}),...(far?{UZAK:1}:{})},uniforms:{...U,...ex},
   vertexShader:COMMON+SHV+FOGV+/*glsl*/`attribute vec4 aFc,aFp,aFe;attribute vec3 aFq;uniform float uDust,uLitU;varying vec4 vC,vF;varying vec3 vQ,vW,vWN,vO;flat varying vec4 vP,vE;
    #ifdef USE_LIT
    attribute float iLit;
    #endif
    void main(){mat4 im=modelMatrix;vO=position;
     #ifdef USE_INSTANCING
     im=instanceMatrix;vO+=instanceMatrix[3].xyz*.37;
     #endif
     vec4 w=im*vec4(position,1.);vW=w.xyz;vWN=normalize(mat3(im)*normal);
     #ifdef UZAK
     vS=(uSMm*vec4(vW+vWN*.06,1.)).xyz;
     #else
     vec3 NB=vWN;${SHVB}
     #endif
     vC=vec4(aFc.rgb*aFc.rgb,aFc.a);vP=vec4(aFp.xy,aFp.z*.1,aFp.w);vQ=vO*aFq;float t=aFe.w*255.;vE=vec4(0.,aFe.y,aFe.z*uDust,t);
     if(aFe.x>0.){float LT=uLitU;
      #ifdef USE_LIT
      LT=iLit;
      #endif
      if(t<3.5)vE.x=uWin*(1.05+.1*sin(uT*.7+vO.x*3.))*5.4;else if(t<10.5){float s=.35+.2*LT;vE.x=LT*3.4*uFlick/s;vC.rgb*=s;}else{vE.x=uLitU*24.;vQ.y+=uT*1.4;}}
     vF=distance(vW,cameraPosition)>9.?fogV(vW):vec4(0.);gl_Position=projectionMatrix*(viewMatrix*w);}`,
   fragmentShader:COMMON+SHF+/*glsl*/`varying vec4 vC,vF;varying vec3 vQ,vW,vWN,vO;flat varying vec4 vP,vE;
    void main(){vec3 WN=normalize(vWN);if(!gl_FrontFacing)WN=-WN;vec3 V=cameraPosition-vW;float dc=length(V);V/=dc;
     #ifdef UZAK
     float g=vn3(vQ);vec3 alb=vC.rgb*(vP.x+vP.y*(.35+.3*g));
     #else
     float det=1.-smoothstep(8.,26.,dc);vec3 dx=dFdx(vW),dy=dFdy(vW);
     float g=vE.w==7.?sin(vQ.y+sin(vQ.x+vQ.z)*1.4)*.5+.5:vn3(vQ);if(vE.w==1.&&det>0.)g=g*.6+vn3(vQ*2.5+7.)*.4;
     vec3 alb=vC.rgb*(vP.x+vP.y*mix(.5,g,.3+.7*det));float bp=vP.z*det*g;vec2 db=vec2(dFdx(bp),dFdy(bp));
     if(det*vP.z>0.){vec3 r1=cross(dy,WN),r2=cross(WN,dx);float dt=dot(dx,r1),ad=abs(dt);if(ad>1e-12)WN=normalize(ad*WN-clamp(sign(dt)*(db.x*r1+db.y*r2),-ad*1.2,ad*1.2));}
     #endif
     float em=vE.x*(vE.w==12.?(.05+.0667*g):1.),sp=vE.y;vec3 emi=vC.rgb*em;
     if(vE.z>0.&&vWN.y>.3){float s=smoothstep(.62,.9,WN.y+(vn3(vO*7.)-.5)*.5)*vE.z;alb=mix(alb,vec3(.88,.92,.98),s);sp*=1.-s;}
     float ao=vC.a,nl=max(dot(WN,uSun),0.);
     #ifdef UZAK
     if(nl>0.)nl*=shadow1();
     #else
     if(nl>0.)nl*=shadow();
     #endif
     vec3 L=uSunL*(nl*(.45+.55*ao))+hemi(WN.y)*(ao*(ao*.6+.4))+lampLight(vW,WN)*(.3+.7*ao);
     if(vP.w>0.||sp>0.){float f=1.-clamp(dot(WN,V),0.,1.),f2=f*f;if(vP.w>0.)L+=(f2*sqrt(f)*vP.w)*(uAmb+uSunC*.12);
      if(sp>0.){vec3 rd=reflect(-V,WN);rd.y+=.15;emi+=skyGrad(normalize(rd))*(sp*ao)*(vE.w==6.?alb*2.2+.05:vec3(.08+.92*f2*f2*f));}}
     vec3 c=alb*L+emi;gl_FragColor=vec4(min(mix(c,vF.rgb,vF.a),vec3(60.)),1.);}`});
  const m=mk(false),u=mk(true);m.userData={ex,far:u};u.userData={ex,near:m};return m}
// sınıf sabitleri: açılışta bir kez köşe verisine yazılır
const CL={0:[1,0,0,0,0,1,0,7],1:[.62,.72,.12,0,0,1,1],2:[.62,.72,.12,0,0,1,1],3:[.62,.72,.12,0,0,1,1],4:[1,0,.2,0,0,0,0,9],5:[1,0,0,0,.25,0,3,7],6:[1,0,0,0,.75,1,6,7],7:[.9,.18,.016,.55,0,1,7,150],8:[.82,.34,.06,.7,0,1,0,70],9:[.72,.55,.2,0,0,1,0,13],10:[1,0,0,0,.2,0,10,7],11:[1,0,0,0,.9,0,0,7],12:[1,0,0,0,0,0,12,9],13:[1,0,0,.18,0,1,0,7],14:[1,0,0,0,.18,1,0,7]};
export function prep(g){if(!g||g.attributes.aFc||!g.attributes.aCol)return g;const C=g.attributes.aCol,K=g.attributes.aK,n=C.count,c=new Uint8Array(n*4),p=new Uint8Array(n*4),e=new Uint8Array(n*4),q=new Float32Array(n*3);
  for(let i=0;i<n;i++){const k=Math.round(K.getX(i)),d=CL[k]||CL[0];let r=[C.getX(i),C.getY(i),C.getZ(i)].map(x=>x**2.2),ao=C.getW(i);if(k===4){r=[.90,.93,.98];ao+=(1-ao)*.35}if(k===5)r=r.map(x=>x*.25);if(k===12)r=r.map(x=>x*.12);for(let j=0;j<3;j++)c[i*4+j]=Math.sqrt(r[j])*255+.5;c[i*4+3]=ao*255;for(let j=0;j<4;j++)p[i*4+j]=d[j]*255+.5;e[i*4]=k===5||k===10||k===12?255:0;e[i*4+1]=d[4]*255;e[i*4+2]=d[5]*255;e[i*4+3]=d[6];const s=k===1?[1.3,26,26]:k===2?[26,26,1.3]:k===3?[26,1.3,26]:k===8?[70,34,70]:[d[7],d[7],d[7]];q.set(s,i*3)}
  g.setAttribute('aFc',new THREE.BufferAttribute(c,4,true));g.setAttribute('aFp',new THREE.BufferAttribute(p,4,true));g.setAttribute('aFe',new THREE.BufferAttribute(e,4,true));g.setAttribute('aFq',new THREE.BufferAttribute(q,3));return g}
hook.solid=fastSolid;
const TRL=`uniform sampler2D uTr0,uTr1;uniform vec2 uTC;vec2 trail(vec2 p){vec2 d=abs(p-uTC);return max(d.x,d.y)<${(TS*.46).toFixed(2)}?texture2D(uTr0,p/${TS}).rg:texture2D(uTr1,p/512.+.5).rg;}\n`;
// yerin aldığı fener ışığı: yön ve şiddet haritada hazır, yalnızca elde taşınan fener hesaplanır
export const LAMPT=`uniform sampler2D uLL;vec3 lampT(vec3 wp,vec3 n){vec4 a=texture2D(uLL,(wp.xz-uLC)*.001953125+.5);vec3 h=uHL.xyz-wp;float d2=dot(h.xz,h.xz),s=a.w*.22+.78*max(dot(n,a.xyz)*.85+.15*a.w,0.);if(d2<225.){float w=1.-d2*sqrt(d2)*.0002963,y=clamp(h.y,-1.4,2.2);w=uHL.w*w*w/((1.+d2*.4444)*(1.+y*y*.05));s+=w*(.22+.78*max(dot(n,normalize(vec3(h.x,y+.03,h.z)))*.85+.15,0.));}
  vec3 c=vec3(1.,.50,.17)*(s*uFlick);if(uTl.w>0.){vec2 t=wp.xz-uTl.xz;float e=dot(t,t);if(e<289.){float w=1.-e*sqrt(e)*.0002035;c+=vec3(.16,.85,.95)*(uTl.w*w*w/(1.+e*.0494)*(.5+.5*n.y));}}return c;}\n`;
// ---- buz
export const iceVert=COMMON+FOGV+`varying vec3 vW;varying vec4 vR,vF;uniform mat4 uRM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uRM*w;vF=fogV(vW);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const fastIceFrag=TRL+LAMPT+/*glsl*/`uniform sampler2D uIce,uIcn;varying vec3 vW;varying vec4 vR,vF;uniform sampler2D uR;uniform float uRk;
 void main(){vec2 P=vW.xz;vec3 V=cameraPosition-vW;float dc=length(V);V/=dc;vec2 par=V.xz/max(V.y,.18),Q=P*.01;vec4 A=texture2D(uIce,Q),nz=texture2D(uIcn,P*.05);
  float c1=1.-smoothstep(0.,.10+dc*.0024,A.r),c2=1.-smoothstep(0.,.28+dc*.0032,texture2D(uIce,Q-par*.0022+.31).g),c3=1.-smoothstep(0.,.44,texture2D(uIce,Q-par*.006+.57).b);
  float bub=0.;if(dc<20.){vec2 bq=(P-par*.4)*2.6,bc=floor(bq);float bh=h21(bc);if(bh>.86)bub=(1.-smoothstep(0.,.34*fract(bh*77.)+.001,length(bq-bc-.5)-.04))*(1.-smoothstep(6.,20.,dc));}
  float frost=smoothstep(.38,.78,A.a)*.75,scr=smoothstep(.08,.45,trail(P).r);vec3 L=uSunC*(max(uSun.y,0.)*.9)+uAmb*1.1;
  vec3 col=L*(mix(vec3(.017,.0595,.0935),vec3(.0374,.136,.187),smoothstep(-.2,.5,A.a))+vec3(.42,.62,.70)*(c2*.22+c3*.10+bub*.30));col=mix(col,L*vec3(.4464,.5208,.558),clamp(c1*.55+frost*(.1925+.275*nz.b)+scr*.62,0.,.92));
  col+=lampT(vW,vec3(0,1,0))*(.10+.5*clamp(frost+c1*.4+scr*.6,0.,1.));
  vec2 rip=nz.rg*.05-.025;vec3 N=normalize(vec3(rip.x,1.,rip.y)),R=reflect(-V,N);R.y=abs(R.y);vec3 rf;
  if(uRk<=0.)rf=skyGrad(R);else{vec2 uv=vR.xy/vR.w+rip*1.6;float b=.0025+.005*frost;rf=(texture2D(uR,uv+vec2(b*.5,b)).rgb+texture2D(uR,uv-vec2(b*.5,b)).rgb)*.5;}
  float nv=1.-clamp(dot(N,V),0.,1.),F=(.05+.95*pow(nv,4.2))*(1.-.55*clamp(frost+scr*.6,0.,1.));col=mix(col,rf,clamp(F+.06,0.,1.));float hl=max(dot(N,normalize(V+uSun)),0.);if(hl>.9)col+=uSunC*((pow(hl,420.)*5.+pow(hl,60.)*.22)*(1.-frost*.6));
  gl_FragColor=vec4(mix(col,vF.rgb,vF.a),1.);}`;
// ---- ladinler: ışık köşede, pikselde yalnızca doku
// iA konum+ölçek, iB (cos, sin, salınım, silkelenme), iC (kar karesi u,v, ton+fener bayrağı, geçiş), iF sis
const VI=`attribute vec4 iA,iB,iC,aCol;attribute float aK;\n`;
const SWAY=`mat3 R=mat3(iB.x,0.,-iB.y,0.,1.,0.,iB.y,0.,iB.x);vec3 q=position;float hgt=q.y*iA.w,rad=length(q.xz);q.y+=(sin(uT*1.9+q.x*2.+q.z*2.3+iA.x)*uWind*.03+iB.w*.10)*rad;vec3 vp=R*(q*iA.w)+iA.xyz;vp.xz+=vec2(1.,.6)*(iB.z*hgt*hgt)+iB.w*vec2(.0175,.01225)*hgt;\n`;
export function fastTree(msaa,near){return new THREE.ShaderMaterial({side:THREE.DoubleSide,alphaToCoverage:msaa>0,uniforms:U,defines:near?{NEAR:1}:{},vertexShader:COMMON+`uniform mat4 uSMm;varying vec3 vS;attribute vec4 iF;\n`+VI+`uniform vec3 uSunL,uHS,uHG;varying vec3 vU,vL,vA;varying vec4 vC;flat varying vec4 vF;
  #ifdef NEAR
  varying vec3 vW;flat varying float vI;
  #endif
  void main(){${SWAY} vec3 N=R*normal;float ao=aCol.a,lf=step(2.,iC.z),hu=iC.z-2.*lf;vec3 V=cameraPosition-vp;float dc=length(V);V/=dc;vS=(uSMm*vec4(vp+N*.06,1.)).xyz;vL=uSunL*max(dot(N,uSun),0.)*(ao*.65+.35);vA=mix(uHG,uHS,N.y*.5+.5)*ao;if(lf>.5)vA+=lampLight(vp,normalize(N+V*.6))*(.35+.65*ao);
   float tl=max(dot(-V,uSun),0.);vC=vec4(aCol.rgb*aCol.rgb*.92,tl*tl*tl*.35*ao);vU=vec3(uv*.4925+.00375+iC.xy,aK>19.?1.+smoothstep(6.,60.,dc)*.9:0.);if(aK>19.)vC.rgb=mix(vec3(.88,1.02,.99),vec3(1.14,1.,.80),hu);
   #ifdef NEAR
   vW=vp;vI=iC.w;
   #endif
   vF=iF;gl_Position=projectionMatrix*(viewMatrix*vec4(vp,1.));}`,
  fragmentShader:COMMON+`uniform sampler2DShadow uSM;varying vec3 vS;uniform sampler2D uF4;uniform vec4 uHero;varying vec3 vU,vL,vA;varying vec4 vC;flat varying vec4 vF;
   #ifdef NEAR
   varying vec3 vW;flat varying float vI;
   #endif
   void main(){float a=1.,k=0.;vec3 alb=vC.rgb;if(vU.z>.5){vec4 t=texture2D(uF4,vU.xy);a=t.a*vU.z;a=clamp((a-.42)/max(fwidth(a),.001)+.5,0.,1.);if(a<.02)discard;alb=t.rgb*t.rgb;k=clamp(min(t.r,t.b)*3.2-1.45,0.,1.);alb*=mix(vC.rgb,vec3(1.),k);if(!gl_FrontFacing)alb*=.55+.07*k;}
    #ifdef NEAR
    float hs=h21(floor(gl_FragCoord.xy)+.5);if(vI!=0.){if(vI>0.?hs>vI:hs<1.+vI)discard;}
    vec3 sg=uHero.xyz-cameraPosition,q=vW-cameraPosition;float tt=dot(q,sg)/max(dot(sg,sg),.01),kp=smoothstep(.7,2.6,length(q));if(uHero.w>.5&&tt<1.)kp=min(kp,smoothstep(.55,1.7,length(q-sg*clamp(tt,0.,1.))));if(hs>kp)discard;
    #endif
    vec2 e=abs(vS.xy-.5);float sh=max(e.x,e.y)<.498?texture(uSM,vec3(vS.xy,vS.z-.0009)):1.;
    gl_FragColor=vec4(mix(alb*(vL*sh+vA+uSunC*vC.a*(1.-k)),vF.rgb,vF.a),a);}`})}
export const fastTreeDepth=()=>new THREE.ShaderMaterial({side:THREE.DoubleSide,colorWrite:false,uniforms:U,vertexShader:COMMON+VI+`varying vec3 v;void main(){${SWAY}v=vec3(uv,aK);gl_Position=projectionMatrix*(viewMatrix*vec4(vp,1.));}`,fragmentShader:`uniform sampler2D uFrond;varying vec3 v;void main(){if(v.z>19.&&texture2D(uFrond,vec2(v.x,v.y*.5)).a<.36)discard;gl_FragColor=vec4(1.);}`});
// ---- uzak ladinler: 4 yönden çekilmiş fotoğraf
export const IMV=4,IMK=['spr0_0','spr1_0','spr2_0','birch0','birch1'],IMN=5;
export const fastImpostor=tex=>new THREE.ShaderMaterial({uniforms:{...U,uI:{value:tex}},vertexShader:COMMON+FOGV+`attribute vec4 iA,iB;uniform vec3 uHS,uHG;varying vec2 vU;varying vec3 vR,vA;varying vec4 vF;flat varying vec4 vI;void main(){vec3 f=cameraPosition-iA.xyz;f.y=0.;float d=length(f);f/=max(d,.01);vec3 r=vec3(f.z,0.,-f.x);vec3 p=iA.xyz+(r*position.x*6.+vec3(0.,position.y*9.6-.3,0.))*iA.w;
   float an=floor(mod((atan(f.x,f.z)-iB.z)/6.2831853*${IMV}.+.5,${IMV}.));vU=vec2((clamp(position.x+.5,.006,.994)+an)/${IMV}.,(clamp(position.y,.003,.997)+iB.x)/${IMN}.);vR=vec3(position.x*2.2,.75,.45);vec3 N=normalize(f*.45+vec3(0.,.75,0.));vA=uAmb*1.70+lampLight(iA.xyz+vec3(0.,1.6,0.)+f*1.2*iA.w,N)*.31;vI=vec4(f.x,f.z,abs(iB.y),iB.x>2.5?.16:mix(.42,.22,smoothstep(120.,700.,d)));vF=fogV(p);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:COMMON+`uniform sampler2D uI;varying vec2 vU;varying vec3 vR,vA;varying vec4 vF;flat varying vec4 vI;void main(){vec4 t=texture2D(uI,vU);if(t.a<vI.w)discard;vec3 a=t.rgb*t.rgb;a*=mix(vec3(.80,.9,.86),vec3(1.),vI.z);vec3 N=normalize(vec3(vI.y*vR.x+vI.x*vR.z,vR.y,-vI.x*vR.x+vI.y*vR.z));float nl=max(dot(N,uSun)*.75+.25,0.);gl_FragColor=vec4(mix(a*(vA+uSunC*nl*.294),vF.rgb,vF.a),1.);}`});
export function shootImpostors(r,GE){const W=240,Hh=384,rt=new THREE.WebGLRenderTarget(W*IMV,Hh*IMN,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,samples:4});rt.texture.anisotropy=2;const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-3,3,9.3,-.3,.1,40);cam.position.set(0,0,20);
  const mt=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`attribute vec4 aCol;attribute float aK;varying vec2 vU;varying vec4 vC;varying float vK,z;void main(){vU=uv;vC=aCol;vK=aK;vec4 p=modelMatrix*vec4(position,1.);p.y+=p.z*.10;z=p.z;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:COMMON+`uniform sampler2D uFrond;varying vec2 vU;varying vec4 vC;varying float vK,z;void main(){vec4 t=vec4(pow(vC.rgb,vec3(2.2)),1.);if(vK>19.){vec2 u=vec2(vU.x*.985+.005,vU.y*.485+.0075);vec4 s=texture2D(uFrond,u+vec2(0.,.5)),b=texture2D(uFrond,u);float k=smoothstep(.30,.62,min(s.r,s.b))*smoothstep(.12,.22,.60+.65*vn(vU*vec2(9.,7.)+z*3.)-.25*vU.x);t=vec4(mix(b.rgb*vec3(1.09,1.12,.94),s.rgb,k),mix(b.a,s.a,k));if(!gl_FrontFacing)t.rgb*=.56;}if(t.a<.42)discard;gl_FragColor=vec4(sqrt(t.rgb*(vC.a*.85+.15)*(.72+.12*z)),1.);}`});
  const c=r.getClearColor(new THREE.Color()),a=r.getClearAlpha(),ac=r.autoClear;r.setClearColor(new THREE.Color().setRGB(.42,.50,.52,THREE.LinearSRGBColorSpace),0);r.setRenderTarget(rt);r.clear();r.autoClear=false;rt.scissorTest=true;for(let k=0;k<IMN;k++){const m=new THREE.Mesh(GE[IMK[k]],mt);m.frustumCulled=false;sc.add(m);for(let j=0;j<IMV;j++){m.rotation.y=-j/IMV*2*Math.PI;rt.viewport.set(j*W,k*Hh,W,Hh);rt.scissor.set(j*W,k*Hh,W,Hh);r.setRenderTarget(rt);r.render(sc,cam)}sc.remove(m)}
  rt.scissorTest=false;rt.viewport.set(0,0,W*IMV,Hh*IMN);r.setRenderTarget(null);r.setClearColor(c,a);r.autoClear=ac;return rt.texture}
// ================================================================ gökyüzü: iki yarım küre haritası arasında yumuşak geçiş
export class SkyMap{
  // body: gökyüzü (kuzey ışığı uA dokusundan okunur), aur: yalnızca kuzey ışığı. İkisi de dilim dilim, zamana yayılarak çizilir.
  constructor(r,body,aur,un){this.r=r;const mk=n=>new THREE.WebGLRenderTarget(n,n,{type:HT,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});this.a=mk(640);this.b=mk(640);this.c=mk(640);this.f=mk(400);this.g=mk(400);this.h=mk(400);this.cy=0;this.k=0;this.N=28;this.fresh=true;this.t={value:0};this.uA={value:this.g.texture};this.uB={value:this.f.texture};this.uM={value:0};
    // bir turun bütün dilimleri aynı ışıkla çizilsin diye değerler tur başında kopyalanır
    this.live={...U,...un};this.snap={};for(const k of['uSun','uSunC','uZen','uHor','uGlow','uGDir','uAmb','uNight','uAur','uCl','uS','uMo']){const v=this.live[k].value;this.snap[k]={value:v&&v.clone?v.clone():v}}
    const mat=b=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...this.live,...this.snap,uT:this.t,uA:this.uA,uB:this.uB,uM:this.uM},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:COMMON+b+`varying vec2 v;void main(){vec2 p=vec2(v.x+v.y,v.x-v.y)*.5;vec3 n=vec3(p.x,1.-abs(p.x)-abs(p.y),p.y);n=normalize(n);n.y=max(n.y,0.);gl_FragColor=vec4(sky(normalize(n)),1.);}`});
    const sc=m=>{const e=new THREE.Mesh(tri,m),s=new THREE.Scene();e.frustumCulled=false;s.add(e);s.matrixWorldAutoUpdate=false;return s};this.s=sc(mat('uniform sampler2D uA,uB;uniform float uM;'+body));this.sa=sc(mat(aur));U.uSkA.value=this.a.texture;U.uSkB.value=this.b.texture}
  strip(s,rt,i,N){const n=rt.width,y0=Math.floor(i*n/N),y1=Math.floor((i+1)*n/N);rt.scissorTest=true;rt.scissor.set(0,y0,n,y1-y0);this.r.setRenderTarget(rt);this.r.render(s,quadCam)}
  take(){for(const k in this.snap){const a=this.snap[k],v=this.live[k].value;if(v&&v.copy)a.value.copy(v);else a.value=v}this.t.value=U.uT.value}
  // hızlı: saat ileri sarılırken tur kısalır
  update(dt,hizli){const r=this.r,ac=r.autoClear;r.autoClear=false;
    if(this.fresh){this.fresh=false;this.take();if(this.snap.uAur.value>.01){this.strip(this.sa,this.g,0,1);this.strip(this.sa,this.f,0,1);this.cy=0;this.uM.value=0}this.strip(this.s,this.a,0,1);this.strip(this.s,this.b,0,1);this.k=0;U.uSkM.value=0}
    if(this.k===0){this.take();this.N=hizli?7:Math.round(clamp(.47/Math.max(dt,.012),12,28));this.au=this.snap.uAur.value>.01&&!hizli;if(this.au&&!this.cy)this.t2=this.t.value;this.uM.value=this.cy?0:.5}
    // kuzey ışığı kendi haritasına, bir sonraki tur için
    this.strip(this.s,this.c,this.k,this.N);if(this.au){const n=this.t.value;this.t.value=this.t2;this.strip(this.sa,this.h,this.k+this.cy*this.N,this.N*2);this.t.value=n}this.k++;U.uSkM.value=this.k/this.N;
    if(this.k>=this.N){this.k=0;const t=this.a;this.a=this.b;this.b=this.c;this.c=t;U.uSkA.value=this.a.texture;U.uSkB.value=this.b.texture;U.uSkM.value=0;if(this.au){this.cy^=1;if(!this.cy){const q=this.f;this.f=this.g;this.g=this.h;this.h=q;this.uA.value=this.g.texture;this.uB.value=this.f.texture}}}
    r.setRenderTarget(null);r.autoClear=ac}
}
export const SKYREAD=`uniform sampler2D uSkA,uSkB;uniform float uSkM;vec3 skyMap(vec3 n){n.y=max(n.y,.0);vec2 p=n.xz/(abs(n.x)+n.y+abs(n.z));vec2 u=vec2(p.x+p.y,p.x-p.y)*.5+.5;return mix(texture2D(uSkA,u).rgb,texture2D(uSkB,u).rgb,uSkM);}\n`;
// ================================================================ gölge: duranlar önbellekte, hareketliler küçük haritada
const OKTANT=[[0,0],[1,0],[0,1],[1,1]];
export class Shadows{
  constructor(r){this.r=r;this.n=1536;const mk=n=>{const rt=new THREE.WebGLRenderTarget(n,n,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});const d=rt.depthTexture=new THREE.DepthTexture(n,n,THREE.UnsignedIntType);d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;return rt};
    this.S=mk(1536);this.B=mk(1536);this.D=mk(1024);U.uSM.value=this.S.depthTexture;U.uDM.value=this.D.depthTexture;this.ss=new THREE.Scene();this.ds=new THREE.Scene();this.ss.matrixWorldAutoUpdate=this.ds.matrixWorldAutoUpdate=false;this.sc=new THREE.OrthographicCamera(-1,1,1,-1,1,260);this.dc=new THREE.OrthographicCamera(-1,1,1,-1,1,260);this.ext=44;this.bm={value:new THREE.Matrix4()};
    this.mat=new THREE.ShaderMaterial({colorWrite:false,side:THREE.DoubleSide,vertexShader:`void main(){mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
      m=m*instanceMatrix;
      #endif
      gl_Position=projectionMatrix*(viewMatrix*(m*vec4(position,1.)));}`,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});this.c=new V3(1e9,0,0);this.dir=new V3();this.age=9;this.map=new Map();this.ph=-1;this.X=new V3();this.Y=new V3();this.il=[];this.dp=new V3()}
  proxy(m,scene,geo){const p=new THREE.Mesh(geo||m.geometry,this.mat);p.matrixAutoUpdate=p.matrixWorldAutoUpdate=false;p.matrixWorld=m.matrixWorld;p.userData.o=m;scene.add(p);this.map.set(m,p);return p}
  // örneklenmiş nesneler: gölge haritasına yalnızca kutuya düşenler gider
  inst(l){const p=new THREE.InstancedMesh(l.sg,this.mat,l.n);p.frustumCulled=false;p.instanceMatrix.setUsage(THREE.DynamicDrawUsage);p.matrixAutoUpdate=p.matrixWorldAutoUpdate=false;this.ss.add(p);this.il.push([l,p])}
  scan(scene,stat){scene.traverse(m=>{if(!m.isMesh||!m.castShadow||m.userData.tree||m.isInstancedMesh)return;const p=this.map.get(m);if(!p)this.proxy(m,stat||m.userData.still?this.ss:this.ds,m.userData.sg);else if(m.userData.still&&p.parent===this.ds){this.ss.add(p);this.age=99}})
    // sahneden kalkanlar
    for(const [m,p] of this.map){let a=m;while(a.parent)a=a.parent;if(a!==scene){p.parent.remove(p);this.map.delete(m);this.age=99}}}
  cam(c,p,d,e,n,u){const r=this.X.set(0,1,0).cross(d).normalize(),q=this.Y.copy(d).cross(r),t=e*2/n;const a=Math.round(p.dot(r)/t)*t,b=Math.round(p.dot(q)/t)*t,o=this.o||(this.o=new V3());o.set(0,0,0).addScaledVector(r,a).addScaledVector(q,b).addScaledVector(d,p.dot(d));c.left=c.bottom=-e;c.right=c.top=e;c.updateProjectionMatrix();c.position.copy(o).addScaledVector(d,120);c.up.set(0,1,0);c.lookAt(o);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();u.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)}
  bitir(rt){const gl=this.r.getContext();gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.COLOR_ATTACHMENT0]);rt.scissorTest=false} // renk hiç okunmaz: belleğe yazılmasın
  // duranların haritası arkada dört karede çeyrek çeyrek hazırlanır, bitince bir anda değişir
  update(p,dt,trees,force){const r=this.r,d=U.uSun.value;this.age+=dt;const ac=r.autoClear;r.autoClear=true;
    if(this.ph<0&&(force||this.c.distanceToSquared(p)>36||this.age>.4&&d.distanceToSquared(this.dir)>4.9e-5||this.age>6)){this.age=0;this.c.copy(p);this.dir.copy(d);this.cam(this.sc,this.c,this.dir,this.ext,this.n,this.bm);this.ax=this.X.clone();this.ay=this.Y.clone();this.ph=0;const m=this.bm.value.elements;this.f=(x,y,z,h,R)=>{const u=m[0]*x+m[4]*y+m[8]*z+m[12],v=m[1]*x+m[5]*y+m[9]*z+m[13],du=m[4]*h,dv=m[5]*h,k=R/(2*this.ext),q=this.q;return Math.max(u,u+du)+k>q[0]&&Math.min(u,u+du)-k<q[0]+.5&&Math.max(v,v+dv)+k>q[1]&&Math.min(v,v+dv)-k<q[1]+.5}}
    if(this.ph>=0)do{const [i,j]=OKTANT[this.ph],h=this.n/2,c=this.sc,e=this.ext,B=this.B;this.q=[i/2,j/2];c.left=-e+i*e;c.right=i*e;c.bottom=-e+j*e;c.top=j*e;c.updateProjectionMatrix();trees(this.f);for(const [l,g] of this.il)l.shadow(g,this.f);
      B.viewport.set(i*h,j*h,h,h);B.scissor.set(i*h,j*h,h,h);B.scissorTest=true;r.setRenderTarget(B);r.render(this.ss,c);this.bitir(B);
      if(++this.ph>3){this.ph=-1;B.viewport.set(0,0,this.n,this.n);this.B=this.S;this.S=B;U.uSM.value=B.depthTexture;U.uSMm.value.copy(this.bm.value)}}while(force&&this.ph>=0);
    r.autoClear=ac}
  dyn(p,e){const r=this.r,ac=r.autoClear;r.autoClear=true;for(const q of this.ds.children){const o=q.userData.o;let v=o.visible,a=o.parent;while(v&&a){v=a.visible;if(!a.parent&&!a.isScene)v=false;a=a.parent}q.visible=v}this.cam(this.dc,p,U.uSun.value,e,1024,U.uDMm);r.setRenderTarget(this.D);r.render(this.ds,this.dc);this.bitir(this.D);r.setRenderTarget(null);r.autoClear=ac}
}
// ================================================================ son görüntü: 11 bit ışık hedefi, ucuz ışıma, tek geçişte ton
export class Post{
  constructor(r,Q){this.r=r;const gl=r.getContext();let small=!!r.extensions.get('EXT_color_buffer_float');if(small){const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.UnsignedInt101111Type,format:THREE.RGBFormat,samples:Q.msaa});r.setRenderTarget(t);small=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE&&!gl.getError();r.setRenderTarget(null);t.dispose()}
    const f=small?{type:THREE.UnsignedInt101111Type,format:THREE.RGBFormat}:{type:HT};this.fmt=small?'R11G11B10':'RGBA16F';this.f=f;this.msaa=Q.msaa;this.sets=new Map();
    this.pre=pass(`uniform sampler2D a;uniform vec2 p;vec3 t(vec2 u){vec3 c=min(texture(a,u).rgb,vec3(24.));return c*smoothstep(1.,1.01,dot(c,vec3(.2126,.7152,.0722)));}void main(){o=vec4((t(v+p)+t(v-p)+t(v+vec2(p.x,-p.y))+t(v+vec2(-p.x,p.y)))*.25,1.);}`,{a:{value:null},p:{value:new THREE.Vector2()}});
    this.dn=pass(`uniform sampler2D a;uniform vec2 p;void main(){o=vec4((texture(a,v+p).rgb+texture(a,v-p).rgb+texture(a,v+vec2(p.x,-p.y)).rgb+texture(a,v+vec2(-p.x,p.y)).rgb)*.25,1.);}`,{a:{value:null},p:{value:new THREE.Vector2()}});
    this.up=pass(`uniform sampler2D a,b;uniform vec2 p;uniform vec2 w;void main(){vec3 u=(texture(a,v+p).rgb+texture(a,v-p).rgb+texture(a,v+vec2(p.x,-p.y)).rgb+texture(a,v+vec2(-p.x,p.y)).rgb)*.25;o=vec4(u*w.y+texture(b,v).rgb*w.x,1.);}`,{a:{value:null},b:{value:null},p:{value:new THREE.Vector2()},w:{value:new THREE.Vector2()}});
    this.uniforms={tDiffuse:{value:null},b:{value:null},e:{value:1},t:{value:0},f:{value:0},w:{value:0},as:{value:1},px:{value:new THREE.Vector2()},sh:{value:.5}};
    // ton eğrisi, doygunluk, karşıtlık ve gama tek tabloda (48³): piksel başına üç matris ve üç üs alma yerine tek okuma
    {const N=48,T=new Uint16Array(N**3*4),hf=THREE.DataUtils.toHalfFloat,A=[.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777],B=[1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602],mu=(m,x)=>[0,1,2].map(i=>m[i]*x[0]+m[3+i]*x[1]+m[6+i]*x[2]),L=Array.from({length:N},(_,i)=>{const u=Math.min(.9999,i/(N-1));return .6*u*u/(1-u*u)});
      for(let b=0,i=0;b<N;b++)for(let g=0;g<N;g++)for(let r=0;r<N;r++){let x=mu(A,[L[r],L[g],L[b]]).map(v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081));x=mu(B,x).map(v=>clamp(v));const l=x[0]*.3+x[1]*.59+x[2]*.11;for(let c=0;c<3;c++){let v=l+(x[c]-l)*1.1;v+=(v*v*(3-2*v)-v)*.14;T[i++]=hf(Math.max(v,0)**.4545)}T[i++]=15360}
      const t=this.lut=new THREE.Data3DTexture(T,N,N,N);t.format=THREE.RGBAFormat;t.type=HT;t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=8;t.needsUpdate=true;this.uniforms.lut={value:t}}
    const FIN=blur=>`precision highp sampler3D;uniform sampler2D tDiffuse,b;uniform sampler3D lut;uniform float e,t,f,w,as,sh;uniform vec2 px;${HASH}
     void main(){vec2 c=v-.5;vec3 k=texture(tDiffuse,v).rgb;{vec2 q=px*vec2(.8,.6);vec3 n=texture(tDiffuse,v+q).rgb+texture(tDiffuse,v-q).rgb;k+=clamp((k-n*.5)*sh,-k*.16,k*.16);}
      ${blur?`float q=dot(c,c);if(q>.02){vec2 d=c*w*q*.1;float j=h21(gl_FragCoord.xy+t);vec3 s=vec3(0.);for(int i=0;i<4;i++)s+=min(texture(tDiffuse,v-d*(float(i)+j)*.27).rgb,vec3(4.));k=mix(k,s*.25,smoothstep(.02,.12,q));}`:''}
      vec2 s=vec2(c.x*mix(1.,as,.5),c.y);k=max((k+texture(b,v).rgb)*(e*1.32*(1.-dot(s,s)*.62)),1e-7);k=texture(lut,k*inversesqrt(k*(k+.6))*${(47/48).toFixed(8)}+${(.5/48).toFixed(8)}).rgb+(h21(gl_FragCoord.xy+t)-.5)*.016;o=vec4(k*f,1.);}`;this.fin=pass(FIN(0),this.uniforms);this.finB=pass(FIN(1),this.uniforms)}
  // tuval boyu sabit kalır; iç çözünürlük basamak basamak değişir, her basamağın hedefi bir kez kurulur
  setSize(w,h){this.W=Math.round(w);this.H=Math.round(h);for(const s of this.sets.values())for(const t of[s.rt,...s.B,...s.C])t.dispose();this.sets.clear();this.setScale(this.k||1)}
  setScale(k){this.k=k;let s=this.sets.get(k);if(!s){const f=this.f,mk=(w,h)=>new THREE.WebGLRenderTarget(w,h,{...f,depthBuffer:false}),w=Math.round(this.W*k),h=Math.round(this.H*k);s={w,h,rt:new THREE.WebGLRenderTarget(w,h,{...f,samples:this.msaa,resolveDepthBuffer:false}),B:[],C:[]};let a=w,b=h;for(let i=0;i<5;i++){a=Math.max(2,Math.round(a/(i?2:4)));b=Math.max(2,Math.round(b/(i?2:4)));s.B.push(mk(a,b));if(i<4)s.C.push(mk(a,b))}this.sets.set(k,s)}Object.assign(this,{w:s.w,h:s.h,rt:s.rt,B:s.B,C:s.C});this.uniforms.px.value.set(1/s.w,1/s.h);this.uniforms.as.value=s.w/s.h}
  render(scene,cam){const r=this.r;r.setRenderTarget(this.rt);r.render(scene,cam);const ac=r.autoClear;r.autoClear=false;const p=this.pre.u;p.a.value=this.rt.texture;p.p.value.set(1/this.w,1/this.h);draw(r,this.pre,this.B[0]);
    for(let i=1;i<5;i++){const s=this.B[i-1];this.dn.u.a.value=s.texture;this.dn.u.p.value.set(1/s.width,1/s.height);draw(r,this.dn,this.B[i])}
    const W=[.153,.184,.216,.248,.279];let src=this.B[4];for(let i=3;i>=0;i--){const u=this.up.u;u.a.value=src.texture;u.b.value=this.B[i].texture;u.p.value.set(.5/src.width*1.5,.5/src.height*1.5);u.w.value.set(W[i],i===3?W[4]:1);draw(r,this.up,this.C[i]);src=this.C[i]}
    this.uniforms.tDiffuse.value=this.rt.texture;this.uniforms.b.value=src.texture;draw(r,this.uniforms.w.value>.01?this.finB:this.fin,null);r.autoClear=ac}
}
// Sahnenin en son "çizilen" nesnesi: 4 örnekli derinliği belleğe yazdırmaz (720p'de kare başına 15 MB)
export function sentinel(post){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));g.setDrawRange(0,0);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(0.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.);}'}));m.frustumCulled=false;m.renderOrder=1e4;m.onAfterRender=r=>{if(r.getRenderTarget()===post.rt){const gl=r.getContext();gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_ATTACHMENT])}};return m}
// ================================================================ mesafeye göre model
// her kademe, hatası ekranda bir pikselin altında kaldığı mesafede devreye girer (720 satırda 772 piksel/m)
const EV=[6,24,60,125],DIST={cab0:EV,cab1:EV,cab2:EV,station:EV,portal:[16,48,115],loco:[5,16,48,100],wagon:[5,16,48,100],pier:[7,24,62],bench:[7,24],sign:[7,24],logseat:[8,24],samovar:[5,16],fire:[7,24],rock0:[12,40],rock1:[12,40],rock2:[12,40],fence:[7,24,56],lamp:[5,16,40],sled:[4,14],koltuk:[5,16],direk:[8,28,70],istasyon2:EV,rasathane:[7,24,60,125],balikci:[6,20,55],selale:[24,64,160],magara:[30,90],canlik:[7,24],t_zirve:[5,24],t_selale:[5,24],t_rasat:[5,24],t_can:[5,24],t_orman:[5,24],t_telesiyej:[5,24]};
const cache={};
export function lods(name){if(!LODS[name])return null;return cache[name]||(cache[name]=[GEO[name],...LODS[name]].map(prep))}
export const lodDist=name=>DIST[name]||[1e9];
export const lodAt=(name,i)=>{const l=lods(name);return l?l[Math.min(i,l.length-1)]:prep(GEO[name])};
export const setLod=(name,g)=>{GEO[name]=g;return name};
export class InstLOD{ // örneklenmiş nesneler: görünenler birkaç karede bir mesafe kademelerine ayrılır
  constructor(name,list,mat,scene,shadow,lit){const G=lods(name)||[prep(GEO[name])],n=list.length,o=new THREE.Object3D();this.n=n;this.M=new Float32Array(n*16);this.P=list;this.D=lodDist(name);this.R=G[0].boundingSphere?G[0].boundingSphere.radius:(G[0].computeBoundingSphere(),G[0].boundingSphere.radius);list.forEach((l,i)=>{o.position.set(l.x,l.y,l.z);o.rotation.set(l.rx||0,l.a||0,l.rz||0,'YXZ');o.scale.setScalar(l.s||1);o.updateMatrix();o.matrix.toArray(this.M,i*16)});
    this.m=G.map((g,k)=>{const m=new THREE.InstancedMesh(g,k&&this.D[k-1]>=22?mat.userData.far:mat,n);m.frustumCulled=false;m.count=0;m.castShadow=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);if(lit){m.userData.lit=new THREE.InstancedBufferAttribute(new Float32Array(n),1).setUsage(THREE.DynamicDrawUsage);const q=g.clone();q.setAttribute('iLit',m.userData.lit);m.geometry=q}return m});this.lit=lit;this.c=new Uint16Array(G.length);this.sg=shadow?G[Math.min(G.length-1,2)]:null}
  update(cx,cz,dx,dz,cos,far=260){const c=this.c.fill(0),K=c.length-1,D=this.D;for(let i=0;i<this.n;i++){const l=this.P[i],x=l.x-cx,z=l.z-cz,q=x*x+z*z;if(q>far*far)continue;const d=Math.sqrt(q);if(d>7&&x*dx+z*dz<cos*d)continue;let k=0;while(k<K&&d>=D[k])k++;const A=this.m[k].instanceMatrix.array,a=c[k]*16,b=i*16;for(let j=0;j<16;j++)A[a+j]=this.M[b+j];if(this.lit)this.m[k].userData.lit.array[c[k]]=this.lit[i];c[k]++}
    this.m.forEach((m,k)=>{m.count=c[k];m.visible=c[k]>0;if(c[k]){m.instanceMatrix.needsUpdate=true;if(this.lit)m.userData.lit.needsUpdate=true}})}
  shadow(p,f){let c=0;const A=p.instanceMatrix.array;for(let i=0;i<this.n;i++){const l=this.P[i];if(!f(l.x,l.y,l.z,0,this.R*(l.s||1)))continue;for(let j=0;j<16;j++)A[c*16+j]=this.M[i*16+j];c++}p.count=c;p.visible=c>0;p.instanceMatrix.needsUpdate=c>0}
}
