// Hızlı çizim yolu: Yüksek ayarın görüntüsü, zayıf ekran kartına (Raspberry Pi 5) göre yazılmış gölgelendiriciler.
// Fikir: her karede her pikselde yeniden hesaplanan ne varsa bir kez dokuya pişir, sonra yalnızca oku.
import * as THREE from 'three';
import {U,GEO,META,COMMON,NEAR,FAR,N1,FN,MN,TS,CAR,RIM,H,clamp,thin,hook,hN,hF} from './core.js';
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
  // karlı dal: dört kar seviyesi önceden karıştırılmış (tek okuma)
  U.uF4.value=mk(1024,VN+`uniform sampler2D fr;void main(){vec2 t=floor(v*2.),q=fract(v*2.);float am=(t.x+t.y*2.+1.)*.25;vec2 u=vec2(q.x*.985+.005,q.y*.485+.0075);vec4 b=texture(fr,u),s=texture(fr,u+vec2(0.,.5));float k=smoothstep(.30,.62,min(s.r,s.b))*smoothstep(1.02-am,1.12-am,.60+.65*vn(q*vec2(9.,7.)+t*13.)-.25*q.x);b.rgb*=vec3(1.10,1.12,.93);o=vec4(sqrt(mix(b.rgb,s.rgb,k)),mix(b.a,s.a,k));}`,{fr:{value:U.uFrond.value}},{wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping});
  // dağlar: kaya, kar ve orman örtüsü tek dokuda (yükseklikle birlikte 2 m ayrıntı)
  U.uFA.value=mk(2048,VN+`uniform sampler2D hf,nf;void main(){vec2 P=(v-.5)*${FAR}.;vec2 u=v*${(FN-1)/FN}+${.5/FN};float sl=length(texture(nf,u).rg);vec2 g=v*${FN-1}.;ivec2 i=ivec2(floor(g));vec2 f=fract(g);ivec2 m=ivec2(${FN-1});float y=mix(mix(texelFetch(hf,min(i,m),0).r,texelFetch(hf,min(i+ivec2(1,0),m),0).r,f.x),mix(texelFetch(hf,min(i+ivec2(0,1),m),0).r,texelFetch(hf,min(i+1,m),0).r,f.x),f.y);
    vec3 s=vec3(.80,.83,.875);float rk=smoothstep(.72,1.05,sl+(fb(P*.035)-.5)*.75);if(rk>0.){float st=vn(vec2(y*.11+fb(P*.02)*6.,P.x*.01+P.y*.013));s=mix(s,mix(vec3(.10,.105,.125),vec3(.24,.23,.235),st),rk*.92);}
    float fo=smoothstep(.44,.62,fb(P*.0125+3.)*.9+.12-(y-120.)*.0011)*(1.-smoothstep(230.,330.,y))*(1.-smoothstep(.95,1.3,sl))*smoothstep(250.,420.,length(P));float q=vn(P*.33)*.6+vn(P*.12)*.4;s=mix(s,mix(vec3(.030,.055,.065),vec3(.34,.41,.49),smoothstep(.45,.85,q)),fo*.86);o=vec4(sqrt(s),1.);}`,{hf:{value:U.uHF.value},nf:{value:U.uNF.value}},{wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping});
}
// ================================================================ ortak parçalar
const FOGV=`uniform sampler2D uFo;vec4 fogV(vec3 wp){vec3 q=wp-cameraPosition;float d=length(q);q.y=max(q.y*.55,0.)+.015*d;vec2 p=q.xz/(abs(q.x)+q.y+abs(q.z));float x=d*uFog*exp2(-max((wp.y+cameraPosition.y)*.5-6.,0.)*.00794);return vec4(textureLod(uFo,vec2(p.x+p.y,p.x-p.y)*.489583+.5,0.).rgb,1.-exp2(-1.4427*x*sqrt(sqrt(sqrt(max(x,1e-8))))));}\n`;
const FN2=48,fogD=new Uint16Array(FN2*FN2*4);let fogT=null;
export function fogMap(){const Z=U.uZen.value,Ho=U.uHor.value,G=U.uGlow.value,D=U.uGDir.value,f=THREE.DataUtils.toHalfFloat;if(!fogT){fogT=new THREE.DataTexture(fogD,FN2,FN2,THREE.RGBAFormat,HT);fogT.magFilter=fogT.minFilter=THREE.LinearFilter;U.uFo.value=fogT}
  for(let j=0;j<FN2;j++)for(let i=0;i<FN2;i++){const u=i/(FN2-1)*2-1,v=j/(FN2-1)*2-1;let x=(u+v)/2,z=(u-v)/2,y=1-Math.abs(x)-Math.abs(z);const l=Math.hypot(x,y,z)||1;x/=l;y=Math.max(y/l,.0);z/=l;const e=1-Math.exp(-y*3.6),h=Math.hypot(x,z)||1,g=Math.max((x*D.x+z*D.z)/h*.5+.5,0),k=g**5*Math.exp(-y*5.5)*.85+g*g*Math.exp(-y*11)*.35,p=(j*FN2+i)*4;fogD[p]=f(Ho.r+(Z.r-Ho.r)*e+G.r*k);fogD[p+1]=f(Ho.g+(Z.g-Ho.g)*e+G.g*k);fogD[p+2]=f(Ho.b+(Z.b-Ho.b)*e+G.b*k);fogD[p+3]=15360}fogT.needsUpdate=true}
const SHV=`uniform mat4 uSMm,uDMm;varying vec3 vS,vD;\n`,SHVB=`{vec4 q=vec4(vW+NB*.06,1.);vS=(uSMm*q).xyz;vD=(uDMm*q).xyz;}\n`;
const SHF=`uniform sampler2DShadow uSM,uDM;uniform vec3 uSunL,uHS,uHG;varying vec3 vS,vD;
 float shadow1(){vec2 a=abs(vS.xy-.5);float m=max(a.x,a.y);return m<.498?mix(texture(uSM,vec3(vS.xy,vS.z-.0009)),1.,clamp(m*17.24-7.586,0.,1.)):1.;}
 float shadow(){float s=shadow1();vec2 b=abs(vD.xy-.5);if(max(b.x,b.y)<.495)s=min(s,texture(uDM,vec3(vD.xy,vD.z-.0012)));return s;}
 vec3 hemi(float y){return mix(uHG,uHS,y*.5+.5);}\n`;
