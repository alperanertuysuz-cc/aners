// başsız denge simülasyonu
const fs=require('fs'),vm=require('vm');
const ctx={window:{},console,performance:{now:()=>Date.now()},localStorage:{getItem(){return null},setItem(){},removeItem(){}},uiEvent(){},sfx(){},uiEnd(){},uiThreat(){},uiWeather(){},Math,JSON,Float32Array,Int16Array,Uint8Array,Map,Set};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('web/data.js','utf8').replace('window.TY_DATA=','var __D=window.TY_DATA='),ctx);
vm.runInContext(fs.readFileSync('web/core.js','utf8')+';this.API={G,CN,D,newGame,step,aiThink,startAttract,setupMap,mapById,DIFFS,upgrade,upCost,capOf};',ctx);
const {G,CN,D,newGame,step,aiThink,DIFFS,upgrade,upCost,capOf}=ctx.API;
const id=s=>CN.findIndex(c=>c.id===s);
function run(map,player,diff,bot,maxT){
  newGame(map,id(player),diff); const pl=G.player; let botT=3,firstCap=-1; const snaps={};
  const marks=[60,120,240,480];
  for(let t=0;t<maxT;t+=0.05){
    step(0.05);
    if(bot&&G.fcount[pl]>0&&G.time>=botT){botT=G.time+bot.think; aiThink(pl,bot); G.aiT[pl]=1e9;}
    if(firstCap<0&&G.members.some(i=>G.owner[i]!==i))firstCap=G.time;
    while(marks.length&&G.time>=marks[0]){snaps[marks.shift()]=G.members.filter(f=>G.fcount[f]>0).length+'/'+G.fcount[pl];}
    if(G.fcount[pl]===0&&!G.units.some(u=>u.f===pl))return {res:'lose',t:G.time|0,firstCap:firstCap|0,snaps};
    if(G.fcount[pl]/G.members.length>=0.7)return {res:'WIN',t:G.time|0,firstCap:firstCap|0,snaps};
  }
  return {res:'timeout',lands:G.fcount[pl],alive:G.members.filter(f=>G.fcount[f]>0).length,firstCap:firstCap|0,snaps};
}
const args=process.argv.slice(2); const map=args[0]||'ortadogu',pl=args[1]||'TR',diff=args[2]||'normal',n=+(args[3]||6),botOn=args[4]!=='nobot';
const bot=botOn?{think:2.2,margin:1.18,vs:1,grace:0,caut:+(process.env.CAUT||0.6),multi:+(process.env.MULTI||0)}:null; let w=0;
for(let k=0;k<n;k++){const r=run(map,pl,diff,bot,1500); if(r.res==='WIN')w++; console.log(JSON.stringify(r));}
console.log(map,pl,diff,botOn?'bot':'pasif','kazanma',w+'/'+n);
