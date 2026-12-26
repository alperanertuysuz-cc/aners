// Hızlı yolun kar zemini. Üç fikir:
//  1) "deri": iz, eğim ve kuytuluk oyuncunun çevresindeki 82 m için tek dokuda hazır durur; yalnızca basılan yer yenilenir.
//  2) yükseklik atlası: arazi köşeleri ekran kartında bir kez hesaplanır, halka yer değiştirince yenilenir.
//  3) her halka kendi mesafesine göre yazılmış gölgelendiriciyi kullanır; pikselde "ne kadar uzaktayım" diye sorulmaz.
import * as THREE from 'three';
import {U,META,COMMON,NEAR,FAR,N1,FN,MN,TS,CAR,RIM} from './core.js';
import {FOGV,SHV,SHVB,SHF,LAMPT} from './fast.js';
const HT=THREE.HalfFloatType,quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
const raw=(fs,un)=>{const m=new THREE.Mesh(tri,new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,uniforms:un,vertexShader:'in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;precision highp int;precision highp sampler2D;in vec2 v;\n'+fs}));m.frustumCulled=false;const s=new THREE.Scene();s.add(m);s.matrixWorldAutoUpdate=false;return{s,u:m.material.uniforms}};
const f=x=>{const s=(+x).toFixed(9).replace(/0+$/,'');return s.endsWith('.')?s+'0':s};
export const KAYA=`vec3 kaya(vec3 w){float a=vn(w.xz*.13)*3.,s=vn(vec2(w.y*.55+a,(w.x+w.z)*.07)),t=vn(vec2((w.x-w.z)*.9,w.y*2.3)),k=vn(vec2((w.x+w.z)*2.6,w.y*5.1+a*4.)),c=smoothstep(.30,.46,abs(vn(vec2((w.x-w.z)*.33+t*.6,w.y*.21))-.5)*2.);
  vec3 r=mix(vec3(.085,.09,.112),vec3(.30,.285,.29),s*.5+t*.3+k*.2)*(.62+.38*c);r=mix(r,vec3(.74,.78,.84),smoothstep(.60,.74,vn(vec2(w.y*1.15+a*2.,(w.x+w.z)*.21))+.18*k-.06)*.8);
  vec2 m=w.xz-vec2(-330.,-258.);float b=smoothstep(3.,8.,dot(w.xz-vec2(-300.,-230.),vec2(-.6,-.8)))*smoothstep(2600.,2200.,dot(m,m))*smoothstep(${f(META.magara.at(-1)+10)},${f(META.magara.at(-1)+5)},w.y);return mix(r,mix(vec3(.16,.33,.45),vec3(.46,.70,.82),s*.45+k*.3+t*.25),b);}\n`;
const TRH=`float trailH(vec2 t){return -t.r*${CAR}+t.g*${RIM}*(1.-t.r);}\n`;
const NNU=P=>`((${P})*${f((N1-1)/N1/NEAR)}+${f(.5*(N1-1)/N1+.5/N1)})`,MKU=P=>`((${P})*${f((MN-1)/MN/NEAR)}+${f(.5*(MN-1)/MN+.5/MN)})`,NFU=P=>`((${P})*${f((FN-1)/FN/FAR)}+${f(.5*(FN-1)/FN+.5/FN)})`;
const AO=`(1.-.42*mk.a*(1.-.35*mk.b))`;

