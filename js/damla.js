// Cam üstündeki su: duran damlacıklar, akan damlalar, çizginin altından süzülen su
const EN=2600,AK=90,H=28;
export class Damlalar{
  constructor(){this.x=new Float32Array(EN);this.y=new Float32Array(EN);this.r=new Float32Array(EN);this.s=new Float32Array(EN);this.o=new Float32Array(EN);this.h=new Int32Array(EN).fill(-1);this.sonra=new Int32Array(EN);this.bos=[];for(let i=EN;i--;)this.bos.push(i);this.akan=[];this.bek=[];this.yag=.35;this.izler=[];this.bor=0;this.t=0;this.boyut(1,1);}
  boyut(w,h){
    const ow=this.w||w,oh=this.H||h;this.w=w;this.H=h;this.sz=Math.max(.8,Math.min(1.7,Math.min(w,h)/760));this.gx=Math.ceil(w/H)+2;this.gy=Math.ceil(h/H)+2;this.bas=new Int32Array(this.gx*this.gy).fill(-1);
    for(let i=0;i<EN;i++)if(this.h[i]>=0){this.x[i]*=w/ow;this.y[i]*=h/oh;this.ekleIzgara(i);}
    for(const d of this.akan){d.px=d.x*=w/ow;d.py=d.y*=h/oh;}for(const b of this.bek){b.x*=w/ow;b.y*=h/oh;}
  }
  hucre(x,y){const a=Math.max(0,Math.min(this.gx-1,x/H+1|0)),b=Math.max(0,Math.min(this.gy-1,y/H+1|0));return b*this.gx+a;}
  ekleIzgara(i){const c=this.hucre(this.x[i],this.y[i]);this.h[i]=c;this.sonra[i]=this.bas[c];this.bas[c]=i;}
  sil(i){const c=this.h[i];let p=this.bas[c];if(p==i)this.bas[c]=this.sonra[i];else{while(p>=0&&this.sonra[p]!=i)p=this.sonra[p];if(p>=0)this.sonra[p]=this.sonra[i];}this.h[i]=-1;this.bos.push(i);}
  dur(x,y,r,birles=true){ // duran damlacık; komşusuna değerse birleşir
    if(x<-4||y<-4||x>this.w+4||y>this.H+4)return;
    if(birles){const c=this.hucre(x,y);for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const q=c+a+b*this.gx;if(q<0||q>=this.bas.length)continue;for(let i=this.bas[q];i>=0;i=this.sonra[i]){const dx=this.x[i]-x,dy=this.y[i]-y,m=this.r[i]+r;if(dx*dx+dy*dy<m*m*.72){
      const R=Math.cbrt(this.r[i]**3+r**3),k=r*r/(r*r+this.r[i]**2);x=this.x[i]-dx*k;y=this.y[i]-dy*k;const s=this.s[i];this.sil(i);if(R>this.esik(s)){this.ak(x,y,R);return}return this.dur(x,y,R,false);}}}}
    const se=Math.random();if(birles&&r>this.esik(se)){this.ak(x,y,r);return}
    if(!this.bos.length){let i=-1;for(let k=0;k<8;k++){const j=Math.random()*EN|0;if(this.h[j]>=0&&(i<0||this.r[j]<this.r[i]))i=j}if(i<0)return;this.sil(i)}
    const i=this.bos.pop();this.x[i]=x;this.y[i]=y;this.r[i]=r;this.s[i]=se;this.o[i]=0;this.ekleIzgara(i);
  }
  esik(s){return(4.3+s*2.4)*this.sz}
  ak(x,y,r,yavas=1){if(this.akan.length>=AK){const d=this.akan.shift();this.dur(d.x,d.y,Math.min(d.r,3.6*this.sz),false)}this.akan.push({x,y,r,v:0,s:Math.random(),dur:0,iz:0,px:x,py:y,f:Math.random()*99,uz:1,yv:yavas,o:0,eg:0,ec:0});}
  bekle(x,y,r,t){if(this.bek.length<160)this.bek.push({x,y,r,t,t0:t});}
  adim(dt){
    const S=this.sz,iz=this.izler;iz.length=0;this.t+=dt;
    // hafif yağmur: çoğu minicik, arada bir iri
    this.bor+=dt*this.yag*this.yag*150*(this.w*this.H)/(1280*720);
    while(this.bor>1){this.bor--;const q=Math.random(),r=(q<.80?.7+Math.random()*1.3:q<.972?1.9+Math.random()*1.9:4.2+Math.random()*2)*S;const x=Math.random()*this.w,y=Math.random()*this.H*(r>4*S?.7:1);this.dur(x,y,r);}
    for(let k=this.bek.length;k--;){const b=this.bek[k];b.t-=dt;if(b.t<=0){this.bek.splice(k,1);this.ak(b.x,b.y,b.r,.62);}}
    for(let i=0;i<EN;i++)if(this.h[i]>=0){if(this.o[i]<1)this.o[i]=Math.min(1,this.o[i]+dt*9);const r=this.r[i];if(r<2.1*S){this.r[i]=r-dt*(.012+.02*(1-r/(2.1*S)))*S;if(this.r[i]<.45*S)this.sil(i);}}
    for(let k=this.akan.length;k--;){
      const d=this.akan[k];d.o=Math.min(1,d.o+dt*5);d.f+=dt;
      if(d.dur>0){d.dur-=dt;d.v*=Math.max(0,1-dt*9);}
      else{const hd=(26+d.r/S*26)*S*d.yv*(.55+.75*Math.abs(Math.sin(d.f*1.7+d.s*9)));d.v+=(hd-d.v)*Math.min(1,dt*3.2);if(Math.random()<dt*(.75-Math.min(.6,d.r/S*.07)))d.dur=.25+Math.random()*1.7;}
      const ox=d.x,oy=d.y;d.y+=d.v*dt;if(Math.random()<dt*d.v*.022/S)d.eg=(Math.random()**2)*(Math.random()<.5?-1:1)*.62;d.ec+=((d.eg||0)-d.ec)*Math.min(1,dt*d.v*.09/S);d.eg*=1-Math.min(1,dt*d.v*.012/S);d.x+=d.ec*d.v*dt;
      const yol=Math.hypot(d.x-ox,d.y-oy);d.iz+=yol;d.uz+=(1+Math.min(1.05,d.v/(150*S))-d.uz)*Math.min(1,dt*6);
      if(Math.hypot(d.x-d.px,d.y-d.py)>2.2){iz.push(d.px,d.py,d.x,d.y,d.r*(.80+.12*Math.sin(d.y*.11+d.s*9)));d.px=d.x;d.py=d.y;}
      if(d.iz>(7+d.s*16)*S&&Math.random()<.5){d.iz=0;const q=d.r*(.16+Math.random()*.24);d.r=Math.cbrt(Math.max(.1,d.r**3-q**3*1.35));if(q>.6*S)this.dur(d.x+(Math.random()-.5)*d.r*.7,d.y-d.r*(1.5+d.uz),q,false);}
      // yoldaki damlacıkları yutar
      const c=this.hucre(d.x,d.y+d.r*.4);for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const q=c+a+b*this.gx;if(q<0||q>=this.bas.length)continue;for(let i=this.bas[q];i>=0;){const n=this.sonra[i],dx=this.x[i]-d.x,dy=this.y[i]-d.y,m=d.r*1.05+this.r[i];if(dy>-d.r*.8&&dx*dx+dy*dy<m*m){const r=this.r[i];d.r=Math.min(9.5*S,Math.cbrt(d.r**3+r**3));d.x+=dx*Math.min(.4,r*r/(d.r*d.r)*.6);if(d.dur>0&&r>1.4*S)d.dur=0;this.sil(i);}i=n;}}
      for(let j=0;j<k;j++){const e=this.akan[j],dx=e.x-d.x,dy=e.y-d.y,m=(d.r+e.r)*.8;if(dx*dx+dy*dy<m*m){e.r=Math.min(10*S,Math.cbrt(e.r**3+d.r**3));if(d.y>e.y){e.y=d.y;e.x=d.x;e.px=d.x;e.py=d.y}e.dur=0;e.v=Math.max(e.v,d.v);d.r=0;break}}
      if(d.r<=0||d.y>this.H+d.r*3){this.akan.splice(k,1);continue}
      if(d.r<2.5*S&&d.dur<=0){this.akan.splice(k,1);this.dur(d.x,d.y,d.r,false);}
    }
  }
  // parmak/avuç geçince altındaki su gider
  supur(x0,y0,x1,y1,w){
    const ax=Math.min(x0,x1)-w,bx=Math.max(x0,x1)+w,ay=Math.min(y0,y1)-w,by=Math.max(y0,y1)+w,dx=x1-x0,dy=y1-y0,L=dx*dx+dy*dy||1;let su=0;
    const ic=(x,y,r)=>{let t=((x-x0)*dx+(y-y0)*dy)/L;t=t<0?0:t>1?1:t;const a=x-x0-dx*t,b=y-y0-dy*t;return a*a+b*b<(w+r*.4)**2};
    for(let gy=Math.max(0,ay/H+1|0);gy<=Math.min(this.gy-1,by/H+1|0);gy++)for(let gx=Math.max(0,ax/H+1|0);gx<=Math.min(this.gx-1,bx/H+1|0);gx++)for(let i=this.bas[gy*this.gx+gx];i>=0;){const n=this.sonra[i];if(ic(this.x[i],this.y[i],this.r[i])){su+=this.r[i]**3;this.sil(i)}i=n;}
    for(let k=this.akan.length;k--;)if(ic(this.akan[k].x,this.akan[k].y,this.akan[k].r)){su+=this.akan[k].r**3;this.akan.splice(k,1);}
    return su;
  }
  yaz(a){let n=0;const p=(x,y,r,u,s,o,e,k)=>{const j=n++*8;a[j]=x;a[j+1]=y;a[j+2]=r;a[j+3]=u;a[j+4]=s;a[j+5]=o;a[j+6]=e;a[j+7]=k};
    for(let i=0;i<EN;i++)if(this.h[i]>=0)p(this.x[i],this.y[i],this.r[i],1+.10*this.s[i],this.s[i],this.o[i],this.r[i]>3*this.sz?.22:0,0);
    for(const b of this.bek){const t=1-b.t/b.t0;if(t>.35)p(b.x,b.y,b.r*Math.min(1,(t-.35)/.5),1.05,.4,1,.2,0);}
    for(const d of this.akan)p(d.x,d.y,d.r,d.uz,d.s,d.o,.35+.4*(d.uz-1),1);return n;}
  get say(){return EN-this.bos.length+this.akan.length}
  temizle(){for(let i=0;i<EN;i++)if(this.h[i]>=0)this.sil(i);this.akan.length=this.bek.length=0;}
}
export const ENCOK=EN+AK+170;
