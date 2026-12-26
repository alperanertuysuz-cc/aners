// Çizgileri kaydetme, linke sığdırma, kendi kendine yazma
const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const b64=u=>{let s='';for(let i=0;i<u.length;i+=3){const n=u[i]<<16|(u[i+1]||0)<<8|(u[i+2]||0);s+=A[n>>18]+A[n>>12&63]+(i+1<u.length?A[n>>6&63]:'')+(i+2<u.length?A[n&63]:'');}return s};
export const c64=s=>{const o=[];for(let i=0;i<s.length;i+=4){const q=[0,1,2,3].map(k=>{const v=A.indexOf(s[i+k]||'A');if(v<0)throw Error('bozuk');return v}),n=q[0]<<18|q[1]<<12|q[2]<<6|q[3];o.push(n>>16&255);if(i+2<s.length)o.push(n>>8&255);if(i+3<s.length)o.push(n&255);}return Uint8Array.from(o)};
function sade(p,e){ // Douglas-Peucker
  if(p.length<3)return p;const k=new Uint8Array(p.length);k[0]=k[p.length-1]=1;const y=[[0,p.length-1]];while(y.length){const[a,b]=y.pop();let m=e,j=-1;const[x0,y0]=p[a],dx=p[b][0]-x0,dy=p[b][1]-y0,L=Math.hypot(dx,dy);for(let i=a+1;i<b;i++){const d=L<1e-6?Math.hypot(p[i][0]-x0,p[i][1]-y0):Math.abs((p[i][0]-x0)*dy-(p[i][1]-y0)*dx)/L;if(d>m){m=d;j=i}}if(j>0){k[j]=1;y.push([a,j],[j,b])}}return p.filter((_,i)=>k[i]);
}
// cizgiler: [{t:0|1,w,p:[[x,y]..]}] css px → base64. Ölçü: ekranın kısa kenarı = 1000
export function paketle(c,w,h,yer){
  const K=1000/Math.min(w,h),o=[1,yer];let top=0;
  for(const s of c){const e=sade(s.p.map(q=>[(q[0]-w/2)*K,(q[1]-h/2)*K]),1.6).map(q=>[Math.round(q[0]/2),Math.round(q[1]/2)]),d=[];let[x,y]=e[0];
    for(let i=1;i<e.length;i++){let dx=e[i][0]-x,dy=e[i][1]-y;const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/127));for(let k=1;k<=n;k++){const a=Math.round(dx*k/n)-Math.round(dx*(k-1)/n),b=Math.round(dy*k/n)-Math.round(dy*(k-1)/n);d.push(a+128&255,b+128&255);}x=e[i][0];y=e[i][1];}
    const n=d.length/2;if(top+n>1500)break;top+=n;const X=e[0][0]+2048,Y=e[0][1]+2048;o.push(s.t|Math.min(63,Math.round(s.w*K/2))<<2,n>>8,n&255,X>>8&255,X&255,Y>>8&255,Y&255,...d);}
  return b64(o);
}
export function ac(s,w,h){
  const u=c64(s);if(u[0]!=1)throw Error('surum');const r=[];let i=2;while(i+7<=u.length){const t=u[i]&3,W=(u[i]>>2)*2,n=u[i+1]<<8|u[i+2];let x=(u[i+3]<<8|u[i+4])-2048,y=(u[i+5]<<8|u[i+6])-2048;i+=7;const p=[[x*2,y*2]];for(let k=0;k<n&&i+1<u.length;k++,i+=2){x+=u[i]-128;y+=u[i+1]-128;p.push([x*2,y*2]);}r.push({t:Math.min(1,t),w:W,p});}
  if(!r.length)throw Error('bos');let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const q of r)for(const[x,y]of q.p){a=Math.min(a,x-q.w);c=Math.max(c,x+q.w);b=Math.min(b,y-q.w);d=Math.max(d,y+q.w)}
  let K=Math.min(w,h)/1000;const k=Math.min(K,w*.92/(c-a),h*.74/(d-b)),sig=k<K||a*K<-w/2||c*K>w/2||b*K<-h/2||d*K>h*.40;const ox=sig?w/2-(a+c)/2*k:w/2,oy=sig?h*.45-(b+d)/2*k:h/2;
  return{yer:u[1],c:r.map(q=>({t:q.t,w:Math.max(5,q.w*k),p:q.p.map(([x,y])=>[x*k+ox,y*k+oy])}))};
}
// "buğu" el yazısı
const Y=['M4,-92 C2,-60 2,-28 4,-3 C10,-32 44,-44 49,-21 C52,2 22,10 5,-8','M68,-39 C64,-12 68,3 84,1 C98,-1 104,-16 105,-38 C104,-22 105,-6 112,1','M172,-28 C162,-46 134,-40 132,-19 C131,3 158,6 170,-14 C173,-20 174,-30 174,-38 C175,-8 178,16 172,31 C164,48 138,44 134,29','M136,-68 C142,-55 164,-55 170,-69','M194,-39 C190,-12 194,3 210,1 C224,-1 230,-16 231,-38 C230,-22 231,-4 243,0'];
export function baslik(w,h){const k=Math.min(w*.62/243,h*.36/140,2.7),ox=w/2-121*k,oy=h*.45+18*k;return Y.map(d=>{const e=document.createElementNS('http://www.w3.org/2000/svg','path');e.setAttribute('d',d);const L=e.getTotalLength(),n=Math.ceil(L/3),p=[];for(let i=0;i<=n;i++){const q=e.getPointAtLength(L*i/n);p.push([ox+q.x*k,oy+q.y*k])}return{t:0,w:5.4*k,p}})}
