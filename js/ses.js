// Bütün sesler burada üretilir, dosya yok
export class Ses{
  constructor(){this.ac=null;this.acik=true;this.yag=.35;this.yer='bogaz';this.sur=0;this.next=0}
  basla(){if(this.ac){if(this.ac.state=='suspended'&&this.acik)this.ac.resume();return}
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const a=this.ac=new C(),g=a.createGain();g.gain.value=0;g.connect(a.destination);this.ana=g;
    const n=a.sampleRate*4,b=this.gur=a.createBuffer(2,n,a.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let p0=0,p1=0,p2=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;p0=.99765*p0+w*.099;p1=.963*p1+w*.2965;p2=.57*p2+w*1.0527;d[i]=(p0+p1+p2+w*.1848)*.16;}for(let i=0;i<2000;i++){const k=i/2000;d[i]=d[i]*k+d[n-2000+i]*(1-k);}}
    const k=(tip,f,q,v)=>{const s=a.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=(n-2000)/a.sampleRate;const F=a.createBiquadFilter();F.type=tip;F.frequency.value=f;F.Q.value=q;const G=a.createGain();G.gain.value=v;s.connect(F).connect(G).connect(g);s.start(0,Math.random()*3);return{F,G}};
    this.yg=k('bandpass',2600,.35,0);this.yt=k('lowpass',420,.3,0);this.ru=k('lowpass',240,.8,0);this.tr=k('lowpass',95,.9,0);this.su=k('bandpass',1500,2.2,0);this.si=k('highpass',4200,.4,0);
    const o=a.createOscillator();o.type='triangle';o.frequency.value=900;const og=a.createGain();og.gain.value=0;const of=a.createBiquadFilter();of.type='bandpass';of.frequency.value=1500;of.Q.value=3;o.connect(of).connect(og).connect(g);o.start();this.gc={o,og};
    this.kur();this.ac_(this.acik);if(this.saat)clearInterval(this.saat);this.saat=setInterval(()=>this.olay(),120);}
  ac_(v){this.acik=v;if(!this.ac)return;const t=this.ac.currentTime;if(v)this.ac.resume();this.ana.gain.cancelScheduledValues(t);this.ana.gain.setTargetAtTime(v?.8:0,t,v?.9:.12);clearTimeout(this.sus);if(!v)this.sus=setTimeout(()=>!this.acik&&this.ac.suspend(),900);}
  g(G,v,s=.6){G.gain.setTargetAtTime(v,this.ac.currentTime,s)}
  kur(){if(!this.ac)return;const y=this.yag,q=this.yer,kar=q=='koy';this.g(this.yg.G,y*(kar?.03:.15));this.g(this.yt.G,y*(kar?.03:.16));this.g(this.ru.G,kar?.26:q=='orman'?.13:.06,1.5);this.g(this.tr.G,q=='tren'?.62:0,1.2);}
  don(f,v,sr,tip='sine',gec=0,egri=0){const a=this.ac,t=a.currentTime+gec,o=a.createOscillator(),G=a.createGain();o.type=tip;o.frequency.setValueAtTime(f,t);if(egri)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*egri),t+sr);G.gain.setValueAtTime(0,t);G.gain.linearRampToValueAtTime(v,t+Math.min(.02,sr*.2));G.gain.exponentialRampToValueAtTime(.0001,t+sr);o.connect(G);const p=a.createStereoPanner?a.createStereoPanner():null;if(p){p.pan.value=Math.random()*1.4-.7;G.connect(p).connect(this.ana)}else G.connect(this.ana);o.start(t);o.stop(t+sr+.05);}
  vur(f,v,sr,gec){const a=this.ac,t=a.currentTime+gec,s=a.createBufferSource(),F=a.createBiquadFilter(),G=a.createGain();s.buffer=this.gur;F.type='bandpass';F.frequency.value=f;F.Q.value=1.4;G.gain.setValueAtTime(v,t);G.gain.exponentialRampToValueAtTime(.0001,t+sr);s.connect(F).connect(G).connect(this.ana);s.start(t,Math.random()*3,sr+.05);}
  olay(){if(!this.ac||!this.acik||this.ac.state!='running'||document.hidden)return;const t=this.ac.currentTime,q=this.yer;
    if(Math.random()<this.yag*.8)this.don(900+Math.random()*2200,.006+Math.random()*.014*(this.yag+.4),.05+Math.random()*.05,'sine',Math.random()*.1,.6); // cama vuran damla
    if(q=='koy'){this.ru.F.frequency.setTargetAtTime(230+150*Math.sin(t*.23)+80*Math.sin(t*.61),t,.8)}
    if(t<this.next)return;
    if(q=='tren'){for(const g of[0,.13])this.vur(170,.5,.10,g);for(const g of[.36,.49])this.vur(140,.34,.09,g);this.next=t+1.32;}
    else if(q=='orman'){const f=2300+Math.random()*1900,n=2+Math.random()*4|0;for(let i=0;i<n;i++)this.don(f*(1+(Math.random()-.5)*.16),.010+Math.random()*.010,.09+Math.random()*.08,'sine',i*(.12+Math.random()*.05),.8+Math.random()*.5);this.next=t+2.5+Math.random()*6;}
    else if(q=='bogaz'){if(this.sur++){this.don(146,.045,2.6,'triangle',0);this.don(147.5,.035,2.6,'sawtooth',0);}this.next=t+38+Math.random()*50;}
    else this.next=t+4;}
  surt(v,avuc){if(!this.ac||!this.acik)return;const t=this.ac.currentTime,k=Math.min(1,v/1400);this.su.F.frequency.setTargetAtTime(avuc?700+k*500:1100+k*1500,t,.05);this.su.G.gain.setTargetAtTime(k*(avuc?.30:.17),t,.04);
    const c=!avuc&&k>.22&&Math.sin(t*2.3)>.35?k*.010:0;this.gc.o.frequency.setTargetAtTime(760+k*620+Math.sin(t*31)*40,t,.04);this.gc.og.gain.setTargetAtTime(c,t,.05);}
  hoh(v){if(!this.ac||!this.acik)return;this.si.G.gain.setTargetAtTime(v*.10,this.ac.currentTime,v?.18:.25);}
  tik(){if(this.ac&&this.acik)this.don(1250,.02,.06,'sine',0,.7)}
  klik(){if(this.ac&&this.acik){this.vur(2600,.5,.03,0);this.vur(1700,.4,.04,.07);}}
}