// ---- Blender nesneleri: sınıfa bağlı bütün sabitler köşede seçilir, pikselde dallanma kalmaz
export function fastSolid({dust=.75,lit=false,uLit=null}={}){
  const ex={uDust:{value:dust},uLitU:uLit||{value:1}};
  const m=new THREE.ShaderMaterial({defines:lit?{USE_LIT:1}:{},uniforms:{...U,...ex},
   vertexShader:COMMON+SHV+FOGV+/*glsl*/`attribute vec4 aFc,aFp,aFe;attribute vec3 aFq;uniform float uDust,uLitU;varying vec4 vC,vF;varying vec3 vQ,vW,vWN,vO;flat varying vec4 vP,vE;
    #ifdef USE_LIT
    attribute float iLit;
    #endif
    void main(){mat4 im=modelMatrix;vO=position;
     #ifdef USE_INSTANCING
     im=instanceMatrix;vO+=instanceMatrix[3].xyz*.37;
     #endif
     vec4 w=im*vec4(position,1.);vW=w.xyz;vWN=normalize(mat3(im)*normal);vec3 NB=vWN;${SHVB}
     vC=vec4(aFc.rgb*aFc.rgb,aFc.a);vP=vec4(aFp.xy,aFp.z*.1,aFp.w);vQ=vO*aFq;float t=aFe.w*255.;vE=vec4(0.,aFe.y,aFe.z*uDust,t);
     if(aFe.x>0.){float LT=uLitU;
      #ifdef USE_LIT
      LT=iLit;
      #endif
      if(t<3.5)vE.x=uWin*(1.05+.1*sin(uT*.7+vO.x*3.))*5.4;else if(t<10.5){float s=.35+.2*LT;vE.x=LT*3.4*uFlick/s;vC.rgb*=s;}else{vE.x=uLitU*24.;vQ.y+=uT*1.4;}}
     vF=distance(vW,cameraPosition)>9.?fogV(vW):vec4(0.);gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:COMMON+SHF+/*glsl*/`varying vec4 vC,vF;varying vec3 vQ,vW,vWN,vO;flat varying vec4 vP,vE;
    void main(){vec3 WN=normalize(vWN);if(!gl_FrontFacing)WN=-WN;vec3 V=cameraPosition-vW;float dc=length(V);V/=dc;float det=1.-smoothstep(8.,26.,dc);vec3 dx=dFdx(vW),dy=dFdy(vW);
     float g=vE.w==7.?sin(vQ.y+sin(vQ.x+vQ.z)*1.4)*.5+.5:vn3(vQ);if(vE.w==1.&&det>0.)g=g*.6+vn3(vQ*2.5+7.)*.4;
     vec3 alb=vC.rgb*(vP.x+vP.y*mix(.5,g,.3+.7*det));float bp=vP.z*det*g;vec2 db=vec2(dFdx(bp),dFdy(bp));
     if(det*vP.z>0.){vec3 r1=cross(dy,WN),r2=cross(WN,dx);float dt=dot(dx,r1),ad=abs(dt);if(ad>1e-12)WN=normalize(ad*WN-clamp(sign(dt)*(db.x*r1+db.y*r2),-ad*1.2,ad*1.2));}
     float em=vE.x*(vE.w==12.?(.05+.0667*g):1.),sp=vE.y;vec3 emi=vC.rgb*em;
     if(vE.z>0.&&vWN.y>.3){float s=smoothstep(.62,.9,WN.y+(vn3(vO*7.)-.5)*.5)*vE.z;alb=mix(alb,vec3(.88,.92,.98),s);sp*=1.-s;}
     float ao=vC.a,nl=max(dot(WN,uSun),0.);if(nl>0.)nl*=shadow();
     vec3 L=uSunL*nl*(.45+.55*ao)+hemi(WN.y)*(ao*ao*.6+ao*.4)+lampLight(vW,WN)*(.3+.7*ao);float nv=clamp(dot(WN,V),0.,1.);
     if(vP.w>0.)L+=pow(1.-nv,2.5)*vP.w*(uAmb+uSunC*.12);vec3 c=alb*L+emi;
     if(sp>0.){float f=1.-nv;f*=f;vec3 rd=reflect(-V,WN);rd.y+=.15;c+=skyGrad(normalize(rd))*sp*(vE.w==6.?alb*2.2+.05:vec3(.08+.92*f*f*(1.-nv)))*ao;}
     gl_FragColor=vec4(min(mix(c,vF.rgb,vF.a),vec3(60.)),1.);}`});
  m.userData.ex=ex;return m}
// sınıf sabitleri: açılışta bir kez köşe verisine yazılır
const CL={0:[1,0,0,0,0,1,0,7],1:[.62,.72,.12,0,0,1,1],2:[.62,.72,.12,0,0,1,1],3:[.62,.72,.12,0,0,1,1],4:[1,0,.2,0,0,0,0,9],5:[1,0,0,0,.25,0,3,7],6:[1,0,0,0,.75,1,6,7],7:[.9,.18,.016,.55,0,1,7,150],8:[.82,.34,.06,.7,0,1,0,70],9:[.72,.55,.2,0,0,1,0,13],10:[1,0,0,0,.2,0,10,7],11:[1,0,0,0,.9,0,0,7],12:[1,0,0,0,0,0,12,9],13:[1,0,0,.18,0,1,0,7],14:[1,0,0,0,.18,1,0,7]};
export function prep(g){if(!g||g.attributes.aFc||!g.attributes.aCol)return g;const C=g.attributes.aCol,K=g.attributes.aK,n=C.count,c=new Uint8Array(n*4),p=new Uint8Array(n*4),e=new Uint8Array(n*4),q=new Float32Array(n*3);
  for(let i=0;i<n;i++){const k=Math.round(K.getX(i)),d=CL[k]||CL[0];let r=[C.getX(i),C.getY(i),C.getZ(i)].map(x=>x**2.2),ao=C.getW(i);if(k===4){r=[.90,.93,.98];ao+=(1-ao)*.35}if(k===5)r=r.map(x=>x*.25);if(k===12)r=r.map(x=>x*.12);for(let j=0;j<3;j++)c[i*4+j]=Math.sqrt(r[j])*255+.5;c[i*4+3]=ao*255;for(let j=0;j<4;j++)p[i*4+j]=d[j]*255+.5;e[i*4]=k===5||k===10||k===12?255:0;e[i*4+1]=d[4]*255;e[i*4+2]=d[5]*255;e[i*4+3]=d[6];const s=k===1?[1.3,26,26]:k===2?[26,26,1.3]:k===3?[26,1.3,26]:k===8?[70,34,70]:[d[7],d[7],d[7]];q.set(s,i*3)}
  g.setAttribute('aFc',new THREE.BufferAttribute(c,4,true));g.setAttribute('aFp',new THREE.BufferAttribute(p,4,true));g.setAttribute('aFe',new THREE.BufferAttribute(e,4,true));g.setAttribute('aFq',new THREE.BufferAttribute(q,3));return g}
hook.solid=fastSolid;
// ---- arazi: yakın halkalar tam ayrıntı, uzak halkalar pişmiş dağ dokusu
const TRL=`uniform sampler2D uTr0,uTr1;uniform vec2 uTC;vec2 trail(vec2 p){vec2 d=abs(p-uTC);return max(d.x,d.y)<${(TS*.46).toFixed(2)}?texture2D(uTr0,p/${TS}).rg:texture2D(uTr1,p/512.+.5).rg;}
 float trailH(vec2 t){return -t.r*${CAR}+t.g*${RIM}*(1.-t.r);}\n`;
export function fastTerrain(Q){
  const m=Q.grid,cell=12.8/m,LV=Q.levels,pos=[],sec=8,B=[[],...Array.from({length:sec},()=>[]),...Array.from({length:sec},()=>[])];
  for(let L=0;L<LV;L++){const b=pos.length/3,h=m/2,hole=L?m/4-1:-1;for(let j=-h;j<=h;j++)for(let i=-h;i<=h;i++)pos.push(i,L,j);
    for(let j=-h;j<h;j++)for(let i=-h;i<h;i++){if(i>=-hole&&i<hole&&j>=-hole&&j<hole)continue;const a=b+(j+h)*(m+1)+i+h,c=a+m+1,s=Math.floor((Math.atan2(i+.5,j+.5)/(2*Math.PI)+1)*sec+.5)%sec,o=L<2?B[0]:B[(L<6?1:1+sec)+s];if((i+j)&1)o.push(a,c,a+1,a+1,c,c+1);else o.push(a,c,c+1,a,c+1,a+1)}}
  const four=(h,n)=>{const o=new Float32Array(n*n*4);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=Math.min(i+1,n-1),b=Math.min(j+1,n-1),p=(j*n+i)*4;o[p]=h[j*n+i];o[p+1]=h[j*n+a];o[p+2]=h[b*n+i];o[p+3]=h[b*n+a]}const t=new THREE.DataTexture(o,n,n,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t};
  const P=new THREE.Float32BufferAttribute(pos,3),ctr={value:new THREE.Vector2()};
  const vs=near=>`precision highp sampler2D;uniform sampler2D uHN,uHF;uniform vec2 uCtr;varying vec3 vW;varying vec4 vF;\n`+COMMON+TRL+(near?SHV:'')+FOGV+`
   float bl(sampler2D t,vec2 u,int n){vec2 i=floor(u),f=u-i;vec4 h=texelFetch(t,clamp(ivec2(i),ivec2(0),ivec2(n-1)),0);h.xy=mix(h.xz,h.yw,f.x);return mix(h.x,h.y,f.y);}
   void main(){float c=${cell.toFixed(6)}*exp2(position.y);vec2 o=floor(uCtr/(c*2.)+.5)*c*2.,g=position.xz;float e=max(abs(g.x),abs(g.y))/${(m/2).toFixed(1)};g-=mod(g,2.)*smoothstep(.72,.94,e);vec2 P=o+g*c,a=abs(P);
    float h=max(a.x,a.y)<250.?bl(uHN,(P/${NEAR}.+.5)*${N1-1}.,${N1}):bl(uHF,(P/${FAR}.+.5)*${FN-1}.,${FN});${near?`if(c<.7){float e=max(c*.5,.05);vec2 q=(trail(P+vec2(e,e*.3))+trail(P+vec2(-e*.3,e))+trail(P-vec2(e,e*.3)))/3.;h+=trailH(q*vec2(1.,.7))*(1.-smoothstep(.3,.7,c));}`:''}
    vW=vec3(P.x,h,P.y);${near?`vec3 NB=vec3(0,1,0);${SHVB}`:''}vF=fogV(vW);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
  const un={...U,uCtr:ctr,uHN:{value:four(hN,N1)},uHF:{value:four(hF,FN)}};
  const nearM=new THREE.ShaderMaterial({uniforms:un,vertexShader:vs(true),fragmentShader:`uniform sampler2D uNN,uNF,uMask,uFA,uRip,uGrn,uSpk;varying vec3 vW;varying vec4 vF;\n`+COMMON+TRL+SHF+/*glsl*/`
   void main(){vec2 P=vW.xz;vec3 V=cameraPosition-vW;float dc=length(V);V/=dc;vec2 aa=abs(P);float nr=1.-smoothstep(238.,250.,max(aa.x,aa.y));vec2 gr;vec4 mk;vec3 snow=vec3(.80,.83,.875);float ao=1.;vec2 tr=vec2(0.);
    if(nr>0.){vec2 un=P/${NEAR}.+.5;gr=texture2D(uNN,un*${(N1-1)/N1}+${.5/N1}).rg;mk=texture2D(uMask,un*${(MN-1)/MN}+${.5/MN});{vec2 dd=abs(P-uTC);bool fi=max(dd.x,dd.y)<${(TS*.46).toFixed(2)};float e=mix(.045,.12,smoothstep(3.,20.,dc)),tk=1.;if(!fi){e=.3;tk=1.-smoothstep(70.,130.,dc);}vec2 a,b;
      if(fi){vec2 u=P*${(1/TS).toFixed(9)},o=vec2(e*${(1/TS).toFixed(9)},0.);tr=texture2D(uTr0,u).rg;a=texture2D(uTr0,u+o).rg;b=texture2D(uTr0,u+o.yx).rg;}else{vec2 u=P*.001953125+.5,o=vec2(e*.001953125,0.);tr=texture2D(uTr1,u).rg;a=texture2D(uTr1,u+o).rg;b=texture2D(uTr1,u+o.yx).rg;}
      gr+=(vec2(trailH(a),trailH(b))-trailH(tr))*(tk/e);}
     float d1=1.-smoothstep(10.,55.,dc);if(d1>0.){gr+=(texture2D(uRip,P/20.).rg-.5)*.25*d1*(1.-mk.b*.6)*(1.-tr.r);float d2=1.-smoothstep(2.5,10.,dc);if(d2>0.)gr+=(texture2D(uGrn,P/5.).rg-.5)*.25*d2*(1.+1.6*tr.r+1.2*tr.g);}
     snow=mix(snow,vec3(.80,.80,.81),mk.b*.5)*(1.-.05*mk.b);ao=(1.-.42*mk.a*(1.-.35*mk.b))*(1.-.38*tr.r*smoothstep(0.,.8,tr.r));snow*=mix(vec3(1.),vec3(.72,.86,1.),tr.r*.55);}
    if(nr<1.){vec2 uf=P/${FAR}.+.5;vec2 g2=texture2D(uNF,uf*${(FN-1)/FN}+${.5/FN}).rg;vec3 a=texture2D(uFA,uf).rgb;gr=mix(g2,gr,nr);snow=mix(a*a,snow,nr);ao=mix(1.,ao,nr);}
    vec3 WN=normalize(vec3(-gr.x,1.,-gr.y));float nd=dot(WN,uSun),nl=max(nd,0.);if(nl>0.)nl*=shadow();vec3 lamp=lampLight(vW,WN);
    vec3 L=uSunL*nl*1.06+hemi(WN.y)*ao*(.80+.2*WN.y)*(.868+.132*WN.y)+lamp*mix(1.,ao,.6)+uSunC*max(max(nd*.6+.4,0.)-max(nd,0.),0.)*vec3(.064,.0416,.0384);vec3 c=snow*L;
    if(dc<26.&&nr>.5){vec3 hl=normalize(V+uSun);float s=0.;float m=dc<7.5?1.:0.;vec2 q=P*mix(37.,85.,m)+17.*(1.-m);vec4 r=texture2D(uSpk,(floor(q)+.5)/256.);if(r.r>.5){vec2 f=fract(q)-.5;float a=max(dot(normalize(vec3(r.g-.5,.55,r.b-.5)+WN*.4),hl),0.);a*=a;a*=a;a*=a;a*=a;a*=a;s=a*a*a*a*a*mix(.75,1.15,m)*clamp(1.286-2.857*length(f),0.,1.);}c+=s*(1.-smoothstep(5.,26.,dc))*(uSunC*5.+lamp*3.);}
    gl_FragColor=vec4(mix(c,vF.rgb,vF.a),1.);}`});
  const farM=new THREE.ShaderMaterial({uniforms:un,vertexShader:vs(false),fragmentShader:`uniform sampler2D uNN,uNF,uMask,uFA;uniform vec3 uSunL,uHS,uHG;varying vec3 vW;varying vec4 vF;\n`+COMMON+/*glsl*/`
   void main(){vec2 P=vW.xz,aa=abs(P);float nr=1.-smoothstep(238.,250.,max(aa.x,aa.y));vec2 uf=P/${FAR}.+.5;vec2 gr=texture2D(uNF,uf*${(FN-1)/FN}+${.5/FN}).rg;vec3 s=texture2D(uFA,uf).rgb;s*=s;float ao=1.;vec3 lamp=vec3(0.);
    if(nr>0.){vec2 un=P/${NEAR}.+.5;gr=mix(gr,texture2D(uNN,un*${(N1-1)/N1}+${.5/N1}).rg,nr);vec4 mk=texture2D(uMask,un*${(MN-1)/MN}+${.5/MN});s=mix(s,mix(vec3(.80,.83,.875),vec3(.80,.80,.81),mk.b*.5),nr);ao=1.-.42*mk.a*(1.-.35*mk.b)*nr;}
    vec3 WN=normalize(vec3(-gr.x,1.,-gr.y));float nd=dot(WN,uSun);if(nr>0.)lamp=lampLight(vW,WN);
    vec3 L=uSunL*max(nd,0.)*1.06+mix(uHG,uHS,WN.y*.5+.5)*ao*(.80+.2*WN.y)*(.868+.132*WN.y)+lamp+uSunC*max(max(nd*.6+.4,0.)-max(nd,0.),0.)*vec3(.064,.0416,.0384);gl_FragColor=vec4(mix(s*L,vF.rgb,vF.a),1.);}`});
  const gr=new THREE.Group();gr.userData.ctr=ctr.value;const S=[];B.forEach((ix,k)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',P);g.setIndex(ix);const me=new THREE.Mesh(g,k>sec?farM:nearM);me.frustumCulled=false;me.matrixAutoUpdate=false;me.renderOrder=k>sec?4:2;gr.add(me);if(k)S.push([me,((k-1)%sec)/sec*2*Math.PI])});
  // arkada kalan dilimler hiç gönderilmez
  const d=new V3();gr.userData.cull=cam=>{cam.getWorldDirection(d);const y=Math.atan2(d.x,d.z),hf=Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect)/Math.max(.25,Math.cos(Math.min(1.4,Math.abs(Math.asin(d.y))+cam.fov*.0087))),lim=hf+Math.PI/sec+.42;for(const [m,a] of S){let q=Math.abs(a-y)%(2*Math.PI);if(q>Math.PI)q=2*Math.PI-q;m.visible=q<lim}};
  return gr}
// ---- buz
export const iceVert=COMMON+FOGV+`varying vec3 vW;varying vec4 vR,vF;uniform mat4 uRM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uRM*w;vF=fogV(vW);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const fastIceFrag=TRL+/*glsl*/`uniform sampler2D uIce;varying vec3 vW;varying vec4 vR,vF;uniform sampler2D uR;uniform float uRk;
 void main(){vec2 P=vW.xz;vec3 V=cameraPosition-vW;float dc=length(V);V/=dc;vec2 par=V.xz/max(V.y,.18);vec4 A=texture2D(uIce,P/100.);
  float c1=1.-smoothstep(0.,.10+dc*.0024,A.r),c2=1.-smoothstep(0.,.28+dc*.0032,texture2D(uIce,(P-par*.22)/100.+.31).g),c3=1.-smoothstep(0.,.44,texture2D(uIce,(P-par*.6)/100.+.57).b);
  float bub=0.;if(dc<20.){vec2 bq=(P-par*.4)*2.6,bc=floor(bq);float bh=h21(bc);if(bh>.86)bub=(1.-smoothstep(0.,.34*fract(bh*77.)+.001,length(fract(bq)-.5)-.04))*(1.-smoothstep(6.,20.,dc));}
  float frost=smoothstep(.38,.78,A.a)*.75,fr2=texture2D(uNz,P*.02734).r*.5+texture2D(uNz,P*.07422).r*.5,scr=smoothstep(.08,.45,trail(P).r);vec3 L=uSunC*max(uSun.y,0.)*.9+uAmb*1.1;
  vec3 col=mix(vec3(.010,.035,.055),vec3(.022,.080,.110),smoothstep(-.2,.5,A.a))*L*1.7+vec3(.42,.62,.70)*L*(c2*.22+c3*.10+bub*.30);col=mix(col,vec3(.72,.84,.90)*L*.62,clamp(c1*.55+frost*(.35+.5*fr2)*.55+scr*.62,0.,.92));
  col+=lampLight(vW,vec3(0,1,0))*(.10+.5*clamp(frost+c1*.4+scr*.6,0.,1.));
  vec2 r1=texture2D(uNz,P*3./256.).rg-.5,r2=texture2D(uNz,P*14./256.).rg-.5;vec2 rip=r1*.028+r2*.012;vec3 N=normalize(vec3(rip.x,1.,rip.y)),R=reflect(-V,N);R.y=abs(R.y);vec3 rf;
  if(uRk<=0.)rf=skyGrad(R);else{vec2 uv=vR.xy/vR.w+rip*1.6;float b=.0025+.005*frost;rf=(texture2D(uR,uv+vec2(b*.5,b)).rgb+texture2D(uR,uv-vec2(b*.5,b)).rgb)*.5;}
  float nv=clamp(dot(N,V),0.,1.),F=.05+.95*pow(1.-nv,4.2);F*=1.-.55*clamp(frost+scr*.6,0.,1.);col=mix(col,rf,clamp(F+.06,0.,1.));float hl=max(dot(N,normalize(V+uSun)),0.);col+=uSunC*(pow(hl,420.)*5.+pow(hl,60.)*.22)*(1.-frost*.6);
  gl_FragColor=vec4(mix(col,vF.rgb,vF.a),1.);}`;
// ---- ladinler: ışık köşede, pikselde yalnızca doku
const VI=`attribute vec4 iA,iB,aCol;attribute float aK;\n`;
const SWAY=`float cs=cos(iB.x),sn=sin(iB.x);mat3 R=mat3(cs,0.,-sn,0.,1.,0.,sn,0.,cs);vec3 q=position;float hgt=q.y*iA.w,rad=length(q.xz),sw=(sin(uT*1.1+iA.x*.3+iA.z*.23)+.5*sin(uT*2.3+iA.x))*uWind*.00077*hgt*hgt,st=uT-iB.z,sk=st>0.&&st<4.?exp(-st*1.7)*sin(st*19.):0.;
 q.y+=sin(uT*1.9+q.x*2.+q.z*2.3+iA.x)*uWind*.03*rad+sk*rad*.10;vec3 vp=R*(q*iA.w)+iA.xyz;vp.xz+=vec2(sw,sw*.6)+sk*vec2(.05,.035)*hgt*.35;\n`;
export function fastTree(msaa,near){return new THREE.ShaderMaterial({side:THREE.DoubleSide,alphaToCoverage:msaa>0,uniforms:U,defines:near?{NEAR:1}:{},vertexShader:COMMON+`uniform mat4 uSMm;varying vec3 vS;attribute vec4 iF;\n`+VI+`uniform vec3 uSunL,uHS,uHG;varying vec3 vU,vL,vA;varying vec4 vC;flat varying vec4 vF;
  #ifdef NEAR
  varying vec3 vW;flat varying float vI;
  #endif
  void main(){${SWAY} vec3 N=R*normal;float ao=aCol.a,hu=fract(iA.x*7.13+iA.z*3.7);vec3 V=cameraPosition-vp;float dc=length(V);V/=dc;vS=(uSMm*vec4(vp+N*.06,1.)).xyz;vL=uSunL*max(dot(N,uSun),0.)*(ao*.65+.35);vA=mix(uHG,uHS,N.y*.5+.5)*ao;if(iF.w<.35)vA+=lampLight(vp,normalize(N+V*.6))*(.35+.65*ao);
   float tl=max(dot(-V,uSun),0.);vC=vec4(aCol.rgb*aCol.rgb*.92,tl*tl*tl*.35*ao);float lv=clamp(floor(iB.y*4.+.35),1.,4.)-1.;vU=vec3((vec2(uv.x*.985+.0075,uv.y*.985+.0075)+vec2(mod(lv,2.),floor(lv*.5)))*.5,aK>19.?1.+smoothstep(6.,60.,dc)*.9:0.);if(aK>19.)vC.rgb=mix(vec3(.88,1.02,.99),vec3(1.14,1.,.80),hu);
   #ifdef NEAR
   vW=vp;vI=iB.w;
   #endif
   vF=iF;gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.);}`,
  fragmentShader:COMMON+`uniform sampler2DShadow uSM;varying vec3 vS;uniform sampler2D uF4;uniform vec4 uHero;varying vec3 vU,vL,vA;varying vec4 vC;flat varying vec4 vF;
   #ifdef NEAR
   varying vec3 vW;flat varying float vI;
   #endif
   void main(){float a=1.,k=0.;vec3 alb=vC.rgb;if(vU.z>.5){vec4 t=texture2D(uF4,vU.xy);a=t.a*vU.z;a=clamp((a-.42)/max(fwidth(a),.001)+.5,0.,1.);if(a<.02)discard;alb=t.rgb*t.rgb;k=clamp(min(t.r,t.b)*3.2-1.45,0.,1.);alb*=mix(vC.rgb,vec3(1.),k);if(!gl_FrontFacing)alb*=.55+.07*k;}
    #ifdef NEAR
    if(vI!=0.){float n=h21(floor(gl_FragCoord.xy)+.5);if(vI>0.?n>vI:n<1.+vI)discard;}
    vec3 sg=uHero.xyz-cameraPosition,q=vW-cameraPosition;float tt=dot(q,sg)/max(dot(sg,sg),.01),kp=smoothstep(.7,2.6,length(q));if(uHero.w>.5&&tt<1.)kp=min(kp,smoothstep(.55,1.7,length(q-sg*clamp(tt,0.,1.))));if(h21(floor(gl_FragCoord.xy)+.37)>kp)discard;
    #endif
    vec2 e=abs(vS.xy-.5);float sh=max(e.x,e.y)<.498?texture(uSM,vec3(vS.xy,vS.z-.0009)):1.;
    gl_FragColor=vec4(mix(alb*(vL*sh+vA+uSunC*vC.a*(1.-k)),vF.rgb,vF.a),a);}`})}
export const fastTreeDepth=()=>new THREE.ShaderMaterial({side:THREE.DoubleSide,colorWrite:false,uniforms:U,vertexShader:COMMON+VI+`varying vec3 v;void main(){${SWAY}v=vec3(uv,aK);gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.);}`,fragmentShader:`uniform sampler2D uFrond;varying vec3 v;void main(){if(v.z>19.&&texture2D(uFrond,vec2(v.x,v.y*.5)).a<.36)discard;gl_FragColor=vec4(1.);}`});
// ---- uzak ladinler: 4 yönden çekilmiş fotoğraf
export const IMV=4;
export const fastImpostor=tex=>new THREE.ShaderMaterial({uniforms:{...U,uI:{value:tex}},vertexShader:COMMON+FOGV+`attribute vec4 iA,iB;uniform vec3 uHS,uHG;varying vec2 vU;varying vec3 vR,vA;varying vec4 vF;flat varying vec4 vI;void main(){vec3 f=cameraPosition-iA.xyz;f.y=0.;float d=length(f);f/=max(d,.01);vec3 r=vec3(f.z,0.,-f.x);vec3 p=iA.xyz+(r*position.x*6.+vec3(0.,position.y*9.6-.3,0.))*iA.w;
   float an=floor(mod((atan(f.x,f.z)-iB.z)/6.2831853*${IMV}.+.5,${IMV}.));vU=vec2((clamp(position.x+.5,.006,.994)+an)/${IMV}.,(clamp(position.y,.003,.997)+iB.x)/3.);vR=vec3(position.x*2.2,.75,.45);vec3 N=normalize(f*.45+vec3(0.,.75,0.));vA=uAmb*1.70+lampLight(iA.xyz+vec3(0.,1.6,0.)+f*1.2*iA.w,N)*.31;vI=vec4(f.x,f.z,abs(iB.y),mix(.42,.22,smoothstep(120.,700.,d)));vF=fogV(p);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:COMMON+`uniform sampler2D uI;varying vec2 vU;varying vec3 vR,vA;varying vec4 vF;flat varying vec4 vI;void main(){vec4 t=texture2D(uI,vU);if(t.a<vI.w)discard;vec3 a=t.rgb*t.rgb;a*=mix(vec3(.80,.9,.86),vec3(1.),vI.z);vec3 N=normalize(vec3(vI.y*vR.x+vI.x*vR.z,vR.y,-vI.x*vR.x+vI.y*vR.z));float nl=max(dot(N,uSun)*.75+.25,0.);gl_FragColor=vec4(mix(a*(vA+uSunC*nl*.294),vF.rgb,vF.a),1.);}`});
