'use strict';
/* ===== DOMAIN: murni, tanpa DOM ===== */
const KEJAR=4; // lama abang mengejar, dalam baris rintangan
// helm gayung: sekali per run, di jalur tengah, di sela dua rintangan sekitar detik ke-35
const HELM=(()=>{const i=LEVEL.findIndex(r=>r[0]>=35);return{t:(LEVEL[i-1][0]+LEVEL[i][0])/2,lane:1};})();
const newRun=()=>({t:0,lane:1,air:0,flap:false,duck:0,next:0,close:0,helm:false,helmLewat:false,pecah:0,kucing:0,oleng:0,intro:KEJAR,safe:0,stumbles:0,ups:0,down:false,over:null});
function command(s,c){
  if(s.over) return;
  if(c==='left') s.lane=Math.max(0,s.lane-1);
  if(c==='right') s.lane=Math.min(2,s.lane+1);
  const warn=s.t>=FENCE-WARN;
  if(c==='up'){
    if(warn) s.ups++;
    if(s.air<=0){s.air=.65;s.duck=0;s.flap=false;}
    else if(!s.flap){s.air+=.5;s.flap=true;}
  }
  if(c==='down'){s.air=0;s.duck=.65;if(warn)s.down=true;}
}
function step(s,dt){
  if(s.over) return;
  s.t+=dt; s.oleng-=dt;
  if(!s.helmLewat&&s.t>=HELM.t){s.helmLewat=true;if(s.lane===HELM.lane)s.helm=true;} s.air-=dt; s.duck-=dt; s.safe-=dt;
  while(s.next<LEVEL.length&&s.t>=LEVEL[s.next][0]){
    const k=LEVEL[s.next++][1][s.lane];
    const dikejar=s.close>0;
    if(dikejar)s.close--; if(s.intro>0)s.intro--;
    const ok=k==='.'||(k==='L'&&s.air>0)||(k==='K'&&s.air>0)||(k==='H'&&s.duck>0);
    if(k==='K'&&s.air>0)s.kucing++;
    if(ok||s.safe>0) continue;
    if(s.helm){s.helm=false;s.pecah++;s.safe=1;continue;} // menahan satu kesalahan, termasuk gerobak
    if(k==='C'||dikejar){s.over={win:false,why:k==='C'?'Nabrak gerobak':'Tertangkap abang'};return;}
    s.close=KEJAR; s.oleng=.45; s.safe=.8; s.stumbles++;
  }
  if(s.t>=FENCE){
    const end=s.ups>=2?'Terbang bebas':s.down?'Lolos diam-diam':null;
    const adegan=s.ups>=2?'terbang':s.down?'lubang':s.ups===1?'pendek':'diam';
    s.over=end?{win:true,why:end,end:adegan,stars:s.stumbles===0?3:s.stumbles===1?2:1}
      :{win:false,why:s.ups===1?'Kurang tinggi!':'Tertangkap di pagar',end:adegan};
  }
}

