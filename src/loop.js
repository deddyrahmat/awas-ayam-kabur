'use strict';
/* ===== LOOP: timestep tetap, kecepatan sama di HP lambat ===== */
const DT=1/60;let last=performance.now(),acc=0;
function frame(now){
  acc+=Math.min(.25,(now-last)/1000);last=now;
  while(acc>=DT){
    acc-=DT;
    if(mode==='run'){if(Math.floor((run.t+DT)/7)>Math.floor(run.t/7))sfx('petok');
      const kena=run.stumbles,helm=run.helm,pecah=run.pecah,kucing=run.kucing;step(run,run.t>=FENCE-WARN?DT*.8:DT); /* gerak lambat di pagar */if(run.stumbles>kena){sfx('sandung');sfx('petok');sfx('teriak');terkena();}
      if(run.helm&&!helm)sfx('helm');if(run.pecah>pecah){sfx('prang');helmPental();}if(run.kucing>kucing)sfx('kucing');if(run.over)finish();}
    else if(mode==='intro'){const a=akhir;akhir+=DT;if(a<.5&&akhir>=.5){sfx('brak');terkena();}if(a<1.35&&akhir>=1.35)sfx('teriak');if(akhir>=PEMBUKA)mode='run';}
    else if(mode==='ending'){akhir+=DT;if(akhir>=ADEGAN)hasil();}
    else if(mode==='count'){count-=DT;if(count<=0)mode='run';}
  }
  draw(now);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
