// El takibi ayrı iş parçacığında: çizim kareleri beklemez
let L=null;
self.onmessage=async e=>{const d=e.data;
  if(d.kur){try{const T='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/';importScripts(T+'vision_bundle.js');const M=self.Vision||Vision;
      const F=await M.FilesetResolver.forVisionTasks(T+'wasm');L=await M.HandLandmarker.createFromOptions(F,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.5,minTrackingConfidence:.45});postMessage({hazir:1});}catch(x){postMessage({hata:String(x&&x.message||x)})}return}
  if(d.im){let el=[];const t=performance.now();try{const r=L.detectForVideo(d.im,d.t);el=(r.landmarks||[]).map(p=>p.map(q=>[q.x,q.y]))}catch(x){}d.im.close();postMessage({el,ms:performance.now()-t,t:d.t});}
};
