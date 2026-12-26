// Kar: iz haritaları (dokunan her şey iz bırakır), arazi halkaları, donmuş göl, fener ışık haritası
import * as THREE from 'three';
import {U,COMMON,TRAIL,FOGF,META,H,M,hN,hF,mask,MN,FN,N1,NEAR,FAR,TS,rawMat,clamp,LITE} from './core.js';
import {bake,fastIceFrag,iceVert} from './fast.js';
import {karTerrain,KAYA} from './kar.js';

const quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const HT=THREE.HalfFloatType;
function floatTex(a,n){const t=new THREE.DataTexture(a,n,n,THREE.RedFormat,THREE.FloatType);t.needsUpdate=true;return t}
function normalTex(h,n,cell){const o=new Uint16Array(n*n*2),f=THREE.DataUtils.toHalfFloat;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=Math.max(i-1,0),b=Math.min(i+1,n-1),c=Math.max(j-1,0),d=Math.min(j+1,n-1),p=(j*n+i)*2;o[p]=f((h[j*n+b]-h[j*n+a])/((b-a)*cell));o[p+1]=f((h[d*n+i]-h[c*n+i])/((d-c)*cell))}
  const t=new THREE.DataTexture(o,n,n,THREE.RGFormat,HT);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}

// ================================================================ izler
export class Trails{
  constructor(r,size){this.r=r;this.size=size;
    const mk=(n,wrap)=>new THREE.WebGLRenderTarget(n,n,{type:HT,format:THREE.RGFormat,depthBuffer:false,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter,wrapS:wrap,wrapT:wrap});
    this.fine=mk(size,THREE.RepeatWrapping);this.coarse=mk(size,THREE.ClampToEdgeWrapping);
    U.uTr0.value=this.fine.texture;U.uTr1.value=this.coarse.texture;
    this.max=512;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
    this.a=new THREE.InstancedBufferAttribute(new Float32Array(this.max*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(this.max*4),4);g.setAttribute('a',this.a);g.setAttribute('b',this.b);this.g=g;
    this.uS={value:TS};
    const mat=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{uS:this.uS},
      vertexShader:`in vec3 position;in vec4 a,b;uniform float uS;out vec2 p;flat out vec4 A,B;void main(){float R=b.x*1.7+.12;vec2 lo=min(a.xy,a.zw)-R,hi=max(a.xy,a.zw)+R;p=mix(lo,hi,position.xy*.5+.5);A=a;B=b;gl_Position=vec4(p/uS*2.-1.,0.,1.);}`,
      fragmentShader:`precision highp float;in vec2 p;flat in vec4 A,B;out vec4 o;
        float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){vec2 d=A.zw-A.xy;float t=clamp(dot(p-A.xy,d)/max(dot(d,d),1e-6),0.,1.);float D=length(p-A.xy-d*t);float w=n(p*9.)+.5*n(p*23.);D+=(w-.75)*B.x*.34*B.w;float r=B.x;
          float c=B.y*(1.-smoothstep(r*.55,r,D));float e=(D-r*1.22)/(r*.34);float k=B.z*exp(-e*e)*(.45+.75*w);o=vec4(c,k,0.,1.);}`});
    this.mesh=new THREE.Mesh(g,mat);this.mesh.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.mesh);
    // kar yağdıkça izler dolar
    this.fade=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.ReverseSubtractEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{k:{value:.004}},vertexShader:`in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`precision highp float;uniform float k;out vec4 o;void main(){o=vec4(k,k*1.3,0.,0.);}`}));
    this.fsc=new THREE.Scene();this.fsc.add(this.fade);
    // pencereye yeni giren şeritler kalıcı kaba haritadan doldurulur
    this.init=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{c:{value:new THREE.Vector2()},t:{value:this.coarse.texture},rc:{value:new THREE.Vector4()}},
      vertexShader:`in vec3 position;uniform vec4 rc;out vec2 q;void main(){q=mix(rc.xy,rc.zw,position.xy*.5+.5);gl_Position=vec4(q*2.-1.,0.,1.);}`,
      fragmentShader:`precision highp float;in vec2 q;uniform vec2 c;uniform sampler2D t;out vec4 o;void main(){vec2 u=q*${TS};vec2 w=u+ceil((c-${TS/2}-u)/${TS})*${TS};o=vec4(texture(t,w/512.+.5).rg,0.,1.);}`}));
    this.isc=new THREE.Scene();this.isc.add(this.init);
    this.q=[];this.cx=null;this.cz=null;this.ft=0;this.clear()}
  clear(){const r=this.r,c=r.getClearColor(new THREE.Color()),a=r.getClearAlpha();r.setClearColor(0,0);for(const t of[this.fine,this.coarse]){r.setRenderTarget(t);r.clear()}r.setRenderTarget(null);r.setClearColor(c,a)}
  // kapsül biçimli iz: (x0,z0)->(x1,z1), yarıçap, derinlik 0..1, kenar 0..1
  stamp(x0,z0,x1,z1,rad,dep,rim=.6,rough=1){const mx=(x0+x1)/2,mz=(z0+z1)/2,d=M(mx,mz,0),ice=H(mx,mz)<0.02&&M(mx,mz,1)>.5;let c=dep*(.18+.82*d);if(ice){c=Math.min(1,dep*.5+.25);rad*=.5;rim=0}this.q.push([x0,z0,x1,z1,rad,c,rim*(.2+.8*d),rough])}
  draw(target,S,list){const n=Math.min(list.length,this.max);for(let i=0;i<n;i++){const s=list[i];this.a.setXYZW(i,s[0],s[1],s[2],s[3]);this.b.setXYZW(i,s[4],s[5],s[6],s[7])}
    this.a.needsUpdate=this.b.needsUpdate=true;this.g.instanceCount=n;this.uS.value=S;this.r.setRenderTarget(target);this.r.render(this.sc,quadCam)}
  update(px,pz,dt,snowing){const r=this.r,ac=r.autoClear;r.autoClear=false;
    const st=TS/32,cx=Math.round(px/st)*st,cz=Math.round(pz/st)*st;
    if(cx!==this.cx||cz!==this.cz){const all=this.cx===null||Math.abs(cx-this.cx)>=TS||Math.abs(cz-this.cz)>=TS,u=this.init.material.uniforms;u.c.value.set(cx,cz);r.setRenderTarget(this.fine);
      const rect=(a,b,c,d)=>{u.rc.value.set(a,b,c,d);r.render(this.isc,quadCam)};
      if(all)rect(0,0,1,1);else{const strip=(o,n,f)=>{if(o===n)return;let lo=n>o?o+TS/2:n-TS/2,hi=n>o?n+TS/2:o-TS/2,a=(lo/TS)-Math.floor(lo/TS),w=(hi-lo)/TS;if(a+w>1){f(a,1);f(0,a+w-1)}else f(a,a+w)};
        strip(this.cx,cx,(a,b)=>rect(a,0,b,1));strip(this.cz,cz,(a,b)=>rect(0,a,1,b))}
      this.cx=cx;this.cz=cz;U.uTC.value.set(cx,cz)}
    this.ft+=dt;if(this.ft>2.5){this.fade.material.uniforms.k.value=this.ft*(.00022+.0022*snowing);this.ft=0;for(const t of[this.fine,this.coarse]){r.setRenderTarget(t);r.render(this.fsc,quadCam)}}
    if(this.q.length){const f=[],c=[];for(const s of this.q){const mx=(s[0]+s[2])/2,mz=(s[1]+s[3])/2;c.push([s[0]+256,s[1]+256,s[2]+256,s[3]+256,Math.max(s[4],.3),s[5]*Math.min(1,s[4]/.3),s[6]*Math.min(1,s[4]/.4),s[7]]);
        if(Math.abs(mx-cx)>TS/2-1||Math.abs(mz-cz)>TS/2-1)continue;const ox=Math.floor(mx/TS)*TS,oz=Math.floor(mz/TS)*TS,m=2.5;const X=[0],Z=[0];if(mx-ox<m)X.push(TS);if(mx-ox>TS-m)X.push(-TS);if(mz-oz<m)Z.push(TS);if(mz-oz>TS-m)Z.push(-TS);
        for(const a of X)for(const b of Z)f.push([s[0]-ox+a,s[1]-oz+b,s[2]-ox+a,s[3]-oz+b,s[4],s[5],s[6],s[7]])}
      this.q.length=0;for(let i=0;i<c.length;i+=this.max)this.draw(this.coarse,512,c.slice(i,i+this.max));for(let i=0;i<f.length;i+=this.max)this.draw(this.fine,TS,f.slice(i,i+this.max))}
    r.setRenderTarget(null);r.autoClear=ac}
}
// ================================================================ fener ışık haritası
export class LightMap{
  constructor(r){this.r=r;this.rt=new THREE.WebGLRenderTarget(1024,1024,{count:LITE?2:1,type:HT,depthBuffer:false,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter});U.uLM.value=this.rt.texture;if(LITE)U.uLL.value=this.rt.textures[1];this.L=[];
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);this.max=160;this.a=new THREE.InstancedBufferAttribute(new Float32Array(this.max*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(this.max*4),4);g.setAttribute('a',this.a);g.setAttribute('b',this.b);this.g=g;
    const m=new THREE.Mesh(g,new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,uniforms:LITE?{uHN:U.uHN,uLC:U.uLC}:{uLC:U.uLC},vertexShader:`in vec3 position;in vec4 a,b;uniform vec2 uLC;out vec2 q;flat out vec4 A,B;void main(){q=position.xy*b.y;A=a;B=b;gl_Position=vec4((a.xz-uLC+q)/256.,0.,1.);}`,
      fragmentShader:`precision highp float;in vec2 q;flat in vec4 A,B;${LITE?'precision highp sampler2D;uniform sampler2D uHN;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;':'out vec4 o;'}void main(){float d=length(q),w=clamp(1.-pow(d/B.y,3.),0.,1.);float i=A.w*w*w/(1.+d*d/(B.x*B.x));o=${LITE?'vec4(-q.x*i,i*A.y,-q.y*i,i)':'B.z>.5?vec4(0.,0.,i,0.):vec4(i,i*A.y,0.,0.)'};${LITE?'float y=max(texelFetch(uHN,ivec2(clamp((A.xz+q)*2.+1024.5,0.,2048.)),0).r,0.),dy=clamp(A.y-y,-1.4,2.2);i/=1.+dy*dy*.05;o2=vec4(normalize(vec3(-q.x,dy+.03,-q.y))*i,i);':''}}`}));
    m.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(m);this.dirty=true}
  add(x,y,z,k,core=2.2,rad=20,teal=0){const l={x,y,z,k,core,rad,teal,on:1};this.L.push(l);this.dirty=true;return l}
  teal(x,z){let b=null,d=1e9;for(const l of this.L)if(l.teal){const q=Math.hypot(l.x-x,l.z-z);if(q<d){d=q;b=l}}if(b)U.uTl.value.set(b.x,b.y,b.z,d<95?b.k:0)}
  // elde taşınan fener dokuya yazılmaz, doğrudan hesaplanır
  touch(l){if(LITE){l.hand=1;U.uHL.value.set(l.x,l.y,l.z,l.k*.72)}else this.dirty=true}
  // ışık haritası 512 m'lik penceredir; oyuncu uzaklaşınca pencere kayar ve yeniden yazılır
  center(x,z){const c=U.uLC.value;if(Math.abs(x-c.x)<90&&Math.abs(z-c.y)<90)return;c.set(Math.round(x/64)*64,Math.round(z/64)*64);this.once=0;for(const l of this.L)l.p=null;this.dirty=true}
  update(){if(!this.dirty)return;this.dirty=false;if(LITE)return this.fast();let n=0;for(const l of this.L){if(LITE&&l.teal)U.uTl.value.set(l.x,l.y,l.z,l.k);if(l.k*l.on<.002||n>=this.max||LITE&&(l.teal||l.hand)||Math.abs(l.x-U.uLC.value.x)>280||Math.abs(l.z-U.uLC.value.y)>280)continue;this.a.setXYZW(n,l.x,l.y,l.z,l.k*l.on);this.b.setXYZW(n,l.core,l.rad,l.teal,0);n++}
    this.a.needsUpdate=this.b.needsUpdate=true;this.g.instanceCount=n;const r=this.r,c=r.getClearColor(new THREE.Color()),al=r.getClearAlpha(),ac=r.autoClear;r.autoClear=false;r.setClearColor(0,0);r.setRenderTarget(this.rt);r.clear();if(n)r.render(this.sc,quadCam);r.setRenderTarget(null);r.setClearColor(c,al);r.autoClear=ac}
}
// ================================================================ arazi
LightMap.prototype.fast=function(){const r=this.r;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;const grow=(x,z,R)=>{x0=Math.min(x0,x-R);z0=Math.min(z0,z-R);x1=Math.max(x1,x+R);z1=Math.max(z1,z+R)},A=[];
  const C=U.uLC.value;for(const l of this.L){if(l.teal||l.hand)continue;const k=l.k*l.on<.002||Math.abs(l.x-C.x)>280||Math.abs(l.z-C.y)>280?0:l.k*l.on,p=l.p||(l.p=[0,0,0,0]);if(p[3]!==k||k&&(p[0]!==l.x||p[1]!==l.y||p[2]!==l.z)){if(p[3])grow(p[0],p[2],l.rad);if(k)grow(l.x,l.z,l.rad);p[0]=l.x;p[1]=l.y;p[2]=l.z;p[3]=k}if(k)A.push(l)}
  if(x1<x0)return;const a=clamp(Math.floor((x0-C.x+256)*2)-1,0,1024),b=clamp(Math.floor((z0-C.y+256)*2)-1,0,1024),c=clamp(Math.ceil((x1-C.x+256)*2)+1,0,1024),d=clamp(Math.ceil((z1-C.y+256)*2)+1,0,1024);if(c<=a||d<=b)return;let n=0;
  for(const l of A){if(n>=this.max||l.x+l.rad<x0||l.x-l.rad>x1||l.z+l.rad<z0||l.z-l.rad>z1)continue;this.a.setXYZW(n,l.x,l.y,l.z,l.p[3]);this.b.setXYZW(n++,l.core,l.rad,0,0)}
  this.a.needsUpdate=this.b.needsUpdate=true;this.g.instanceCount=n;const col=r.getClearColor(new THREE.Color()),al=r.getClearAlpha(),ac=r.autoClear,t=this.rt;if(!this.once){this.once=1;r.setClearColor(0,0);r.setRenderTarget(t);r.clear()}r.autoClear=false;r.setClearColor(0,0);t.scissorTest=true;t.scissor.set(a,b,c-a,d-b);r.setRenderTarget(t);r.clear();if(n)r.render(this.sc,quadCam);t.scissorTest=false;r.setRenderTarget(null);r.setClearColor(col,al);r.autoClear=ac};
export function initMaps(r){U.uHN.value=floatTex(hN,N1);U.uHF.value=floatTex(hF,FN);U.uNN.value=normalTex(hN,N1,NEAR/(N1-1));U.uNF.value=normalTex(hF,FN,FAR/(FN-1));
  const t=new THREE.DataTexture(mask,MN,MN,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;U.uMask.value=t;}
export const bakeAll=r=>bake(r);
export function makeTerrain(Q){
  if(LITE)return karTerrain(Q);
  const m=Q.grid,cell=12.8/m,LV=Q.levels,pos=[],idx=[];
  for(let L=0;L<LV;L++){const b=pos.length/3,h=m/2,hole=L?m/4-1:-1;for(let j=-h;j<=h;j++)for(let i=-h;i<=h;i++)pos.push(i,L,j);
    for(let j=-h;j<h;j++)for(let i=-h;i<h;i++){if(i>=-hole&&i<hole&&j>=-hole&&j<hole)continue;const a=b+(j+h)*(m+1)+i+h,c=a+m+1;if((i+j)&1)idx.push(a,c,a+1,a+1,c,c+1);else idx.push(a,c,c+1,a,c+1,a+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const ctr={value:new THREE.Vector2()};
  const mat=new THREE.MeshStandardMaterial({roughness:.95});
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,{uCtr:ctr});
    sh.vertexShader='precision highp sampler2D;uniform sampler2D uHN,uHF;uniform vec2 uCtr;varying vec3 vW;\n'+TRAIL+`
     float bl(sampler2D t,vec2 u,int n){vec2 f=fract(u);ivec2 i=ivec2(floor(u)),m=ivec2(n-1);float a=texelFetch(t,clamp(i,ivec2(0),m),0).r,b=texelFetch(t,clamp(i+ivec2(1,0),ivec2(0),m),0).r,c=texelFetch(t,clamp(i+ivec2(0,1),ivec2(0),m),0).r,d=texelFetch(t,clamp(i+ivec2(1),ivec2(0),m),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
     float hgt(vec2 p){vec2 a=abs(p);return max(a.x,a.y)<506.?bl(uHN,(p/${NEAR}.+.5)*${N1-1}.,${N1}):bl(uHF,(p/${FAR}.+.5)*${FN-1}.,${FN});}\n`+sh.vertexShader
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0,1,0);')
      .replace('#include <begin_vertex>',`float c=${cell.toFixed(6)}*exp2(position.y);vec2 o=floor(uCtr/(c*2.)+.5)*c*2.;vec2 g=position.xz;float e=max(abs(g.x),abs(g.y))/${(m/2).toFixed(1)};float mo=smoothstep(.72,.94,e);vec2 od=mod(g,2.);g-=od*mo;vec2 P=o+g*c;
        float hh=hgt(P);if(c<.7){float e=max(c*.55,.05);vec2 q=(trail(P)*2.+trail(P+vec2(e,e))+trail(P+vec2(-e,e))+trail(P+vec2(e,-e))+trail(P-vec2(e)))/6.;hh+=trailH(q*vec2(1.,.7))*(1.-smoothstep(.3,.7,c));}
        vec3 transformed=vec3(P.x,hh,P.y);vW=transformed;`);
    sh.fragmentShader='precision highp sampler2D;uniform sampler2D uNN,uNF;varying vec3 vW;\n'+COMMON+TRAIL+KAYA+sh.fragmentShader
      .replace('#include <map_fragment>',/*glsl*/`
        vec2 P=vW.xz;float dc=length(vW-cameraPosition);vec2 aa=abs(P);float nr=1.-smoothstep(494.,506.,max(aa.x,aa.y));
        vec2 gr=mix(texture2D(uNF,(P/${FAR}.+.5)*${(FN-1)/FN}+${.5/FN}).rg,texture2D(uNN,(P/${NEAR}.+.5)*${(N1-1)/N1}+${.5/N1}).rg,nr);
        vec4 mk=texture2D(uMask,(P/${NEAR}.+.5)*${(MN-1)/MN}+${.5/MN})*nr;vec2 g0=gr;
        vec2 tr=vec2(0);
        if(nr>0.){tr=trail(P);float nk=1.-smoothstep(14.,46.,dc);if(nk>0.){float e=mix(.045,.12,smoothstep(3.,20.,dc));gr+=vec2(trailH(trail(P+vec2(e,0)))-trailH(trail(P-vec2(e,0))),trailH(trail(P+vec2(0,e)))-trailH(trail(P-vec2(0,e))))/(2.*e)*nk;}
          else{float e=.3;gr+=vec2(trailH(trail(P+vec2(e,0)))-trailH(trail(P-vec2(e,0))),trailH(trail(P+vec2(0,e)))-trailH(trail(P-vec2(0,e))))/(2.*e)*(1.-smoothstep(60.,120.,dc));}}
        // rüzgâr dalgacıkları + ince tane
        float d1=1.-smoothstep(10.,55.,dc),d2=1.-smoothstep(2.5,10.,dc);
        if(d1>0.){float e=.05;vec2 q=P*vec2(1.1,3.1)+vec2(vn(P*.35)*3.,0.);float a=vn(q),b=vn(q+vec2(e*1.1,0)),c=vn(q+vec2(0,e*3.1));gr+=vec2(b-a,c-a)/e*.030*d1*(1.-mk.b*.6)*(1.-tr.r);
          vec2 q2=P*19.;float e2=.01;a=vn(q2)+.5*vn(q2*2.3);b=vn(q2+vec2(.19,0))+.5*vn((q2+vec2(.19,0))*2.3);c=vn(q2+vec2(0,.19))+.5*vn((q2+vec2(0,.19))*2.3);gr+=vec2(b-a,c-a)/e2*.0022*d2*(1.+1.6*tr.r+1.2*tr.g);}
        vec3 WN=normalize(vec3(-gr.x,1.,-gr.y));
        float sl=length(g0);vec3 snow=vec3(.80,.83,.875);float ao=1.;
        // uzak dağlar: dik yamaçta kaya, alçakta orman
        float rk=mix(smoothstep(.72,1.05,sl+(fb(P*.035)-.5)*.75),smoothstep(1.05,1.55,sl),nr);
        if(rk>0.){float st=vn(vec2(vW.y*.11+fb(P*.02)*6.,P.x*.01+P.y*.013));vec3 rc=mix(vec3(.10,.105,.125),vec3(.24,.23,.235),st);rc=mix(rc,kaya(vW),nr);snow=mix(snow,rc,rk*.92);}
        float fo=(1.-nr)*smoothstep(.44,.62,fb(P*.0125+3.)*.9+.12-(vW.y-120.)*.0011)*(1.-smoothstep(230.,330.,vW.y))*(1.-smoothstep(.95,1.3,sl))*smoothstep(500.,640.,length(P));
        if(fo>0.){float s=vn(P*.33)*.6+vn(P*.12)*.4;snow=mix(snow,mix(vec3(.030,.055,.065),vec3(.34,.41,.49),smoothstep(.45,.85,s)),fo*.86);}
        snow=mix(snow,vec3(.80,.80,.81),mk.b*.5);snow*=1.-.10*mk.b*vn(P*3.);
        ao*=1.-.42*mk.a*(1.-.35*mk.b);ao*=1.-.38*tr.r*smoothstep(0.,.8,tr.r);
        vec3 deep=mix(vec3(1.),vec3(.72,.86,1.),tr.r*.55);snow*=deep;
        diffuseColor.rgb=snow;`)
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(WN,0.)).xyz);')
      .replace('#include <aomap_fragment>',/*glsl*/`
        reflectedLight.indirectDiffuse*=ao*(.80+.2*WN.y)*mix(1.,.78+.22*WN.y,.6);
        vec3 V=normalize(cameraPosition-vW);vec3 lamp=lampLight(vW,WN);reflectedLight.directDiffuse+=snow*lamp*mix(1.,ao,.6);
        // ışığın karın içinde dağılması
        float wr=max(dot(WN,uSun)*.6+.4,0.)-max(dot(WN,uSun),0.);reflectedLight.directDiffuse+=snow*uSunC*max(wr,0.)*vec3(.20,.13,.12)*.32;
        // kar taneleri: tek tek parlayan yüzeyler
        float gd=1.-smoothstep(5.,26.,dc);if(gd>0.&&rk<.1){float acc=0.;vec3 HL=normalize(V+uSun);for(int i=0;i<2;i++){float s=i==0?85.:37.;vec2 q=P*s;vec2 c=floor(q);vec3 r=h33(vec3(c,float(i)));if(r.x>.86){vec3 fn=normalize(vec3(r.y-.5,.55,r.z-.5)+WN*.4);float tw=pow(max(dot(fn,HL),0.),160.);vec2 f=fract(q)-.5;acc+=tw*smoothstep(.45,.1,length(f))*(i==0?1.:.7);}}
          reflectedLight.directSpecular+=acc*gd*(uSunC*5.+lamp*3.);}`)
      .replace('#include <fog_fragment>',FOGF);};
  const me=new THREE.Mesh(g,mat);me.frustumCulled=false;me.receiveShadow=true;me.userData.ctr=ctr.value;return me}
// ================================================================ göl buzu
export function makeIce(Q){
  const uR={value:null},uRM={value:new THREE.Matrix4()},uRk={value:0};
  const mat=rawMat({uniforms:{uR,uRM,uRk},vertexShader:LITE?iceVert:`varying vec3 vW;varying vec4 vR;uniform mat4 uRM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uRM*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:LITE?fastIceFrag:TRAIL+/*glsl*/`varying vec3 vW;varying vec4 vR;uniform sampler2D uR;uniform float uRk;
    vec2 cr(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=vec2(h21(i+g),h21(i+g+37.7));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(b-a,a);}
    void main(){vec2 P=vW.xz;vec3 V=normalize(cameraPosition-vW);float dc=length(cameraPosition-vW);vec2 par=V.xz/max(V.y,.18);
      vec2 w=vec2(vn(P*.5),vn(P*.5+9.))*1.4;
      float c1=1.-smoothstep(0.,.020+dc*.0006,cr(P*.16+w*.16).x);vec2 P2=P-par*.22;float c2=1.-smoothstep(0.,.07+dc*.0008,cr(P2*.36+w*.2+5.).x);vec2 P3=P-par*.6;float c3=1.-smoothstep(0.,.11,cr(P3*.24+w*.3+15.).x);
      vec2 bq=(P-par*.4)*2.6;vec2 bc=floor(bq);float bh=h21(bc);float bub=bh>.86?smoothstep(.34*fract(bh*77.),.0,length(fract(bq)-.5)-.04)*(1.-smoothstep(6.,20.,dc)):0.;
      float frost=smoothstep(.38,.78,fb(P*.22))*.75;float fr2=vn(P*7.)*.5+vn(P*19.)*.5;
      vec2 t=trail(P);float scr=smoothstep(.08,.45,t.r);
      vec3 amb=uAmb;vec3 L=uSunC*max(uSun.y,0.)*.9+amb*1.1;
      vec3 deep=mix(vec3(.010,.035,.055),vec3(.022,.080,.110),smoothstep(-.2,.5,fb(P*.05)));vec3 col=deep*L*1.7;
      col+=vec3(.42,.62,.70)*L*(c2*.22+c3*.10+bub*.30);col=mix(col,vec3(.72,.84,.90)*L*.62,clamp(c1*.55+frost*(.35+.5*fr2)*.55+scr*.62,0.,.92));
      vec3 lamp=lampLight(vW,vec3(0,1,0));col+=lamp*(.10+.5*clamp(frost+c1*.4+scr*.6,0.,1.));
      vec2 rip=(vec2(vn(P*3.),vn(P*3.+7.))-.5)*.028+(vec2(vn(P*14.),vn(P*14.+3.))-.5)*.012;vec3 N=normalize(vec3(rip.x,1.,rip.y));
      vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=skyGrad(R);vec3 rf=sky;
      if(uRk>0.){vec2 uv=vR.xy/vR.w+rip*1.6;vec3 a=vec3(0);float bl=.0015+.004*frost;a+=texture2D(uR,uv).rgb*.4;a+=texture2D(uR,uv+vec2(bl,bl*2.)).rgb*.2;a+=texture2D(uR,uv-vec2(bl,bl*2.)).rgb*.2;a+=texture2D(uR,uv+vec2(0,-bl*3.)).rgb*.2;rf=mix(sky,a,uRk);}
      float F=.05+.95*pow(1.-clamp(dot(N,V),0.,1.),4.2);F*=1.-.55*clamp(frost+scr*.6,0.,1.);col=mix(col,rf,clamp(F+.06,0.,1.));
      vec3 HL=normalize(V+uSun);float sp=pow(max(dot(N,HL),0.),420.)*5.+pow(max(dot(N,HL),0.),60.)*.22;col+=uSunC*sp*(1.-frost*.6);
      gl_FragColor=vec4(doFog(col,vW),1.);}`});
  const g=new THREE.PlaneGeometry(170,140,LITE?28:1,LITE?23:1);g.rotateX(-Math.PI/2);const me=new THREE.Mesh(g,mat);me.position.set(-55,0,35);
  // düzlem yansıması
  const rt=new THREE.WebGLRenderTarget(4,4,LITE?{type:THREE.UnsignedInt101111Type,format:THREE.RGBFormat,resolveDepthBuffer:false}:{type:HT,samples:0}),cam=new THREE.PerspectiveCamera();uR.value=rt.texture;
  const pl=new THREE.Plane(),q=new THREE.Vector4(),cp=new THREE.Vector4(),v=new THREE.Vector3(),fr=new THREE.Frustum(),mm=new THREE.Matrix4(),box=new THREE.Box3(new THREE.Vector3(-135,-.3,-30),new THREE.Vector3(25,.3,100));
  me.userData.reflect=(r,scene,c,hide,on)=>{uRk.value=0;if(!on||c.position.y<.05)return;mm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);fr.setFromProjectionMatrix(mm);if(!fr.intersectsBox(box))return;
    const s=r.getDrawingBufferSize(new THREE.Vector2()),W=Math.round(s.x*Q.refl),Hh=Math.round(s.y*Q.refl);if(rt.width!==W||rt.height!==Hh)rt.setSize(W,Hh);
    cam.near=c.near;cam.far=c.far;cam.projectionMatrix.copy(c.projectionMatrix);cam.position.set(c.position.x,-c.position.y,c.position.z);
    const f=v.set(0,0,-1).applyQuaternion(c.quaternion).clone(),u=new THREE.Vector3(0,1,0).applyQuaternion(c.quaternion);f.y*=-1;u.y*=-1;cam.fov=c.fov;cam.aspect=c.aspect;cam.up.copy(u);cam.lookAt(cam.position.clone().add(f));
    // aynalanmış görüntü: x ekseni terslenir, doku matrisi bunu karşılar
    cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    pl.set(new THREE.Vector3(0,1,0),0).applyMatrix4(cam.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant+.02);const P=cam.projectionMatrix;
    q.x=(Math.sign(cp.x)+P.elements[8])/P.elements[0];q.y=(Math.sign(cp.y)+P.elements[9])/P.elements[5];q.z=-1;q.w=(1+P.elements[10])/P.elements[14];cp.multiplyScalar(2/cp.dot(q));P.elements[2]=cp.x;P.elements[6]=cp.y;P.elements[10]=cp.z+1;P.elements[14]=cp.w;
    if(LITE)cam.layers.set(3);const vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);me.visible=false;const sa=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;const ort=r.getRenderTarget();r.setRenderTarget(rt);r.clear();r.render(scene,cam);r.setRenderTarget(ort);r.shadowMap.autoUpdate=sa;me.visible=true;hide.forEach((o,i)=>o.visible=vis[i]);uRk.value=1};
  return me}
