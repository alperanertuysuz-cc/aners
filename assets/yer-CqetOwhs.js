import{$ as e,A,Ct as N,D,Et as i,F as a,H as o,I as s,J as c,K as l,M as u,St as d,Tt as f,V,W,Z,b,bt as _,c as v,ct as y,d as g,dt as x,gt as S,h,i as w,it as T,k as ee,n as E,ot as te,q,st as O,t as k,u as j,ut as t,w as ne,wt as M}from"./index-bcIHs-lF.js";var n=(e=0,t=0,n=0)=>({value:new N(e,t,n)}),r=(e=0,t=0,n=0,r=0)=>({value:new M(e,t,n,r)}),F=e=>({value:e}),I=()=>({value:null}),L={uGunesYon:n(0,1,0),uGunesRenk:n(8,7,6),uSH:{value:Array.from({length:9},()=>new N)},uGunesEl:F(25),uZaman:F(0),uRuzgar:n(1,0,.25),uCozunurluk:{value:new d(1,1)},uYakin:F(.12),uUzak:F(9e4),uOrtam:n(.5,.6,.8),tDerinlik:I(),tUfuk0:I(),tUfuk1:I(),uUw0:r(),uUw1:r(),tAO:I(),tMak:I(),tN:I(),tMakro:I(),tG0:I(),tG1:I(),tG2:I(),uGM:{value:[new l,new l,new l]},uGAyar:r(3,1,.08,.02),uGTek:n(.02,.08,.3),uGMen:n(400,800,1600),uGBoy:n(2048,2048,2048),uSisR:n(),uSisRL:n(),uSisRA:n(),uSisM:r(),uSisML:n(),uSisMA:n(),uSisV:r(),uSisVL:n(),uSisF:r(),uFenerK:n(),uFenerY:n(0,0,-1),uFenerS:F(0),tKoy:I(),uKoyI:r(),tKuzey:I(),uKuzeyG:F(0),uHizV:r(1,0,0,0),uHizF:F(0),uHizO:{value:new d},uDolguY:n(0,1,0),uDolguR:n(),uSekY:n(0,1,0),uSekR:n(),uDolguO:F(1),uTemas:{value:Array.from({length:6},()=>new M(0,-1e5,0,.1))},uTemasK:r(0,-1e5,0,0),uPrj:{value:Array.from({length:6},()=>new M)},uPrjD:{value:Array.from({length:6},()=>new N(0,-1,0))},uPrjN:{value:0},uCigA:r(0,0,0,1),uCigB:r(60,18,0,0),uCigE:{value:new d},uGolgeB:r(0,0,0,0),uBulutK:r(0,765,862,.4),uBulutD:{value:Array.from({length:4},()=>new M(0,0,0,0))}},R=`
#ifndef SF_SIS
#define SF_SIS
uniform vec3 uGunesYon,uGunesRenk;uniform float uZaman;uniform vec3 uRuzgar;
uniform vec3 uSisR,uSisRL,uSisRA,uSisML,uSisMA,uSisVL;uniform vec4 uSisM,uSisV,uSisF;
float sisOrt(float a,float b,float k){float d=(b-a)*k;return abs(d)<1e-3?exp(-a*k)*(1.-.5*d):(exp(-a*k)-exp(-b*k))/d;}
// hava perspektifi: Rayleigh + Mie + vadi sisi + fırtına, kapalı biçim
void sisHesap(vec3 p,out vec3 gec,out vec3 sac){
  vec3 d=p-cameraPosition;float L=length(d)+1e-3;vec3 v=d/L;float mu=dot(v,uGunesYon);
  float Lk=L<5000.?L:5000.+(L-5000.)*.32;float tr=Lk*sisOrt(cameraPosition.y,p.y,1.18e-4),tm=Lk*sisOrt(cameraPosition.y,p.y,uSisM.y);
  vec3 tR=uSisR*tr;float tM=uSisM.x*tm;
  float g=uSisM.z,pr=.0597*(1.+mu*mu),pm=.1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(max(1.+g*g-2.*g*mu,1e-3),1.5));
  float tV=0.;
  if(uSisV.x>0.){float y0=max(cameraPosition.y-uSisV.y,0.),y1=max(p.y-uSisV.y,0.);tV=uSisV.x*L*sisOrt(y0,y1,uSisV.z);tV*=smoothstep(0.,uSisV.w,L);}
  float tF=0.;vec3 sF=uSisVL;
  if(uSisF.x>0.){vec3 q=cameraPosition+v*min(L,46.);float n=sin(q.x*.051-uZaman*.9+1.7*sin(q.z*.037+uZaman*.31))*sin(q.z*.047-uZaman*.33+q.y*.11);tF=uSisF.x*L*(1.+uSisF.y*n)*mix(1.,.62,smoothstep(0.,60.,max(p.y-cameraPosition.y,0.)));
    sF*=mix(vec3(.80,.86,.93),vec3(1.26,1.24,1.21),smoothstep(-.12,.75,v.y))*(1.+.07*n);}
  vec3 tau=tR+tM+tV+tF;gec=exp(-tau);
  vec3 sR=uSisRL*pr+uSisRA,sM=uSisML*pm+uSisMA,sV=uSisVL+uSisML*pm*.16;
  sac=(tR*sR+tM*sM+tV*sV+tF*sF)/max(tau,vec3(1e-6))*(1.-gec);}
vec3 sisUygula(vec3 c,vec3 p){vec3 g,s;sisHesap(p,g,s);return c*g+s;}
#endif
`,z=`
#ifndef SF_GOLGE
#define SF_GOLGE
uniform highp sampler2DShadow tG0;uniform highp sampler2DShadow tG1;uniform highp sampler2DShadow tG2;
uniform vec4 uGolgeB,uBulutK,uBulutD[4];uniform mat4 uGM[3];uniform vec4 uGAyar;uniform vec3 uGTek,uGMen,uGBoy;
uniform sampler2D tUfuk0,tUfuk1;uniform vec4 uUw0,uUw1;uniform float uGunesEl;
#ifdef USE_REVERSED_DEPTH_BUFFER
#define GSAPMA(z,b) ((z)+(b))
#else
#define GSAPMA(z,b) ((z)-(b))
#endif
float gPcf(highp sampler2DShadow s,vec3 c,float boy){ // 5x5 çadır, 9 donanım örneği (Castaño)
  vec2 uv=c.xy*boy,b=floor(uv+.5);float st=uv.x+.5-b.x,tt=uv.y+.5-b.y;b-=.5;b/=boy;float i=1./boy;
  vec3 uw=vec3(4.-3.*st,7.,1.+3.*st),u=vec3((3.-2.*st)/uw.x-2.,(3.+st)/uw.y,st/uw.z+2.)*i,vw=vec3(4.-3.*tt,7.,1.+3.*tt),v=vec3((3.-2.*tt)/vw.x-2.,(3.+tt)/vw.y,tt/vw.z+2.)*i;
  float o=0.;
  o+=uw.x*(vw.x*texture(s,vec3(b+vec2(u.x,v.x),c.z))+vw.y*texture(s,vec3(b+vec2(u.x,v.y),c.z))+vw.z*texture(s,vec3(b+vec2(u.x,v.z),c.z)));
  o+=uw.y*(vw.x*texture(s,vec3(b+vec2(u.y,v.x),c.z))+vw.y*texture(s,vec3(b+vec2(u.y,v.y),c.z))+vw.z*texture(s,vec3(b+vec2(u.y,v.z),c.z)));
  o+=uw.z*(vw.x*texture(s,vec3(b+vec2(u.z,v.x),c.z))+vw.y*texture(s,vec3(b+vec2(u.z,v.y),c.z))+vw.z*texture(s,vec3(b+vec2(u.z,v.z),c.z)));
  return o/144.;}
vec3 gKoor(int k,vec3 p,vec3 n,float tek,float men){vec3 c=(uGM[k]*vec4(p+n*(uGAyar.z+tek*1.6),1.)).xyz;c.z=GSAPMA(c.z,(uGAyar.w+tek*.8)/men);return c;}
float gKen(vec3 c){vec2 a=abs(c.xy-.5);float m=max(a.x,a.y);return smoothstep(.5,.43,m)*step(0.,c.z)*step(c.z,1.);}
float yakinGolge(vec3 p,vec3 n){
  if(uGAyar.y<=0.)return 1.;
  float s=1.,k=1.;
  vec3 c=gKoor(0,p,n,uGTek.x,uGMen.x);float w=gKen(c);if(w>0.){s+=(gPcf(tG0,c,uGBoy.x)-1.)*w;k-=w;}
  if(k>.001){c=gKoor(1,p,n,uGTek.y,uGMen.y);w=gKen(c)*k;if(w>0.){float q=gPcf(tG1,c,uGBoy.y);if(uGolgeB.w>.5){vec3 e=vec3(1.8,1.1,0.)/uGBoy.y;q=(q*2.+gPcf(tG1,c+e,uGBoy.y)+gPcf(tG1,c-e,uGBoy.y)+gPcf(tG1,c+vec3(-e.y,e.x,0.),uGBoy.y)+gPcf(tG1,c+vec3(e.y,-e.x,0.),uGBoy.y))/6.;}s+=(q-1.)*w;k-=w;}   // gece: ay gölgesi yumuşak, basamaksız
    if(k>.001&&uGAyar.x>2.5){c=gKoor(2,p,n,uGTek.z,uGMen.z);w=gKen(c)*k;if(w>0.)s+=(gPcf(tG2,c,uGBoy.z)-1.)*w;}}
  return mix(1.,s,uGAyar.y);}

#ifndef SF_MAKRO
#define SF_MAKRO
uniform sampler2D tMakro;
#endif
float bulutOrtu(vec2 q){vec4 a=texture(tMakro,q/5200.+uGolgeB.yz),b=texture(tMakro,q.yx/1370.+uGolgeB.yz*2.3+.31);float ac=clamp((uBulutK.w-.40)*5.,0.,1.),o=mix(a.r*.72+b.a*.28,a.r*.88+b.a*.12,ac);for(int i=0;i<4;i++){vec2 d=q-uBulutD[i].xy;o+=uBulutD[i].w*exp(-dot(d,d)*uBulutD[i].z);}return o;} // 0..1
float bulutGolge(vec3 p){float g=1.;
  if(uGolgeB.x>0.){vec2 q=p.xz+uGunesYon.xz/max(uGunesYon.y,.12)*(2600.-p.y)*.35;float c=textureLod(tMakro,q/3100.+uGolgeB.yz*1.6+.17,1.).r;g-=uGolgeB.x*smoothstep(.52,.66,c);}           // yüksek küme bulutları
  if(uBulutK.x>0.&&p.y<uBulutK.z){vec2 q=p.xz+uGunesYon.xz/max(uGunesYon.y,.12)*max(uBulutK.y-p.y,0.);float c=smoothstep(uBulutK.w,uBulutK.w+.13,bulutOrtu(q));g*=1.-.78*c*smoothstep(uBulutK.z,uBulutK.y,p.y);}
  return g;}
// çığ duvarının gölgesi: güneşe doğru birkaç adımda duvarın üstünün altında kalınıyor mu. Yalnız GÜNEŞİ keser; gök ışığı kalır (gölgede kar mavi, gri-bej değil)
uniform vec4 uCigA,uCigB;uniform vec2 uCigE;
float cigPerde(vec3 p){if(uCigB.z<.02)return 1.;vec2 r=p.xz-uCigA.xy,yn=vec2(uCigA.w,-uCigA.z);float il=dot(r,uCigA.zw),s=dot(r,yn);if(il<-100.||il>80.||abs(s)>uCigB.x*1.1+75.)return 1.;
  float Li=dot(uGunesYon.xz,uCigA.zw),Ls=dot(uGunesYon.xz,yn),ey=max(uGunesYon.y-(Li*uCigE.x+Ls*uCigE.y),.03),oc=0.,t=1.2;
  for(int i=0;i<7;i++){float S=s+Ls*t,a=abs(S)/uCigB.x,d=uCigB.x*.20*a*a+3.8*sin(S*.093+uCigB.w*.55)+2.6*sin(S*.23-uCigB.w*.83+1.7)-il-Li*t,x=clamp(d/7.5,0.,1.);
    float H=uCigB.y*sqrt(max(1.-(1.-x)*(1.-x),0.))*mix(.78,1.18,.5+.5*sin(S*.061+uCigB.w*.31+1.1))*(1.-smoothstep(.95,1.12,a))*uCigB.z*mix(.55,1.,exp(-max(d-30.,0.)/40.));oc=max(oc,smoothstep(-2.,3.,H-ey*t)*smoothstep(0.,3.,H));t*=1.75;}
  return 1.-.84*oc*smoothstep(80.,60.,il)*smoothstep(-100.,-85.,il);}
float ufukGolge(vec3 p){vec2 uv=(p.xz+2049.)/4096.;float t=dot(texture(tUfuk0,uv),uUw0)+dot(texture(tUfuk1,uv),uUw1);float h=64.*t*t;return smoothstep(-.55,.75,uGunesEl-h)*bulutGolge(p)*cigPerde(p);}
// havadaki noktalar (hacim, hüzme, çığ bulutu): yer haritası dikey uzamasın diye çevre ortalaması
float ufukHava(vec3 p){vec2 uv=(p.xz+2049.)/4096.;float t=dot(textureLod(tUfuk0,uv,6.),uUw0)+dot(textureLod(tUfuk1,uv,6.),uUw1);return smoothstep(-2.,3.,uGunesEl-64.*t*t);}
#endif
`,B=`
#ifndef SF_ORTAM
#define SF_ORTAM
uniform vec3 uSH[9];
// gök+zemin ışınımı / pi  (Lambert: renk*bu)
vec3 shIsik(vec3 n){return max(vec3(0.),uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*(n.x*n.y)+uSH[5]*(n.y*n.z)+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*(n.x*n.z)+uSH[8]*(n.x*n.x-n.y*n.y));}
uniform vec3 uDolguY,uDolguR,uSekY,uSekR;uniform float uDolguO;
// yönlü gök ışığı: güneş yakınındaki parlak gök + karşı yamaçtan sekme (gölgede kabartıyı okutur)
vec3 golgeIsik(vec3 n){return shIsik(n)*uDolguO+uDolguR*(max(dot(n,uDolguY)+.12,0.)*.893)+uSekR*max(dot(n,uSekY),0.);}
uniform vec4 uTemas[6],uTemasK;
// sporcunun altındaki yumuşak temas örtüsü (küre kümesi)
float temasAO(vec3 p,vec3 n){vec3 k=uTemasK.xyz-p;if(dot(k,k)>uTemasK.w)return 1.;float o=1.;for(int i=0;i<6;i++){vec3 d=uTemas[i].xyz-p;float r=uTemas[i].w,l2=max(dot(d,d),r*r*.25);o*=1.-clamp(max(dot(n,d)*inversesqrt(l2)+.15,0.)*.87*r*r*1.5/l2,0.,.86);}return o;}
uniform sampler2D tKoy;uniform vec4 uKoyI;
vec3 koyIsik(vec3 p){if(uKoyI.w<=0.)return vec3(0.);vec2 u=(p.xz-uKoyI.xy)*uKoyI.z+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.);return texture(tKoy,u).rgb*uKoyI.w;}
uniform vec3 uFenerK,uFenerY;uniform float uFenerS;
uniform vec4 uPrj[6];uniform vec3 uPrjD[6];uniform int uPrjN;
vec3 prjIsik(vec3 p,vec3 n){vec3 o=vec3(0.);for(int i=0;i<6;i++){if(i>=uPrjN)break;vec3 d=uPrj[i].xyz-p;float r2=dot(d,d);if(r2>1600.)continue;vec3 l=d*inversesqrt(r2);float c=dot(-l,uPrjD[i]);o+=uPrj[i].w*(smoothstep(.48,.92,c)+.17*smoothstep(-.2,.62,c))*(max(dot(n,l),0.)*.88+.12)/(1.+r2*.0080)*smoothstep(1600.,500.,r2);}return o*vec3(1.,.84,.60)*1.45;}
vec3 fenerIsik(vec3 p,vec3 n){vec3 pj=uPrjN>0?prjIsik(p,n):vec3(0.);if(uFenerS<=0.)return pj;vec3 d=uFenerK-p;float r2=dot(d,d);vec3 l=d*inversesqrt(r2);float c=dot(-l,uFenerY);
  float k=smoothstep(.80,.985,c)*.75+smoothstep(.55,.95,c)*.25;return pj+vec3(1.,.95,.86)*uFenerS*k*(max(dot(n,l),0.)*.85+.15)/(1.+r2*.035)*smoothstep(3600.,400.,r2);}
#endif
`,re=R+z+B+`
#ifndef SF_KARISIK
#define SF_KARISIK
// serpinti / çığ / toz: güneşte ileri saçılımlı kar rengi (sis dahil değil)
vec3 karSacilim(vec3 p,vec3 bakis,float kalinlik){float mu=dot(bakis,uGunesYon),g=.55;
  float ile=.0796*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*3.4,izo=.28;float gol=ufukGolge(p);
  float kend=exp(-kalinlik*1.1)*.75+.25;vec3 gun=uGunesRenk*gol*(ile*exp(-kalinlik*.6)+izo*kend)*.62;
  vec3 ort=(shIsik(vec3(0.,1.,0.))*.62+shIsik(vec3(0.,-1.,0.))*.38)*mix(1.,.8,1.-kend);
  return gun+ort*vec3(.95,.97,1.)+fenerIsik(p,vec3(0.,1.,0.))*.3;}
#endif
`,ie=`
#ifndef SF_DERINLIK
#define SF_DERINLIK
uniform highp sampler2D tDerinlik;uniform vec2 uCozunurluk;uniform float uYakin,uUzak;
float derinlikAc(float d){
#ifdef USE_REVERSED_DEPTH_BUFFER
  return uYakin*uUzak/max(d*(uUzak-uYakin)+uYakin,1e-9);
#else
  return uYakin*uUzak/max(uUzak-d*(uUzak-uYakin),1e-9);
#endif
}
float sahneUzakligi(vec2 uv){return derinlikAc(texture(tDerinlik,uv).r);}
#endif
`,p=R+z+B,H=!1;function ae(){if(H)return;H=!0;let e=w;e.fog_pars_vertex=`varying vec3 vDunya;`,e.fog_vertex=`vDunya=(inverse(viewMatrix)*vec4(mvPosition.xyz,1.)).xyz;`,e.fog_pars_fragment=`varying vec3 vDunya;
`+p,e.fog_fragment=`gl_FragColor.rgb=sisUygula(gl_FragColor.rgb,vDunya);`,e.shadowmap_pars_vertex=``,e.shadowmap_vertex=``,e.shadowmap_pars_fragment=``,e.shadowmask_pars_fragment=`float getShadowMask(){return 1.;}`;let t=e.lights_fragment_begin,n=t.indexOf(`#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`),r=t.indexOf(`#if ( NUM_RECT_AREA_LIGHTS > 0 )`);t=t.slice(0,n)+`#if defined( RE_Direct )
  { vec3 nD=normalize((vec4(geometryNormal,0.)*viewMatrix).xyz);
    directLight.visible=true;directLight.direction=normalize((viewMatrix*vec4(uGunesYon,0.)).xyz);
    directLight.color=uGunesRenk*(yakinGolge(vDunya,nD)*ufukGolge(vDunya));
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    #ifdef STANDARD
    reflectedLight.directDiffuse+=material.diffuseColor*(fenerIsik(vDunya,nD)+koyIsik(vDunya)*.6);
    #endif
  }
  #endif
`+t.slice(r),e.lights_fragment_begin=t;let i=W.prototype,a=e=>{for(let t in L)t in e.uniforms||(e.uniforms[t]=L[t])},o=function(e){a(e)};Object.defineProperty(i,"onBeforeCompile",{configurable:!0,get(){return this.__obc||o},set(e){let t=(t,n)=>{a(t),e.call(this,t,n)};t.toString=()=>e.toString(),Object.defineProperty(this,"__obc",{value:t,writable:!0,configurable:!0,enumerable:!1})}})}var U=null;async function oe(e){let t=await fetch(e);if(!t.ok)throw Error(`yüklenemedi: `+e);return createImageBitmap(await t.blob(),{colorSpaceConversion:`none`,premultiplyAlpha:`none`})}function m(e,t,n={}){return new x({glslVersion:A,uniforms:t,depthTest:!1,depthWrite:!1,vertexShader:`out vec2 vUv;void main(){vUv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(vUv*2.-1.,0.,1.);}`,fragmentShader:`precision highp float;in vec2 vUv;out vec4 cikti;
`+e,...n})}var G=new g;G.setAttribute(`position`,new j(new Float32Array(9),3)),G.setDrawRange(0,3);var K=new q(G);K.frustumCulled=!1;var P=new t;P.add(K),P.matrixWorldAutoUpdate=!1;var se=new e(-1,1,1,-1,0,1);function J(e,t,n){K.material=t,e.setRenderTarget(n),e.render(P,se)}function ce(e,t,{tekrar:n=!0,aniso:r=8,mip:a=!0}={}){let s=t.width/2,c=t.height/2,l=new S(t);l.format=O,l.type=_,l.generateMipmaps=!1,l.minFilter=l.magFilter=Z,l.colorSpace=``,l.flipY=!1,l.unpackAlignment=1,l.needsUpdate=!0;let u=new i(s,c,{depthBuffer:!1,generateMipmaps:a,minFilter:a?o:V,magFilter:V,wrapS:n?y:h,wrapT:n?y:h,anisotropy:r});return U??=m(`uniform sampler2D tK;void main(){ivec2 s=textureSize(tK,0)/2,p=ivec2(gl_FragCoord.xy);cikti=vec4(texelFetch(tK,p,0).r,texelFetch(tK,p+ivec2(s.x,0),0).r,texelFetch(tK,p+ivec2(0,s.y),0).r,texelFetch(tK,p+s,0).r);}`,{tK:{value:null}}),U.uniforms.tK.value=l,J(e,U,u),e.setRenderTarget(null),l.dispose(),t.close?.(),u.texture}function le(e,{tekrar:t=!1,aniso:n=4,bicim:r=O}={}){let i=new S(e);return i.format=r,i.generateMipmaps=!0,i.minFilter=o,i.magFilter=V,i.flipY=!1,i.unpackAlignment=1,i.wrapS=i.wrapT=t?y:h,i.anisotropy=n,i.colorSpace=``,i.needsUpdate=!0,i}var Y=`
uniform highp sampler2D tY;
float yT(int i,int j){return texelFetch(tY,clamp(ivec2(i,j),ivec2(0),ivec2(2047)),0).r;}
vec4 bsp(float f){float g=1.-f,f2=f*f,f3=f2*f;return vec4(g*g*g,3.*f3-6.*f2+4.,-3.*f3+3.*f2+3.*f+1.,f3)/6.;}
float taban(vec2 p){vec2 u=p*.5+1024.;ivec2 b=ivec2(floor(u));vec2 f=u-vec2(b);vec4 a=bsp(f.x),c=bsp(f.y);float t=0.;
  for(int k=0;k<4;k++){int j=b.y-1+k;t+=c[k]*(a.x*yT(b.x-1,j)+a.y*yT(b.x,j)+a.z*yT(b.x+1,j)+a.w*yT(b.x+2,j));}return t;}
`,X=`
float duvKab(vec2 q,float l){vec4 a=textureLod(tMakro,vec2(q.x*.0170+.0040*q.y,q.y*.0021),max(l-1.,0.)),b=textureLod(tMakro,vec2(q.x*.061,q.y*.0068+.3),l);float o=1.-abs(a.b*2.-1.),o2=1.-abs(b.b*2.-1.);  // dikey oluklar
  float k=textureLod(tMakro,vec2(q.x*.0041+.7,q.y*.031),max(l-1.,0.)).r;return (o*o-.45)*1.15+(o2*o2-.4)*.34+(smoothstep(.40,.60,k)-.5)*.85;}  // yatay kat basamakları
`,C=`
uniform sampler2D tIz0,tIz1;uniform vec4 uIz0,uIz1;uniform vec2 uIzT; // xy: merkez, z: 1/boy, w: yarı boy
vec4 izOku0(vec2 p){return texture(tIz0,p*uIz0.z);}vec4 izOku1(vec2 p){return texture(tIz1,p*uIz1.z);}
float izW(vec2 p,vec4 k){vec2 a=abs(p-k.xy);return 1.-smoothstep(k.w*.86,k.w,max(a.x,a.y));}
float izYuk(vec4 t){return t.g*.12*(1.-min(t.r*3.75,1.))-t.r*.40;} // r: derinlik/40cm, g: dudak/12cm
// köşe için süzülmüş örnek (5 cm ağ, 3 cm teksel): zikzaksız
float izYukS(vec2 p){float o=izYuk(izOku0(p))*.28,e=.034;for(int i=0;i<8;i++){float a=float(i)*.7854;o+=izYuk(izOku0(p+vec2(cos(a),sin(a))*(i%2==0?e:e*1.41)))*(i%2==0?.11:.07);}return o;}
float derinKat(float h){return smoothstep(.035,.10,-h)+smoothstep(.018,.045,h);} // sığ pist izi geometriyi oynatmaz
`,Q=`
uniform sampler2D tKar1;
#ifndef SF_MAKRO
#define SF_MAKRO
uniform sampler2D tMakro;
#endif

float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h23(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
// yumuşak sonlu Lambert: kanal başına altyüzey sızıntısı (mavi en çok)
vec3 karDif(float nl,float k){vec3 q=vec3(.0016,.0040,.0088)*k;return .5*(nl+sqrt(vec3(nl*nl)+q));}
// ışıltı: dünyaya sabit hücreler, ekranda ~1 piksel nokta
float isilti(vec2 p,float ayak,vec3 N,vec3 H,float yog){
  float l=log2(max(ayak,2e-4)*7.),lf=floor(l),fr=l-lf,o=0.;
  for(int k=0;k<2;k++){float s=exp2(lf+float(k));vec2 q=p/s,c=floor(q);float sk=float(int(lf)+k);vec3 r=h23(mod(c,4096.)+sk*13.7);
    vec2 m=.25+.5*r.xy;float d=length((q-c-m)*s)/ayak;
    vec3 r2=h23(mod(c.yx,4096.)+71.3+sk*5.1);vec3 mn=normalize(N+(r2-.5)*1.5);
    float e=smoothstep(.972,.997,dot(mn,H))*step(1.-yog,r.z);
    o+=e*exp(-d*d*1.7)*(k==0?1.-fr:fr);}
  return o;}
vec3 cokluAO(float a,vec3 al){return max(vec3(a),((a*(2.0404*al-.3324)+(-4.7951*al+.6417))*a+(2.7552*al+.6903))*a);}
// orman kütlesi altındaki zemin (yakın arazi ve uzak dağ AYNI işlevi kullanır; sınır görünmesin)
vec3 ormanZemin(vec3 c,float orm,vec3 N,vec3 E,float ao,float m,float guc,float k){float yog=smoothstep(.06,.62,orm);vec3 ort=mix(vec3(.022,.034,.028),vec3(.34,.37,.40),.055+.05*(m-.5));
  c*=mix(vec3(1.),vec3(.40,.47,.57),yog*k);vec3 co=ort*(.3183*E*(max(dot(N,uGunesYon),0.)*.6+.14)+golgeIsik(N)*ao*.8);return mix(c,co,yog*guc);}
// tam kar ışıklandırması
vec3 karIsikla(vec3 P,vec3 N,vec3 NG,vec3 V,vec3 alb,float ao,float golge,float pus,float ayak,float parlak){
  vec3 L=uGunesYon;float nl=dot(N,L),ng=dot(NG,L);vec3 E=mix(mix(vec3(dot(uGunesRenk,vec3(.30,.55,.15))),uGunesRenk,.40),uGunesRenk,smoothstep(.02,.60,nl)*.45);
  float k=1.+3.*pus,ngk=clamp(min(ng,.38+.16*max(ng-.38,0.)),.13,1.);vec3 Lt=normalize(L-NG*ng+vec3(.036,0.,-.09)),Lk=Lt*sqrt(max(1.-ngk*ngk,0.))+NG*ngk;   // kabartı yalayan ışıkla okunur: güneşe dik yamaçta da tarak izi/sastrugi seçilir
  vec3 dg=karDif(ng,k),d=dg/(1.+.40*max(dg-.34,vec3(0.)))*pow(clamp(karDif(dot(N,Lk),k)/karDif(ngk,k),vec3(.03),vec3(mix(1.25,2.2,smoothstep(.02,.26,ng)))),vec3(1.30))*smoothstep(-.09,.05,ng);
  float nv=max(dot(N,V),1e-3),ile=max(dot(-V,L),0.);
  float kayma=1.-nv;float yan=1.+.55*pow(kayma,3.)*ile*ile; // yatay bakışta ileri saçılım
  vec3 o=alb*.3183*E*d*yan*golge;
  vec3 H=normalize(L+V);float nh=max(dot(N,H),0.),a2=.055;float dn=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*dn*dn);float F=.02+.6*pow(1.-max(dot(V,H),0.),5.);
  o+=E*golge*max(nl,0.)*D*F*.16*parlak/(max(nl,.1)+nv*.9+.1);
  vec3 Ng=normalize(NG+(N-NG)*mix(1.28-.22*smoothstep(.78,.58,NG.y),1.38,golge));{float gq=dot(Ng,NG);Ng=normalize(Ng+NG*max(0.,.62-gq)*1.3);}  // gölgede kabartı güçlenir; normal ufkun altına düşmez (kahverengi leke)
  {vec3 gi=golgeIsik(Ng);float gl=dot(gi,vec3(.25,.58,.17));gi=mix(gl*vec3(.84,1.,1.20),gi,.62);o+=alb*gi*1.10*cokluAO(ao*temasAO(P,NG),alb*.95);}   // gölge mavisi mor-griye kaçmaz
  if(ayak<.075){float f=1.-smoothstep(.026,.075,ayak);
    o+=E*golge*isilti(P.xz,ayak,NG,H,.24)*f*4.2*smoothstep(-.02,.10,ng);
    o+=shIsik(vec3(0.,1.,0.))*isilti(P.zx+31.7,ayak,NG,normalize(vec3(0.,1.,0.)+V),.05)*f*.7;}
  o+=alb*(fenerIsik(P,N)+koyIsik(P))*mix(1.,ao,.5);
  return o;}
`,ue=`
in vec4 ayT; // x,z,boy,_
uniform float uK;uniform vec3 uKam;uniform float uIzTepe;
out vec3 vP;
#ifndef SF_MAKRO
#define SF_MAKRO
uniform sampler2D tMakro;
#endif
uniform sampler2D tN,tAO,tMak;
`+Y+C+X,$=`precision highp float;precision highp sampler2DShadow;
in vec3 vP;out vec4 cikti;uniform vec4 uYama[8],uToz;uniform int uYamaN;uniform vec4 uHizV;uniform vec2 uHizO;uniform float uHizF,uKuzeyG;uniform sampler2D tN,tMak,tAO,tKaya1,tKaya2;uniform highp sampler2D tRota;
`+p+Q+C+X+`
vec2 bs2(sampler2D t,vec2 uv,float n){ // B-spline süzülmüş örnek (4 dokunuş)
  vec2 u=uv*n-.5,f=fract(u);u-=f;vec2 f2=f*f,f3=f2*f,g=1.-f;vec2 w0=g*g*g/6.,w1=(3.*f3-6.*f2+4.)/6.,w3=f3/6.,w2=1.-w0-w1-w3;
  vec2 s0=w0+w1,s1=w2+w3,o0=(u-.5+w1/s0)/n,o1=(u+1.5+w3/s1)/n;
  return (textureLod(t,vec2(o0.x,o0.y),0.).rg*s0.x+textureLod(t,vec2(o1.x,o0.y),0.).rg*s1.x)*s0.y+(textureLod(t,vec2(o0.x,o1.y),0.).rg*s0.x+textureLod(t,vec2(o1.x,o1.y),0.).rg*s1.x)*s1.y;}
// rota alanı: r=yanal mesafe, g=boyuna, ba=teğet.  4 komşu doğrusal uzatılıp harmanlanır
vec2 rM(ivec2 b){return (vec2(b)+.5)*4.-2048.;}
vec4 rotaOku(vec2 p){vec2 u=(p+2048.)*.25-.5;ivec2 b=ivec2(floor(u)),bn=ivec2(round(u));vec2 f=u-vec2(b);vec4 a=vec4(0.);float tw=0.;
  vec4 m=texelFetch(tRota,clamp(bn,ivec2(0),ivec2(1023)),0);vec2 dm=p-rM(bn);float ms=m.r+dot(dm,vec2(-m.a,m.b));
  for(int k=0;k<4;k++){ivec2 o=ivec2(k&1,k>>1);vec4 t=texelFetch(tRota,clamp(b+o,ivec2(0),ivec2(1023)),0);if(dot(t.ba,m.ba)<.8)continue;
    vec2 d=p-rM(b+o),ts=t.ba;float s=t.r+dot(d,vec2(-ts.y,ts.x)),g=t.g+dot(d,ts);if(abs(s-ms)>1.5)continue;vec2 w2=mix(1.-f,f,vec2(o));float w=w2.x*w2.y;a+=vec4(s,g,ts)*w;tw+=w;}
  return tw>0.?a/tw:vec4(0.);}
struct Kaya{float al;float h;vec3 n;};
void kayaTap(sampler2D t,vec2 uv,out float al,out float h,out vec2 s){vec4 q=texture(t,uv);al=q.r;h=q.g;s=(q.ba*255.-127.5)/127.5*1.6;}
Kaya kayaOku(vec3 P,vec3 N,float olc){ // düzlem ağırlıklı izdüşüm
  vec3 a=abs(N);float wx=pow(a.x,3.),wz=pow(a.z,3.),wy=pow(max(a.y-.35,0.),2.)*1.4;float t=wx+wz+wy+1e-4;wx/=t;wz/=t;wy/=t;Kaya k;k.al=0.;k.h=0.;vec3 g=vec3(0.);float al,h;vec2 s;
  if(wx>.05){kayaTap(tKaya1,vec2(P.z,-P.y)*olc,al,h,s);k.al+=al*wx;k.h+=h*wx;g+=vec3(0.,-s.y,s.x)*wx;}
  if(wz>.05){kayaTap(tKaya1,vec2(P.x+17.,-P.y)*olc,al,h,s);k.al+=al*wz;k.h+=h*wz;g+=vec3(s.x,-s.y,0.)*wz;}
  if(wy>.05){kayaTap(tKaya2,P.xz*olc*1.2,al,h,s);k.al+=al*wy;k.h+=h*wy;g+=vec3(s.x,0.,s.y)*wy;}
  k.n=g;return k;}
// katmanlı buzul duvarı: yatay yıllık katlar + kir bantları, dikey oluk/akıntı, yarı saydam kenar, kar rafları
vec3 buzDuvar(vec3 P,vec3 NG,vec3 V,vec2 egim,float golge,float ao,float uz,float dz){
  vec2 nh=normalize(-egim+1e-5);vec2 a=nh*nh;a*=a;a/=a.x+a.y;bool X=a.x>a.y;vec2 q=X?vec2(P.z,P.y):vec2(P.x+31.,P.y);vec3 tu=X?vec3(0.,0.,1.):vec3(1.,0.,0.);
  float l=clamp(log2(max(uz,8.)/38.),0.,5.),e=mix(.34,2.4,clamp(uz/220.,0.,1.));float k0=duvKab(q,l),kx=duvKab(q+vec2(e,0.),l),ky=duvKab(q+vec2(0.,e),l);
  vec2 gr=vec2(kx-k0,ky-k0)/e;vec4 t1=texture(tKaya1,q*vec2(.21,-.16)),t2=texture(tKaya1,q*vec2(.047,-.031)+.3);vec2 d1=(t1.ba*255.-127.5)/127.5*1.6*(1.-smoothstep(30.,120.,uz)),d2=(t2.ba*255.-127.5)/127.5*1.6;
  vec3 N=normalize(NG-tu*(gr.x*.92+d1.x*.17+d2.x*.36)-vec3(0.,1.,0.)*(gr.y*.7-d1.y*.15-d2.y*.30));
  // katlar: geniş yıllık bantlar + seyrek kir çizgileri
  float eg=textureLod(tMakro,vec2(q.x*.0046,.37),1.).r*14.+textureLod(tMakro,vec2(q.x*.021,.71),1.).b*2.6;float y=P.y+eg+.06*q.x;
  float kb=textureLod(tMakro,vec2(.137,y*.0082),max(l-1.,0.)).b,ince=texture(tMakro,vec2(q.x*.0031,y*.046)).b;
  float kir=smoothstep(.66,.76,kb)*(.45+.55*ince)+.28*smoothstep(.72,.80,ince);
  float kab=smoothstep(.40,.24,kb)*.75;                                                                        // hava kabarcıklı beyaz kat
  float oy=clamp(.50-k0*.50,0.,1.),kal=clamp(oy*.62+(t2.r-.5)*.40+(1.-ao)*.50+(dz-.5)*.9+(textureLod(tMakro,q*vec2(.0063,.0040),1.).r-.5)*.8,0.,1.);   // ışığın geçtiği buz kalınlığı
  vec3 bc=mix(vec3(.55,.69,.76),vec3(.22,.44,.59),smoothstep(.06,.56,kal));bc=mix(bc,vec3(.045,.20,.36),smoothstep(.58,1.,kal));
  bc=mix(bc,vec3(.80,.86,.89),clamp(kab,0.,1.)*.70);bc=mix(bc,vec3(.150,.152,.150),clamp(kir,0.,1.)*.62);bc*=.74+.50*t1.r;
  float cw=textureLod(tMakro,vec2(q.x*.0041,q.y*.0105),1.).b,cv=textureLod(tMakro,q*vec2(.031,.043)+.2,1.).r,cx=q.x*.085+(cw-.5)*2.3+(cv-.5)*.55,ch=fract(sin(floor(cx)*127.1)*43758.5453),cg=(.035+.24*smoothstep(.45,.8,cw)*cv)*step(.38,ch),cp=uz*.0011,cd=abs(fract(cx)-.3-.4*ch)/.085;   // derin düşey çatlaklar
  float cat=smoothstep(cg+cp,cg*.25,cd)*clamp(cg/(cp+.02),0.,1.);bc=mix(bc,vec3(.016,.105,.20),cat*.85);
  float nl=dot(N,uGunesYon),ger=pow(max(dot(-V,uGunesYon),0.),2.5);vec3 E=uGunesRenk*golge;
  vec3 c=bc*(.3183*E*(max(nl,0.)*.80+.16+smoothstep(-.7,.4,nl)*.14));
  c+=bc*golgeIsik(normalize(N+vec3(0.,.22,0.)))*mix(.62,1.12,ao)*(1.-.42*oy);
  c+=vec3(.030,.105,.185)*(.35+1.1*oy*oy)*(golgeIsik(vec3(0.,1.,0.)).g*.62+uGunesRenk.g*ufukGolge(P+vec3(0.,14.,0.))*.055)*(1.-.75*clamp(kir,0.,1.));  // içten gelen mavi ışıma + karşı duvar sekmesi
  float kn=smoothstep(.12,.62,k0)*(1.-kir);c+=vec3(.50,.78,.90)*kn*(E*.055*(ger*3.+.35)+golgeIsik(NG)*.13);                                       // yarı saydam kenar
  float nv=max(dot(N,V),0.),fr=.025+.55*pow(1.-nv,5.);vec3 R=reflect(-V,N),H=normalize(uGunesYon+V);float nhh=max(dot(N,H),0.);
  c+=golgeIsik(normalize(vec3(R.x,max(R.y,.05),R.z)))*fr*1.25+E*(pow(nhh,160.)*1.5+pow(nhh,26.)*.10)*(1.-kir*.8);
  // raflarda ve basamak üstlerinde kar
  float raf=smoothstep(.60,.80,NG.y+clamp(-gr.y,0.,1.)*.24+(t2.g-.5)*.30+(ince-.5)*.16);vec3 kr=vec3(.92,.945,.965)*(.3183*E*karDif(dot(normalize(NG+vec3(0.,.5,0.)),uGunesYon),2.)+golgeIsik(normalize(NG+vec3(0.,.8,0.)))*cokluAO(ao,vec3(.9)));
  c=mix(c,kr,raf);return c+bc*(fenerIsik(P,N)+koyIsik(P));}
void main(){
  vec3 P=vP;
#ifndef YAMA
  for(int i=0;i<uYamaN;i++){if(distance(P.xz,uYama[i].xy)<uYama[i].z-.22)discard;}
#ifndef TOZ
  if(uToz.w>0.){vec2 q=abs(P.xz-uToz.xy);if(max(q.x,q.y)<uToz.z-.10)discard;}
#endif
#endif
  vec3 Vv=cameraPosition-P;float uz=length(Vv);vec3 V=Vv/uz;vec2 uvD=(P.xz+2049.)/4096.;
  vec2 dx=dFdx(P.xz),dz=dFdy(P.xz);float ayak=sqrt(max(min(dot(dx,dx),dot(dz,dz)),1e-9)),ayakB=sqrt(max(max(dot(dx,dx),dot(dz,dz)),1e-9));
  vec2 egim;
#ifdef YAMA
  egim=vEgim;
#else
  
#ifdef HAFIF
  egim=uz<60.?bs2(tN,uvD,2048.):texture(tN,uvD).rg;
#else
  egim=uz<260.?bs2(tN,uvD,2048.):texture(tN,uvD).rg;
#endif

#endif
  vec4 mk=texture(tMak,uvD);vec2 aob=texture(tAO,uvD).rg;float ao=aob.r;float pist=mk.r,orman=mk.g,derin=mk.b,kaya=mk.a;
  vec4 mm=texture(tMakro,P.xz/413.);vec4 mm2=texture(tMakro,P.zx/71.+.37);
#ifdef YAMA
  pist=max(pist,vPist);kaya*=1.-vPist;
#endif
  vec3 NG=normalize(vec3(-egim.x,1.,-egim.y));
  float egB=length(egim);
  {float kB=textureLod(tMak,uvD,2.8).a;if(kB>.015&&kB<.985){float nz=(texture(tMakro,vec2(P.x-P.z,P.y*.7)/27.).b-.5)*1.5+(texture(tMakro,P.zx/61.).r-.5)*1.1;kaya=clamp(kaya*.40+kB*.60+nz*2.6*kB*(1.-kB),0.,1.)*smoothstep(.02,.12,max(kaya,kB));}}   // kaya sınırı düz çizgi değil, girintili
  // --- ayrıntı eğimleri (rüzgâr +x)
  float acik=smoothstep(.80,.95,ao)*.75+.25;float yuks=smoothstep(300.,1100.,P.y);float tzl=(1.-min(1.,pist*1.6))*(1.-kaya)*(1.-.3*orman);   // el değmemiş toz kar
  float sasG=mix(.45,1.5,acik*mm.b)*(.55+.6*yuks)*(1.-.64*pist)*(1.-.55*orman)*(1.-.80*smoothstep(700.,2300.,uz));   // haritadan bakınca rüzgâr deseni tekrarı seçilmez
  vec2 r1=P.xz*mat2(.985,-.174,.174,.985);
  vec4 k2=texture(tKar1,r1/26.),k3=texture(tKar1,r1.yx*vec2(1.,-1.)/109.+.21);
  vec2 sas=((k2.ba*255.-127.5)/127.5*.8);sas=vec2(sas.x*.985+sas.y*.174,-sas.x*.174+sas.y*.985);
  vec2 dr=((k3.ba*255.-127.5)/127.5*.8);dr=vec2(-dr.y,dr.x);
  vec2 sD=sas*sasG*(1.25-.55*tzl)+dr*(1.15-.75*pist)*(.6+.8*mm2.r);
  {float uk=smoothstep(45.,240.,uz)*(1.-.5*pist);if(uk>0.){vec2 d5=(texture(tKar1,r1.yx*vec2(1.,-1.)/433.+.6).ba*255.-127.5)/127.5*.8;sD+=vec2(-d5.y,d5.x)*uk*.85*(1.-.6*orman);}}   // uzakta okunan geniş rüzgâr sırtları
  if(uz>14.&&uz<420.){vec4 k4=texture(tKar1,P.zx*vec2(1.,-1.)/6.3+.43);sD+=(k4.gr*255.-127.5)/127.5*vec2(.5,-.5)*smoothstep(14.,50.,uz)*smoothstep(420.,160.,uz)*(1.-.45*pist)*.62;}   // orta uzaklık: ince yüzey dokusu
  {float q=length(sD)*mix(1.05,1.75,smoothstep(.35,.9,egB));sD/=1.+q*q*.55;}                     // derin oluklar yumuşar: yamaçta mavi solucan izi kalmaz
  float oyuk=(texture(tMakro,r1/26.).g-.5)*sasG*mix(1.,.55,smoothstep(.35,.9,egB));
  float yakin=1.-smoothstep(9.,42.,uz);
  if(yakin>0.){vec4 k1=texture(tKar1,P.xz/2.4);vec2 tn=(k1.rg*255.-127.5)/127.5*.55;vec4 k1b=texture(tKar1,P.zx*vec2(.31,-.31)+.13);tn=tn*.75+(k1b.gr*255.-127.5)/127.5*vec2(.55,-.55)*.5;
    if(uz<7.){vec4 kc=texture(tKar1,P.xz*mat2(.8,.6,-.6,.8)/.47);tn+=(kc.rg*255.-127.5)/127.5*.42*(1.-smoothstep(3.,7.,uz));}
    sD+=tn*yakin*mix(.62,.36,pist)*(.6+.7*derin)*(1.-.66*tzl);
    if(tzl>.05){vec2 yp=P.xz/15.+.3;float y0=texture(tMakro,yp).b,e=.45;sD+=vec2(texture(tMakro,yp+vec2(e/15.,0.)).b-y0,texture(tMakro,yp+vec2(0.,e/15.)).b-y0)/e*.17*tzl*yakin;}}   // yumuşak kar yastıkları
  // --- tarak izi
  float fitilG=0.;
#ifdef YAMA
  const bool FITIL=false;   // rampa/iniş yamasında tarak yok: eğri yüzeyde örgüye dönüyordu
#else
  const bool FITIL=true;
#endif
  if(FITIL&&pist>.02&&uz<600.){vec4 rt=rotaOku(P.xz);if(dot(rt.ba,rt.ba)>.1){
    vec2 tg=normalize(rt.ba),yn=vec2(-tg.y,tg.x);float b=rt.g;
        float s=rt.r+1.3*sin(b*.0171+1.)+.62*sin(b*.0437)+.16*sin(b*.131+rt.r*.21);                                   // makine çizgisi hafifçe gezer
    float PW=4.9,pn=floor(s/PW),kn=h21(vec2(pn+40.,3.)),ps=s-(pn+.5)*PW;
    float per=.046,fw=length(vec2(dot(dx,yn),dot(dz,yn)))/per;float c=cos(6.2832*s/per);
    float ort=texture(tMakro,vec2(b*.012,pn*.23+s*.01)).b;float toz=smoothstep(.34,.66,ort),kir=texture(tMakro,P.xz/2.7).b*.6+texture(tMakro,P.zx/.83+.4).r*.4;     // üstüne savrulmuş toz kar
    float g=pist*(1.-.86*toz)*mix(.35,1.,smoothstep(.36,.60,kir))*(1.-smoothstep(.10,.28,fw))*(1.-smoothstep(26.,60.,uz)*.6);
    float sl=(sin(6.2832*s/per)+.35*sin(12.566*s/per))*.24*g;
    float kd=PW*.5-abs(ps),en=mix(.07,.19,texture(tMakro,vec2(b*.05,pn*.37+.1)).r),var=smoothstep(.30,.62,texture(tMakro,vec2(b*.019,pn*.41+.6)).b);
    float ex=kd/en;float dik=sign(ps)*ex*exp(-ex*ex)*.34*pist*var*(1.-.6*toz)*(1.-smoothstep(.10,.45,ayakB)); // yumuşak, kırık bindirme seti
    dik+=(kn-.5)*.022*pist;
    float ti=(texture(tMakro,vec2(b*.05,s*.012)).b-.5)*.045;
    // eski kayak izleri: iki paralel çizgi, geniş kıvrımlar
    vec2 es=vec2(0.);float esk=0.;
    if(ayakB<.35)for(int k=0;k<ESKIIZ;k++){float fk=float(k),bl=floor(b/310.+fk*.37),r1=h21(vec2(bl,fk*7.+1.)),r2=h21(vec2(bl+3.,fk*5.+2.)),r3=h21(vec2(bl+9.,fk*3.));if(r3<.25)continue;
      float la=mix(26.,58.,r1),A=mix(1.2,6.5,r2),ph=6.2832*r3+b*6.2832/la,yk=(r1-.5)*20.+A*sin(ph)+.5*sin(b*.21+fk),eg=A*6.2832/la*cos(ph);float d=(rt.r-yk)/sqrt(1.+eg*eg);float x=abs(d)-.16-.05*sin(ph*2.);float w=.035+ayakB*.7;float e=x/w;
      float gu=exp(-e*e)*smoothstep(0.,.12,fract(b/310.+fk*.37))*smoothstep(1.,.88,fract(b/310.+fk*.37))*min(1.,.035/w*1.6);es+=normalize(yn-tg*eg)*(sign(d)*e*gu*(.55+.35*r2));esk+=gu;}
    es*=pist;sD+=yn*(sl*(1.-min(esk,1.)*.8)+dik)+tg*ti*pist+es;fitilG=pist*(kn-.5);
    oyuk+=c*.10*g-esk*.25*pist;}}
  // --- kayak izi
  float sik=pist*.75,izD=0.,izAO=0.,izG=1.,izK=0.;
  {float w0=izW(P.xz,uIz0);vec4 t=vec4(0.);vec2 g=vec2(0.);
   if(w0>0.&&uz<70.){float e=max(uIzT.x,ayak*.7);vec2 p=P.xz;float h0=izYuk(izOku0(p));
#ifdef TOZ
     const float PLK=0.;
#else
     const float PLK=1.;
#endif
     if(PLK>0.&&uz<32.&&h0!=0.){float cv=max(dot(V,NG),.22);p+=V.xz*clamp(h0/cv,-.35,.2);h0=izYuk(izOku0(p));p=P.xz+V.xz*clamp(h0/cv,-.35,.2);h0=izYuk(izOku0(p)); // iki adım paralaks
     }
     t=izOku0(p);g=vec2(izYuk(izOku0(p+vec2(e,0.)))-izYuk(izOku0(p-vec2(e,0.))),izYuk(izOku0(p+vec2(0.,e)))-izYuk(izOku0(p-vec2(0.,e))))/(2.*e);
     if(uz<32.){vec2 ls=uGunesYon.xz/max(length(uGunesYon.xz),1e-3);float yg=max((uGunesYon.y-dot(egim,uGunesYon.xz))/max(length(uGunesYon.xz),1e-3),.03),sh=0.;
#ifdef TOZ
     for(int i=1;i<=7;i++){float q=.021*float(i)*float(i)+.03;
#else
     for(int i=1;i<=3;i++){float q=.035*float(i)*float(i)*.55+.02;
#endif
     sh=max(sh,smoothstep(0.,.018,izYuk(izOku0(p+ls*q))-h0-yg*q));}izG=1.-.88*sh*w0*(1.-smoothstep(20.,32.,uz));}} // çukurun kendi gölgesi
   float w1=izW(P.xz,uIz1)*(1.-w0*(1.-smoothstep(45.,70.,uz)));if(w1>0.){float e=max(uIzT.y,ayak*.7);vec4 t1=izOku1(P.xz);vec2 g1=vec2(izYuk(izOku1(P.xz+vec2(e,0.)))-izYuk(izOku1(P.xz-vec2(e,0.))),izYuk(izOku1(P.xz+vec2(0.,e)))-izYuk(izOku1(P.xz-vec2(0.,e))))/(2.*e);
     t=mix(t,t1,w1);g=mix(g,g1,w1);}
   if(t.r+t.g>.004){float kp=clamp(t.r*4.,0.,1.);sD=mix(sD,sD*.12,kp)+clamp(g,-3.2,3.2);oyuk*=1.-.85*kp;fitilG*=1.-kp;sik=max(sik,kp*.85);izD=t.r*.40;izAO=smoothstep(0.,.16,izD);izK=clamp(max(t.r*3.,t.g*2.2),0.,1.);sD+=(texture(tKar1,P.xz/1.1).rg-.5)*.5*clamp(t.g*3.,0.,1.)+(texture(tKar1,P.zx/.83).rg-.5)*.55*smoothstep(.10,.45,t.r);}}
  float dik=smoothstep(.90,1.40,egB);vec2 sT=egim+sD*(1.+egB*.35)*(1.-dik);
  vec3 Nk=normalize(vec3(-sT.x,1.,-sT.y));
  if(dik>0.){bool ax=abs(egim.x)>abs(egim.y);vec2 q=ax?P.zy:P.xy;vec4 a=texture(tKar1,q/2.4),b=texture(tKar1,q.yx/19.);vec2 s=(a.rg*255.-127.5)/127.5*.45*(1.-smoothstep(9.,42.,uz))+(b.ab*255.-127.5)/127.5*1.15+(texture(tKar1,q.yx/67.+.3).ab*255.-127.5)/127.5*.75; // dik yüz: yan izdüşüm
    Nk=normalize(mix(Nk,normalize(NG+(ax?vec3(0.,-s.y,-s.x):vec3(-s.x,-s.y,0.))),dik));}
  // --- kaya / kar örtüsü
  float km=0.;vec3 renkK=vec3(0.),NkY=NG;Kaya ky;ky.al=0.;ky.h=0.;ky.n=vec3(0.);
  float kanY=smoothstep(.02,.16,textureLod(tAO,uvD,4.5).g);float dikK=smoothstep(.95,1.75,egB)*(1.-pist)*(1.-smoothstep(.02,.2,aob.g));float kD=kaya+dikK*((mm2.b-.5)*1.25+(texture(tMakro,vec2(P.x+P.z,P.y*.45)/53.).r-.5)*1.15+.24)+(mm2.b-.5)*.30*step(.02,kaya)-kanY*step(.02,kaya)*smoothstep(.44,.60,texture(tMakro,P.xz/163.+.6).b+(mm2.r-.5)*.3)*.95;   // kanyon dibindeki koyu bant yer yer karla örtülü
  if(kD>.05){ky=kayaOku(P,NG,.173);if(uz>14.){Kaya k4=kayaOku(P*vec3(1.,1.15,1.)+9.,NG,.027);float w=smoothstep(14.,60.,uz)*.75;ky.al=mix(ky.al,k4.al,w);ky.h=mix(ky.h,k4.h,w);ky.n=mix(ky.n,k4.n*1.2,w);}
    NkY=normalize(NG-ky.n*.9+NG*dot(ky.n,NG)*.9);
    float ust=NkY.y;float kar=smoothstep(.50,.86,ust+(mm2.r-.5)*.22+(.5-ky.h)*.42);
    km=smoothstep(.30,.62,kD+(ky.h-.55)*.55)*(1.-kar*.96);km*=1.-pist;
    float bant=texture(tMakro,vec2(P.y*.013+mm.r*.5,P.x*.0009+P.z*.0007)).b;
    vec3 k1=mix(vec3(.080,.082,.088),vec3(.205,.200,.195),bant);k1=mix(k1,vec3(.17,.140,.112),smoothstep(.55,.85,mm2.b)*.42);
    renkK=k1*pow(ky.al*1.35,2.6)*2.2*(.35+.85*ky.h);}
  // --- uzak orman gölgesi (kaskad dışında)
  float ormanG=1.;
  {vec2 go=normalize(uGunesYon.xz)*min(9./max(uGunesYon.y/length(uGunesYon.xz),.12),46.);vec2 uo=go/4096.;float a=textureLod(tMak,uvD+uo*.45,1.).g+textureLod(tMak,uvD+uo,1.5).g;ormanG=1.-.62*smoothstep(.25,1.5,a)*smoothstep(110.,260.,uz)*(1.-.75*smoothstep(260.,700.,uz));}
  float golge=ufukGolge(P);if(golge>.001)golge*=yakinGolge(P,NG);golge*=ormanG*izG;
  ao*=1.-.42*smoothstep(.02,.34,textureLod(tAO,uvD,2.5).g)*(1.-smoothstep(.3,.6,aob.g))*smoothstep(1.2,.5,egB);   // duvar dibi teması
  float aoK=ao*(1.-.38*orman)*(1.-izAO*.45)*(1.+oyuk*.55);
  vec3 alb=mix(vec3(.925,.945,.965),vec3(.955,.965,.975),mm.r)*(1.-.035*sik)-vec3(.05,.03,.008)*sik*.6;alb*=1.+oyuk*.24+fitilG*.05+(mm2.b-.5)*.13+(texture(tMakro,P.xz/23.).r-.5)*.060*(1.-smoothstep(90.,320.,uz));
  alb=mix(alb,alb*vec3(.86,.93,1.),izAO*.55);
  alb=mix(alb,alb*vec3(.90,.885,.86),orman*.35*mm2.b);
  float uzO=smoothstep(140.,560.,uz);
  vec3 c=karIsikla(P,Nk,NG,V,alb,clamp(aoK,0.,1.),golge,derin,ayak,mix(.55,1.5,max(mm.b*acik,pist*.6)));
  c+=alb*vec3(.030,.105,.20)*izAO*(uGunesRenk.g*.10*ufukGolge(P)+.12*golgeIsik(NG).g)*(1.-golge*.6);   // kar içinden mavi ışıma
  if(izK>0.){float ay=smoothstep(0.,.22,dot(Nk,uGunesYon))*golge;c*=mix(vec3(1.),vec3(.78,.94,1.20),izK*(1.-ay)*.9);}   // hendeğin ışık almayan yüzü mavi kalır
  if(km>.003){vec3 L=uGunesYon;float nl=max(dot(NkY,L),0.);vec3 H=normalize(L+V);float sp=pow(max(dot(NkY,H),0.),24.)*.05;
    vec3 k=renkK*(.3183*uGunesRenk*golge*nl+golgeIsik(NkY)*ao*(.5+.6*ky.h))+uGunesRenk*golge*nl*sp*.5+renkK*fenerIsik(P,NkY);
    c=mix(c,k,km);}
  if(orman>.02&&uzO>0.){c=ormanZemin(c,orman,NG,uGunesRenk*golge,ao,mm2.r,.80*uzO,uzO);}
  if(uKuzeyG>0.){vec3 yr=reflect(-V,normalize(NG+Nk*.35));yr.y=max(yr.y,.05);float kn=1.-max(dot(NG,V),0.);float ka=atan(yr.x*.367-yr.z*.93,-yr.x*.93-yr.z*.367);vec3 kz=mix(vec3(.10,1.,.46),vec3(.62,.34,.95),smoothstep(.05,.75,yr.y+.18*sin(ka*4.3+uZaman*.07)))*(.55+.45*sin(ka*2.1+uZaman*.06)*sin(ka*3.7-uZaman*.04));c+=alb*uKuzeyG*kz*(.005+.036*kn*kn*kn*kn)*ao;} // karda sönük kuzey ışığı
  { float bzM=smoothstep(.22,.62,aob.g+(mm2.b-.5)*.30),bzD=.5;
#ifdef YAMA
  bzM=max(bzM,vBuz.x);bzD=vBuz.x>.01?clamp(vBuz.y,0.,1.):.5;
#endif
  if(bzM>.01)c=mix(c,buzDuvar(P,NG,V,egim,golge,ao,uz,bzD),bzM*(1.-pist));}
  // hız çizgileri: pist yüzeyinde kayana göre geriye akan ince toz
  if(uHizF>.01&&uz<46.){vec2 hd=uHizV.xy,pr=P.xz-uHizO;float u=dot(pr,hd)+uHizV.w,v=dot(pr,vec2(-hd.y,hd.x));float sf=0.;vec2 dg=vec2(0.);
    for(int k=0;k<2;k++){float ge=k==0?.07:.24,L=k==0?3.4:8.;float vi=floor(v/ge),h=h21(vec2(vi+500.,float(k)*7.+3.)),x=fract(v/ge)-.5,q=u*(1.+.35*h)/L+h*17.,qi=floor(q),qf=fract(q);float vr=step(.80-.34*uHizF,h21(vec2(qi+99.,vi+float(k)*31.+700.)));
      float w=clamp(ayak/ge,0.,1.);float ce=exp(-x*x*mix(26.,5.,w))*mix(1.,.45,w),g=vr*ce*smoothstep(0.,.10,qf)*smoothstep(1.,.35,qf);sf+=g*(k==0?1.:.55);dg.x+=g*sign(x)*abs(x);}
    sf*=uHizF*smoothstep(46.,12.,uz)*smoothstep(.8,2.2,uz);c=mix(c,c*vec3(.66,.72,.82),clamp(dg.x*3.*uHizF,0.,1.)*smoothstep(46.,14.,uz));c=mix(c,uGunesRenk*golge*.36+shIsik(vec3(0.,1.,0.))*1.02,clamp(sf*.62,0.,.75));}
  // yerde akan kar savruntusu
  if(uRuzgar.y>.05&&uz<240.){vec2 w=P.xz*mat2(.963,.27,-.27,.963);float t=uZaman*(2.2+7.*uRuzgar.y);float s1=texture(tMakro,vec2((w.x-t)*.011,w.y*.085)).b,s2=texture(tMakro,vec2((w.x-t*1.35)*.031,w.y*.21+.4)).a;
    float sv=smoothstep(.62-.22*uRuzgar.y,.95,s1*.6+s2*.5)*(.25+.75*uRuzgar.y)*smoothstep(240.,60.,uz)*(1.-orman*.8)*smoothstep(-.1,.6,mix(yuks,1.,uRuzgar.y));
    c*=1.-.16*uRuzgar.y*smoothstep(.35,.7,s2);c=mix(c,(uGunesRenk*golge*.20+shIsik(vec3(0.,1.,0.))*1.05),sv*mix(.5,.8,uRuzgar.y));}
  c=sisUygula(c,P);
  cikti=vec4(c,1.);
}`,de=ue+`
void main(){
  float s=ayT.z;vec2 g=position.xz;vec2 xz=ayT.xy+g*s;
  float h=taban(xz),d=distance(vec3(xz.x,h,xz.y),uKam);
  float m=smoothstep(.72,.98,d/(uK*2.*s)); // geomorf: bir üst düzeye kay
  if(m>0.){vec2 fr=fract(g*(IZG*.5))*(2./IZG);xz=ayT.xy+(g-fr*m)*s;h=taban(xz);}
  // iz geometriyi oynatmaz: ağ aralığı (12,5 cm) izden (9 cm) kaba, zikzak yapıyordu; kabartma parça gölgelendiricide
  vec3 ofs=vec3(0.);
#ifndef HAFIF
  if(s<=16.){vec2 uv=(xz+2049.)/4096.;float bz=textureLod(tAO,uv,1.).g,ky=textureLod(tMak,uv,1.).a*.8;float w=max(bz,ky);w=max(w,.42);if(w>.12){vec2 e=textureLod(tN,uv,1.).rg;float el=length(e),f=smoothstep(.12,.55,w)*smoothstep(.9,1.7,el)*(1.-smoothstep(48.,84.,d));
    if(f>.001){vec2 nh=-e/el,a=nh*nh;a*=a;a/=a.x+a.y;float k=0.;if(a.x>.03)k+=a.x*duvKab(vec2(xz.y,h),0.);if(a.y>.03)k+=a.y*duvKab(vec2(xz.x+31.,h),0.);k=min(k,.55)*(s<=4.?1.:s<=8.?.6:.22);ofs.xz=nh*k*f;}}}
#endif
  vP=vec3(xz.x,h,xz.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP+ofs,1.);
}`,et=class{constructor(e,t,n,r){this.r=e,this.arazi=t,this.kalite=n;let c=this.G={dusuk:16,dengeli:24,yuksek:32,ultra:32}[n.ad]||32;this.K={dusuk:2.35,dengeli:2.7,yuksek:1.9,ultra:2.8}[n.ad]||3.4,this.enAz={dusuk:8,dengeli:4,yuksek:4,ultra:4}[n.ad]||4;let f=new b(t.h,k,k,O,D);f.minFilter=f.magFilter=Z,f.needsUpdate=!0,this.tY=f;let W=new i(k,k,{type:u,format:te,depthBuffer:!1,generateMipmaps:!0,minFilter:o,magFilter:V,anisotropy:8}),y=m(Y+`void main(){ivec2 p=ivec2(gl_FragCoord.xy);int i=p.x,j=p.y;vec3 a=vec3(1.,4.,1.)/6.;vec2 g=vec2(0.);for(int k=-1;k<=1;k++){g.x+=a[k+1]*(yT(i+1,j+k)-yT(i-1,j+k));g.y+=a[k+1]*(yT(i+k,j+1)-yT(i+k,j-1));}cikti=vec4(g*.25,0.,1.);}`,{tY:{value:f}});J(e,y,W),e.setRenderTarget(null),L.tN.value=W.texture,y.dispose();let g=new b(t.mk,k,k,T,_);g.generateMipmaps=!0,g.minFilter=o,g.magFilter=V,g.anisotropy=4,g.needsUpdate=!0,L.tMak.value=g,this.tRota=this._rota();let S=c+1,h=new Float32Array(S*S*3),w=new Uint16Array(c*c*6),E=0;for(let e=0;e<S;e++)for(let t=0;t<S;t++)h[E++]=t/c,h[E++]=0,h[E++]=e/c;E=0;for(let e=0;e<c;e++)for(let t=0;t<c;t++){let n=e*S+t;t+e&1?w.set([n,n+S,n+1,n+1,n+S,n+S+1],E):w.set([n,n+S,n+S+1,n,n+S+1,n+1],E),E+=6}let F=this.g=new s;F.setAttribute(`position`,new j(h,3)),F.setIndex(new j(w,1)),this.enCok=1400,this.ayT=new a(new Float32Array(this.enCok*4),4),this.ayT.setUsage(ne),F.setAttribute(`ayT`,this.ayT),F.instanceCount=0;let I=new b(new Uint8Array([0,0,0,0]),1,1);I.needsUpdate=!0,this.u={tY:{value:f},tRota:{value:this.tRota},tKar1:{value:r.kar1},tKaya1:{value:r.kaya1},tKaya2:{value:r.kaya2},uK:{value:this.K},uKam:{value:new N},uYama:{value:Array.from({length:8},()=>new M)},tIz0:{value:I},tIz1:{value:I},uIz0:{value:new M(1e9,1e9,1,1)},uIz1:{value:new M(1e9,1e9,1,1)},uIzTepe:{value:0},uIzT:{value:new d(.03,.12)},uYamaN:{value:0},uToz:{value:new M(0,0,7,0)}},this.mat=new x({glslVersion:A,uniforms:this.u,defines:this.def={IZG:c+`.`,ESKIIZ:n.ad===`dusuk`?2:4,...n.ad===`dusuk`?{HAFIF:1}:{}},vertexShader:de,fragmentShader:$}),this.mesh=new q(F,this.mat),this.mesh.frustumCulled=!1,this.mesh.renderOrder=5,this.mesh.name=`yer`,this._enazcok(),this.fr=new ee,this.pm=new l,this.kutu=new v,this.yamalar=[]}_rota(){let e=1024,t=new Float32Array(e*e*4),n=t.gen=new Float32Array(e*e),r=new Float32Array(e*e).fill(1e9),i=this.arazi;for(let a of[`kuzey`,`orman`,`kanyon`,`zirve`]){let o=i.rotalar[a];for(let s=0;s<o.uzunluk;s+=2.2){let c=i.genislik?i.genislik(a,s):o.genislik,l=c/2+14,u=o.konum(s),d=Math.floor((u.x-l+2048)/4),f=Math.ceil((u.x+l+2048)/4),V=Math.floor((u.z-l+2048)/4),W=Math.ceil((u.z+l+2048)/4);for(let i=Math.max(0,V);i<=Math.min(1023,W);i++)for(let a=Math.max(0,d);a<=Math.min(1023,f);a++){let o=(a+.5)*4-2048-u.x,d=(i+.5)*4-2048-u.z,f=o*u.tx+d*u.tz,V=-o*u.tz+d*u.tx;if(Math.abs(f)>2.4)continue;let W=i*e+a,Z=Math.abs(V)/(c*.5)+Math.abs(f)*.004;if(Z<r[W]&&Math.abs(V)<l){r[W]=Z,n[W]=c/2;let e=W*4;t[e]=V,t[e+1]=s+f,t[e+2]=u.tx,t[e+3]=u.tz}}}}let a=new b(t,e,e,T,D);return a.minFilter=a.magFilter=Z,a.needsUpdate=!0,a}_enazcok(){let e=this.arazi.h,t=k/4,n=new Float32Array(t*t),r=new Float32Array(t*t);for(let i=0;i<t;i++)for(let a=0;a<t;a++){let o=1e9,s=-1e9;for(let t=-1;t<=5;t++)for(let n=-1;n<=5;n+=2){let r=e[Math.min(k-1,Math.max(0,i*4+t))*k+Math.min(k-1,Math.max(0,a*4+n))];r<o&&(o=r),r>s&&(s=r)}n[i*t+a]=o-1,r[i*t+a]=s+1.5}for(this.pir=[{n:t,mn:n,mx:r}];t>1;){let e=t/2,i=new Float32Array(e*e),a=new Float32Array(e*e);for(let o=0;o<e;o++)for(let s=0;s<e;s++){let c=2*o*t+2*s;i[o*e+s]=Math.min(n[c],n[c+1],n[c+t],n[c+t+1]),a[o*e+s]=Math.max(r[c],r[c+1],r[c+t],r[c+t+1])}this.pir.push({n:e,mn:i,mx:a}),t=e,n=i,r=a}}sec(e){this.pm.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this.fr.setFromProjectionMatrix(this.pm,f,e.reversedDepth);let t=this.u.uKam.value.copy(e.position),n=this.ayT.array,r=this.K,i=this.kutu,a=this.pir,o=this.enAz,s=0,c=a.length-1,l=(e,u,d)=>{let f=Math.max(0,Math.min(c,Math.round(Math.log2(d/8)))),V=a[f],W=8*2**f,Z=Math.min(V.n-1,Math.floor((e+E)/W)),b=Math.min(V.n-1,Math.floor((u+E)/W))*V.n+Z,_=V.mn[b],v=V.mx[b];if(i.min.set(e,_,u),i.max.set(e+d,v,u+d),this.fr.intersectsBox(i)){if(d>o){let n=Math.max(e-t.x,0,t.x-e-d),i=Math.max(u-t.z,0,t.z-u-d),a=Math.max(_-t.y,0,t.y-v);if(n*n+a*a+i*i<r*r*d*d){let t=d/2;l(e,u,t),l(e+t,u,t),l(e,u+t,t),l(e+t,u+t,t);return}}if(s<this.enCok){let t=s*4;n[t]=e,n[t+1]=u,n[t+2]=d,s++}}};l(-E,-E,2*E),this.g.instanceCount=s,this.ayT.clearUpdateRanges(),this.ayT.addUpdateRange(0,s*4),this.ayT.needsUpdate=!0,this.sayi=s;let u=this.u.uYama.value;if(this.u.uYamaN.value=0,this.yamalar.length){let e=this.yamalar;for(let n of e)n.uz=Math.hypot(n.x-t.x,n.z-t.z);e.sort((e,t)=>e.uz-t.uz);for(let t=0;t<e.length;t++){let n=t<8&&e[t].uz<420;if(e[t].mesh.visible=n,n){let n=e[t].uz-e[t].r;e[t].mesh.geometry=e[t].G[n<24?0:n<95?1:2],e[t].go.visible=n<70}n&&(u[t].set(e[t].x,e[t].z,e[t].r-.12,0),this.u.uYamaN.value=t+1)}}}ucgen(){return this.sayi*this.G*this.G*2}yamaEkle({x:e,z:t,r:n,adim:r=.25}){let i=this.arazi,a=2*Math.ceil(Math.min(200,2*n/r)/4)*2,o=2*n/a,s=a+1,l=new Float32Array(s*s*3),u=new Float32Array(s*s*2),d=new Float32Array(s*s*2),f=new Float32Array(s*s),V=(e,t)=>i.yukseklik(e,t),W=i.ekler.filter(r=>r.buz&&Math.hypot(r.x-e,r.z-t)<r.r+n);for(let r=0;r<s;r++)for(let a=0;a<s;a++){let c=e-n+a*o,Z=t-n+r*o,b=c-e,_=Z-t,v=Math.hypot(b,_),y=r*s+a;v>n-.001&&v<n+o*1.5&&(c=e+b/v*n,Z=t+_/v*n);let g=V(c,Z),x=i.taban(c,Z);l[y*3]=c,l[y*3+1]=g,l[y*3+2]=Z,u[y*2]=(V(c+.12,Z)-V(c-.12,Z))/.24,u[y*2+1]=(V(c,Z+.12)-V(c,Z-.12))/.24,f[y]=Math.min(1,Math.abs(g-x)*4);let S=0;for(let e of W)Math.hypot(c-e.x,Z-e.z)<e.r&&(S=Math.max(S,e.buz(c,Z)||0));d[y*2]=S,d[y*2+1]=Math.max(0,Math.min(1,(x-g)/9))}let Z=this.yamalar.filter(r=>Math.hypot(r.x-e,r.z-t)<r.r+n),b=(e,t)=>{for(let n of Z)if(Math.hypot(e-n.x,t-n.z)<n.r-.35)return n;return null},_=r=>{let i=[];for(let o=0;o<a;o+=r)for(let c=0;c<a;c+=r){let a=[o*s+c,(o+r)*s+c,(o+r)*s+c+r,o*s+c+r],u=!1,d=Z.length>0;for(let r of a){let i=l[r*3],a=l[r*3+2];Math.hypot(i-e,a-t)<n-.001&&(u=!0),d&&!b(i,a)&&(d=!1)}u&&!d&&i.push(a[0],a[1],a[2],a[0],a[2],a[3])}return i},v={position:new j(l,3),egim:new j(u,2),buz:new j(d,2),pist:new j(f,1)},y=e=>{let t=new g;for(let e in v)t.setAttribute(e,v[e]);return t.setIndex(e),t.computeBoundingSphere(),t},x=[y(_(1)),y(_(2)),y(_(4))],S=new q(x[0],this.yamaMat());S.visible=!1,S.renderOrder=4,S.name=`yama`,this.sahne.add(S);let h=new q(x[1],this._yg??=new c({side:2}));return h.castShadow=!0,h.layers.set(3),h.name=`yamaGolge`,S.add(h),this.yamalar.push({x:e,z:t,r:n,mesh:S,G:x,go:h,uz:0}),S}yamaMat(){return this._ym??=new x({glslVersion:A,uniforms:this.u,side:2,defines:{...this.def,YAMA:1},vertexShader:`in vec2 egim,buz;in float pist;out vec2 vEgim,vBuz;out float vPist;out vec3 vP;uniform float uIzTepe;`+C+`void main(){vP=position;vEgim=egim;vPist=pist;vBuz=buz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,fragmentShader:$.replace(`in vec3 vP;`,`in vec3 vP;in vec2 vEgim,vBuz;in float vPist;`)})}};export{J as _,Y as a,z as c,B as d,R as f,ce as g,le as h,Q as i,p as l,ae as m,X as n,et as o,L as p,C as r,ie as s,$ as t,re as u,oe as v,m as y};