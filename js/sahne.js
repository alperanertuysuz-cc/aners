// Camın arkasındaki yerler
import{prog,resimDoku,bagla,tam}from'./gl.js';
const R='img/';
export const YERLER=[
  {id:'bogaz',ad:'Boğaz gecesi',r:['bogaz','vapur'],ton:[.62,.66,.95,1],odak:.5},
  {id:'koy',ad:'Karlı köy',r:['koy'],ton:[.66,.74,1,1],odak:.5},
  {id:'orman',ad:'Sisli orman',r:['orman'],ton:[1,.95,.82,1],odak:.5},
  {id:'tren',ad:'Akşam treni',r:['t_gok','t_uzak','t_orta','t_yakin'],ton:[1,.80,.74,1],odak:.42},
  {id:'foto',ad:'Kendi fotoğrafın',r:[],ton:[.86,.90,1,1],odak:.5}];
const HD=`#version 300 es
precision mediump float;in highp vec2 v;uniform sampler2D tA;uniform highp vec4 uC;uniform highp float uZ;uniform vec4 uP;out vec4 o;
#define KAR(q) texture(tA,vec2((q).x,1.-(q).y))
`;
// v: ekran (y yukarı) -> resim
const ARK={
bogaz:`void main(){highp vec2 c=(v-.5)*uC.xy+.5+uC.zw;highp float su=uP.x-c.y;float k=smoothstep(0.,.03,su);
 k*=smoothstep(0.,.02,.440-(c.x-.80)*1.61-c.y)*max(smoothstep(.10,.12,c.x),smoothstep(0.,.02,.315-c.y));
 highp float y=c.y*(60.+150.*c.y);highp vec2 d=vec2(sin(y*1.1+uZ*.8+c.x*9.)+.6*sin(y*2.3-uZ*1.1+c.x*23.),sin(y*1.7+uZ*.9)*.5)*(.0004+.0021*su)*k;
 vec3 a=KAR(c+d).rgb;highp vec2 h=floor(c*vec2(210.,118.));float r=fract(sin(dot(h,vec2(12.9,78.2)))*4375.5);
 float m=max(a.r,a.g);a*=1.+(.32*sin(uZ*(.6+r*2.4)+r*44.)-.10)*smoothstep(.35,.8,m);o=vec4(a,1);}`,
koy:`void main(){highp vec2 c=(v-.5)*uC.xy+.5+uC.zw;vec3 a=KAR(c).rgb;highp vec2 h=floor(c*vec2(26.,15.));float r=fract(sin(dot(h,vec2(12.9,78.2)))*4375.5);
 a*=1.+(.05*sin(uZ*(3.+r*3.)+r*44.)+.04*sin(uZ*7.3+r*9.))*smoothstep(.12,.5,a.r-a.b);o=vec4(a,1);}`,
orman:`void main(){highp vec2 c=(v-.5)*uC.xy+.5+uC.zw;highp float s=smoothstep(.35,1.,c.y);c.x+=sin(uZ*.55+c.y*5.+c.x*7.)*.0011*s;vec3 a=KAR(c).rgb;
 vec2 d=c-uP.xy;d.x*=1.78;float g=atan(d.x,-d.y),l=length(d);float n=.5+.5*sin(g*21.+uZ*.11)*sin(g*13.-uZ*.07+1.);n*=.6+.4*sin(g*37.+uZ*.16);
 a+=vec3(1.,.80,.46)*max(0.,n)*smoothstep(1.15,.1,l)*smoothstep(0.,.16,l)*.15*uP.z;o=vec4(a,1);}`,
foto:`void main(){highp vec2 c=(v-.5)*uC.xy+.5+uC.zw;o=vec4(KAR(c).rgb,1);}`};
ARK.tren=ARK.foto;
const KV=`#version 300 es
uniform vec4 uR,uK;out highp vec2 v;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);v=mix(uK.xy,uK.zw,q);gl_Position=vec4(mix(uR.xy,uR.zw,q)*2.-1.,0,1);}`;
const KF=`#version 300 es
precision mediump float;in highp vec2 v;uniform sampler2D tA;uniform vec4 uP;uniform highp float uZ;uniform vec4 uM;out vec4 o;
void main(){highp vec2 c=v;c.x+=sin(v.y*uP.y+uZ*2.1)*uP.x*v.y+sin(v.y*uP.y*2.3-uZ*1.6)*uP.x*.6*v.y;vec4 a=texture(tA,vec2(c.x,uP.z>.5?c.y:1.-c.y));if(uP.z>1.5)a=vec4(mix(uM.rgb,uM.rgb*uM.a,v.y),1.);else a.rgb=mix(a.rgb,uM.rgb*a.a,uM.a);o=a*uP.w;}`;
// direk ve teller (tren): v.x = metre, v.y = 0..1 ekran
const TF=`#version 300 es
precision highp float;in vec2 v;uniform vec4 uP;out vec4 o;
void main(){float x=fract(v.x/uP.x);float s=4.*x*(1.-x);float a=0.;for(int i=0;i<3;i++){float y=.90-.075*float(i)-(.085+.012*float(i))*s;a=max(a,1.-smoothstep(.0,uP.y,abs(v.y-y)-.0010));}
float d=min(x,1.-x)*uP.x;float b=uP.z;float p=clamp((b+.13-d)/(b+.02),0.,1.)*min(1.,.30/b)*step(v.y,.97);
float k=clamp((b+.95-d)/(b+.02),0.,1.)*min(1.,1.9/b)*step(abs(v.y-.875),.008);
float f=max(a*.55,max(p,k*.8));o=vec4(vec3(.055,.030,.045)*f,f);}`;
const PV=`#version 300 es
layout(location=0) in vec4 a;uniform vec4 uA,uB;uniform float uZ;out vec2 p;out float g;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;p=q;float d=a.z;
 float hz=mix(.35,1.,d);vec2 c=vec2(fract(a.x+uZ*uA.x*hz+sin(uZ*(.3+a.w*.5)+a.w*40.)*uA.z*hz),fract(a.y-uZ*uA.y*hz+cos(uZ*.4+a.w*50.)*uA.z*.5));c=c*1.16-.08;
 vec2 r=vec2(uB.x,uB.y)*mix(.28,1.,d*d);g=uB.z*mix(.35,1.,a.w)*mix(.9,.55,d*d);vec2 k=vec2(q.x*r.x+q.y*r.y*uB.w,q.y*r.y);gl_Position=vec4(c*2.-1.+k*vec2(uA.w,1.)*2.,0,1);}`;