export function shootImpostors(r,GE){const W=240,Hh=384,rt=new THREE.WebGLRenderTarget(W*IMV,Hh*3,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,samples:4});rt.texture.anisotropy=2;const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-3,3,9.3,-.3,.1,40);cam.position.set(0,0,20);
  const mt=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`attribute vec4 aCol;attribute float aK;varying vec2 vU;varying vec4 vC;varying float vK,z;void main(){vU=uv;vC=aCol;vK=aK;vec4 p=modelMatrix*vec4(position,1.);p.y+=p.z*.10;z=p.z;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:COMMON+`uniform sampler2D uFrond;varying vec2 vU;varying vec4 vC;varying float vK,z;void main(){vec4 t=vec4(pow(vC.rgb,vec3(2.2)),1.);if(vK>19.){vec2 u=vec2(vU.x*.985+.005,vU.y*.485+.0075);vec4 s=texture2D(uFrond,u+vec2(0.,.5)),b=texture2D(uFrond,u);float k=smoothstep(.30,.62,min(s.r,s.b))*smoothstep(.12,.22,.60+.65*vn(vU*vec2(9.,7.)+z*3.)-.25*vU.x);t=vec4(mix(b.rgb*vec3(1.09,1.12,.94),s.rgb,k),mix(b.a,s.a,k));if(!gl_FrontFacing)t.rgb*=.56;}if(t.a<.42)discard;gl_FragColor=vec4(sqrt(t.rgb*(vC.a*.85+.15)*(.72+.12*z)),1.);}`});
  const c=r.getClearColor(new THREE.Color()),a=r.getClearAlpha(),ac=r.autoClear;r.setClearColor(new THREE.Color().setRGB(.42,.50,.52,THREE.LinearSRGBColorSpace),0);r.setRenderTarget(rt);r.clear();r.autoClear=false;rt.scissorTest=true;for(let k=0;k<3;k++){const m=new THREE.Mesh(GE[`spr${k}_0`],mt);m.frustumCulled=false;sc.add(m);for(let j=0;j<IMV;j++){m.rotation.y=-j/IMV*2*Math.PI;rt.viewport.set(j*W,k*Hh,W,Hh);rt.scissor.set(j*W,k*Hh,W,Hh);r.setRenderTarget(rt);r.render(sc,cam)}sc.remove(m)}
  rt.scissorTest=false;rt.viewport.set(0,0,W*IMV,Hh*3);r.setRenderTarget(null);r.setClearColor(c,a);r.autoClear=ac;return rt.texture}
// ================================================================ gökyüzü: iki yarım küre haritası arasında yumuşak geçiş
export class SkyMap{
  constructor(r,body,un){this.r=r;const n=this.n=640;const mk=()=>new THREE.WebGLRenderTarget(n,n,{type:HT,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});this.a=mk();this.b=mk();this.c=mk();this.N=14;this.k=0;this.fresh=true;this.t={value:0};
    const m=new THREE.Mesh(tri,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...U,...un,uT:this.t},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:COMMON+body+`varying vec2 v;void main(){vec2 p=vec2(v.x+v.y,v.x-v.y)*.5;vec3 n=vec3(p.x,1.-abs(p.x)-abs(p.y),p.y);n=normalize(n);n.y=max(n.y,0.);gl_FragColor=vec4(sky(normalize(n)),1.);}`}));m.frustumCulled=false;this.s=new THREE.Scene();this.s.add(m);U.uSkA.value=this.a.texture;U.uSkB.value=this.b.texture}
  strip(rt,i,N){const n=this.n,y0=Math.floor(i*n/N),y1=Math.floor((i+1)*n/N);rt.scissorTest=true;rt.scissor.set(0,y0,n,y1-y0);this.r.setRenderTarget(rt);this.r.render(this.s,quadCam)}
  update(force){const r=this.r,ac=r.autoClear;r.autoClear=false;if(force)this.want=1;this.lf=(this.lf||0)+1;if(this.fresh||this.want&&this.lf>9){this.fresh=false;this.want=0;this.lf=0;this.t.value=U.uT.value;this.strip(this.a,0,1);const e=U.uSkB;this.k=0;this.eq=1;U.uSkM.value=0}
    // geçiş A->B sürerken bir sonraki harita dilim dilim C'ye çizilir
    if(this.k===0)this.t.value=U.uT.value+this.N/30;this.strip(this.c,this.k,this.N);this.k++;U.uSkM.value=this.eq?0:this.k/this.N;if(this.k>=this.N){const t=this.a;this.a=this.b;this.b=this.c;this.c=t;this.k=0;if(this.eq){const q=this.a;this.a=this.c;this.c=q;this.eq=0}U.uSkA.value=this.a.texture;U.uSkB.value=this.b.texture;U.uSkM.value=0}
    r.setRenderTarget(null);r.autoClear=ac}
}
export const SKYREAD=`uniform sampler2D uSkA,uSkB;uniform float uSkM;vec3 skyMap(vec3 n){n.y=max(n.y,.0);vec2 p=n.xz/(abs(n.x)+n.y+abs(n.z));vec2 u=vec2(p.x+p.y,p.x-p.y)*.5+.5;return mix(texture2D(uSkA,u).rgb,texture2D(uSkB,u).rgb,uSkM);}\n`;
// ================================================================ gölge: duranlar önbellekte, hareketliler küçük haritada
export class Shadows{
  constructor(r){this.r=r;const mk=n=>{const rt=new THREE.WebGLRenderTarget(n,n,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});const d=rt.depthTexture=new THREE.DepthTexture(n,n,THREE.UnsignedIntType);d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;return rt};
    this.S=mk(1536);this.D=mk(768);U.uSM.value=this.S.depthTexture;U.uDM.value=this.D.depthTexture;this.ss=new THREE.Scene();this.ds=new THREE.Scene();this.ss.matrixWorldAutoUpdate=this.ds.matrixWorldAutoUpdate=false;this.sc=new THREE.OrthographicCamera(-1,1,1,-1,1,260);this.dc=new THREE.OrthographicCamera(-1,1,1,-1,1,260);this.ext=44;
    this.mat=new THREE.ShaderMaterial({colorWrite:false,side:THREE.DoubleSide,vertexShader:`void main(){mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
      m=m*instanceMatrix;
      #endif
      gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.);}`,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});this.c=new V3(1e9,0,0);this.dir=new V3();this.age=9;this.map=new Map()}
  proxy(m,scene,geo){let p;if(m.isInstancedMesh){p=new THREE.InstancedMesh(geo||m.geometry,this.mat,m.count);p.instanceMatrix=m.instanceMatrix;p.count=m.count;p.frustumCulled=false}else p=new THREE.Mesh(geo||m.geometry,this.mat);p.matrixAutoUpdate=p.matrixWorldAutoUpdate=false;p.matrixWorld=m.matrixWorld;p.userData.o=m;scene.add(p);this.map.set(m,p);return p}
  scan(scene,stat){scene.traverse(m=>{if(m.isMesh&&m.castShadow&&!m.userData.tree&&!this.map.has(m)&&(m.isInstancedMesh?stat:true))this.proxy(m,stat?this.ss:this.ds,stat&&m.userData.sg)})}
  cam(c,p,d,e,n,u){const r=new V3(0,1,0).cross(d).normalize(),q=new V3().copy(d).cross(r),t=e*2/n;const a=Math.round(p.dot(r)/t)*t,b=Math.round(p.dot(q)/t)*t,o=new V3().addScaledVector(r,a).addScaledVector(q,b).addScaledVector(d,p.dot(d));c.left=c.bottom=-e;c.right=c.top=e;c.updateProjectionMatrix();c.position.copy(o).addScaledVector(d,120);c.up.set(0,1,0);c.lookAt(o);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();u.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)}
  update(p,dt,trees,trainNear,force){const r=this.r,d=U.uSun.value;this.age+=dt;this.st=(this.st||0)-dt;const ac=r.autoClear;r.autoClear=true;
    if(force||this.c.distanceTo(p)>6||this.age>.4&&d.distanceTo(this.dir)>.007||this.age>6){this.age=0;this.c.copy(p);this.dir.copy(d);this.cam(this.sc,p,d,this.ext,1536,U.uSMm);trees(p,this.ext+9);r.setRenderTarget(this.S);r.render(this.ss,this.sc);this.n=(this.n||0)+1}
    this.cam(this.dc,this.dp||(this.dp=new V3()),d,1,768,U.uDMm);return ac}
  dyn(p,e){const r=this.r;for(const q of this.ds.children){const o=q.userData.o;let v=o.visible,a=o.parent;while(v&&a){v=a.visible;if(!a.parent&&!a.isScene)v=false;a=a.parent}q.visible=v}this.cam(this.dc,p,U.uSun.value,e,768,U.uDMm);r.setRenderTarget(this.D);r.render(this.ds,this.dc);r.setRenderTarget(null)}
}
// ================================================================ son görüntü: 11 bit ışık hedefi, ucuz ışıma, tek geçişte ton
export class Post{
  constructor(r,Q){this.r=r;const gl=r.getContext();let small=!!r.extensions.get('EXT_color_buffer_float');if(small){const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.UnsignedInt101111Type,format:THREE.RGBFormat,samples:Q.msaa});r.setRenderTarget(t);small=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE&&!gl.getError();r.setRenderTarget(null);t.dispose()}
    const f=small?{type:THREE.UnsignedInt101111Type,format:THREE.RGBFormat}:{type:HT};this.fmt=small?'R11G11B10':'RGBA16F';this.rt=new THREE.WebGLRenderTarget(4,4,{...f,samples:Q.msaa});this.B=Array.from({length:5},()=>new THREE.WebGLRenderTarget(4,4,{...f,depthBuffer:false}));this.C=Array.from({length:4},()=>new THREE.WebGLRenderTarget(4,4,{...f,depthBuffer:false}));this.f=f;
    this.pre=pass(`uniform sampler2D a;uniform vec2 p;vec3 t(vec2 u){vec3 c=min(texture(a,u).rgb,vec3(24.));return c*smoothstep(1.,1.01,dot(c,vec3(.2126,.7152,.0722)));}void main(){o=vec4((t(v+p)+t(v-p)+t(v+vec2(p.x,-p.y))+t(v+vec2(-p.x,p.y)))*.25,1.);}`,{a:{value:null},p:{value:new THREE.Vector2()}});
    this.dn=pass(`uniform sampler2D a;uniform vec2 p;void main(){o=vec4((texture(a,v+p).rgb+texture(a,v-p).rgb+texture(a,v+vec2(p.x,-p.y)).rgb+texture(a,v+vec2(-p.x,p.y)).rgb)*.25,1.);}`,{a:{value:null},p:{value:new THREE.Vector2()}});
    this.up=pass(`uniform sampler2D a,b;uniform vec2 p;uniform vec2 w;void main(){vec3 u=(texture(a,v+p).rgb+texture(a,v-p).rgb+texture(a,v+vec2(p.x,-p.y)).rgb+texture(a,v+vec2(-p.x,p.y)).rgb)*.25;o=vec4(u*w.y+texture(b,v).rgb*w.x,1.);}`,{a:{value:null},b:{value:null},p:{value:new THREE.Vector2()},w:{value:new THREE.Vector2()}});
    this.uniforms={tDiffuse:{value:null},b:{value:null},e:{value:1},t:{value:0},f:{value:0},w:{value:0},as:{value:1},px:{value:new THREE.Vector2()},sh:{value:.5}};
    const FIN=blur=>`uniform sampler2D tDiffuse,b;uniform float e,t,f,w,as,sh;uniform vec2 px;${HASH}
     vec3 tm(vec3 x){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(c*x,0.,1.);}
     void main(){vec2 c=v-.5;vec3 k=texture(tDiffuse,v).rgb;if(sh>0.){vec3 n=texture(tDiffuse,v+px*vec2(.8,.6)).rgb+texture(tDiffuse,v-px*vec2(.8,.6)).rgb;k+=clamp((k-n*.5)*sh,-k*.16,k*.16);}
      ${blur?`float q=dot(c,c);if(q>.02){vec2 d=c*w*q*.1;float j=h21(gl_FragCoord.xy+t);vec3 s=vec3(0.);for(int i=0;i<4;i++)s+=min(texture(tDiffuse,v-d*(float(i)+j)*.27).rgb,vec3(4.));k=mix(k,s*.25,smoothstep(.02,.12,q));}`:''}
      k+=texture(b,v).rgb;vec2 s=c*vec2(mix(1.,as,.5),1.);k*=e*(1.-dot(s,s)*.62);k=tm(k*1.32);k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,1.10);k=mix(k,k*k*(3.-2.*k),.14);k=pow(max(k,0.),vec3(.4545))+(h21(gl_FragCoord.xy+fract(t)*61.)-.5)*.016;o=vec4(k*(1.-f),1.);}`;this.fin=pass(FIN(0),this.uniforms);this.finB=pass(FIN(1),this.uniforms)}
  setSize(w,h){this.w=w=Math.round(w);this.h=h=Math.round(h);this.rt.setSize(w,h);let a=w,b=h;this.B.forEach((t,i)=>{a=Math.max(2,Math.round(a/(i?2:4)));b=Math.max(2,Math.round(b/(i?2:4)));t.setSize(a,b);if(this.C[i])this.C[i].setSize(a,b)});this.uniforms.px.value.set(1/w,1/h);this.uniforms.as.value=w/h}
  render(scene,cam){const r=this.r;r.setRenderTarget(this.rt);r.render(scene,cam);const ac=r.autoClear;r.autoClear=false;const p=this.pre.u;p.a.value=this.rt.texture;p.p.value.set(1/this.w,1/this.h);draw(r,this.pre,this.B[0]);
    for(let i=1;i<5;i++){const s=this.B[i-1];this.dn.u.a.value=s.texture;this.dn.u.p.value.set(1/s.width,1/s.height);draw(r,this.dn,this.B[i])}
    const W=[.153,.184,.216,.248,.279];let src=this.B[4];for(let i=3;i>=0;i--){const u=this.up.u;u.a.value=src.texture;u.b.value=this.B[i].texture;u.p.value.set(.5/src.width*1.5,.5/src.height*1.5);u.w.value.set(W[i],i===3?W[4]:1);draw(r,this.up,this.C[i]);src=this.C[i]}
    this.uniforms.tDiffuse.value=this.rt.texture;this.uniforms.b.value=src.texture;draw(r,this.uniforms.w.value>.01?this.finB:this.fin,null);r.autoClear=ac}
}
// ================================================================ mesafeye göre model
const LOD={cab0:[.055,.17],cab1:[.055,.17],cab2:[.055,.17],station:[.055,.17],portal:[.08,.2],loco:[.035,.11],wagon:[.045,.12],pier:[.04,.1],bench:[.03,.08],sign:[.03,.08],logseat:[.035,.09],samovar:[.02,.06],fire:[.03,.08],rock0:[.075,.2],rock1:[.075,.2],rock2:[.075,.2],fence:[.032,.09],lamp:[.022,.055],sled:[.02,.05]};
const cache={};
export const thinTree=(name,c)=>{const g=thin(GEO[name],c);GEO[name+'_'+c]=g;return name+'_'+c};
export function lods(name){if(!LOD[name])return null;return cache[name]||(cache[name]=[GEO[name],...LOD[name].map(c=>thin(GEO[name],c))].map(prep))}
export const lodDist=(name,s=1)=>/cab|station|portal|loco|wagon/.test(name)?[20,60]:/rock|fence/.test(name)?[11*s,34*s]:[7,20];
export class InstLOD{ // örneklenmiş nesneler: görünenler her birkaç karede yakın/orta/uzak diye ayrılır
  constructor(name,list,mat,scene,shadow,lit){const G3=lods(name)||[prep(GEO[name])],n=list.length,o=new THREE.Object3D();this.n=n;this.M=new Float32Array(n*16);this.P=list;this.D=lodDist(name);list.forEach((l,i)=>{o.position.set(l.x,l.y,l.z);o.rotation.set(l.rx||0,l.a||0,l.rz||0,'YXZ');o.scale.setScalar(l.s||1);o.updateMatrix();o.matrix.toArray(this.M,i*16)});
    this.m=G3.map(g=>{const m=new THREE.InstancedMesh(g,mat,n);m.frustumCulled=false;m.count=0;m.castShadow=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);if(lit){m.userData.lit=new THREE.InstancedBufferAttribute(new Float32Array(n),1).setUsage(THREE.DynamicDrawUsage);const q=g.clone();q.setAttribute('iLit',m.userData.lit);m.geometry=q}return m});this.lit=lit;
    if(shadow){this.sh=new THREE.InstancedMesh(G3[G3.length-1],mat,n);this.sh.instanceMatrix.array.set(this.M);this.sh.castShadow=true;this.sh.visible=false;this.sh.userData.keep=1;this.sh.frustumCulled=false;scene.add(this.sh)}}
  update(cx,cz,dx,dz,cos,far=260){const c=[0,0,0];for(let i=0;i<this.n;i++){const l=this.P[i],x=l.x-cx,z=l.z-cz,d=Math.hypot(x,z);if(d>far||d>7&&(x*dx+z*dz)/d<cos)continue;const k=this.m.length<2?0:d<this.D[0]?0:d<this.D[1]?1:2,m=this.m[k];m.instanceMatrix.array.set(this.M.subarray(i*16,i*16+16),c[k]*16);if(this.lit)m.userData.lit.array[c[k]]=this.lit[i];c[k]++}
    this.m.forEach((m,k)=>{m.count=c[k];m.visible=c[k]>0;if(c[k]){m.instanceMatrix.needsUpdate=true;if(this.lit)m.userData.lit.needsUpdate=true}})}
}
