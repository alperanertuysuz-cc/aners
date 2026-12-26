// Cihaza göre ayar: Raspberry Pi için ayrı, hafif bir kademe var
const touch=matchMedia('(pointer:coarse)').matches,qs=new URLSearchParams(location.search);
export const TIER={
 // tam kalite, hızlı çizim yolu (fast.js)
 pi:{fast:1,grid:88,levels:10,shadow:2048,shExt:44,msaa:4,refl:.34,lod0:14,lod1:48,cull:.42,far:1,flakes:15000,puffs:520,aurora:34,px:1,maxH:720,minRes:.62,maxRes:1.25,cap:30,trail:2048},
 dusuk:{grid:96,levels:10,shadow:1024,shExt:26,msaa:2,refl:0,lod0:9,lod1:52,cull:.42,far:.55,flakes:3600,puffs:260,aurora:14,px:1.35,trail:1024},
 orta:{grid:128,levels:10,shadow:2048,shExt:34,msaa:2,refl:.35,lod0:17,lod1:80,cull:.42,far:.8,flakes:9000,puffs:420,aurora:22,px:1.25,trail:2048},
 yuksek:{grid:160,levels:10,shadow:2048,shExt:42,msaa:4,refl:.5,lod0:27,lod1:112,cull:.42,far:1,flakes:17000,puffs:640,aurora:34,px:1.6,trail:2048}};
function guess(){if(/aarch64|armv7l/i.test(navigator.platform||'')&&/Linux/.test(navigator.userAgent)&&!/Android/i.test(navigator.userAgent))return'pi';let n='';
  try{const g=document.createElement('canvas').getContext('webgl'),e=g.getExtension('WEBGL_debug_renderer_info');n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){}
  if(/V3D|VideoCore|Broadcom|llvmpipe/i.test(n))return'pi';if(touch)return'dusuk';if(/Mali|Adreno|SwiftShader/i.test(n))return'dusuk';if(/Intel(?!.*Arc)|Radeon\(TM\) Graphics|Vega/i.test(n))return'orta';return'yuksek'}
let sv={};try{sv=JSON.parse(localStorage.getItem('lapalapa.v1'))?.set||{}}catch(e){}
const g=guess();
export let tier=qs.get('q')||(TIER[sv.q]&&!(g==='pi'&&!sv.v)?sv.q:g);if(!TIER[tier])tier='orta';
export const LITE=!!TIER[tier].fast; // hızlı çizim yolu
