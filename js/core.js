// Ortak çekirdek: veri çözme, paylaşılan shader parçaları, malzeme yamaları
import * as THREE from 'three';
import {LITE} from './tier.js';
import {HEAD,META,FROND,BIN} from './data.js';
export {META,LITE};
export const GEO={};
export const NEAR=1024,FAR=4096;                 // metre
export const N1=2049;                           // yakın yükseklik haritası (0.5 m)
export let hN,hF,mask;export const MN=META.MN,FN=META.FN;

export async function unpack(progress){
  const s=atob(BIN),z=new Uint8Array(s.length);for(let i=0;i<s.length;i++)z[i]=s.charCodeAt(i);
  progress(.15);
  const buf=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  progress(.35);
  for(const k in HEAD){
    const h=HEAD[k],n=h.n,g=new THREE.BufferGeometry();
    const pd=new Int16Array(buf,h.p,n*3),p=new Int16Array(n*4);
    for(let a=0;a<3;a++){let v=0;for(let i=0;i<n;i++){v=(v+pd[a*n+i])<<16>>16;p[i*4+a]=v}}
    // 16 bit konumlar küp içine normalize; ölçek geometriye geri uygulanıyor
    const pf=new Float32Array(n*3);for(let i=0;i<n;i++)for(let a=0;a<3;a++)pf[i*3+a]=p[i*4+a]/32767*h.s;
    const ed=new Int8Array(buf,h.e,n*3),e=new Int8Array(n*4);for(let a=0;a<3;a++)for(let i=0;i<n;i++)e[i*4+a]=ed[a*n+i];
    const cd=new Uint8Array(buf,h.c,n*4),c=new Uint8Array(n*4);for(let a=0;a<4;a++)for(let i=0;i<n;i++)c[i*4+a]=cd[a*n+i];
    const kd=new Uint8Array(buf,h.k,n),kk=new Uint8Array(n*4);for(let i=0;i<n;i++)kk[i*4]=kd[i];
    g.setAttribute('position',new THREE.BufferAttribute(pf,3));
    g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(e,4),3,0,true));
    g.setAttribute('aCol',new THREE.BufferAttribute(c,4,true));
    g.setAttribute('aK',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(kk,4),1,0,false));
    if(h.u!==undefined){const u=new Int8Array(buf,h.u,n*2),uv=new Float32Array(n*2);for(let i=0;i<n;i++){uv[i*2]=u[i]/127;uv[i*2+1]=u[n+i]/127}g.setAttribute('uv',new THREE.BufferAttribute(uv,2))}
    const id=new Int32Array(buf,h.i,h.t),ix=n>65535?new Uint32Array(h.t):new Uint16Array(h.t);let v=0;for(let i=0;i<h.t;i++){v+=id[i];ix[i]=v}
    g.setIndex(new THREE.BufferAttribute(ix,1));g.computeBoundingSphere();g.computeBoundingBox();GEO[k]=g;
  }
  const un=(name,n,lo,hi)=>{const [o,l]=META['_'+name],b=new Uint8Array(buf,o,l),q=new Uint16Array(n*n),out=new Float32Array(n*n);
    for(let i=0;i<n*n;i++)q[i]=b[i]|b[i+n*n]<<8;
    for(let j=1;j<n;j++)for(let i=0;i<n;i++)q[j*n+i]+=q[(j-1)*n+i];
    for(let j=0;j<n;j++)for(let i=1;i<n;i++)q[j*n+i]+=q[j*n+i-1];
    for(let i=0;i<n*n;i++)out[i]=lo+q[i]/65535*(hi-lo);return out};
  const h0=un('near',META.NN,META.nl,META.nh),n0=META.NN;hF=un('far',FN,META.fl,META.fh);progress(.5);
  // 1 m -> 0.5 m, Catmull-Rom ile yumuşak büyütme
  const tmp=new Float32Array(N1*n0);hN=new Float32Array(N1*N1);const cl=i=>Math.max(0,Math.min(n0-1,i));
  for(let j=0;j<n0;j++)for(let i=0;i<N1;i++){const a=i>>1;tmp[j*N1+i]=i&1?(-h0[j*n0+cl(a-1)]+9*h0[j*n0+a]+9*h0[j*n0+cl(a+1)]-h0[j*n0+cl(a+2)])/16:h0[j*n0+a]}
  for(let j=0;j<N1;j++){const b=j>>1;for(let i=0;i<N1;i++)hN[j*N1+i]=j&1?(-tmp[cl(b-1)*N1+i]+9*tmp[b*N1+i]+9*tmp[cl(b+1)*N1+i]-tmp[cl(b+2)*N1+i])/16:tmp[b*N1+i]}
  const [mo]=META._mask,mb=new Uint8Array(buf,mo,MN*MN*4);mask=new Uint8Array(MN*MN*4);for(let a=0;a<4;a++)for(let i=0;i<MN*MN;i++)mask[i*4+a]=mb[a*MN*MN+i];
  if(LITE){const {LODH,LODB}=await import('./lod.js'),q=atob(LODB),w=new Uint8Array(q.length);for(let i=0;i<q.length;i++)w[i]=q.charCodeAt(i);const b=new Uint8Array(await new Response(new Blob([w]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    for(const k in LODH)LODS[k]=LODH[k].map(([o,n])=>{const ix=new Uint32Array(n);let v=0;for(let i=0;i<n;i++){let d=0,s=0,c;do{c=b[o++];d|=(c&127)<<s;s+=7}while(c&128);v+=d>>>1^-(d&1);ix[i]=v}return subset(GEO[k],ix)})}
  progress(.6);
}
// sadeleştirilmiş üçgen listesinden, yalnızca kullandığı köşeleri taşıyan geometri
export const LODS={};
export function subset(g,ix){const mp=new Int32Array(g.attributes.position.count).fill(-1),id=[],o=new THREE.BufferGeometry(),ni=new Uint16Array(ix.length);for(let i=0;i<ix.length;i++){let j=mp[ix[i]];if(j<0){j=mp[ix[i]]=id.length;id.push(ix[i])}ni[i]=j}
  const cp=(k,n,A,nz)=>{const a=g.attributes[k];if(!a)return;const q=new A(id.length*n),G=['getX','getY','getZ','getW'];for(let i=0;i<id.length;i++)for(let c=0;c<n;c++)q[i*n+c]=nz?Math.round(a[G[c]](id[i])*255):a[G[c]](id[i]);o.setAttribute(k,new THREE.BufferAttribute(q,n,!!nz))};
  cp('position',3,Float32Array);cp('normal',3,Float32Array);cp('aCol',4,Uint8Array,1);cp('aK',1,Float32Array);cp('uv',2,Float32Array);o.setIndex(new THREE.BufferAttribute(ni,1));o.computeBoundingSphere();o.computeBoundingBox();return o}
// Yakın köşeleri birleştirip uzaktan bakılacak hafif modeli üretir
export function thin(g,cell){const P=g.attributes.position,N=g.attributes.normal,C=g.attributes.aCol,Kk=g.attributes.aK,ix=g.index.array,mp=new Map(),n=P.count,to=new Uint32Array(n),acc=[];
  for(let i=0;i<n;i++){const nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i),ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz),f=ay>=ax&&ay>=az?(ny>0?0:1):ax>az?(nx>0?2:3):(nz>0?4:5);const x=Math.round(P.getX(i)/cell)+2048,y=Math.round(P.getY(i)/cell)+2048,z=Math.round(P.getZ(i)/cell)+2048,k=((x*4096+y)*4096+z)*128+Kk.getX(i)*6+f;let j=mp.get(k);if(j===undefined){j=acc.length;mp.set(k,j);acc.push([0,0,0,0,0,0,0,0,0,0,Kk.getX(i),0])}to[i]=j;const a=acc[j];a[0]+=P.getX(i);a[1]+=P.getY(i);a[2]+=P.getZ(i);a[3]+=nx;a[4]+=ny;a[5]+=nz;a[6]+=C.getX(i);a[7]+=C.getY(i);a[8]+=C.getZ(i);a[9]+=C.getW(i);a[11]++}
  const id=[],sn=new Set();for(let t=0;t<ix.length;t+=3){const a=to[ix[t]],b=to[ix[t+1]],c=to[ix[t+2]];if(a===b||b===c||a===c)continue;const m=[a,b,c].sort((u,v)=>u-v),q=(m[0]*1e5+m[1])*1e5+m[2];if(sn.has(q))continue;sn.add(q);id.push(a,b,c)}
  const m=acc.length,p=new Float32Array(m*3),nr=new Float32Array(m*3),c=new Uint8Array(m*4),k=new Float32Array(m);acc.forEach((a,i)=>{const w=a[11],l=Math.hypot(a[3],a[4],a[5])||1;for(let j=0;j<3;j++){p[i*3+j]=a[j]/w;nr[i*3+j]=a[3+j]/l}for(let j=0;j<4;j++)c[i*4+j]=a[6+j]/w*255;k[i]=a[10]});
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(p,3));o.setAttribute('normal',new THREE.BufferAttribute(nr,3));o.setAttribute('aCol',new THREE.BufferAttribute(c,4,true));o.setAttribute('aK',new THREE.BufferAttribute(k,1));o.setIndex(id);o.computeBoundingSphere();o.computeBoundingBox();return o}
export function H(x,z){ // kar yüzeyi yüksekliği
  let u=(x/NEAR+.5)*(N1-1),v=(z/NEAR+.5)*(N1-1);
  if(u<0||v<0||u>=N1-1||v>=N1-1){u=Math.max(0,Math.min(FN-1.001,(x/FAR+.5)*(FN-1)));v=Math.max(0,Math.min(FN-1.001,(z/FAR+.5)*(FN-1)));return bil(hF,FN,u,v)}
  return bil(hN,N1,u,v)}
