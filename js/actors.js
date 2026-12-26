// Yolcu, kangal, geyikler, kızak, tren, kar topu — hepsi elle canlandırılır (kemik dosyası yok)
import * as THREE from 'three';
import {U,GEO,META,H,M,grad,solidMat,rawMat,LITE,rng,clamp,lerp,ss,damp,dAng} from './core.js';
import {lods,prep} from './fast.js';
const V3=THREE.Vector3,PI=Math.PI;let mat;
const part=(name,p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);if(name){const L=LITE&&lods(name),m=new THREE.Mesh(L?L[1]:GEO[name],mat);if(L){m.userData.g=L;m.userData.sg=L[L.length-1]}m.castShadow=m.receiveShadow=true;m.frustumCulled=LITE;g.add(m);g.mesh=m}p.add(g);return g};
const vcol=(g,rgb,k)=>{const n=g.attributes.position.count;g.setAttribute('aCol',new THREE.BufferAttribute(new Uint8Array(n*4).map((_,i)=>[...rgb,255][i%4]),4,true));g.setAttribute('aK',new THREE.Float32BufferAttribute(new Array(n).fill(k),1));return g};

// ================================================================ yolcu
export class Hero{
  constructor(W){this.W=W;mat=mat||solidMat({dust:.12,actor:true});this.uL={value:0};this.lampMat=solidMat({dust:0,uLit:this.uL});
    const r=this.root=new THREE.Group();r.rotation.order='YXZ';W.scene.add(r);const b=this.body=part('h_torso',r,0,.70,0);this.head=part('h_head',b,0,.43,0);this.head.rotation.order='YXZ';
    this.arm=[-1,1].map(s=>{const u=part('h_armU',b,s*.225,.345,0);u.rotation.order='ZXY';u.lo=part('h_armL',u,0,-.245,0);u.s=s;if(s>0)u.lo.mesh.scale.x=-1;return u});
    this.leg=[-1,1].map(s=>{const u=part('h_legU',b,s*.105,-.02,0);u.lo=part('h_legL',u,0,-.335,0);u.s=s;return u});
    this.x=48;this.z=27;this.y=0;this.yaw=-1.2;this.vx=this.vz=0;this.ph=0;this.sink=.2;this.sp=0;this.pose='walk';this.pt=0;this.lift=0;
    this.lamp=new THREE.Mesh(GEO.hlamp,this.lampMat);this.lamp.castShadow=true;W.scene.add(this.lamp);this.lampOn=1;this.lv=1;this.lmh=W.lm.add(0,-50,0,0,1.5,15);this.sw=0;this.swv=0;
    this.cup=new THREE.Mesh(vcol(new THREE.CylinderGeometry(.03,.026,.075,10),[178,62,22],14),mat);this.cup.visible=false;this.arm[1].lo.add(this.cup);this.cup.position.set(0,-.33,.02);
    // atkı ucu: iki serbest şerit
    const n=7;this.sn=n;this.sc=[0,1].map(k=>{const g=new THREE.BufferGeometry(),c=new Uint8Array(n*2*4),kk=new Float32Array(n*2).fill(7),ix=[];for(let i=0;i<n;i++)for(let j=0;j<2;j++)c.set(i>=n-2?[240,226,196,255]:[143,36,54,255],(i*2+j)*4);for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}
      g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*6),3));g.setAttribute('aCol',new THREE.BufferAttribute(c,4,true));g.setAttribute('aK',new THREE.BufferAttribute(kk,1));g.setIndex(ix);const m=new THREE.Mesh(g,this.scMat||(this.scMat=Object.assign(solidMat({dust:0}),{side:THREE.DoubleSide})));m.frustumCulled=false;m.castShadow=true;W.scene.add(m);return{m,p:Array.from({length:n},()=>new V3()),o:Array.from({length:n},()=>new V3()),k,init:0}})}
  setPose(p){if(p!==this.pose){this.pose=p;this.pt=0}}
  update(dt,ctx){this.pt+=dt;const w=Math.min(1,dt*9),L=this.leg,A=this.arm,B=this.body,R=this.root;const T=U.uT.value;
    let tY=.70,tX=0,hx=[0,0],kn=[0,0],ax=[0,0],az=[.13,.13],el=[-.25,-.25],bz=0,by=0,hd=0;const sp=this.sp;
    if(this.pose==='walk'){const run=clamp((sp-2.4)/2),Am=lerp(.0,.52,clamp(sp/1.6))+run*.22,ice=ctx.ice;const str=4*Math.sin(Math.max(Am,.12))*.70*(1+run*.35);const o=this.ph;if(!ice||ctx.push)this.ph+=dt*sp/str*2*PI*(ice?.45:1);
      for(let i=0;i<2;i++){const q=this.ph+i*PI,s=Math.sin(q),c=Math.cos(q),deep=.25+.55*ctx.depth;hx[i]=-Am*s-Math.max(0,c)*Am*deep*1.1;kn[i]=.10+Math.max(0,c)*(Am*(1.1+deep))+run*.15;ax[1-i]=-Am*.85*s;
        // topuk yere bastığında iz ve ses
        const a=Math.floor((o+i*PI-PI*.42)/(2*PI)),b2=Math.floor((q-PI*.42)/(2*PI));if(b2>a&&sp>.15)ctx.step(i?1:-1,Math.sin(Am)*.62)}
      tY=.70-Math.abs(Math.sin(this.ph))*Am*.075+Math.max(0,Math.cos(this.ph*2))*.0;tX=.05+run*.16+clamp(ctx.acc*.03,-.1,.12);bz=Math.sin(this.ph)*.035*clamp(sp);by=Math.sin(this.ph)*Am*.16;el=[-.30-run*.8,-.30-run*.8];
      if(sp<.12){const br=Math.sin(T*1.7);tY+=br*.004;ax=[br*.02,-br*.02];kn=[.04,.04];hx=[-.02,-.02];if(this.pt>0)hd=Math.sin(T*.37)*.35*Math.sin(T*.11)}
      if(ctx.ball){ax=[-1.05,-1.05];el=[-.35,-.35];az=[.0,.0];tX=.36;tY-=.03}
      if(ctx.pull){ax[0]=.55;el[0]=-.25;az[0]=.05;tX+=.05}
      if(this.lampOn&&!ctx.ball){ax[1]=-.62+ax[1]*.25;el[1]=-.75;az[1]=.16}
    }else if(this.pose==='sit'){tY=.10;tX=-.04;hx=[-1.50,-1.50];kn=[1.36,1.30];ax=[-.55,-.62];el=[-.95,-1.25+(ctx.tea?Math.max(0,Math.sin(T*.42))**6*-.75:0)];az=[-.12,-.10];hd=Math.sin(T*.23)*.3;if(ctx.tea)ax[1]=-.62-Math.max(0,Math.sin(T*.42))**6*.42;if(ctx.dangle)kn=[1.25+Math.sin(T*1.5)*.28,1.25+Math.sin(T*1.5+2.2)*.28]
    }else if(this.pose==='sled'){tY=.17;tX=ctx.lean||-.12;hx=[-1.48,-1.48];kn=[.42,.42];ax=[-.95,-.95];el=[-.35,-.35];az=[.10,.10];bz=-(ctx.steer||0)*.24;hd=(ctx.steer||0)*-.3;if(ctx.air){ax=[-2.4,-2.4];az=[.45,.45];el=[-.15,-.15]}
    }else if(this.pose==='pet'){const k=Math.sin(Math.min(1,this.pt/.5)*PI/2);tY=lerp(.70,.42,k);tX=.62*k;hx=[-1.5*k,-.5*k];kn=[1.5*k,1.55*k];ax=[-.9*k+Math.sin(T*7)*.16*k,-.3];el=[-.35,-.5]
    }else if(this.pose==='place'){const k=Math.sin(clamp(this.pt/.9)*PI);ax=[-1.0-k*1.1,-1.0-k*1.1];el=[-.4,-.4];az=[0,0];tX=.15}
    else if(this.pose==='wish'){const k=ss(0,1.1,this.pt);ax=[-1-1.55*k,-1-1.55*k];el=[-.35,-.35];az=[.06,.06];hd=0;this.head.rotation.x=damp(this.head.rotation.x,-.5*k,6,dt)}
    B.position.y=lerp(B.position.y,tY,w);B.rotation.x=lerp(B.rotation.x,tX,w);B.rotation.z=lerp(B.rotation.z,bz,w);B.rotation.y=lerp(B.rotation.y,by,w);
    for(let i=0;i<2;i++){const k=this.pose==='walk'?Math.min(1,dt*22):w;L[i].rotation.x=lerp(L[i].rotation.x,hx[i]-B.rotation.x,k);L[i].lo.rotation.x=lerp(L[i].lo.rotation.x,kn[i],k);L[i].rotation.z=L[i].s*.03;A[i].rotation.x=lerp(A[i].rotation.x,ax[i],k);A[i].rotation.z=lerp(A[i].rotation.z,A[i].s*az[i],w);A[i].lo.rotation.x=lerp(A[i].lo.rotation.x,el[i],k)}
    this.head.rotation.y=damp(this.head.rotation.y,clamp((ctx.look||0)+hd,-1,1),5,dt);if(this.pose!=='wish')this.head.rotation.x=damp(this.head.rotation.x,-B.rotation.x*.7,6,dt);
    R.position.set(this.x,this.y,this.z);R.rotation.y=this.yaw;R.updateMatrixWorld(true);
    // el feneri
    this.cup.visible=!!ctx.tea&&this.pose==='sit';const on=this.lampOn&&!(this.pose==='sit'&&ctx.tea)&&!ctx.ball&&this.pose!=='wish'&&this.pose!=='place'?1:0;this.lamp.visible=on>0;this.lv=damp(this.lv,on,5,dt);this.uL.value=.25+.75*this.lv;const h=A[1].lo.localToWorld(this._v||(this._v=new V3()).set(0,-.33,0));h.copy(new V3(0,-.33,0)).applyMatrix4(A[1].lo.matrixWorld);
    this.swv+=(-this.sw*38-this.swv*2.2+ctx.acc*1.2+Math.sin(this.ph*2)*sp*1.6)*dt;this.sw+=this.swv*dt;this.lamp.position.copy(h);this.lamp.rotation.set(clamp(this.sw*.35,-.6,.6),this.yaw,0,'YXZ');
    const l=this.lmh,k=this.lv*(.10+.95*U.uWin.value);if(Math.abs(l.x-h.x)+Math.abs(l.z-h.z)>.03||Math.abs(l.k-k)>.004){l.x=h.x;l.y=Math.max(h.y-.1,this.y+.55);l.z=h.z;l.k=k<.004?0:k;this.W.lm.touch(l)}
    this.scarf(dt,ctx)}
  scarf(dt,ctx){const n=this.sn,h=Math.min(dt,.033),dr=Math.pow(.965,h*30)*Math.min(1.5,h/(this.ph0||h)),wd=U.uWind.value,T=U.uT.value;for(const s of this.sc){const a=new V3(-.10+s.k*.055,.43,-.115).applyMatrix4(this.body.matrixWorld);const back=new V3(-Math.sin(this.yaw),0,-Math.cos(this.yaw)),side=new V3(back.z,0,-back.x);
      if(!s.init||s.p[0].distanceTo(a)>1.5){s.init=1;for(let i=0;i<n;i++){s.p[i].copy(a).addScaledVector(back,i*.02).y-=i*.075;s.o[i].copy(s.p[i])}}
      for(let i=1;i<n;i++){const p=s.p[i],o=s.o[i],vx=(p.x-o.x)*dr,vy=(p.y-o.y)*dr,vz=(p.z-o.z)*dr;o.copy(p);const g=Math.sin(T*3.3+i*.9+s.k*2)*.5+.5;p.x+=vx+(wd*2.6*g)*h*h;p.y+=vy-6.5*h*h;p.z+=vz+(wd*1.2*g)*h*h}
      const L=.082;for(let it=0;it<5;it++){s.p[0].copy(a);for(let i=1;i<n;i++){const p=s.p[i],q=s.p[i-1],d=p.distanceTo(q)||1e-4,k=(d-L)/d;if(i===1){p.lerp(q,k)}else{const mx=(q.x-p.x)*k*.5,my=(q.y-p.y)*k*.5,mz=(q.z-p.z)*k*.5;p.x+=mx;p.y+=my;p.z+=mz;q.x-=mx;q.y-=my;q.z-=mz}}
        for(let i=1;i<n;i++){const p=s.p[i],dx=p.x-this.x,dz=p.z-this.z,bk=dx*back.x+dz*back.z,sd=dx*side.x+dz*side.z;const pk=p.y<this.y+1.22&&p.y>this.y+.62&&Math.abs(sd)<.17?.36:.24;if(bk<pk&&Math.hypot(bk,sd)<.42){const e=pk-bk;p.x+=back.x*e*.5;p.z+=back.z*e*.5}if(p.y<this.y+.06)p.y=this.y+.06}}
      const P=s.m.geometry.attributes.position,N=s.m.geometry.attributes.normal;for(let i=0;i<n;i++){const p=s.p[i],tw=.055*(1-.1*i/n);P.setXYZ(i*2,p.x-side.x*tw,p.y,p.z-side.z*tw);P.setXYZ(i*2+1,p.x+side.x*tw,p.y,p.z+side.z*tw);const q=s.p[Math.min(i+1,n-1)],r=s.p[Math.max(i-1,0)];const t=this._t||(this._t=new V3());t.subVectors(q,r).cross(side).normalize();if(t.dot(back)<0)t.negate();N.setXYZ(i*2,t.x,t.y,t.z);N.setXYZ(i*2+1,t.x,t.y,t.z)}P.needsUpdate=N.needsUpdate=true}this.ph0=h}
}
// ================================================================ dört ayaklılar
export class Quad{
  constructor(W,pre,o){this.W=W;this.o=o;mat=mat||solidMat({dust:.12,actor:true});const r=this.root=new THREE.Group();r.rotation.order='YXZ';W.scene.add(r);r.scale.setScalar(o.s);const b=this.body=part(pre+'_body',r,0,o.h,0);b.rotation.order='YXZ';this.head=part(pre+'_head',b,...o.head);this.head.rotation.order='YXZ';this.tail=part(pre+'_tail',b,...o.tail);
    this.legs=[[1,1],[-1,1],[1,-1],[-1,-1]].map(([s,f])=>{const u=part(`${pre}_leg${f>0?'F':'B'}U`,b,s*o.lx,o.ly,f>0?o.zf:o.zb);u.lo=part(`${pre}_leg${f>0?'F':'B'}L`,u,0,-o.lu,f>0?0:-.02);u.s=s;u.f=f;return u});
    this.x=o.x;this.z=o.z;this.yaw=o.yaw||0;this.sp=0;this.ph=Math.random()*6;this.sit=0;this.graze=0;this.want=0;this.hy=0;this.hp=0;this.pi=0;this.y=H(o.x,o.z)}
  // uzaktayken hafif model
  detail(far){if(!LITE||far===this.fr)return;this.fr=far;this.root.traverse(o=>{if(o.isMesh&&o.userData.g){const L=o.userData.g;o.geometry=L[far?L.length-1:1];o.material=far?mat.userData.far:mat}})}
  anim(dt,wag=0){const o=this.o,T=U.uT.value,run=clamp((this.sp-o.trot)/o.trot),Am=clamp(this.sp/1.2)*(.42+.30*run),p0=this.ph;this.ph+=dt*this.sp/(o.str*(1+run*.7))*PI*2;const st=this.sit;
    this.legs.forEach((l,i)=>{const q=this.ph+(run>.5?(l.f>0?0:PI*.95)+(l.s>0?0:.5):((i===0||i===3)?0:PI)),s=Math.sin(q),c=Math.max(0,Math.cos(q));let u=-Am*s-c*Am*.4,k=l.f>0?-0:.0;let kn=(l.f>0?1:-.2)*c*Am*1.7+(l.f>0?.02:0);if(l.f<0)kn=c*Am*1.2;if(st>0){if(l.f<0){u=lerp(u,-1.35,st);kn=lerp(kn,1.35,st)}else{u=lerp(u,.42,st);kn=lerp(kn,0,st)}}l.rotation.x=u;l.lo.rotation.x=kn;
      const a=Math.floor((q-(this.ph-p0)-1.3)/(2*PI)),b=Math.floor((q-1.3)/(2*PI));if(b>a&&this.sp>.2&&this.trail){const X=this.x+Math.sin(this.yaw)*(l.f*o.zf*o.s)+Math.cos(this.yaw)*l.s*o.lx*o.s,Z=this.z+Math.cos(this.yaw)*(l.f*o.zf*o.s)-Math.sin(this.yaw)*l.s*o.lx*o.s,d=o.paw;this.W.trails.stamp(X,Z,X+Math.sin(this.yaw)*d*.6,Z+Math.cos(this.yaw)*d*.6,d,.75,.4)}});
    const bob=Math.abs(Math.sin(this.ph))*.03*clamp(this.sp)*(1+run*2);this.body.position.y=o.h+bob-st*o.h*.24;this.body.rotation.x=lerp(run*.10*Math.sin(this.ph),-.42,st)+this.graze*.04;this.body.position.z=-st*.05;
    this.head.rotation.y=damp(this.head.rotation.y,clamp(this.hy,-1.1,1.1),6,dt);this.head.rotation.x=damp(this.head.rotation.x,this.hp+st*.36,6,dt);this.tail.rotation.y=Math.sin(T*(wag?13:2.2))*(wag?.5:.10);
    // karın içinde zemine otur
    const W=this.W,g=W.ground(this.x,this.z,this.y+.4),dp=M(this.x,this.z,0)*(H(this.x,this.z)<0?0:1);this.y=damp(this.y,g-(W.onPlat?0:dp*o.sink),14,dt);const [gx,gz]=W.onPlat?[0,0]:grad(this.x,this.z,.5),fs=Math.sin(this.yaw),fc=Math.cos(this.yaw);this.pi=damp(this.pi,-Math.atan(gx*fs+gz*fc),8,dt);this.root.position.set(this.x,this.y,this.z);this.root.rotation.set(this.pi,this.yaw,0)}
  go(tx,tz,v,dt,turn=5){const d=Math.hypot(tx-this.x,tz-this.z);if(d>.05){const a=Math.atan2(tx-this.x,tz-this.z);const k=dAng(this.yaw,a);this.yaw+=clamp(k,-turn*dt,turn*dt);const al=Math.max(.15,Math.cos(k));this.sp=damp(this.sp,Math.min(v,d*2.5)*al,4,dt)}else this.sp=damp(this.sp,0,6,dt);
    this.x+=Math.sin(this.yaw)*this.sp*dt;this.z+=Math.cos(this.yaw)*this.sp*dt;const p={x:this.x,z:this.z};this.W.collide(p,.22*this.o.s,this.y);this.x=p.x;this.z=p.z;return d}
}
export class Dog extends Quad{
  constructor(W){super(W,'k',{s:.94,h:.50,head:[0,.185,.345],tail:[0,.10,-.32],lx:.082,ly:.02,zf:.20,zb:-.20,lu:.25,x:45,z:29,yaw:-1,trot:2.6,str:1.05,paw:.055,sink:.15});this.trail=true;this.st='follow';this.t=0;this.name='Karabaş';this.wx=0;this.wz=0;this.wag=0;this.bark=8}
  update(dt,h,mode,au,aud){this.t-=dt;this.wag=Math.max(0,this.wag-dt);this.bark-=dt;const dx=h.x-this.x,dz=h.z-this.z,d=Math.hypot(dx,dz);this.hy=0;this.hp=0;let tgt=0;
    if(mode==='train'){this.sp=0;this.sit=damp(this.sit,1,4,dt);return}
    if(mode==='pet'){this.sp=damp(this.sp,0,8,dt);this.yaw+=dAng(this.yaw,Math.atan2(dx,dz))*Math.min(1,dt*6);tgt=1;this.wag=1;this.hp=-.35}
    else if(d>75){const a=h.yaw+PI;this.x=h.x+Math.sin(a)*14;this.z=h.z+Math.cos(a)*14;this.y=H(this.x,this.z)}
    else if(mode==='sled'&&h.kos){const v=clamp(h.sp*1.02+(3.3-d)*2.4,0,12);this.go(h.x+Math.sin(h.yaw)*(3.3+h.sp*.5),h.z+Math.cos(h.yaw)*(3.3+h.sp*.5),v,dt,7)}
    else if(mode==='sled'){const a=h.yaw+.9,v=clamp(h.sp*1.02+(d-3)*.9,0,15.5);this.go(h.x+Math.sin(a)*2.6+Math.sin(h.yaw)*h.sp*.45,h.z+Math.cos(a)*2.6+Math.cos(h.yaw)*h.sp*.45,v,dt,6);if(this.bark<0&&h.sp>5){this.bark=3+Math.random()*5;aud.bark(d);this.wag=1}}
    else if(mode==='sit'){const a=h.yaw+1.15,x=h.x+Math.sin(a)*1.15,z=h.z+Math.cos(a)*1.15;const q=this.go(x,z,2.2,dt);if(q<.55||this.sit>.3){this.sp=damp(this.sp,0,8,dt);this.yaw+=dAng(this.yaw,h.yaw)*Math.min(1,dt*2.5);tgt=1;this.hy=Math.sin(U.uT.value*.31)*.6}}
    else{if(this.st==='follow'){const a=h.yaw+2.5,x=h.x+Math.sin(a)*1.7,z=h.z+Math.cos(a)*1.7;const q=Math.hypot(x-this.x,z-this.z);if(h.sp>.4||d>3.4){this.go(x,z,clamp(h.sp*1.05+(q-.6)*1.1,0,6.6),dt)}else{this.sp=damp(this.sp,0,6,dt);this.yaw+=dAng(this.yaw,Math.atan2(dx,dz))*Math.min(1,dt*2);tgt=h.pt>5?1:0;this.hp=-.15}
          if(this.t<0){this.t=9+Math.random()*13;if(Math.random()<.65&&d<9){this.st='roam';this.t=4+Math.random()*4;const b=h.yaw+(Math.random()-.5)*2.4,r=5+Math.random()*8;this.wx=h.x+Math.sin(b)*r;this.wz=h.z+Math.cos(b)*r}}}
      else{const q=this.go(this.wx,this.wz,3.6,dt);if(q<.6)this.hp=.85+.15*Math.sin(U.uT.value*9);if(this.t<0||d>17){this.st='follow';this.t=8+Math.random()*10}}
      if(this.st==='follow'&&d<4)this.hy=clamp(dAng(this.yaw,Math.atan2(dx,dz)),-.9,.9)*.8}
    this.sit=damp(this.sit,tgt,5,dt);if(this.sit>.05&&this.sp<.1&&!this.dent){this.dent=1;this.W.trails.stamp(this.x-.1,this.z,this.x+.1,this.z,.2,.6,.4)}if(this.sp>.4)this.dent=0;this.anim(dt,this.wag>0||this.sit>.5&&d<2.4)}
}
export class Deer extends Quad{
  constructor(W,x,z,s){super(W,'d',{s,h:.82,head:[0,.50,.57],tail:[0,.12,-.50],lx:.095,ly:-.02,zf:.27,zb:-.28,lu:.40,x,z,yaw:Math.random()*6,trot:3,str:1.7,paw:.05,sink:.2});this.trail=true;this.hx0=x;this.hz0=z;this.st=0;this.t=Math.random()*8;this.wx=x;this.wz=z;if(s<1)this.head.mesh.scale.set(1,1,1)}
  update(dt,h,noise){const d=Math.hypot(h.x-this.x,h.z-this.z);if(d>120){this.root.visible=false;return}this.root.visible=true;this.detail(d>24?1:0);this.t-=dt;this.hy=0;
    if(d<noise){this.st=2;this.t=4;const a=Math.atan2(this.x-h.x,this.z-h.z)+(this.o.s-1)*2;let r=26;this.wx=this.x+Math.sin(a)*r;this.wz=this.z+Math.cos(a)*r;const q=Math.hypot(this.wx,this.wz);if(q>440){this.wx*=400/q;this.wz*=400/q}}
    if(this.st===2){this.go(this.wx,this.wz,7.5,dt,4);this.hp=-.1;this.graze=0;if(this.t<0)this.st=0}
    else if(this.st===1){this.go(this.wx,this.wz,.9,dt,1.6);this.hp=.1;if(this.t<0||Math.hypot(this.wx-this.x,this.wz-this.z)<.5){this.st=0;this.t=6+Math.random()*9}}
    else{this.sp=damp(this.sp,0,4,dt);if(d<noise*1.7){this.hp=-.15;this.hy=dAng(this.yaw,Math.atan2(h.x-this.x,h.z-this.z))}else this.hp=Math.sin(U.uT.value*.25+this.hx0)>-.2?1.25+.06*Math.sin(U.uT.value*5):-.05;if(this.t<0){this.st=1;this.t=8;const a=Math.random()*6.28;this.wx=this.hx0+Math.sin(a)*8;this.wz=this.hz0+Math.cos(a)*8;if(Math.hypot(this.x-this.hx0,this.z-this.hz0)>35){this.hx0=this.x;this.hz0=this.z}}}
    this.anim(dt)}
}
// ================================================================ kızak
export class Sled{
  constructor(W){this.W=W;const g=this.root=new THREE.Group();g.rotation.order='YXZ';const m=new THREE.Mesh(GEO.sled,W.solid);m.rotation.y=PI;m.castShadow=m.receiveShadow=true;g.add(m);W.scene.add(g);this.x=49.5;this.z=26;this.y=H(49.5,26);this.yaw=-1;this.pit=0;this.rol=0;this.att=true;this.v=0;this.vy=0;this.air=0;this.lx=null;
    const n=11;this.rn=n;const rg=new THREE.BufferGeometry(),ix=[];for(let i=0;i<n-1;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;ix.push(a,a+4,b,b,a+4,b+4)}rg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*12),3).setUsage(THREE.DynamicDrawUsage));rg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*12),3));rg.setIndex(ix);vcol(rg,[196,172,128],7);for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=k*PI/2;rg.attributes.normal.setXYZ(i*4+k,Math.cos(a),Math.sin(a),0)}
    this.rope=new THREE.Mesh(rg,W.solid);this.rope.frustumCulled=false;W.scene.add(this.rope)}
  drawRope(h,on){this.rope.visible=on;if(!on)return;const a=new V3(0,-.34,0).applyMatrix4(h.arm[0].lo.matrixWorld),b=new V3(0,.33,.64).applyMatrix4(this.root.matrixWorld),n=this.rn,P=this.rope.geometry.attributes.position,d=a.distanceTo(b),sag=Math.max(.03,(1.75-d)*.55);for(let i=0;i<n;i++){const t=i/(n-1);const x=lerp(a.x,b.x,t),y=lerp(a.y,b.y,t)-Math.sin(t*PI)*sag,z=lerp(a.z,b.z,t);for(let k=0;k<4;k++){const q=k*PI/2;P.setXYZ(i*4+k,x+Math.cos(q)*.009,y+Math.sin(q)*.009,z)}}P.needsUpdate=true}
  // Karabaş çekerken koşum ipi
  kosum(dog,on){if(!on)return;this.rope.visible=true;const a=new V3(0,.30,.66).applyMatrix4(this.root.matrixWorld),b=new V3(0,.05,-.12).applyMatrix4(dog.body.matrixWorld),n=this.rn,P=this.rope.geometry.attributes.position;for(let i=0;i<n;i++){const t=i/(n-1),x=lerp(a.x,b.x,t),y=lerp(a.y,b.y,t)-Math.sin(t*PI)*.08,z=lerp(a.z,b.z,t);for(let k=0;k<4;k++){const q=k*PI/2;P.setXYZ(i*4+k,x+Math.cos(q)*.01,y+Math.sin(q)*.01,z)}}P.needsUpdate=true}
  tracks(lift=0){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),q=[];for(const k of[-.26,.26])q.push([this.x+c*k-s*.35,this.z-s*k-c*.35]);if(this.lx&&!lift){const d=Math.hypot(q[0][0]-this.lx[0][0],q[0][1]-this.lx[0][1]);if(d<.10)return;if(d<3)for(let i=0;i<2;i++)this.W.trails.stamp(this.lx[i][0],this.lx[i][1],q[i][0],q[i][1],.055,.62,.55,.6)}this.lx=lift?null:q}
  settle(dt,k=12){const g=this.W.ground(this.x,this.z,this.y+.5),pl=this.W.onPlat,dp=pl||H(this.x,this.z)<0?0:M(this.x,this.z,0);const [gx,gz]=pl?[0,0]:grad(this.x,this.z,.6),s=Math.sin(this.yaw),c=Math.cos(this.yaw);this.y=damp(this.y,g-dp*.16,k,dt);this.pit=damp(this.pit,-Math.atan(gx*s+gz*c),k*.7,dt);this.rol=damp(this.rol,Math.atan(gx*c-gz*s),k*.7,dt)}
  place(){this.root.position.set(this.x,this.y,this.z);this.root.rotation.set(this.pit,this.yaw,this.rol);this.root.updateMatrixWorld(true)}
  pull(dt,h){const bx=h.x-Math.sin(h.yaw)*.25,bz=h.z-Math.cos(h.yaw)*.25,L=1.95;let dx=this.x-bx,dz=this.z-bz,d=Math.hypot(dx,dz)||1;if(d>L){dx/=d;dz/=d;this.x=bx+dx*L;this.z=bz+dz*L;const a=Math.atan2(-dx,-dz);this.yaw+=dAng(this.yaw,a)*Math.min(1,dt*9);const p={x:this.x,z:this.z};this.W.collide(p,.25,this.y);this.x=p.x;this.z=p.z}this.settle(dt);this.tracks();this.place()}
  // kızak fiziği: yamaç hızlandırır, kar yavaşlatır, tümsek uçurur
  ride(dt,inp,ev){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),W=this.W;const g=W.ground(this.x,this.z,this.y+.6),dp=W.onPlat||H(this.x,this.z)<0?0:M(this.x,this.z,0),ice=H(this.x,this.z)<.02&&M(this.x,this.z,1)>.4,[gx,gz]=W.onPlat?[0,0]:grad(this.x,this.z,.8),f=gx*s+gz*c,base=g-dp*.10;
    if(this.gr===undefined)this.gr=true;if(!this.gr&&this.y<=base)this.gr=true;const onG=this.gr;this.steer=damp(this.steer||0,inp.x,6,dt);
    if(onG){const th=Math.atan(f);let a=-9.81*Math.sin(th)-Math.sign(this.v)*(ice?.10:.32+.10*dp)-this.v*Math.abs(this.v)*.0125;if(inp.y>0&&this.v<(inp.k?7.6:3.6))a+=inp.k?5.2:4.2;if(inp.y<0)a-=Math.sign(this.v)*(ice?1.5:5.5);const ov=this.v;this.v+=a*dt;if(Math.abs(this.v)<.05&&Math.abs(f)<.03&&!inp.y)this.v=0;if(ov*this.v<0&&Math.abs(f)<.04)this.v=0;this.v=clamp(this.v,-3,21);
      this.yaw-=this.steer*dt*(1.15+.5*clamp(2/(1+Math.abs(this.v)*.3)))*clamp(Math.abs(this.v)/1.5)*(ice?.5:1);
      // hafifçe yamaç aşağı döner
      const sl=Math.hypot(gx,gz);if(sl>.08&&Math.abs(this.v)>.5)this.yaw+=dAng(this.yaw,Math.atan2(-gx,-gz))*Math.min(1,dt*sl*.55);
      const vy=f*this.v;if(this.air>.18){ev.land(this.air,-this.vy);this.v*=.96}this.air=0;this.vy=vy;this.y=damp(this.y,base,30,dt);if(this.y<base)this.y=base;
      const [ax,az]=grad(this.x+s*this.v*.08,this.z+c*this.v*.08,.8),f2=ax*s+az*c;if(this.v>6.5&&vy-f2*this.v>1.67){this.vy=vy;this.y=base+.05;this.gr=false}
    }else{this.air+=dt;this.vy-=9.81*dt;this.y+=this.vy*dt;this.yaw-=this.steer*dt*.7}
    this.x+=Math.sin(this.yaw)*this.v*dt;this.z+=Math.cos(this.yaw)*this.v*dt;const p={x:this.x,z:this.z},hit=W.collide(p,.42,this.y);if(hit){const push=Math.hypot(p.x-this.x,p.z-this.z);this.x=p.x;this.z=p.z;if(Math.abs(this.v)>2.5)ev.bump(hit,Math.abs(this.v));this.v*=push>.6*dt?Math.exp(-dt*14):Math.pow(.98,dt*30)}else{this.x=p.x;this.z=p.z}
    this.pit=damp(this.pit,this.air>.05?-.10:-Math.atan(f),10,dt);this.rol=damp(this.rol,Math.atan(gx*c-gz*s)+this.steer*.07*clamp(this.v/6),8,dt);this.tracks(this.air>.05);this.place();return{ice,air:this.air,dp}}
}
// ================================================================ kar topu ve kardan adam
export class Balls{
  constructor(W){this.W=W;this.men=[];this.cur=null;const g=new THREE.IcosahedronGeometry(1,5),p=g.attributes.position;const v=new V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const n=Math.sin(v.x*7+1)*Math.sin(v.y*6+2)*Math.sin(v.z*8)*.035+Math.sin(v.x*17)*Math.sin(v.y*15+1)*Math.sin(v.z*19+3)*.018;v.multiplyScalar(1+n);p.setXYZ(i,v.x,v.y,v.z)}
    // düz üçgen kenarı kalmasın
    g.deleteAttribute('uv');const idx=[],mp=new Map(),np=[];for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(q=>q.toFixed(4)).join();if(!mp.has(k)){mp.set(k,np.length/3);np.push(p.getX(i),p.getY(i),p.getZ(i))}idx.push(mp.get(k))}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(np,3));q.setIndex(idx);q.computeVertexNormals();vcol(q,[240,244,250],4);this.geo=LITE?prep(q):q}
  mesh(r){const m=new THREE.Mesh(this.geo,this.W.solid);m.scale.setScalar(r);m.castShadow=m.receiveShadow=true;this.W.scene.add(m);return m}
  start(h){const r=.13;this.cur={r,x:h.x+Math.sin(h.yaw)*.55,z:h.z+Math.cos(h.yaw)*.55,m:this.mesh(r),d:0}}
  roll(dt,h){const b=this.cur,ox=b.x,oz=b.z,off=.34+b.r;b.x=h.x+Math.sin(h.yaw)*off;b.z=h.z+Math.cos(h.yaw)*off;const dx=b.x-ox,dz=b.z-oz,d=Math.hypot(dx,dz),dp=H(b.x,b.z)<0?.1:M(b.x,b.z,0);b.d+=d;b.r=Math.min(.60,Math.cbrt(b.r**3+d*dp*.0062*(1+b.r*3)));b.m.scale.setScalar(b.r);if(d>1e-4)b.m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(dz/d,0,-dx/d),d/b.r));
    const g=this.W.ground(b.x,b.z,h.y+.6);b.y=g+b.r*.86-dp*.10;b.m.position.set(b.x,b.y,b.z);if(d>.004){b.ax=b.ax===undefined?ox:b.ax;b.az=b.az===undefined?oz:b.az;if(Math.hypot(b.x-b.ax,b.z-b.az)>.12){this.W.trails.stamp(b.ax,b.az,b.x,b.z,.06+b.r*.62,.30+b.r*.75,.75);b.ax=b.x;b.az=b.z}}return d}
  target(){const b=this.cur;if(!b)return null;let best=null,bd=9;for(const m of this.men){if(m.done||m.balls.length>2)continue;const d=Math.hypot(m.x-b.x,m.z-b.z);if(d<b.r+m.balls[0]+.55&&d<bd){bd=d;best=m}}return best}
  drop(){const b=this.cur;this.cur=null;const m={x:b.x,z:b.z,balls:[b.r],ms:[b.m],done:false,yaw:0};this.men.push(m);this.col(m);return m}
  col(m){m.c={x:m.x,z:m.z,r:m.balls[0]*.86};this.W.addCol(m.c)}
  stack(m,h){const b=this.cur;this.cur=null;m.balls.push(b.r);m.ms.push(b.m);const o=m.balls.map((r,i)=>[r,m.ms[i]]).sort((a,b)=>b[0]-a[0]);m.balls=o.map(q=>q[0]);m.ms=o.map(q=>q[1]);m.yaw=Math.atan2(h.x-m.x,h.z-m.z);this.pose(m);m.c.r=m.balls[0]*.86;if(m.balls.length>2)this.finish(m);return m.done}
  pose(m){const g=H(m.x,m.z)<0?0:H(m.x,m.z);let y=g;m.balls.forEach((r,i)=>{y+=i?r*.80:r*.80;m.ms[i].position.set(m.x,y,m.z);if(i===m.balls.length-1){m.top=y+r;m.hy=y;m.hr=r}y+=r*.74})}
  finish(m){m.done=true;const g=new THREE.Group();g.position.set(m.x,0,m.z);g.rotation.y=m.yaw;const add=(n,x,y,z,s=1,rx=0,ry=0,rz=0)=>{const q=new THREE.Mesh(GEO[n],this.W.solid);q.position.set(x,y,z);q.rotation.set(rx,ry,rz);q.scale.setScalar(s);q.castShadow=true;g.add(q);return q};const hr=m.hr,hy=m.hy;
    add('hat',0,m.top-hr*.16,-.01,hr*4.3*.95,-.1,0,.07);add('carrot',0,hy,hr*.88,Math.min(1.1,hr*4.2),0,PI,0);
    const coal=(x,y,z,s)=>{const q=new THREE.Mesh(this.cg||(this.cg=vcol(new THREE.IcosahedronGeometry(1,1),[26,24,26],0)),this.W.solidA||(this.W.solidA=solidMat({dust:0})));q.position.set(x,y,z);q.scale.setScalar(s);g.add(q)};
    for(const s of[-1,1])coal(s*hr*.34,hy+hr*.30,hr*.86,hr*.105);for(let i=-2;i<=2;i++)coal(i*hr*.17,hy-hr*.38+i*i*hr*.045,hr*.86,hr*.055);const r1=m.balls[1],y1=m.ms[1].position.y;for(let i=0;i<3;i++)coal(0,y1+r1*(.42-i*.38),r1*Math.sqrt(1-(.42-i*.38)**2)*.99,r1*.075);
    add('twig',r1*.78,y1+r1*.25,0,r1*2.5,0,-.25,.25);add('twig',-r1*.78,y1+r1*.25,0,r1*2.5,0,PI+.25,-.12);
    const t=new THREE.Mesh(vcol(new THREE.TorusGeometry(hr*.80,hr*.17,8,26).rotateX(PI/2),[176,52,44],7),this.W.solidA);t.position.y=hy-hr*.70;t.scale.y=.8;g.add(t);const e=new THREE.Mesh(vcol(new THREE.BoxGeometry(hr*.30,hr*1.15,hr*.12),[176,52,44],7),this.W.solidA);e.position.set(hr*.42,hy-hr*1.25,hr*.92);e.rotation.set(-.22,0,.12);g.add(e);
    if(LITE){g.traverse(o=>{if(o.isMesh)prep(o.geometry)});for(const o of m.ms)o.userData.still=1;g.traverse(o=>o.userData.still=1)}this.W.scene.add(g);m.g=g}
  load(l){for(const s of l){const m={x:s.x,z:s.z,yaw:s.a,balls:s.b,ms:s.b.map(r=>this.mesh(r)),done:false};this.men.push(m);this.pose(m);this.col(m);if(s.b.length>2)this.finish(m)}}
  save(){return this.men.slice(-12).map(m=>({x:+m.x.toFixed(2),z:+m.z.toFixed(2),a:+m.yaw.toFixed(2),b:m.balls.map(r=>+r.toFixed(3))}))}
}
// ================================================================ tren
export class Train{
  constructor(W){this.W=W;const mk=n=>{const g=new THREE.Group();g.rotation.order='YZX';const m=new THREE.Mesh(GEO[n],W.solid);m.castShadow=m.receiveShadow=true;g.add(m);W.scene.add(g);return g};this.cars=[mk('loco'),mk('wagon'),mk('wagon')];this.off=[0,8.75,18.9];this.L=W.RL;this.stop=W.stS+13.6;this.s=this.stop-150;this.v=8;this.wait=0;this.V=8.2;
    this.lm=[W.lm.add(0,-99,0,0,2,13),W.lm.add(0,-99,0,0,2.6,12),W.lm.add(0,-99,0,0,2.6,12),W.lm.add(0,-99,0,0,3.2,19)];this.sm=0;this.wh=0}
  dist(s){return (((this.stop-s)%this.L)+this.L)%this.L}
  carAt(i){const s=this.s-this.off[i],a=this.W.railAt(s+2.7),b=this.W.railAt(s-2.7);return{x:(a.x+b.x)/2,y:(a.y+b.y)/2+.17,z:(a.z+b.z)/2,a:Math.atan2(a.x-b.x,a.z-b.z),g:Math.atan2(a.y-b.y,Math.hypot(a.x-b.x,a.z-b.z))}}
  inTun(s){s=((s%this.L)+this.L)%this.L;return s>this.W.tun[0]&&s<this.W.tun[1]}
  update(dt,h,sky,aud){const d=this.dist(this.s);if(this.wait>0){this.v=0;this.wait-=dt;if(this.wait<=0){aud.whistle(this.hd,.7);this.v=.05;this.s+=.6}}else{const br=.75,tv=d<this.L-4?Math.min(this.V,Math.sqrt(2*br*Math.max(d-.02,0))+.04):this.V;this.v=this.v<tv?Math.min(tv,this.v+dt*.75):tv;this.s+=this.v*dt;if(d<.12){this.wait=26;this.s=this.stop;aud.bell(this.hd)}
      if(!this.w1&&d<95&&d>60){this.w1=1;aud.whistle(this.hd,1)}if(d<50)this.w1=0}
    this.s%=this.L;this.hd=1e9;this.cars.forEach((g,i)=>{const c=this.carAt(i);const sw=Math.sin(U.uT.value*3.1+i*1.7)*.006*clamp(this.v/6);g.position.set(c.x,c.y+Math.abs(Math.sin(U.uT.value*6+i))*.008*clamp(this.v/6),c.z);g.rotation.set(sw,c.a-PI/2,c.g);g.updateMatrixWorld(true);c.hid=this.inTun(this.s-this.off[i]);g.visible=!c.hid||h.train;this.hd=Math.min(this.hd,Math.hypot(c.x-h.x,c.z-h.z));const l=this.lm[i];l.x=c.x;l.y=c.y+1.6;l.z=c.z;l.k=c.hid?0:(.06+.26*U.uWin.value)*(i?1:.7)});
    {const c=this.W.railAt(this.s+9),l=this.lm[3];l.x=c.x;l.y=c.y+1.8;l.z=c.z;l.k=this.inTun(this.s+4)?0:.10+.75*U.uWin.value}if(LITE){this.fr=(this.fr||0)+1;if(this.hd<210&&this.fr%3===0&&(this.v>0||this.fr<9))this.W.lm.dirty=true;const k=this.hd<9?0:this.hd<20?1:this.hd<52?2:this.hd<104?3:4;if(k!==this.lk){this.lk=k;this.cars.forEach((g,i)=>{const m=g.children[0];m.geometry=lods(i?'wagon':'loco')[k];m.material=k>2?this.W.solid.userData.far:this.W.solid})}}else if(this.hd<260||this.lm.some(l=>l.k))this.W.lm.dirty=true;
    // buhar
    this.sm-=dt*(this.v>.5?1+this.v*.35:.5);if(this.sm<0&&this.hd<330&&!this.inTun(this.s+2)){this.sm=.42;const p=new V3(2.35,3.3,0).applyMatrix4(this.cars[0].matrixWorld),k=clamp(this.v/6);sky.puff(p.x,p.y,p.z,(Math.random()-.5)*.3,1.6+k*1.1,(Math.random()-.5)*.3,.34,3.1+k*1.3,6.5,.46,1,0);if(this.v>.3&&Math.random()<.5){const q=new V3(2.1,.7,Math.random()<.5?-1:1).applyMatrix4(this.cars[0].matrixWorld);sky.puff(q.x,q.y,q.z,0,.25,0,.3,1.7,2.4,.26,1,0)}}
    const D=this.v>1&&this.hd<120;if(D&&Math.random()<dt*22){const c=this.W.railAt(this.s-this.off[2]-4.5+Math.random()*20);if(!this.inTun(this.s-20))sky.puff(c.x+(Math.random()-.5)*2.6,c.y+.3,c.z+(Math.random()-.5)*2.6,0,.5,0,.2,1.3,1.6,.22,0,.1)}}
  collide(p,r){for(const g of this.cars){const c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y);const dx=p.x-g.position.x,dz=p.z-g.position.z,u=dx*c-dz*s,v=dx*s+dz*c,hw=4.9+r,hd=1.15+r;if(Math.abs(u)<hw&&Math.abs(v)<hd){const nv=Math.sign(v||1)*hd;p.x=g.position.x+u*c+nv*s;p.z=g.position.z-u*s+nv*c;return true}}return false}
  near(h){for(let i=1;i<3;i++){const g=this.cars[i].position;if(Math.hypot(g.x-h.x,g.z-h.z)<6.2)return true}return false}
  seat(){return new V3(-4.38,.92,.02).applyMatrix4(this.cars[2].matrixWorld)}
}
// ================================================================ dilek fenerleri
export class Wishes{
  constructor(W){this.W=W;this.n=170;const m=new THREE.InstancedMesh(GEO.skylan,solidMat({dust:0}),this.n);m.frustumCulled=false;m.count=0;W.scene.add(m);this.m=m;this.L=[];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.n*3),3).setUsage(THREE.DynamicDrawUsage));g.setDrawRange(0,0);this.gl=new THREE.Points(g,rawMat({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uPx:W.sky.px},vertexShader:`uniform float uPx;varying float a;void main(){vec4 v=viewMatrix*vec4(position,1.);float d=max(-v.z,.1);v.z+=.4;gl_Position=projectionMatrix*v;float s=4.4*uPx/d;gl_PointSize=clamp(s,5.,500.);a=clamp(s/7.,.35,1.)*smoothstep(.5,3.,d);}`,fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>=1.)discard;gl_FragColor=vec4(vec3(1.,.52,.16)*a*(pow(1.-r,2.4)*.42+exp(-r*r*34.)*1.3),1.);}`}));this.gl.frustumCulled=false;this.gl.renderOrder=17;W.scene.add(this.gl);this.o=new THREE.Object3D()}
  add(x,y,z,d=0){if(this.L.length>=this.n)this.L.shift();this.L.push({x,y,z,t:-d,r:Math.random(),y0:y})}
  update(dt){const o=this.o,w=U.uWind.value,T=U.uT.value;let n=0;this.L=this.L.filter(l=>l.t<150);for(const l of this.L){l.t+=dt;if(l.t<0)continue;const v=.55+.45*l.r+Math.min(1,l.t*.05);l.y+=v*dt*ss(0,2.5,l.t);l.x+=(w*.8+Math.sin(T*.3+l.r*20)*.25)*dt*ss(1,8,l.t);l.z+=(w*.25+Math.cos(T*.27+l.r*30)*.25)*dt*ss(1,8,l.t);o.position.set(l.x,l.y,l.z);o.rotation.set(Math.sin(T*.8+l.r*9)*.09,l.r*6,Math.cos(T*.7+l.r*5)*.09);o.scale.setScalar((1.5+.5*l.r)*ss(0,.8,l.t)*(1-ss(125,150,l.t)));o.updateMatrix();this.m.setMatrixAt(n,o.matrix);this.gl.geometry.attributes.position.setXYZ(n++,l.x,l.y+.35,l.z)}this.gl.geometry.setDrawRange(0,n);this.gl.geometry.attributes.position.needsUpdate=true;this.m.count=n;this.m.instanceMatrix.needsUpdate=true}
}
// ================================================================ küçük kuş sürüsü
export class Birds{
  constructor(W){const n=this.n=16,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.22,.04,0,-.1,.42,0,-.06, 0,0,.22,-.42,0,-.06,-.04,0,-.1, 0,0,.22,-.04,0,-.1,.04,0,-.1, -.04,0,-.1,.0,0,-.24,.04,0,-.1],3));g.computeVertexNormals();
    this.m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:0x15161c,side:THREE.DoubleSide}),n);this.m.material.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;float id=float(gl_InstanceID);float fl=sin(uT*13.+id*2.1)*step(-.35,sin(uT*.9+id*1.3));transformed.y+=abs(position.x)*fl*.95;')};this.m.frustumCulled=false;W.scene.add(this.m);this.o=new THREE.Object3D()}
  update(){const T=U.uT.value,o=this.o;this.m.visible=U.uNight.value<.5;for(let i=0;i<this.n;i++){const f=t=>{const a=t*.055+(i%5)*.03;return[Math.cos(a)*(85+18*Math.sin(t*.09))+Math.sin(i*4.3+t*.21)*5-10,34+6*Math.sin(t*.13)+Math.sin(i*2.7+t*.4)*2.4,Math.sin(a*1.3)*80+Math.cos(i*3.1+t*.17)*5]};const p=f(T+i*.55),q=f(T+i*.55+.15);o.position.set(...p);o.lookAt(...q);o.scale.setScalar(1.2);o.updateMatrix();this.m.setMatrixAt(i,o.matrix)}this.m.instanceMatrix.needsUpdate=true}
}
