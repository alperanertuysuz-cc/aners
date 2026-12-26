// Buğulu cam: maske (silinen yer), buğu, damla
import{glAc,prog,hedef,sil,doku,bagla,Yigin,tam}from'./gl.js';
import{Damlalar,ENCOK}from'./damla.js';
import{Sahneler}from'./sahne.js';
const IZV=`#version 300 es
layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform vec2 uB;out vec2 p;flat out vec4 s;flat out vec4 t;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,d=a.zw-a.xy;float L=length(d);vec2 e=L>.001?d/L:vec2(1,0),n=vec2(-e.y,e.x);float w=b.x*1.12;
p=vec2(q.x>0.?L+w:-w,q.y*w);vec2 k=a.xy+e*p.x+n*p.y;s=vec4(L,b.x,b.y,b.z);t=vec4(a.xy,e);gl_Position=vec4(k/uB*2.-1.,0,1);gl_Position.y*=-1.;}`;
// tür 0 parmak/damla, 1 avuç, 2 nefes
const IZF=`#version 300 es
precision mediump float;in highp vec2 p;flat in highp vec4 s;flat in highp vec4 t;out vec4 o;
float h(float x){return fract(sin(x*91.7)*437.5);}float n1(float x){float i=floor(x),f=x-i;return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
void main(){highp float x=clamp(p.x,0.,s.x);float d=length(vec2(p.x-x,p.y))/s.y;if(d>1.12)discard;
if(s.z>1.5){float k=1.-smoothstep(0.,1.1,d);k*=k;o=vec4(k*s.w,0,0,k*s.w);return;}
if(s.z>.5){highp float m=dot(t.xy,vec2(-t.w,t.z))+p.y;float c=n1(m*.55)*.6+n1(m*.17+7.)*.4;float e=1.-smoothstep(.70,1.05,d);o=vec4(e*mix(.50,1.,smoothstep(.22,.62,c))*s.w);return;}
o=vec4((1.-smoothstep(.76,1.06,d))*s.w);}`;
const INF=`#version 300 es
precision mediump float;in highp vec2 v;uniform sampler2D tA;uniform highp vec2 uP;uniform float uI;out vec4 o;
vec3 g(highp vec2 d){vec3 c=texture(tA,v+d*uP).rgb;if(uI>.5){float m=max(c.r,max(c.g,c.b));c=c*c*(1.+uI*smoothstep(.66,1.,m));}return c;}
void main(){o=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25,1);}`;
const CIF=`#version 300 es
precision mediump float;in highp vec2 v;uniform sampler2D tA;uniform highp vec2 uP;out vec4 o;
#define G(x,y) texture(tA,v+vec2(x,y)*uP).rgb
void main(){o=vec4((G(-1.,0.)+G(1.,0.)+G(0.,-1.)+G(0.,1.))/6.+(G(-.7,-.7)+G(.7,-.7)+G(-.7,.7)+G(.7,.7))/12.,1);}`;
const CAMF=`#version 300 es
precision mediump float;in highp vec2 v;
uniform sampler2D tS,tB,tC,tM;uniform sampler2D tD;uniform highp vec2 uD;uniform vec3 uT;uniform float uG,uN;uniform highp vec2 uE;out vec4 o;
void main(){
 float r=texture(tM,v).r;
 vec4 d=texture(tD,v*uD);                     // ince damlacık dokusu: eğim xy, parlaklık, ince gren
 float l=texture(tD,v*uD*.061+.37).w;         // iri lekeler
 float q=r+(l-.5)*.34+(d.z-.5)*.10*step(.02,r);
 float f=(1.-smoothstep(.10,.60,q))*uN;
 vec2 g=vec2(dFdx(r),dFdy(r));                // silinen yerin kıyısı: ince su birikintisi
 float ke=min(1.,dot(g,g)*uE.x);
 vec3 s=texture(tS,v-g*uE.y).rgb;
 vec3 b=sqrt(texture(tB,v+(d.xy-.5)*.009).rgb),c=sqrt(texture(tC,v+(d.xy-.5)*.016).rgb);
 vec2 e=v-.5;float L=dot(c,vec3(.3,.55,.15));
 vec3 sis=mix(b,c,.88);sis=mix(sis,vec3(dot(sis,vec3(.33))),-.22)*.60+uT*(.165+.31*L)+(d.z-.5)*(.022+.075*L)*uG+(l-.5)*(.02+.05*L);
 sis/=1.+.55*max(0.,L-.55);sis*=1.-.22*dot(e,e)*(1.-L);
 vec3 k=f<.5?mix(s,b,f*2.):mix(b,sis,f*2.-1.);
 k+=ke*(1.-f)*(d.z*.5+.1)*(L+.10)*.55-ke*.05;
 o=vec4(k+(d.w-.5)*.012,1);}`;