const bil=(h,n,u,v)=>{const i=u|0,j=v|0,a=u-i,b=v-j,p=j*n+i;return (h[p]*(1-a)+h[p+1]*a)*(1-b)+(h[p+n]*(1-a)+h[p+n+1]*a)*b};
export function M(x,z,c){const u=Math.max(0,Math.min(MN-1.001,(x/NEAR+.5)*(MN-1))),v=Math.max(0,Math.min(MN-1.001,(z/NEAR+.5)*(MN-1))),i=u|0,j=v|0,a=u-i,b=v-j,p=(j*MN+i)*4+c,w=MN*4;
  return ((mask[p]*(1-a)+mask[p+4]*a)*(1-b)+(mask[p+w]*(1-a)+mask[p+w+4]*a)*b)/255}
export function grad(x,z,e=.6){return [(H(x+e,z)-H(x-e,z))/(2*e),(H(x,z+e)-H(x,z-e))/(2*e)]}

// ---------------------------------------------------------------- paylaşılan uniformlar
export const TS=81.92,CAR=.42,RIM=.13;           // ince iz penceresi (m), iz derinliği, kenar kabartısı
export const U={
  uT:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color()},
  uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uGlow:{value:new THREE.Color()},uGDir:{value:new THREE.Vector3(-1,0,0)},
  uFog:{value:.0012},uLM:{value:null},uWin:{value:1},uFlick:{value:1},uTr0:{value:null},uTr1:{value:null},uTC:{value:new THREE.Vector2()},
  uMask:{value:null},uHN:{value:null},uHF:{value:null},uNN:{value:null},uNF:{value:null},uAmb:{value:new THREE.Color()},
  uFrond:{value:null},uHero:{value:new THREE.Vector4(0,-99,0,0)},uNight:{value:0},uWind:{value:.4},
  // hızlı yol
  uNz:{value:null},uRip:{value:null},uGrn:{value:null},uSpk:{value:null},uIce:{value:null},uFA:{value:null},uSunL:{value:new THREE.Color()},uHS:{value:new THREE.Color()},uHG:{value:new THREE.Color()},
  uSM:{value:null},uDM:{value:null},uSMm:{value:new THREE.Matrix4()},uDMm:{value:new THREE.Matrix4()},uHL:{value:new THREE.Vector4(0,-99,0,0)},uTl:{value:new THREE.Vector4(0,-99,0,0)},uSkA:{value:null},uSkB:{value:null},uSkM:{value:0},uFo:{value:null},uF4:{value:null},uFogK:{value:new THREE.Vector2()},uK0:{value:null},uK1:{value:null},uK2:{value:null},uK3:{value:null},uLL:{value:null},uWr:{value:new THREE.Color()},uIcn:{value:null},uLC:{value:new THREE.Vector2()}};
