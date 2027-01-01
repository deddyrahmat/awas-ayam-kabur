'use strict';
/* ===== DATA LEVEL: [detik, jalur] L=lompat H=runduk C=gerobak K=kucing ===== */
const FENCE=70, WARN=3;
const LEVEL=(()=>{
  const teach=[[3,'.L.'],[5.5,'LL.'],[8,'.H.'],[10.5,'HHH'],[13,'.C.'],[15.5,'C.C'],[18,'.K.']];
  const mix=['C.L','LLL','.CH','HHH','CC.','K.C','LCL','HC.','.CC','LHK','C.C','HHL'];
  const out=teach.slice(); let t=20.5,i=0;
  while(t<FENCE-WARN-.5){out.push([+t.toFixed(2),mix[i++%mix.length]]); t+=t<60?1.6-(t-20)*.01:1;}
  return out;
})();
if(LEVEL.some(r=>r[1]==='CCC')) throw new Error('Susunan tanpa jalan lolos');

