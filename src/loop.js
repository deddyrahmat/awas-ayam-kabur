'use strict';
/* ===== LOOP: timestep tetap, kecepatan sama di HP lambat ===== */
const DT=1/60;let last=performance.now(),acc=0;
function frame(now){
  acc+=Math.min(.25,(now-last)/1000);last=now;
  while(acc>=DT){
    acc-=DT;
    if(mode==='run'){const kena=run.stumbles;step(run,run.t>=FENCE-WARN?DT*.8:DT); /* gerak lambat di pagar */if(run.stumbles>kena){sfx('sandung');terkena();}if(run.over)finish();}
    else if(mode==='intro'){const a=akhir;akhir+=DT;if(a<.5&&akhir>=.5){sfx('brak');terkena();}if(akhir>=PEMBUKA)mode='run';}
    else if(mode==='ending'){akhir+=DT;if(akhir>=ADEGAN)hasil();}
    else if(mode==='count'){count-=DT;if(count<=0)mode='run';}
  }
  draw(now);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
