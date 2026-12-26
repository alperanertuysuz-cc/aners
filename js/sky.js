// Gökyüzü, gün döngüsü, kar yağışı, duman ve buhar, kuzey ışıkları
import * as THREE from 'three';
import {U,rawMat,clamp,lerp,ss,rng,LITE} from './core.js';
import {SkyMap,SKYREAD,fogMap} from './fast.js';
const C=h=>new THREE.Color(h);
// saat: tepe, ufuk, güneş yanı parıltı, ışık rengi, ışık şiddeti, ortam rengi, ortam şiddeti, pozlama, pencere, gece
const KEY=[
 [0,  '#050c22','#14264a','#1b3560','#a9c4ff',1.05,'#35548f',.80,1.28,1.0,1],
 [5.4,'#0a1533','#26365f','#5d4a6d','#a9c4ff',.55,'#3b558c',.78,1.26,1.0,.8],
 [6.6,'#2a4078','#a8848f','#e07a55','#ff9a6a',.35,'#6a7fae',.85,1.15,.9,.15],
 [7.8,'#4a74b4','#d6ccd9','#ff9c58','#ffb482',2.4,'#7f9ccf',.80,.90,.55,0],
 [10.5,'#2f69b8','#b9d4ea','#fff0d2','#fff0dc',3.9,'#8fb4e6',.86,.80,.28,0],
 [14, '#2f68b6','#c0d6ea','#ffe9c4','#ffe9cc',3.8,'#8fb2e2',.86,.82,.3,0],
 [16, '#3a70bd','#d3deec','#ffab4e','#ffc27a',3.9,'#7ba0e0',.76,.92,.6,0],
 [17, '#3159ab','#cdb4c2','#ff8230','#ff9450',2.7,'#6a88d0',.78,1.05,.9,.02],
 [17.7,'#23469c','#b98f9c','#ff7444','#ff7a55',.18,'#5474c4',.92,1.22,1.0,.12],
 [18.5,'#143684','#4a78c4','#a8688a','#a9c4ff',.40,'#4a78cc',1.0,1.5,1.0,.45],
 [20.5,'#060f29','#182c54','#1e3a68','#a9c4ff',1.0,'#38589a',.82,1.3,1.0,1],
 [24, '#050c22','#14264a','#1b3560','#a9c4ff',1.05,'#35548f',.80,1.28,1.0,1]].map(k=>k.map((v,i)=>typeof v==='string'?C(v):v));