// ================================================================ deri
export class Skin{
  constructor(r){this.r=r;const mk=n=>{const t=new THREE.WebGLRenderTarget(n,n,{count:2,type:HT,format:THREE.RGFormat,depthBuffer:false,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping});t.textures[1].type=THREE.UnsignedByteType;t.textures[1].format=THREE.RGBAFormat;return t};
    this.a=mk(2048);this.b=mk(1024);U.uK0.value=this.a.textures[0];U.uK1.value=this.a.textures[1];U.uK2.value=this.b.textures[0];U.uK3.value=this.b.textures[1];
    const p=e=>raw(`uniform sampler2D uTr0,uNN,uMask;uniform vec2 uTC;layout(location=0) out vec2 oN;layout(location=1) out vec4 oM;\n${TRH}
      void main(){vec2 u=v*${TS};vec2 P=u+ceil((uTC-${f(TS/2)}-u)*${f(1/TS)})*${TS};vec2 gr=textureLod(uNN,${NNU('P')},0.).rg;vec4 mk=textureLod(uMask,${MKU('P')},0.);const float e=${f(e)};
       vec2 t=textureLod(uTr0,v,0.).rg;gr+=(vec2(trailH(textureLod(uTr0,v+vec2(e*${f(1/TS)},0.),0.).rg),trailH(textureLod(uTr0,v+vec2(0.,e*${f(1/TS)}),0.).rg))-trailH(t))*${f(1/e)};
       vec3 n=normalize(vec3(-gr.x,1.,-gr.y));oN=n.xz;float sl=length(textureLod(uNN,${NNU('P')},0.).rg),rk=smoothstep(1.05,1.55,sl);oM=vec4(${AO}*(1.-.38*t.r*smoothstep(0.,.8,t.r)),t.r,rk>0.?.5+.5*rk:mk.b*.5,t.g);}`,{uTr0:U.uTr0,uNN:U.uNN,uMask:U.uMask,uTC:U.uTC});
    this.p0=p(.05);this.p1=p(.10)}
  // iz haritasının 2048'lik ızgarasında kutu
  rect(x0,y0,x1,y1){const r=this.r;for(const [t,p,k] of[[this.a,this.p0,1],[this.b,this.p1,.5]]){const n=t.width,a=Math.max(0,Math.floor(x0*k)-3),b=Math.max(0,Math.floor(y0*k)-3),c=Math.min(n,Math.ceil(x1*k)+2),d=Math.min(n,Math.ceil(y1*k)+2);if(c<=a||d<=b)continue;t.scissorTest=true;t.scissor.set(a,b,c-a,d-b);r.setRenderTarget(t);r.render(p.s,quadCam)}}
}
// ================================================================ arazi
export function karTerrain(Q){
  const m=Q.grid,M1=m+1,cell=12.8/m,LV=Q.levels,h=m/2,sec=8;
  // köşe sırası: dar şeritler hâlinde, köşe önbelleği dostu
  const cells=(L,cb)=>{const hole=L?m/4-1:-1;for(let bi=-h;bi<h;bi+=7)for(let j=-h;j<h;j++)for(let i=bi;i<Math.min(h,bi+7);i++){if(i>=-hole&&i<hole&&j>=-hole&&j<hole)continue;const a=L*M1*M1+(j+h)*M1+i+h,c=a+M1;cb(i,j,((i+j)&1)?[a,c,a+1,a+1,c,c+1]:[a,c,c+1,a,c+1,a+1])}};
  const pos=new Uint16Array(LV*M1*M1*2);for(let L=0,k=0;L<LV;L++)for(let j=0;j<M1;j++)for(let i=0;i<M1;i++){pos[k++]=i;pos[k++]=L*M1+j}
  const P=new THREE.BufferAttribute(pos,2);
  const ctr={value:new THREE.Vector2()};
  // ---- yükseklik atlası: her halka (m+1)² teksel, içerik dünya konumu
  const at=new THREE.WebGLRenderTarget(M1,M1*LV,{type:THREE.FloatType,format:THREE.RGBAFormat,depthBuffer:false,magFilter:THREE.NearestFilter,minFilter:THREE.NearestFilter});
  const ap=raw(`uniform sampler2D a,b,uTr0,uTr1;uniform vec2 uCtr,uTC;out vec4 o;\n${TRH}
    vec2 trail(vec2 p){vec2 d=abs(p-uTC);return max(d.x,d.y)<${f(TS*.46)}?textureLod(uTr0,p*${f(1/TS)},0.).rg:textureLod(uTr1,p*.001953125+.5,0.).rg;}
    float bl(sampler2D t,vec2 u,int n){vec2 i=floor(u),f=u-i;ivec2 p=ivec2(i),m=ivec2(n-1),z=ivec2(0);return mix(mix(texelFetch(t,clamp(p,z,m),0).r,texelFetch(t,clamp(p+ivec2(1,0),z,m),0).r,f.x),mix(texelFetch(t,clamp(p+ivec2(0,1),z,m),0).r,texelFetch(t,clamp(p+1,z,m),0).r,f.x),f.y);}
    void main(){ivec2 id=ivec2(gl_FragCoord.xy);int L=id.y/${M1};float c=${f(cell)}*exp2(float(L));vec2 g=vec2(id.x-${h},id.y-L*${M1}-${h}),q=floor(uCtr/(c*2.)+.5)*c*2.;float e=max(abs(g.x),abs(g.y))*${f(1/h)};g-=mod(g,2.)*smoothstep(.72,.94,e);vec2 P=q+g*c,s=abs(P);
     float y=max(s.x,s.y)<506.?bl(a,(P/${NEAR}.+.5)*${N1-1}.,${N1}):bl(b,(P/${FAR}.+.5)*${FN-1}.,${FN});
     if(c<.7){float e=max(c*.5,.05);vec2 q=(trail(P+vec2(e,e*.3))+trail(P+vec2(-e*.3,e))+trail(P-vec2(e,e*.3)))/3.;y+=trailH(q*vec2(1.,.7))*(1.-smoothstep(.3,.7,c));}o=vec4(P.x,y,P.y,1.);}`,{a:U.uHN,b:U.uHF,uTr0:U.uTr0,uTr1:U.uTr1,uCtr:ctr,uTC:U.uTC});
  const last=Array.from({length:LV},()=>[1e9,1e9]);
  // ---- gölgelendiriciler
  const un={...U,uHA:{value:at.texture}};
  const vs=sh=>`precision highp sampler2D;uniform sampler2D uHA;varying vec3 vW;varying vec4 vF;\n`+COMMON+(sh?SHV:'')+FOGV+`void main(){vec4 p=texelFetch(uHA,ivec2(position.xy),0);vW=p.xyz;${sh?`vec3 NB=vec3(0,1,0);${SHVB}`:''}vF=fogV(vW);gl_Position=projectionMatrix*(viewMatrix*p);}`;
  // LEV: 0,1 yakın / 2 orta / 3 pencere kenarı / 4 dış
  const near=(LEV,sh)=>new THREE.ShaderMaterial({uniforms:un,vertexShader:vs(sh),fragmentShader:`uniform sampler2D uNN,uNF,uMask,uFA,uRip,uGrn,uSpk,uK0,uK1,uK2,uK3,uTr1;uniform vec2 uTC;uniform vec3 uWr;varying vec3 vW;varying vec4 vF;\n`+COMMON+LAMPT+(sh?SHF:`uniform vec3 uSunL,uHS,uHG;vec3 hemi(float y){return mix(uHG,uHS,y*.5+.5);}\n`)+TRH+KAYA+/*glsl*/`
   const vec3 W0=vec3(.80,.83,.875);
   void main(){vec2 P=vW.xz;vec3 V=cameraPosition-vW;float d2=dot(V,V),ri=inversesqrt(d2),dc=d2*ri;V*=ri;vec3 WN,snow;float ao;vec2 gr=vec2(0.);
    ${LEV<4?`${LEV===3?`vec2 dd=max(abs(P-uTC),abs(P)-${f(494-TS*.46)});if(max(dd.x,dd.y)<${f(TS*.46)}){`:'{'}vec2 u=P*${f(1/TS)};
     ${LEV===0?'vec2 n=texture2D(uK0,u).rg;vec4 k=texture2D(uK1,u);':LEV===1?'float q=smoothstep(6.,12.5,dc);vec2 n=mix(texture2D(uK0,u).rg,texture2D(uK2,u).rg,q);vec4 k=mix(texture2D(uK1,u),texture2D(uK3,u),q);':'vec2 n=texture2D(uK2,u).rg;vec4 k=texture2D(uK3,u);'}
     float rk=max(k.b*2.-1.,0.);k.b=min(k.b*2.,1.);float ny=sqrt(max(1.-dot(n,n),.0004));${LEV<3?'':'if(dc<55.)'}gr=(texture2D(uRip,P*.05).rg-.5)*(.25*(1.-smoothstep(10.,55.,dc))*(1.-k.b*.6)*(1.-k.g));
     ${LEV<2?'if(dc<10.)gr+=(texture2D(uGrn,P*.2).rg-.5)*(.25*(1.-smoothstep(2.5,10.,dc))*(1.+1.6*k.g+1.2*k.a));':''}
     WN=normalize(vec3(n.x-gr.x*ny,ny,n.y-gr.y*ny));ao=k.r;snow=(W0+vec3(0.,-.015,-.0325)*k.b)*((1.-.05*k.b)*(1.-vec3(.154,.077,0.)*k.g));if(rk>0.)snow=mix(snow,kaya(vW),rk*.92);}`:''}
    ${LEV===3?'else':''}
    ${LEV>=3?`{float nr=1.-smoothstep(494.,506.,max(abs(P.x),abs(P.y)));ao=1.;snow=W0;if(nr>0.){gr=texture2D(uNN,${NNU('P')}).rg;vec4 mk=texture2D(uMask,${MKU('P')});vec2 u=P*.001953125+.5;float rk=smoothstep(1.05,1.55,length(gr));
       if(dc<130.){vec2 t=texture2D(uTr1,u).rg;gr+=(vec2(trailH(texture2D(uTr1,u+vec2(.000585938,0.)).rg),trailH(texture2D(uTr1,u+vec2(0.,.000585938)).rg))-trailH(t))*((1.-smoothstep(70.,130.,dc))*3.333333);ao=1.-.38*t.r*smoothstep(0.,.8,t.r);snow*=1.-vec3(.154,.077,0.)*t.r;
        if(dc<55.)gr+=(texture2D(uRip,P*.05).rg-.5)*(.25*(1.-smoothstep(10.,55.,dc))*(1.-mk.b*.6)*(1.-t.r));}
       snow*=1.-vec3(.05,.068,.087)*mk.b;if(rk>0.)snow=mix(snow,kaya(vW),rk*.92);ao*=${AO};}
      if(nr<1.){vec3 a=texture2D(uFA,P/${FAR}.+.5).rgb;gr=mix(texture2D(uNF,${NFU('P')}).rg,gr,nr);snow=mix(a*a,snow,nr);ao=mix(1.,ao,nr);}WN=normalize(vec3(-gr.x,1.,-gr.y));}`:''}
    float nd=dot(WN,uSun),nl=max(nd,0.);${sh?`if(nl>0.)nl*=${LEV<3?'shadow()':'shadow1()'};`:''}vec3 lamp=lampT(vW,WN);
    vec3 c=snow*(uSunL*(nl*1.06)+hemi(WN.y)*(ao*(.80+.2*WN.y)*(.868+.132*WN.y))+lamp*(.4+.6*ao)+uWr*max(nd>0.?.4-nd*.4:nd*.6+.4,0.));
    ${LEV<4?`if(dc<26.){float m=dc<7.5?1.:0.;vec2 q=P*(37.+48.*m)+17.*(1.-m),fq=floor(q);vec4 r=texture2D(uSpk,(fq+.5)*.00390625);if(r.r>.5){vec2 z=q-fq-.5;float a=max(dot(normalize(vec3(r.g-.5,.55,r.b-.5)+WN*.4),normalize(V+uSun)),0.);a*=a;a*=a;a*=a;a*=a;a*=a;float s=a*a*a*a*a*(.75+.4*m)*clamp(1.286-2.857*length(z),0.,1.);c+=s*(1.-smoothstep(5.,26.,dc))*(uSunC*5.+lamp*3.);}}`:''}
    gl_FragColor=vec4(mix(c,vF.rgb,vF.a),1.);}`});
  const dag=new THREE.ShaderMaterial({uniforms:un,vertexShader:vs(false),fragmentShader:`uniform sampler2D uNF,uFA;uniform vec3 uSunL,uHS,uHG,uWr;varying vec3 vW;varying vec4 vF;\n`+COMMON+`
   void main(){vec2 P=vW.xz,g=texture2D(uNF,${NFU('P')}).rg;vec3 s=texture2D(uFA,P*${f(1/FAR)}+.5).rgb,N=normalize(vec3(-g.x,1.,-g.y));float nd=dot(N,uSun);
    vec3 L=uSunL*(max(nd,0.)*1.06)+mix(uHG,uHS,N.y*.5+.5)*((.80+.2*N.y)*(.868+.132*N.y))+uWr*max(nd>0.?.4-nd*.4:nd*.6+.4,0.);gl_FragColor=vec4(mix(s*s*L,vF.rgb,vF.a),1.);}`});
  const farM=new THREE.ShaderMaterial({uniforms:un,vertexShader:vs(false),fragmentShader:`uniform sampler2D uNN,uNF,uMask,uFA;uniform vec3 uSunL,uHS,uHG,uWr;varying vec3 vW;varying vec4 vF;\n`+COMMON+LAMPT+KAYA+/*glsl*/`
   void main(){vec2 P=vW.xz,aa=abs(P);float nr=1.-smoothstep(494.,506.,max(aa.x,aa.y));vec2 gr=vec2(0.);vec3 s=vec3(0.);float ao=1.;vec3 lamp=vec3(0.);
    if(nr<1.){gr=texture2D(uNF,${NFU('P')}).rg;s=texture2D(uFA,P/${FAR}.+.5).rgb;s*=s;}
    if(nr>0.){gr=mix(gr,texture2D(uNN,${NNU('P')}).rg,nr);vec4 mk=texture2D(uMask,${MKU('P')});float rk=smoothstep(1.05,1.55,length(gr))*nr;s=mix(s,vec3(.80,.83,.875)-vec3(0.,.015,.0325)*mk.b,nr);if(rk>0.)s=mix(s,kaya(vW),rk*.92);ao=mix(1.,${AO},nr);}
    vec3 WN=normalize(vec3(-gr.x,1.,-gr.y));float nd=dot(WN,uSun);if(nr>0.)lamp=lampT(vW,WN);
    vec3 L=uSunL*(max(nd,0.)*1.06)+mix(uHG,uHS,WN.y*.5+.5)*(ao*(.80+.2*WN.y)*(.868+.132*WN.y))+lamp+uWr*max(nd>0.?.4-nd*.4:nd*.6+.4,0.);gl_FragColor=vec4(mix(s*L,vF.rgb,vF.a),1.);}`});
  // ---- ağlar: 3. halkadan dışarısı sekiz dilim; dizin iki kez yazılır ki görünen dilimler hep tek parça olsun
  const gr=new THREE.Group(),S=[],NM=[];gr.userData.ctr=ctr.value;
  const add=(Ls,mat,ord,sect)=>{const B=Array.from({length:sect?sec:1},()=>[]);for(const L of Ls)cells(L,(i,j,t)=>B[sect?Math.floor((Math.atan2(i+.5,j+.5)/(2*Math.PI)+1)*sec+.5)%sec:0].push(...t));
    const off=[0],ix=[];for(let k=0;k<(sect?2:1);k++)for(const b of B){for(const v of b)ix.push(v);off.push(ix.length)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',P);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e4);g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix),1));const me=new THREE.Mesh(g,mat);me.frustumCulled=false;me.matrixAutoUpdate=false;me.renderOrder=ord;gr.add(me);if(sect)S.push([g,off]);if(mat!==farM&&mat!==dag)NM.push([me,mat])};
  add([0],near(0,true),2,false);add([1],near(1,true),2.1,false);add([2],near(2,true),2.2,true);add([3],near(3,true),2.3,true);add([4,5],near(4,false),2.4,true);add([6],farM,4,true);add(Array.from({length:LV-7},(_,i)=>i+7),dag,4.1,true);
  const d=new THREE.Vector3(),st=2*Math.PI/sec;
  gr.userData.cull=cam=>{cam.getWorldDirection(d);const y=Math.atan2(d.x,d.z),hf=Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect)/Math.max(.25,Math.cos(Math.min(1.4,Math.abs(Math.asin(d.y))+cam.fov*.0087))),lim=hf+Math.PI/sec+.42,a=Math.ceil((y-lim)/st),n=Math.min(sec,Math.floor((y+lim)/st)-a+1),s=((a%sec)+sec)%sec;for(const [g,o] of S)g.setDrawRange(o[s],o[s+n]-o[s])};
  gr.userData.refl=on=>{for(const [me,mt] of NM)me.material=on?farM:mt};
  // kare başı: yeri değişen halkalar, iz basıldıysa ilk üç halka yenilenir
  gr.userData.tick=(r,dirty)=>{let a=LV,b=-1;for(let L=0;L<LV;L++){const c=cell*2**L*2,x=Math.floor(ctr.value.x/c+.5),z=Math.floor(ctr.value.y/c+.5),q=last[L];if(q[0]!==x||q[1]!==z||dirty&&L<3){q[0]=x;q[1]=z;a=Math.min(a,L);b=Math.max(b,L)}}if(b<0)return;const ac=r.autoClear;r.autoClear=false;at.scissorTest=true;at.scissor.set(0,a*M1,M1,(b-a+1)*M1);r.setRenderTarget(at);r.render(ap.s,quadCam);r.setRenderTarget(null);r.autoClear=ac};
  return gr}
