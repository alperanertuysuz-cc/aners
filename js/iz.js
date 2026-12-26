// İz haritalarının hızlı sürümü: yalnızca basılan kutu çizilir. Pi'nin ekran kartı karoludur; kutu verilmezse
// tek bir ayak izi için bile 2048×2048 haritanın tamamını bellekten okuyup geri yazar.
import * as THREE from 'three';
import {U,TS} from './core.js';
import {Trails} from './snow.js';
import {Skin} from './kar.js';
const quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
export class FastTrails extends Trails{
  constructor(r,size){super(r,size);this.skin=new Skin(r);this.cq=[];this.cf=0;this.dirty=true;this.acc=0;this.band=0;this.bt=new Float32Array(16);this.sb=0;this.sf=0}
  box(rt,a,b,c,d){rt.scissorTest=true;rt.scissor.set(a,b,c-a,d-b)}
  // yakın izler aynı kutuda toplanır
  flush(rt,S,list){const n=this.size,k=n/S,G=[];
    for(const s of list){const R=s[4]*1.7+.12,a=Math.max(0,Math.floor((Math.min(s[0],s[2])-R)*k)-1),b=Math.max(0,Math.floor((Math.min(s[1],s[3])-R)*k)-1),c=Math.min(n,Math.ceil((Math.max(s[0],s[2])+R)*k)+1),d=Math.min(n,Math.ceil((Math.max(s[1],s[3])+R)*k)+1);if(a>=c||b>=d)continue;
      const w=(c-a)*(d-b);let g=null;for(const q of G){const A=Math.min(q.a,a),B=Math.min(q.b,b),C=Math.max(q.c,c),D=Math.max(q.d,d),u=(C-A)*(D-B);if(u<q.w+w+9000){g=q;q.a=A;q.b=B;q.c=C;q.d=D;q.w=u;break}}
      if(!g)G.push(g={a,b,c,d,w,l:[]});g.l.push(s)}
    for(const g of G){this.box(rt,g.a,g.b,g.c,g.d);for(let i=0;i<g.l.length;i+=this.max)this.draw(rt,S,g.l.slice(i,i+this.max))}
    rt.scissorTest=false;return G}
  coarseFlush(){if(this.cq.length){this.flush(this.coarse,512,this.cq);this.cq.length=0}this.cf=0}
  update(px,pz,dt,snowing){const r=this.r,ac=r.autoClear,n=this.size,sk=this.skin;r.autoClear=false;
    const st=TS/32,cx=Math.abs(px-(this.cx??1e9))>st*.6||this.cx===null?Math.round(px/st)*st:this.cx,cz=Math.abs(pz-(this.cz??1e9))>st*.6||this.cz===null?Math.round(pz/st)*st:this.cz;
    if(cx!==this.cx||cz!==this.cz){this.coarseFlush();const all=this.cx===null||Math.abs(cx-this.cx)>=TS||Math.abs(cz-this.cz)>=TS,u=this.init.material.uniforms,R=[];u.c.value.set(cx,cz);U.uTC.value.set(cx,cz);
      if(all)R.push([0,0,1,1]);else{const strip=(o,w,f)=>{if(o===w)return;let lo=w>o?o+TS/2:w-TS/2,hi=w>o?w+TS/2:o-TS/2,a=(lo/TS)-Math.floor(lo/TS),q=(hi-lo)/TS;if(a+q>1){f(a,1);f(0,a+q-1)}else f(a,a+q)};
        strip(this.cx,cx,(a,b)=>R.push([a,0,b,1]));strip(this.cz,cz,(a,b)=>R.push([0,a,1,b]))}
      for(const q of R){u.rc.value.set(...q);this.box(this.fine,Math.floor(q[0]*n),Math.floor(q[1]*n),Math.ceil(q[2]*n),Math.ceil(q[3]*n));r.setRenderTarget(this.fine);r.render(this.isc,quadCam)}
      this.fine.scissorTest=false;for(const q of R)sk.rect(q[0]*n,q[1]*n,q[2]*n,q[3]*n);this.cx=cx;this.cz=cz;this.dirty=true}
    // kar yağdıkça izler dolar: 16 şerit, sırayla
    for(let i=0;i<16;i++)this.bt[i]+=dt;this.acc+=dt;if(this.acc>.16){this.acc=0;const b=this.band=(this.band+1)%16;this.fade.material.uniforms.k.value=this.bt[b]*(.00022+.0022*snowing);this.bt[b]=0;for(const t of[this.fine,this.coarse]){this.box(t,0,b*n/16,n,(b+1)*n/16);r.setRenderTarget(t);r.render(this.fsc,quadCam);t.scissorTest=false}}
    // derinin tamamı da 11 saniyede bir ağır ağır tazelenir
    else if((this.sf+=dt)>.17){this.sf=0;this.sb=(this.sb+1)%64;sk.rect(0,this.sb*n/64,n,(this.sb+1)*n/64)}
    if(this.q.length){const f=[];for(const s of this.q){const mx=(s[0]+s[2])/2,mz=(s[1]+s[3])/2;this.cq.push([s[0]+256,s[1]+256,s[2]+256,s[3]+256,Math.max(s[4],.3),s[5]*Math.min(1,s[4]/.3),s[6]*Math.min(1,s[4]/.4),s[7]]);
        if(Math.abs(mx-cx)>TS/2-1||Math.abs(mz-cz)>TS/2-1)continue;const ox=Math.floor(mx/TS)*TS,oz=Math.floor(mz/TS)*TS,m=s[4]*1.7+.2+Math.hypot(s[0]-s[2],s[1]-s[3])/2;const X=[0],Z=[0];if(mx-ox<m)X.push(TS);if(mx-ox>TS-m)X.push(-TS);if(mz-oz<m)Z.push(TS);if(mz-oz>TS-m)Z.push(-TS);
        for(const a of X)for(const b of Z)f.push([s[0]-ox+a,s[1]-oz+b,s[2]-ox+a,s[3]-oz+b,s[4],s[5],s[6],s[7]])}
      this.q.length=0;if(f.length){for(const g of this.flush(this.fine,TS,f))sk.rect(g.a,g.b,g.c,g.d);this.dirty=true}}
    // geniş harita yalnızca 38 m'den uzakta okunur; toplu yazılır
    if(++this.cf>14||this.cq.length>240)this.coarseFlush();
    r.setRenderTarget(null);r.autoClear=ac}
}
