// Kamerayla el: işaret parmağı çizer, açık avuç siler, iki parmak gezinir
const uz=(a,b,k)=>Math.hypot((a[0]-b[0])*k,a[1]-b[1]);
export function durum(p,k){const b=p[0],av=uz(p[9],b,k)||.001,ac=[[8,6],[12,10],[16,14],[20,18]].map(([u,o])=>uz(p[u],b,k)>uz(p[o],b,k)*1.10&&uz(p[u],b,k)>av*1.25);const n=ac.filter(Boolean).length;
  if(n==4||(n==3&&!ac[3]))return'avuc';if(ac[0]&&!ac[1]&&!ac[2])return'ciz';if(ac[0]&&ac[1]&&!ac[2]&&!ac[3])return'gez';return'dur'}
export class El{
  constructor(v,cv,geri){this.v=v;this.cv=cv;this.geri=geri;this.acik=false;this.iz=[]}
  async basla(){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw Error('kamera-yok');
    this.ak=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},frameRate:{ideal:30},facingMode:'user'},audio:false});
    this.v.srcObject=this.ak;await this.v.play();this.acik=true;
    if(!this.w){const u=URL.createObjectURL(new Blob([await(await fetch(new URL('el-isci.js',import.meta.url))).text()],{type:'text/javascript'}));const w=new Worker(u);
      await new Promise((ok,no)=>{w.onmessage=e=>{if(e.data.hazir)ok();else if('hata'in e.data)no(Error(e.data.hata))};w.onerror=e=>no(Error(e.message||'işçi'));w.postMessage({kur:1})}).catch(x=>{w.terminate();this.kapat();throw x});
      if(!this.acik){w.terminate();throw Error('kapandı')}this.w=w;} // hazır olmadan görüntü yollanmaz
    this.w.onmessage=e=>this.al(e.data);this.mes=false;this.son=0;
  }
  kapat(){this.acik=false;if(this.ak)this.ak.getTracks().forEach(t=>t.stop());this.ak=null;this.v.srcObject=null;for(const q of this.iz)if(q.d)this.geri(q,'dur');this.iz=[]}
  async yokla(t){ // her karede; sadece işçi boşken yeni görüntü yollar
    if(!this.acik||this.mes||!this.w||this.v.readyState<2||this.v.currentTime==this.son)return;this.mes=true;this.son=this.v.currentTime;
    try{const W=this.v.videoWidth,H=this.v.videoHeight,im=await createImageBitmap(this.v,{resizeWidth:Math.round(256*W/H),resizeHeight:256,resizeQuality:'low'});this.w.postMessage({im,t:Math.round(performance.now())},[im])}catch(e){this.mes=false}
  }
  al(d){this.mes=false;if(!this.acik||!d.el)return;this.ms=d.ms;const k=this.v.videoWidth/this.v.videoHeight||1.33,n=performance.now();
    const yeni=d.el.map(p=>{const m=durum(p,k),q=m=='avuc'?[(p[0][0]+p[9][0]*2)/3,(p[0][1]+p[9][1]*2)/3]:p[8];return{m,x:Math.min(1.05,Math.max(-.05,(1-q[0]-.14)/.72)),y:Math.min(1.05,Math.max(-.05,(q[1]-.12)/.70)),b:uz(p[9],p[0],k),p}});
    for(const q of this.iz)q.g=false;for(const y of yeni){let e=null,m=.35;for(const q of this.iz){const u=Math.hypot(q.hx-y.x,q.hy-y.y);if(!q.g&&u<m){m=u;e=q}}
      if(!e){e={x:y.x,y:y.y,hx:y.x,hy:y.y,m:'dur',a:y.m,s:0,d:false};this.iz.push(e)}
      e.g=true;e.t=n;e.hx=y.x;e.hy=y.y;e.b=y.b;e.p=y.p;if(y.m==e.a){if(++e.s>=1)e.m=y.m}else{e.a=y.m;e.s=0}}
    this.onizle(yeni);}
  kare(dt){const n=performance.now();for(let i=this.iz.length;i--;){const q=this.iz[i];if(n-q.t>420){if(q.d)this.geri(q,'dur');this.iz.splice(i,1);continue}
      const u=Math.hypot(q.hx-q.x,q.hy-q.y),k=1-Math.exp(-dt*(9+Math.min(30,u*170)));q.x+=(q.hx-q.x)*k;q.y+=(q.hy-q.y)*k;this.geri(q,q.m);}}
  onizle(e){const c=this.cv,g=c.getContext('2d'),W=c.width,H=c.height;g.clearRect(0,0,W,H);const B=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]];for(const{p,m}of e){g.strokeStyle=m=='ciz'?'#ffd9a0':m=='avuc'?'#a9e6ff':'rgba(255,255,255,.55)';g.lineWidth=2.5;g.lineCap='round';g.beginPath();for(const b of B)b.forEach((i,j)=>g[j?'lineTo':'moveTo']((1-p[i][0])*W,p[i][1]*H));g.stroke()}}
}
