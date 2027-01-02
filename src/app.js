'use strict';
/* ===== APP STATE: menu | run | pause | count | result ===== */
let mode='menu', run=newRun(), count=0, overAt=0, akhir=0;
const ADEGAN=2; // lama adegan di pagar (detik)
function hasil(){mode='result';overAt=performance.now();}
function start(){if(!R)return;worst=0;stalls=0;stallSwipe=0;run=newRun();mode='run';audio();sfx('mulai');}
const PEMBUKA=2; // lama intro (detik)
function mulaiIntro(){run=newRun();worst=0;stalls=0;stallSwipe=0;akhir=0;mode='intro';audio();sfx('petok');}
function pause(){if(mode==='intro'||mode==='run'||mode==='count')mode='pause';}
function tap(){
  if(mode==='ending'){if(akhir>.3)hasil();}
  else if(mode==='menu'){if(R)mulaiIntro();}
  else if(mode==='intro'){if(akhir>.2)mode='run';}
  else if((mode==='result'&&performance.now()-overAt>500)) start();
  else if(mode==='pause'&&!landscape()){mode='count';count=3;}
}
function input(c){if(mode==='run'){lastSwipe=performance.now();
  const air=run.air>0,flap=run.flap;command(run,c);
  if(run.air>0&&!air)sfx('lompat');else if(run.flap&&!flap)sfx('kepak');}}
function finish(){
  const pct=Math.min(100,Math.floor(run.t/FENCE*100));
  rec.runs++; rec.best=Math.max(rec.best,pct);
  if(run.over.win){rec.endings=[...new Set([...(rec.endings||[]),run.over.end])];rec.wins++;rec.stars=Math.max(rec.stars,run.over.stars);}
  sfx(run.over.win?'menang':'kalah');if(!run.over.win)terkena();
  save(); akhir=0;
  if(run.over.end)mode='ending'; else hasil();
}