export class Sky{
  constructor(scene,Q,R){this.R=R;this.scene=scene;this.h=16.9;this.Q=Q;
    this.sun=new THREE.DirectionalLight(0xffffff,1);this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(Q.shadow,Q.shadow);const e=this.ext=Q.shExt;Object.assign(s.camera,{left:-e,right:e,top:e,bottom:-e,near:1,far:260});s.bias=-.0006;s.normalBias=.05;s.radius=2.2;if(!LITE)scene.add(this.sun,this.sun.target);
    this.hemi=new THREE.HemisphereLight(0xffffff,0xffffff,1);if(!LITE)scene.add(this.hemi);
    this.expo=1;this.aur={value:0};this.uS={value:new THREE.Vector3()};this.uMo={value:new THREE.Vector3()};this.cloud={value:.5};
    const FS_SLOW=/*glsl*/`uniform float uAur,uCl,uSteps;uniform vec3 uS,uMo;vec3 sky(vec3 n){vec3 c=skyGrad(n);float sd=dot(n,uS);c+=uGlow*(pow(max(sd,0.),24.)*.55+pow(max(sd,0.),220.)*1.4)*smoothstep(-.12,.02,uS.y);if(uNight>.01){float mq=dot(n,normalize(vec3(.55,.35,-.76)));float mw=exp(-mq*mq*16.);c+=vec3(.10,.12,.2)*mw*fb(n.xz*6.+n.y*5.)*uNight*smoothstep(.05,.4,n.y)*.9;}if(uMo.y>-.05){float md=dot(n,uMo);c+=vec3(.42,.55,.85)*pow(max(md,0.),40.)*.10*(.25+.75*uNight);}
// kuzey ışıkları: yükseldikçe yeşilden mora dönen, rüzgârda dalgalanan perdeler
        if(uAur>.01&&n.y>.02){vec2 p=n.xz/(abs(n.x)+n.y+abs(n.z));vec2 a=vec2(p.x+p.y,p.x-p.y)*.5+.5;c+=mix(texture2D(uA,a).rgb,texture2D(uB,a).rgb,uM);}
        if(n.y>.01){vec2 p=n.xz/(n.y+.16)*1.25+vec2(uT*.0035,uT*.001);float f=fb(p*1.2+fb(p*2.6)*.55);float k=smoothstep(.62-uCl*.42,1.02-uCl*.32,f);float th=fb(p*1.2+uS.xz*.10+.05);vec3 cc=mix(uHor*1.08+uAmb*.10,uZen*.7+uHor*.35,clamp((f-th)*-3.+.45,0.,1.));cc+=uGlow*pow(max(sd,0.)*.999,5.)*.8*(1.-k*.5)*smoothstep(-.2,.0,uS.y);c=mix(c,cc,k*.85*smoothstep(.01,.20,n.y));}
        return min(all(lessThan(abs(c),vec3(1e4)))?max(c,0.):vec3(0.),vec3(40.));}`;
    const FS_AUR=/*glsl*/`uniform float uAur,uSteps;vec3 sky(vec3 n){if(n.y>.02){vec3 a=vec3(0);float j=.5;for(float i=0.;i<48.;i++){if(i>=uSteps)break;float t=(i+j)/uSteps;vec2 p=n.xz/(n.y+.22)*mix(1.,1.62,t);
            float w=vn(p*.9+vec2(uT*.010,2.))*2.6+vn(p*2.1-vec2(3.,uT*.016))*.8;float q=p.x*.55+p.y*1.7+w;float cu=1.-abs(sin(q*1.15));cu=cu*cu*cu;cu=cu*.55+cu*cu*cu*.75;
            float ray=.35+.95*vn(vec2(p.x*9.-p.y*3.+w*2.,uT*.16))*(.5+.8*vn(vec2(p.x*23.+p.y*5.,uT*.28+4.)));float ms=smoothstep(.12,.50,vn(p*.55+vec2(uT*.006,11.)));
            vec3 k=mix(mix(vec3(.12,1.,.40),vec3(.06,.78,.72),smoothstep(0.,.45,t)),vec3(.66,.18,.92),smoothstep(.38,1.,t));a+=k*cu*ray*ms*exp(-t*1.9)*smoothstep(0.,.05,t);}
          return a/uSteps*6.5*uAur*smoothstep(.02,.16,n.y);}
        return vec3(0.);}`;
    if(LITE){const un={uAur:this.aur,uS:this.uS,uMo:this.uMo,uCl:this.cloud,uSteps:{value:Q.aurora}};this.slowBody=FS_SLOW;this.aurBody=FS_AUR;this.slowU=un;
      this.dome=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),rawMat({side:THREE.BackSide,depthWrite:false,uniforms:un,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=vec4(p.xy,p.w*.999999,p.w);}`,fragmentShader:'varying vec3 d;'+SKYREAD+`void main(){gl_FragColor=vec4(skyMap(d),1.);}`}));this.bodies(scene);this.dome.renderOrder=8}
    else this.dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),rawMat({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:{uAur:this.aur,uS:this.uS,uMo:this.uMo,uCl:this.cloud,uSteps:{value:Q.aurora}},
      vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
      fragmentShader:/*glsl*/`varying vec3 d;uniform float uAur,uCl,uSteps;uniform vec3 uS,uMo;
       void main(){vec3 n=normalize(d);vec3 c=skyGrad(n);float up=max(n.y,0.);
        float sd=dot(n,uS);c+=uGlow*(pow(max(sd,0.),24.)*.55+pow(max(sd,0.),220.)*1.4)*smoothstep(-.12,.02,uS.y);c+=vec3(1.,.86,.66)*smoothstep(.99955,.99975,sd)*26.*smoothstep(-.03,.01,n.y);
        if(uNight>.01){vec3 q=n*170.;vec3 i=floor(q);vec3 r=h33(i);vec3 f=fract(q)-.5-(r-.5)*.6;float s=smoothstep(.17,.0,length(f))*step(.93,r.x);float tw=.65+.35*sin(uT*(1.+r.y*3.)+r.z*40.);c+=s*tw*(r.y*r.y*3.4+.35)*mix(vec3(1.,.86,.72),vec3(.72,.84,1.),r.z)*uNight*smoothstep(.02,.22,n.y);
          float mq=dot(n,normalize(vec3(.55,.35,-.76)));float mw=exp(-mq*mq*16.);c+=vec3(.10,.12,.2)*mw*fb(n.xz*6.+n.y*5.)*uNight*smoothstep(.05,.4,n.y)*.9;}
        float md=dot(n,uMo);vec3 mx=normalize(cross(uMo,vec3(0,1,0))),my=cross(mx,uMo);float mr=smoothstep(.99962,.99968,md);if(uMo.y>-.05){vec2 u=vec2(dot(n,mx),dot(n,my))/.0272;float mm=.72+.42*vn(u*2.6+4.)-.22*vn(u*6.);c=mix(c,vec3(1.,.97,.9)*mm*2.1,mr);c+=vec3(.42,.55,.85)*(pow(max(md,0.),900.)*.55+pow(max(md,0.),40.)*.10)*(.25+.75*uNight);}
        // kuzey ışıkları: yükseldikçe yeşilden mora dönen, rüzgârda dalgalanan perdeler
        if(uAur>.01&&n.y>.02){vec3 a=vec3(0);float j=h21(gl_FragCoord.xy);for(float i=0.;i<48.;i++){if(i>=uSteps)break;float t=(i+j)/uSteps;vec2 p=n.xz/(n.y+.22)*mix(1.,1.62,t);
            float w=vn(p*.9+vec2(uT*.010,2.))*2.6+vn(p*2.1-vec2(3.,uT*.016))*.8;float q=p.x*.55+p.y*1.7+w;float cu=1.-abs(sin(q*1.15));cu=cu*cu*cu;cu=cu*.55+cu*cu*cu*.75;
            float ray=.35+.95*vn(vec2(p.x*9.-p.y*3.+w*2.,uT*.16))*(.5+.8*vn(vec2(p.x*23.+p.y*5.,uT*.28+4.)));float ms=smoothstep(.12,.50,vn(p*.55+vec2(uT*.006,11.)));
            vec3 k=mix(mix(vec3(.12,1.,.40),vec3(.06,.78,.72),smoothstep(0.,.45,t)),vec3(.66,.18,.92),smoothstep(.38,1.,t));a+=k*cu*ray*ms*exp(-t*1.9)*smoothstep(0.,.05,t);}
          c+=a/uSteps*6.5*uAur*smoothstep(.02,.16,n.y);}
        if(n.y>.01){vec2 p=n.xz/(n.y+.16)*1.25+vec2(uT*.0035,uT*.001);float f=fb(p*1.2+fb(p*2.6)*.55);float k=smoothstep(.62-uCl*.42,1.02-uCl*.32,f);float th=fb(p*1.2+uS.xz*.10+.05);vec3 cc=mix(uHor*1.08+uAmb*.10,uZen*.7+uHor*.35,clamp((f-th)*-3.+.45,0.,1.));cc+=uGlow*pow(max(sd,0.)*.999,5.)*.8*(1.-k*.5)*smoothstep(-.2,.0,uS.y);c=mix(c,cc,k*.85*smoothstep(.01,.20,n.y));}
        c=all(lessThan(abs(c),vec3(1e4)))?max(c,0.):vec3(0.);gl_FragColor=vec4(c,1.);}`}));
    this.dome.frustumCulled=false;if(!LITE)this.dome.renderOrder=-10;scene.add(this.dome);
    this.makeSnow();this.makePuffs();this.apply()}
  // yıldız, ay ve güneş ayrı çizilir: göğün geri kalanındaki pikseller onları hesaplamaz
  bodies(scene){const R=rng(77),P=[],A=[],K=170,w=.17;for(let i=-K-1;i<=K;i++)for(let j=0;j<=K;j++){const x=(i+.5)/K,y=(j+.5)/K,q=1-x*x-y*y;if(q<-.03)continue;const z0=Math.sqrt(Math.max(q,0))*K;for(const s of[-1,1])for(let k=Math.floor(s*z0)-1;k<=Math.floor(s*z0)+1;k++){if((s<0)!==(k<0))continue;const a=R(),b=R(),c=R(),e=R();if(a<.93)continue;const X=(i+.5+(e-.5)*.6)/K,Y=(j+.5+(b-.5)*.6)/K,Z=(k+.5+(c-.5)*.6)/K,l=Math.hypot(X,Y,Z),d=Math.abs(l-1)*K;if(d>w||Y/l<.02)continue;P.push(X/l,Y/l,Z/l);A.push(b,c,d,0)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('a',new THREE.Float32BufferAttribute(A,4));const px=this.px||(this.px={value:900}),far='p.z=p.w*.999999;gl_Position=p;';
    const st=this.stars=new THREE.Points(g,rawMat({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{uPx:px},vertexShader:`attribute vec4 a;uniform float uPx,uT,uNight;varying vec3 vC;varying vec2 vD;void main(){vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);${far}float s=max(uPx*.0021,1.)+1.;gl_PointSize=s;vD=vec2(s*170./uPx,a.z);vC=mix(vec3(1.,.86,.72),vec3(.72,.84,1.),a.y)*((.65+.35*sin(uT*(1.+a.x*3.)+a.y*40.))*(a.x*a.x*3.4+.35)*uNight*smoothstep(.02,.22,position.y));}`,fragmentShader:`varying vec3 vC;varying vec2 vD;void main(){vec2 q=(gl_PointCoord-.5)*vD.x;float s=smoothstep(.17,0.,sqrt(dot(q,q)+vD.y*vD.y));if(s<=0.)discard;gl_FragColor=vec4(vC*s,1.);}`}));st.renderOrder=8.1;
    const quad=(u,R,fs)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),rawMat({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uD:u},vertexShader:`uniform vec3 uD;varying vec2 vU;varying float vY;void main(){vec3 x=normalize(cross(uD,vec3(0,1,0))),y=cross(x,uD);vU=position.xy*${R};vec3 d=uD+x*vU.x+y*vU.y;vY=d.y;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);${far}}`,fragmentShader:'varying vec2 vU;varying float vY;'+fs}));m.renderOrder=8.2;return m};
    const KR=`float kr(vec2 p,float s){vec2 q=p*s,i=floor(q);float o=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y);vec3 r=h33(vec3(g,s));float R=.12+.30*r.z*r.z,d=length(q-g-r.xy)/R;o+=(smoothstep(1.25,1.,d)*smoothstep(.72,1.,d)*.9-smoothstep(.95,.55,d)*.55)*step(.45,r.x+r.y*.5);}return o;}\n`;
    this.uMk={value:1};this.moonM=quad(this.uMo,.13,KR+`uniform float uMk;void main(){float t=dot(vU,vU);float md=inversesqrt(1.+t);vec2 u=vU*md/.0272;float mr=smoothstep(.99962,.99968,md);vec3 c=vec3(0.);if(mr>0.)c=vec3(1.,.97,.9)*((.72+.42*vn(u*2.6+4.)-.22*vn(u*6.)+(kr(u+3.,2.2)*.10+kr(u+9.,5.)*.07+kr(u,11.)*.04))*2.1*mr);c+=vec3(.42,.55,.85)*(exp2(-649.2*t)*.55*(.25+.75*uNight));gl_FragColor=vec4(c*uMk,mr);}`);this.moonM.material.uniforms.uMk=this.uMk;
    this.sunM=quad(this.uS,.035,`void main(){float sd=inversesqrt(1.+dot(vU,vU));gl_FragColor=vec4(vec3(1.,.86,.66)*(smoothstep(.99955,.99975,sd)*26.*smoothstep(-.03,.01,vY)),0.);}`);
    const v=(a,e)=>({value:new THREE.Vector3(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e))});this.uSa=v(1.15,.62);this.uJu=v(2.35,.48);
    this.satM=quad(this.uSa,.0062,`void main(){vec2 q=vU/.0062;q=mat2(.94,.34,-.34,.94)*q;float d=length(q)/.36;vec2 e=vec2(q.x,q.y*3.1);float r=length(e),h=smoothstep(.50,.53,r)*smoothstep(.96,.92,r)*(1.-.75*smoothstep(.735,.75,r)*smoothstep(.79,.775,r));h*=(q.y>0.&&d<1.)?0.:1.;float s=smoothstep(1.,.93,d);vec3 c=vec3(1.,.86,.62)*(.85+.15*sin(q.y*34.))*sqrt(max(1.-d*d,0.))*s;c=mix(c,vec3(.95,.82,.64)*(.6+.4*sin(r*60.)*.3),h);gl_FragColor=vec4(c*uNight*1.7,max(s,h)*uNight);}`);
    this.jupM=quad(this.uJu,.0085,`void main(){vec2 q=vU/.0085;float d=length(q)/.27,s=smoothstep(1.,.94,d);vec3 c=mix(vec3(.95,.82,.66),vec3(.62,.40,.27),smoothstep(-.1,.6,sin(q.y*52.+vn(q*vec2(9.,30.))*1.6)))*sqrt(max(1.-d*d,0.));vec2 b=(q-vec2(.10,-.085))/vec2(.06,.036);c=mix(c,vec3(.72,.27,.16),smoothstep(1.,.7,length(b))*.8);c*=s;for(int i=0;i<4;i++){float k=float(i);vec2 m=vec2((i==1?-1.:1.)*(.42+.16*k),.02*sin(k*3.));c+=vec3(1.,.95,.86)*smoothstep(.022,.010,length(q-m));}gl_FragColor=vec4(c*uNight*1.9,s*uNight);}`);
    for(const m of[st,this.moonM,this.sunM,this.satM,this.jupM]){m.frustumCulled=false;scene.add(m)}}
  apply(){const h=((this.h%24)+24)%24;let i=0;while(KEY[i+1][0]<h)i++;const a=KEY[i],b=KEY[i+1],t=(h-a[0])/(b[0]-a[0]),c=(k,o)=>o.lerpColors(a[k],b[k],t),n=k=>lerp(a[k],b[k],t);
    c(1,U.uZen.value);c(2,U.uHor.value);c(3,U.uGlow.value);
    const S=this.snowing||0;const grey=new THREE.Color().copy(U.uHor.value).lerp(U.uZen.value,.35);U.uZen.value.lerp(grey,S*.65);U.uGlow.value.multiplyScalar(1-S*.45);
    // kış güneşi: alçak yay, batıda açık ufka iner
    const sa=(h-7)/10.6,el=Math.sin(sa*Math.PI)*.52,az=lerp(.12,Math.PI+.14,sa);
    const sv=this.uS.value.set(Math.cos(az)*Math.cos(el),h>5&&h<19.5?Math.sin(el):-.6,Math.sin(az)*Math.cos(el)*.85).normalize();
    const ma=(((h-17.4)+24)%24)/13.2,me=Math.sin(clamp(ma)*Math.PI)*.80+.03,mz=lerp(-.35,Math.PI*.95,ma);const mv=this.uMo.value.set(Math.cos(mz)*Math.cos(me),ma<1.02?Math.sin(me):-.6,Math.sin(mz)*Math.cos(me)).normalize();
    const day=h>6.2&&h<18.05,dir=day?sv:mv;const I=n(5)*(1-S*.62)*(day?ss(-.02,.05,sv.y+.02):ss(-.02,.14,mv.y));
    U.uSun.value.copy(dir);if(dir.y<.09){U.uSun.value.y=.09;U.uSun.value.normalize()}
    c(4,this.sun.color);this.sun.intensity=I*1.15;U.uSunC.value.copy(this.sun.color).multiplyScalar(I);U.uGDir.value.set(sv.x,0,sv.z).normalize();
    c(6,this.hemi.color);const hi=n(7)*(1+S*.12);this.hemi.intensity=hi*1.9;this.hemi.groundColor.copy(this.hemi.color).lerp(U.uHor.value,.45).multiplyScalar(.62);U.uAmb.value.copy(this.hemi.color).multiplyScalar(hi*.62);
    if(LITE){U.uSunL.value.copy(this.sun.color).multiplyScalar(I*1.15/Math.PI);U.uHS.value.copy(this.hemi.color).multiplyScalar(hi*1.9/Math.PI);U.uHG.value.copy(this.hemi.groundColor).multiplyScalar(hi*1.9/Math.PI);const w=U.uSunC.value;U.uWr.value.setRGB(w.r*.064,w.g*.0416,w.b*.0384)}
    this.expo=n(8);U.uWin.value=n(9);U.uNight.value=n(10)*(1-S*.85);this.night=n(10);this.aur.value=ss(.55,1,n(10))*(1-S*.9)*(.75+.35*Math.sin(U.uT.value*.03))*(this.boost||1);
    U.uFog.value=lerp(.00042,.0034,S*S)*(1+.35*n(10));this.cloud.value=lerp(lerp(.42,.12,n(10)),1.15,S)}
  follow(p){const s=this.sun,q=this.Q.shadow,t=this.ext*2/q,d=U.uSun.value;
    // gölge haritası texel ızgarasına oturur, yürürken titremez
    const r=new THREE.Vector3(0,1,0).cross(d).normalize(),u=new THREE.Vector3().copy(d).cross(r);let a=p.dot(r),b=p.dot(u),c=p.dot(d);a=Math.round(a/t)*t;b=Math.round(b/t)*t;
    const o=s.target.position.set(0,0,0).addScaledVector(r,a).addScaledVector(u,b).addScaledVector(d,c);s.position.copy(o).addScaledVector(d,120)}
  makeSnow(){const mk=(n,box,sz,far)=>{const g=new THREE.BufferGeometry(),p=new Float32Array(n*3),s=new Float32Array(n*2),R=rng(n);for(let i=0;i<n;i++){p[i*3]=R();p[i*3+1]=R();p[i*3+2]=R();s[i*2]=R();s[i*2+1]=LITE?i/n:R()}
      g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('s',new THREE.BufferAttribute(s,2));
      const m=new THREE.Points(g,rawMat({transparent:true,depthWrite:false,uniforms:{uBox:{value:box},uSz:{value:sz},uAmt:{value:.5},uPx:this.px||(this.px={value:900}),uOff:this.off||(this.off={value:new THREE.Vector3()}),uFar:{value:far}},
        vertexShader:COM+/*glsl*/`attribute vec2 s;uniform vec3 uBox,uOff;uniform float uSz,uAmt,uPx,uFar;varying float vA;varying vec3 vC;varying float vB;
         void main(){vec3 q=position*uBox-uOff*(.75+.5*s.x)*vec3(1.,(.7+.6*s.y)/(.75+.5*s.x),1.);q.x+=sin(uT*(.5+s.x)+s.y*40.)*.30;q.z+=cos(uT*(.43+s.y)+s.x*40.)*.30;vec3 c=cameraPosition;vec3 p=mod(q-c+uBox*.5,uBox)-uBox*.5+c;
          vec4 v=viewMatrix*vec4(p,1.);float d=max(-v.z,.05);gl_Position=projectionMatrix*v;float sz=uSz*(.55+.9*s.x*s.x);float px=sz*uPx/d;gl_PointSize=clamp(px,1.2,64.);
          vec3 e=abs(p-c)/(uBox*.5);float ed=1.-smoothstep(.75,1.,max(e.x,max(e.y,e.z)));vB=smoothstep(14.,40.,px);vA=ed*step(s.y,uAmt)*min(px/1.2,1.)*(1.-.72*vB)*smoothstep(.25,.9,d)*.92;
          vC=uAmb*1.9+uSunC*.32+lampLight(p,vec3(0,1,0))*2.6;vec3 n=normalize(p-c);if(uFar>.5)vC=mix(vC,fogCol(n)*1.25,.45);}`,
        fragmentShader:`varying float vA,vB;varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=mix(1.-smoothstep(.2,1.,r),(1.-smoothstep(.82,1.,r))*(.75+.35*r),vB);if(a*vA<.004)discard;gl_FragColor=vec4(vC,a*vA);}`}));
      m.frustumCulled=false;m.renderOrder=20;this.scene.add(m);return m};
    const k=this.Q.flakes;this.flakes=[mk(k,new THREE.Vector3(26,16,26),.046,0),mk(k*1.2|0,new THREE.Vector3(90,46,90),.13,1)]}
  // ---- duman, buhar, kar tozu: tek havuz
  makePuffs(){const n=this.pn=this.Q.puffs,g=new THREE.BufferGeometry();this.pp=new Float32Array(n*3);this.pa=new Float32Array(n*4);this.pt=new Float32Array(n);this.P=Array.from({length:n},()=>({l:0}));this.pi=0;
    g.setAttribute('position',new THREE.BufferAttribute(this.pp,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('a',new THREE.BufferAttribute(this.pa,4).setUsage(THREE.DynamicDrawUsage));
    this.puffs=new THREE.Points(g,rawMat({transparent:true,depthWrite:false,uniforms:{uPx:this.px},vertexShader:COM+`attribute vec4 a;uniform float uPx;varying vec4 vA;varying vec3 vC;varying vec3 vW;void main(){vA=a;vW=position;vec4 v=viewMatrix*vec4(position,1.);float d=max(-v.z,.05);gl_Position=projectionMatrix*v;gl_PointSize=a.y<=0.?0.:clamp(a.x*uPx/d,0.,420.);
       vec3 c=uAmb*1.35+uSunC*.42;float dark=step(1.5,a.z);c*=mix(1.,.55,dark);vC=c+lampLight(position,vec3(0,1,0))*1.3;vC=doFog(vC,position);vA.y*=smoothstep(.4,1.8,d);}`,
      fragmentShader:`varying vec4 vA;varying vec3 vC,vW;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;if(r>1.)discard;float n=vn(q*4.+vA.w*30.)*.6+vn(q*9.+vA.w*70.)*.4;float a=smoothstep(1.,.1,r+n*.45-.12);if(vA.z<.5&&vA.z>-.5)a=smoothstep(1.,.35,r+n*.7-.35);gl_FragColor=vec4(vC,a*vA.y);}`}));
    this.puffs.frustumCulled=false;this.puffs.renderOrder=18;this.scene.add(this.puffs)}
  // tip: 0 kar tozu, 1 buhar, 2 duman
  puff(x,y,z,vx,vy,vz,s0,s1,life,al,type=1,g=0){const p=this.P[this.pi];this.pi=(this.pi+1)%this.pn;Object.assign(p,{x,y,z,vx,vy,vz,s0,s1,l:life,m:life,al,type,g,r:Math.random()})}
  update(dt,cam,wind){this.apply();if(LITE){if(!this.map)this.map=new SkyMap(this.R,this.slowBody,this.aurBody,this.slowU);const dh=Math.abs(this.h-(this.lh??this.h)),z=dt>0&&Math.min(dh,24-dh)/dt>.15;if(Math.min(dh,24-dh)>.6)this.map.fresh=true;this.lh=this.h;this.map.update(dt,z);if(z||(this.fm=(this.fm||0)+1)%6===1)fogMap(this.R);const nt=U.uNight.value;this.stars.visible=nt>.01;this.satM.visible=this.jupM.visible=nt>.05;this.moonM.visible=this.uMo.value.y>-.05;this.sunM.visible=this.uS.value.y>-.06}const w=U.uWind.value=wind,o=this.off.value;const S=this.snowing;o.x-=dt*(.35+w*1.6);o.y+=dt*(.85+.45*S);o.z-=dt*w*.5;
    this.flakes.forEach((f,i)=>{f.material.uniforms.uAmt.value=clamp(S*1.05);f.visible=S>.01&&!this.kapali;if(LITE)f.geometry.setDrawRange(0,Math.ceil(f.geometry.attributes.position.count*Math.min(1,S*1.05)*(this.fk||1)))});
    for(let i=0;i<this.pn;i++){const p=this.P[i];if(p.l<=0){this.pa[i*4+1]=0;continue}p.l-=dt;const t=1-p.l/p.m,dr=p.type?Math.exp(-dt*.5):Math.exp(-dt*1.6);p.vx=(p.vx-w*.9*(p.type?1:0))*dr+w*.9*(p.type?1:0);p.vz*=dr;p.vy=p.vy*(p.type?Math.exp(-dt*.35):1)-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      this.pp[i*3]=p.x;this.pp[i*3+1]=p.y;this.pp[i*3+2]=p.z;this.pa[i*4]=lerp(p.s0,p.s1,Math.sqrt(t));this.pa[i*4+1]=p.al*Math.min(1,t*7)*(1-t);this.pa[i*4+2]=p.type;this.pa[i*4+3]=p.r}
    this.puffs.geometry.attributes.position.needsUpdate=this.puffs.geometry.attributes.a.needsUpdate=true}
}
import {COMMON as COM} from './core.js';