const PF=`#version 300 es
precision mediump float;in vec2 p;in float g;uniform vec3 uR;out vec4 o;void main(){float d=dot(p,p);if(d>1.)discard;float k=(1.-d);k*=k*g;o=vec4(uR*k,k*.6);}`;
const yukle=(u,n=0)=>new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>n<4?setTimeout(()=>yukle(u,n+1).then(ok,no),350*2**n):no(Error(u));i.src=u+(n?'?t='+n:'')});
export class Sahneler{
  constructor(gl){this.gl=gl;this.D={};this.P={};this.kv=prog(gl,KF,KV);this.tel=prog(gl,TF,KV);this.pt=prog(gl,PF,PV);
    const n=420,a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=Math.random();this.va=gl.createVertexArray();gl.bindVertexArray(this.va);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(0,1);gl.bindVertexArray(null);
    this.y=null;this.yol=0;this.trenHiz=1;this.kx=this.ky=0;this.hx=this.hy=0;this.yag=.35;}
  get parla(){return({bogaz:10,koy:2.2,orman:.4,tren:1.2})[this.y&&this.y.id]||1.4}
  get ton(){return this.y?this.y.ton:[.7,.75,.9,1]}
  async sec(id,foto){
    const y=YERLER.find(q=>q.id==id);const D={};
    if(id=='foto'){if(this.D.foto)this.gl.deleteTexture(this.D.foto.foto.t);D.foto=resimDoku(this.gl,foto,{});}
    else if(this.D[id])Object.assign(D,this.D[id]);
    else{const im=await Promise.all(y.r.map(n=>yukle(R+n+'.webp')));y.r.forEach((n,i)=>{const s=/^t_[uoy]/.test(n);D[n]=resimDoku(this.gl,im[i],s?{pm:1,mip:1,rs:1}:n=='vapur'?{pm:1,mip:1}:{})});}
    this.D[id]=D;if(!this.P[id])this.P[id]=prog(this.gl,HD+ARK[id]);
    // en çok iki yerin resmi bellekte kalsın
    for(const k in this.D)if(k!=id&&k!=this.onceki&&k!='foto'){for(const n in this.D[k])this.gl.deleteTexture(this.D[k][n].t);delete this.D[k];}
    this.onceki=id;this.y=y;
  }
  kat(d,r,k,p=[0,0,0,1],m=[0,0,0,0],t=0){const gl=this.gl,q=this.kv;gl.useProgram(q.p);bagla(gl,q,'tA',d);gl.uniform4f(q.u.uR,...r);gl.uniform4f(q.u.uK,...k);gl.uniform4f(q.u.uP,...p);gl.uniform4f(q.u.uM,...m);gl.uniform1f(q.u.uZ,t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
  tane(n,W,H,t,hx,hy,sal,rx,ry,g,eg,renk){const gl=this.gl,q=this.pt;gl.useProgram(q.p);gl.uniform4f(q.u.uA,hx,hy,sal,H/W);gl.uniform4f(q.u.uB,rx,ry,g,eg);gl.uniform1f(q.u.uZ,t);gl.uniform3f(q.u.uR,...renk);gl.bindVertexArray(this.va);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.bindVertexArray(gl.bos);}
  ciz(W,H,t,dt){
    const gl=this.gl,y=this.y;gl.disable(gl.BLEND);if(!y){gl.clearColor(.05,.06,.09,1);gl.clear(gl.COLOR_BUFFER_BIT);return}
    const D=this.D[y.id],p=this.P[y.id],d=D[y.id=='tren'?'t_gok':y.id],as=W/H,ia=d.w/d.h;t%=3600;
    this.kx+=(this.hx-this.kx)*Math.min(1,dt*1.6);this.ky+=(this.hy-this.ky)*Math.min(1,dt*1.6);
    const z=.965;let sx=as<ia?as/ia*z:z,sy=as<ia?z:ia/as*z;const ox=(1-sx)*(y.odak-.5)*0+this.kx*.010+Math.sin(t*.09)*.004,oy=this.ky*.006+Math.sin(t*.07+1)*.003;
    const c=[sx,sy,Math.max(-(1-sx)/2,Math.min((1-sx)/2,ox+(as<ia?(1-sx)*(y.odak-.5):0))),Math.max(-(1-sy)/2,Math.min((1-sy)/2,oy))];
    gl.useProgram(p.p);bagla(gl,p,'tA',d);gl.uniform4f(p.u.uC,...c);if(p.u.uZ)gl.uniform1f(p.u.uZ,t);
    if(p.u.uP)gl.uniform4f(p.u.uP,...(y.id=='bogaz'?[.452,0,0,0]:[.405,.82,1,0]));tam(gl);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const E=(x,q)=>[(x-.5-c[2])/sx+.5,(q-.5-c[3])/sy+.5];
    if(y.id=='bogaz'){const v=D.vapur,x=.93-((t+34)%120)/120*.92,g=.150,h=g*v.h/v.w*ia,b=.372;const[a0,b0]=E(x-g/2,b),[a1,b1]=E(x+g/2,b+h);
      const s0=Math.max(0,E(.106,0)[0]*W|0),s1=Math.min(W,E(.842,0)[0]*W|0);gl.enable(gl.SCISSOR_TEST);gl.scissor(s0,0,Math.max(0,s1-s0),H);
      this.kat(v,[a0,b0-(b1-b0)*1.0,a1,b0+.002],[1,1,0,0],[.012,26,0,.55],[0,0,0,0],t);this.kat(v,[a0,b0,a1,b1],[1,0,0,1]);gl.disable(gl.SCISSOR_TEST);}
    if(y.id=='tren'){
      this.yol+=dt*24*this.trenHiz;const s=this.yol,J=Math.sin(t*1.9)*.0012+Math.sin(t*5.3)*.0006;
      const S=(d,P,hm,top,bot,x,m,pr=[0,0,0,1])=>{const h=top-bot,en=P/hm*h/as;const k=x/P;this.kat(d,[0,bot+J,1,top+J],[k,0,k+1/en,1],pr,m)};
      const Z=(y,x,m)=>this.kat(D.t_yakin,[0,-.03,1,y+J],[0,0,1,1],[0,0,2,1],m);
      Z(.318,s*.62,[.50,.23,.195,.22]);S(D.t_uzak,620,88,.62,.285,s*.62,[0,0,0,0]);
      Z(.092,s,[.05,.026,.024,2.1]);S(D.t_orta,150,24,.60,.02,s,[0,0,0,0]);
      const q=this.tel;gl.useProgram(q.p);const m=8.2*as;gl.uniform4f(q.u.uR,0,.26,1,1);gl.uniform4f(q.u.uK,s,.26+J*3,s+m,1+J*3);gl.uniform4f(q.u.uP,46,1.2/H,.32*this.trenHiz+.02,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      S(D.t_yakin,46,7.2,.30,-.13,s,[0,0,0,0]);
    }
    if(y.id=='koy')this.tane(420,W,H,t,.012,.055,.018,.0042,.0042,.85,0,[.86,.90,1]);
    else if(y.id=='orman')this.tane(90,W,H,t,.006,-.008,.03,.0024,.0024,.55,0,[1,.86,.52]);
    if(y.id!='koy'&&y.id!='foto'&&this.yag>.02){const tr=y.id=='tren';this.tane(Math.round(60+this.yag*330),W,H,t,tr?-.9:.05,1.55,.0,.0011,.030+.02*this.yag,y.id=='orman'?.22:.17,tr?.75:-.05,y.ton);}
  }
}