export const COMMON=/*glsl*/`
uniform float uT,uFog,uWin,uFlick,uNight,uWind;uniform vec3 uSun,uSunC,uZen,uHor,uGlow,uGDir,uAmb;uniform sampler2D uLM;uniform vec2 uLC;${LITE?'uniform sampler2D uNz;uniform vec4 uHL,uTl;':''}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
${LITE?`float vn(vec2 p){vec2 i=floor(p),f=p-i;return texture2D(uNz,(i+f*f*(3.-2.*f)+.5)*.00390625).r;}`:`float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
${LITE?`float vn3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 g=texture2D(uNz,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)*.00390625).rg;return mix(g.x,g.y,f.z);}`:`float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 skyGrad(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.6));float g=max(dot(normalize(d.xz+1e-5),uGDir.xz)*.5+.5,0.);
  c+=uGlow*(pow(g,5.)*exp(-h*5.5)*.85+pow(g,2.)*exp(-h*11.)*.35);return c;}
vec3 fogCol(vec3 d){return skyGrad(vec3(d.x,max(d.y*.55,0.)+.015,d.z));}
vec3 doFog(vec3 c,vec3 wp){vec3 v=wp-cameraPosition;float d=length(v);vec3 n=v/max(d,1e-3);
  float hf=exp(-max((wp.y+cameraPosition.y)*.5-6.,0.)*.0055);float f=1.-exp(-pow(d*uFog*hf,1.15));c=mix(c,fogCol(n),clamp(f,0.,1.));return all(lessThan(abs(c),vec3(1e4)))?c:vec3(0.);}
// Yanan her fenerin karaya ve nesnelere düşen ışığı tek dokudan okunur
${LITE?`vec3 lampLight(vec3 wp,vec3 n){vec4 a=texture2D(uLM,(wp.xz-uLC)*.001953125+.5);vec2 h=uHL.xz-wp.xz;float d2=dot(h,h);if(d2<225.){float w=1.-d2*sqrt(d2)*.0002963,i=uHL.w*w*w/(1.+d2*.4444);a+=vec4(h.x,uHL.y,h.y,1.)*i;}
  vec3 c=vec3(0.);if(a.w>.0004){float q=1./a.w,dy=clamp(a.y*q-wp.y,-1.4,2.2);c=vec3(1.,.50,.17)*(a.w*uFlick*(.22+.78*max(dot(n,normalize(vec3(a.x*q,dy+.03,a.z*q)))*.85+.15,0.))/(1.+dy*dy*.05));}
  if(uTl.w>0.){vec2 t=wp.xz-uTl.xz;float e=dot(t,t);if(e<289.){float w=1.-e*sqrt(e)*.0002035;c+=vec3(.16,.85,.95)*(uTl.w*w*w/(1.+e*.0494)*(.5+.5*n.y));}}return c;}
`:`vec3 lampLight(vec3 wp,vec3 n){vec2 uv=(wp.xz-uLC)/512.+.5;vec4 a=texture2D(uLM,uv);if(a.r+a.b<.0004)return vec3(0);
  float e=1.2/512.;float gx=texture2D(uLM,uv+vec2(e,0)).r-texture2D(uLM,uv-vec2(e,0)).r,gz=texture2D(uLM,uv+vec2(0,e)).r-texture2D(uLM,uv-vec2(0,e)).r;
  float y=a.g/max(a.r,1e-4),dy=y-wp.y;float at=1./(1.+dy*dy*.10*smoothstep(-1.,4.,abs(dy)));vec2 g=vec2(gx,gz)/max(a.r,.004);
  vec3 L=normalize(vec3(g.x*2.4,clamp(dy*.55,-.8,1.1),g.y*2.4)+vec3(0,.02,0));float nl=.22+.78*max(dot(n,L)*.85+.15,0.);
  return vec3(1.,.50,.17)*a.r*nl*at*uFlick+vec3(.16,.85,.95)*a.b*(.5+.5*n.y);}
`}`;
export const TRAIL=/*glsl*/`
uniform sampler2D uTr0,uTr1,uMask;uniform vec2 uTC;
vec2 trail(vec2 p){vec2 d=abs(p-uTC);float w=1.-smoothstep(${(TS*.40).toFixed(2)},${(TS*.47).toFixed(2)},max(d.x,d.y));vec2 c=texture2D(uTr1,p/512.+.5).rg;return mix(c,texture2D(uTr0,p/${TS}).rg,w);}
float trailH(vec2 t){return -t.r*${CAR}+t.g*${RIM}*(1.-t.r);}
`;
const add=(sh,o={})=>{Object.assign(sh.uniforms,U,o);};
const FOGF=/*glsl*/`gl_FragColor.rgb=doFog(gl_FragColor.rgb,vW);`;
export const solids=[],hook={solid:null};
// ---- Blender'dan gelen her şey: vertex rengi + pişmiş AO + malzeme sınıfı
export function solidMat({dust=.75,lit=false,uLit=null,actor=false}={}){
  if(LITE){const m=hook.solid({dust,lit,uLit});solids.push(m);return m}
  const m=new THREE.MeshStandardMaterial({roughness:.85,metalness:0});
  m.defines={...(m.defines||{}),...(lit?{USE_LIT:1}:{})};
  const ex={uDust:{value:dust},uLitU:uLit||{value:1}};
  m.onBeforeCompile=sh=>{add(sh,ex);
    sh.vertexShader='attribute vec4 aCol;attribute float aK;varying vec4 vC;varying float vK;varying vec3 vO,vW,vWN;\n#ifdef USE_LIT\nattribute float iLit;varying float vL;\n#endif\n'+sh.vertexShader
     .replace('#include <begin_vertex>',`vec3 transformed=position;vC=aCol;vK=aK;vO=position;
       #ifdef USE_LIT
       vL=iLit;
       #endif
       mat4 iMx=modelMatrix;
       #ifdef USE_INSTANCING
       iMx=modelMatrix*instanceMatrix;vO+=instanceMatrix[3].xyz*.37;
       #endif
       vW=(iMx*vec4(position,1.)).xyz;vWN=normalize(mat3(iMx)*normal);`);
    sh.fragmentShader='varying vec4 vC;varying float vK;varying vec3 vO,vW,vWN;uniform float uDust,uLitU;\n#ifdef USE_LIT\nvarying float vL;\n#endif\n'+COMMON+sh.fragmentShader
     .replace('#include <map_fragment>',/*glsl*/`
       vec3 alb=pow(vC.rgb,vec3(2.2));float ao=vC.a;int K=int(vK+.5);float rough=.85,spec=0.,fuzz=0.,bump=0.;vec3 emi=vec3(0),bp=vec3(0);vec3 WN=normalize(vWN);if(!gl_FrontFacing)WN=-WN;
       float dcam=length(vW-cameraPosition);float det=1.-smoothstep(9.,30.,dcam);
       #ifdef USE_LIT
       float LT=vL;
       #else
       float LT=uLitU;
       #endif
       float snowy=K==4?1.:0.;
       if(K>=1&&K<=3){vec3 q=K==1?vO.xyz:K==2?vO.zyx:vO.yxz;bp=vec3(q.x*1.3,q.y*26.,q.z*26.);float g=vn3(bp)*.6+vn3(bp*vec3(2.,2.6,2.6)+7.)*.4;alb*=mix(1.,.62+.72*g,.25+.75*det);bump=g*.012*det;rough=.8;
         #ifndef ACTOR
         #endif
       }else if(K==4){float g=vn3(vO*9.);alb=vec3(.90,.93,.98);bump=(g*.02+vn3(vO*38.)*.004)*det;rough=.9;ao=mix(ao,1.,.35);
       }else if(K==9){float g=vn3(vO*13.)*.6+vn3(vO*41.)*.4;alb*=.72+.55*g;bump=g*.02*det;rough=.92;
       }else if(K==7){vec3 q=vO*vec3(150.,150.,150.);float g=sin(q.y+sin(q.x+q.z)*1.4)*.5+.5;alb*=.9+.18*g*det;bump=g*.0016*det;fuzz=.55;rough=1.;
       }else if(K==8){float g=vn3(vO*vec3(70.,34.,70.));alb*=.82+.34*g;bump=g*.006*det;fuzz=.7;rough=1.;
       }else if(K==6){rough=.38;spec=.75;
       }else if(K==14){rough=.42;spec=.18;
       }else if(K==13){rough=.6;fuzz=.18;
       }else if(K==11){rough=.12;spec=.9;emi=skyGrad(vec3(WN.x,.35,WN.z))*.45;
       }else if(K==5){emi=alb*(uWin*(1.05+.1*sin(uT*.7+vO.x*3.)))*1.35;alb*=.25;spec=.25;
       }else if(K==10){emi=alb*LT*3.4*uFlick;alb*=.35+.2*LT;spec=.2;
       }else if(K==12){emi=alb*(1.2+1.6*vn3(vO*9.+vec3(0,uT*1.4,0)))*uLitU;alb*=.12;}
       // rüzgârın taşıdığı ince kar her yatay yüzeye oturur
       float du=uDust*(1.-snowy)*(K==5||K==10||K==12||K==11?0.:1.);
       if(du>0.){float s=smoothstep(.62,.9,WN.y+(vn3(vO*7.)-.5)*.5);s*=du;alb=mix(alb,vec3(.88,.92,.98),s);snowy=max(snowy,s);spec*=1.-s;rough=mix(rough,.9,s);}
       diffuseColor.rgb=alb;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=rough;')
     .replace('#include <normal_fragment_maps>',/*glsl*/`
       if(det>0.&&bump!=0.){vec3 dx=dFdx(vW),dy=dFdy(vW);vec3 wn=normalize(vWN)*(gl_FrontFacing?1.:-1.);vec3 r1=cross(dy,wn),r2=cross(wn,dx);float dt=dot(dx,r1);
         vec3 g=sign(dt)*(dFdx(bump)*r1+dFdy(bump)*r2);if(abs(dt)>1e-12)wn=normalize(abs(dt)*wn-clamp(g,-abs(dt)*1.2,abs(dt)*1.2));WN=wn;normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`)
     .replace('#include <aomap_fragment>',/*glsl*/`
       vec3 V=normalize(cameraPosition-vW);float nv=clamp(dot(WN,V),0.,1.);
       reflectedLight.indirectDiffuse*=ao*ao*.6+ao*.4;reflectedLight.directDiffuse*=.45+.55*ao;
       reflectedLight.directDiffuse+=alb*lampLight(vW,WN)*(.3+.7*ao);
       if(spec>0.)reflectedLight.directSpecular+=skyGrad(normalize(reflect(-V,WN)+vec3(0,.15,0)))*spec*(K==6?alb*2.2+.05:vec3(.08+.92*pow(1.-nv,5.)))*ao;
       if(fuzz>0.)reflectedLight.directDiffuse+=alb*pow(1.-nv,2.5)*fuzz*(uAmb+uSunC*.12);`)
     .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=emi;')
     .replace('#include <fog_fragment>',FOGF);};
  m.customProgramCacheKey=()=>'solid'+(lit?1:0);m.userData.ex=ex;solids.push(m);return m}
// ---- basit yardımcı: sis ve fener ışığı bilen ShaderMaterial
export function rawMat(o){return new THREE.ShaderMaterial({...o,uniforms:{...U,...(o.uniforms||{})},fragmentShader:COMMON+o.fragmentShader,vertexShader:o.vertexShader})}
export const loadTex=src=>new Promise(r=>{const i=new Image;i.onload=()=>{const t=new THREE.Texture(i);t.needsUpdate=true;r(t)};i.src=src});
export {FROND,FOGF};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);
export const dAng=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