const DAV=`#version 300 es
layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform vec2 uB;out vec2 p;flat out vec4 s;flat out vec3 c;
void main(){p=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*1.28;vec2 k=a.xy+p*vec2(a.z,a.z*a.w);k.y-=a.z*(a.w-1.)*.8;c=vec3(a.xy/uB,a.z);c.y=1.-c.y;s=b;gl_Position=vec4(k/uB*2.-1.,0,1);gl_Position.y*=-1.;}`;
const DAF=`#version 300 es
precision mediump float;in highp vec2 p;flat in highp vec4 s;flat in highp vec3 c;uniform sampler2D tB;uniform vec3 uA;out vec4 o;
void main(){vec2 q=p;float u=max(0.,-p.y);q.x*=1.+s.z*u*1.25;
 float w=1.+.10*sin(p.x*3.1+s.x*31.)*cos(p.y*2.6+s.x*17.);float d=length(q)*w;float aa=max(.05,uA.z/c.z);
 float k=1.-smoothstep(1.-aa,1.+aa*.4,d);float g=max(0.,1.-abs(length(q-vec2(0.,.10))*w-1.)*4.5)*.26*(1.-k);
 if(k+g<.01)discard;
 float e=d*d;e*=d;vec2 n=vec2(q.x,-q.y);
 vec3 t=sqrt(texture(tB,c.xy-n*vec2(uA.x,uA.y)*(.45+.75*e)).rgb);
 float L=dot(t,vec3(.33));
 vec3 h=t*mix(1.18,.42,e*e)+(.05+.22*L)*smoothstep(.45,.95,d)*max(0.,q.y);
 vec2 z=q-vec2(-.34,-.42);float y=max(0.,1.-dot(z,z)*9.);h+=y*y*(.22+.55*L);
 h=mix(h,h*.75,g);float al=(k*.96+g)*s.y;o=vec4(h*k*.96*s.y,al);}`;
