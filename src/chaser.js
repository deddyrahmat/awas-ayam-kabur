'use strict';
/* Arah gerak abang: aturan tetap, murni, hanya memengaruhi tampilan.
   kind = rintangan yang harus dilompati/dirunduki, back = mundur sampai keluar layar */
function chaserPlan(level,s,prev){
  const i=level.findIndex(r=>r[0]+.4>s.t),pref=s.lane===1?2:1;
  if(i<0||level[i][0]-s.t>.7) return {i:-1,lane:pref,back:false,kind:'.'};
  const [time,row]=level[i];
  if(prev.i===i&&s.t>=time) return prev; // sudah lewat ayam: keputusan dikunci
  const free=[0,1,2].filter(l=>l!==s.lane&&row[l]!=='C'); // jangan menutupi ayam
  if(!free.length) return {i,lane:prev.lane===s.lane?pref:prev.lane,back:true,kind:'.'};
  const lane=free.includes(prev.lane)?prev.lane:free.includes(pref)?pref:free[0];
  return {i,lane,back:false,kind:row[lane]};
}