function taneDoku(gl){ // ince yoğuşma dokusu: binlerce minik damlacık, döşenebilir
  const N=512,h=new Float32Array(N*N),R=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();
  for(let i=0;i<21000;i++){const x=R()*N,y=R()*N,r=.9+R()**5*3.4,k=.35+R()*.65;for(let b=-Math.ceil(r);b<=r+1;b++)for(let a=-Math.ceil(r);a<=r+1;a++){const X=Math.floor(x)+a,Y=Math.floor(y)+b,d=((X-x)**2+(Y-y)**2)/(r*r);if(d<1){const j=(Y&N-1)*N+(X&N-1);h[j]=Math.max(h[j],Math.sqrt(1-d)*k*Math.min(1.4,r*.55));}}}
  const G=[4,8,16,32,64].map(n=>{const g=new Float32Array(n*n);for(let i=0;i<n*n;i++)g[i]=R();return[n,g]});
  const u=new Uint8Array(N*N*4);let j=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++,j+=4){const i=y*N+x,dx=h[y*N+(x+1&N-1)]-h[y*N+(x+N-1&N-1)],dy=h[(y+1&N-1)*N+x]-h[(y+N-1&N-1)*N+x];let v=0,am=.5;for(const[n,g]of G){const a=x/N*n,b=y/N*n,X=a|0,Y=b|0,fx=a-X,fy=b-Y,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),q=(c,d)=>g[(Y+d)%n*n+(X+c)%n];v+=am*((q(0,0)*(1-sx)+q(1,0)*sx)*(1-sy)+(q(0,1)*(1-sx)+q(1,1)*sx)*sy);am*=.62;}
    u[j]=128+dx*105;u[j+1]=128+dy*105;u[j+2]=Math.min(255,60+h[i]*150-dy*60);u[j+3]=Math.min(255,Math.max(0,(v/1.27-.5)*300+128+(R()-.5)*26));}
  const d=doku(gl,N,N,{mip:1,rs:1,rt:1});gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,u);gl.generateMipmap(gl.TEXTURE_2D);return d;
}
export class Cam{
  constructor(cv){
    this.cv=cv;const gl=this.gl=glAc(cv);if(!gl)throw Error('webgl2');
    this.pI=prog(gl,IZF,IZV);this.pD=prog(gl,INF);this.pU=prog(gl,CIF);this.pC=prog(gl,CAMF);this.pW=prog(gl,DAF,DAV);
    this.pK=prog(gl,`#version 300 es
precision mediump float;in vec2 v;uniform vec4 uC;out vec4 o;void main(){o=uC;}`);
    this.pY=prog(gl,`#version 300 es
precision mediump float;in vec2 v;uniform sampler2D tA;out vec4 o;void main(){o=texture(tA,v);}`);
    this.tane=taneDoku(gl);this.iz=new Yigin(gl,1600,8);this.nIz=0;this.nef=new Yigin(gl,64,8);this.nNef=0;this.dam=new Yigin(gl,ENCOK,8);
    this.su=new Damlalar();this.sahne=new Sahneler(gl);this.sure=55;this.ac=0;this.hiz=0;this.olc=1;this.kat=1;this.say={};
  }
  boyut(w,h,dpr,ol=1){ // w,h: css; ol: iç çözünürlük çarpanı
    const gl=this.gl;this.w=w;this.h=h;let k=Math.min(dpr,2);const en=2560*1440;k=Math.min(k,Math.sqrt(en/(w*h)));if(Math.min(w,h)>620)k=Math.min(k,Math.max(1,Math.sqrt(1920*1080/(w*h))));k*=ol;
    const W=Math.max(2,Math.round(w*k)),H=Math.max(2,Math.round(h*k));this.k=W/w;
    if(W!=this.cv.width||H!=this.cv.height||!this.S){this.cv.width=W;this.cv.height=H;for(const d of[this.S,this.A,this.B,this.C,this.E,this.F])sil(gl,d);
      const f=gl.hdr?gl.R11F_G11F_B10F:gl.RGB10_A2,q=n=>[Math.max(2,Math.round(W/n)),Math.max(2,Math.round(H/n))];
      this.S=hedef(gl,W,H,gl.RGBA8);const n=Math.max(2,Math.round(H/270*2)/2);this.A=hedef(gl,...q(n),f);this.B=hedef(gl,...q(n*2),f);this.C=hedef(gl,...q(n*4),f);this.E=hedef(gl,...q(n*8),f);this.F=hedef(gl,...q(n*2),f);}
    const m=Math.min(1,1200/Math.max(w,h))*.8,mw=Math.round(w*m),mh=Math.round(h*m);
    if(!this.M||this.M.w!=mw||this.M.h!=mh){const e=this.M;this.M=hedef(gl,mw,mh,gl.RGBA8);if(e){gl.disable(gl.BLEND);gl.viewport(0,0,mw,mh);gl.useProgram(this.pY.p);bagla(gl,this.pY,'tA',e);gl.bindVertexArray(gl.bos);tam(gl);sil(gl,e);}else{gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT);}}
    this.su.boyut(w,h);
  }
  cizgi(x0,y0,x1,y1,w,tur=0,g=1){if(this.nIz>=1600)return;const a=this.iz.a,j=this.nIz++*8;a[j]=x0;a[j+1]=y0;a[j+2]=x1;a[j+3]=y1;a[j+4]=w;a[j+5]=tur;a[j+6]=g;}
  nefes(x,y,r,g){if(this.nNef>=64)return;const a=this.nef.a,j=this.nNef++*8;a[j]=a[j+2]=x;a[j+1]=a[j+3]=y;a[j+4]=r;a[j+5]=2;a[j+6]=g;}
  kare(dt,t){
    const gl=this.gl,W=this.cv.width,H=this.cv.height,U=(p,k,...a)=>gl['uniform'+a.length+'f'](p.u[k],...a);gl.bindVertexArray(gl.bos);
    this.su.adim(dt);const z=this.su.izler;for(let i=0;i<z.length;i+=5)this.cizgi(z[i],z[i+1],z[i+2],z[i+3],z[i+4],0,.96);
    // 1) maske: önce geri buğulan, sonra yeni izler
    gl.enable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,this.M.fb);gl.viewport(0,0,this.M.w,this.M.h);
    this.ac+=dt*255/(this.hiz>0?(this.hiz-=dt,2.6):this.sure);const n=Math.floor(this.ac);
    if(n>0){this.ac-=n;gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(this.pK.p);gl.uniform4f(this.pK.u.uC,n/255,n/255,n/255,n/255);tam(gl);}
    if(this.nNef){gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(this.pI.p);U(this.pI,'uB',this.w,this.h);this.nef.ciz(this.nNef);this.nNef=0;}
    if(this.nIz){gl.blendEquation(gl.MAX);gl.useProgram(this.pI.p);U(this.pI,'uB',this.w,this.h);this.iz.ciz(this.nIz);this.nIz=0;}
    gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);
    // 2) camın arkası
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.S.fb);gl.viewport(0,0,W,H);this.sahne.ciz(W,H,t,dt);gl.disable(gl.BLEND);
    // 3) bulanıklık basamakları
    const g=(p,a,b,s,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.fb);gl.viewport(0,0,b.w,b.h);gl.useProgram(p.p);bagla(gl,p,'tA',a);U(p,'uP',s/a.w,s/a.h);if(i!=null)U(p,'uI',i);tam(gl);};
    g(this.pD,this.S,this.A,this.S.w/this.A.w*.25,this.sahne.parla);g(this.pD,this.A,this.B,1,0);g(this.pD,this.B,this.C,1,0);g(this.pD,this.C,this.E,1,0);g(this.pU,this.E,this.C,1.9);g(this.pU,this.C,this.F,1.7);
    // 4) cam
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);const c=this.pC;gl.useProgram(c.p);bagla(gl,c,'tS',this.S);bagla(gl,c,'tB',this.A);bagla(gl,c,'tC',this.F);bagla(gl,c,'tM',this.M);bagla(gl,c,'tD',this.tane);
    const ds=1/(512*Math.max(.45,Math.min(.8,.8/this.k)));U(c,'uD',this.w*ds,this.h*ds);const T=this.sahne.ton;U(c,'uT',T[0],T[1],T[2]);U(c,'uG',T[3]);U(c,'uN',.985);const e=this.k;U(c,'uE',140*e*e,.030*e);tam(gl);
    // 5) damlalar
    const m=this.su.yaz(this.dam.a);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);const w=this.pW;gl.useProgram(w.p);bagla(gl,w,'tB',this.A);U(w,'uB',this.w,this.h);U(w,'uA',.13*Math.min(1,this.h/this.w),.17,1.1/this.k);this.dam.ciz(m);gl.disable(gl.BLEND);this.say.damla=m;
  }
}
