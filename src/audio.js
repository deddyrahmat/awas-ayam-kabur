'use strict';
/* ===== SUARA: dibuat lewat kode, tanpa file ===== */
let ac=null,muted=false;
try{muted=localStorage.getItem(KEY+'.mute')==='1';}catch(e){}
// [frekuensi awal, akhir, durasi, jeda mulai, bentuk gelombang]
const SFX={
  brak:[[170,40,.25,0,'sawtooth'],[95,40,.22,.05,'square']],
  teriak:[[300,460,.12,0,'sawtooth'],[460,230,.28,.13,'sawtooth']],
  helm:[[660,990,.09,0,'triangle'],[990,1320,.12,.09,'triangle']],
  prang:[[1200,300,.1,0,'square'],[500,120,.2,.08,'square']],
  kucing:[[700,1100,.1,0,'triangle'],[1100,500,.18,.1,'triangle']],
  petok:[[720,430,.06,0,'square'],[740,420,.06,.09,'square'],[960,340,.15,.18,'square']],
  mulai:[[520,760,.07,0,'square'],[520,820,.09,.11,'square']],
  lompat:[[280,620,.14,0,'triangle']],
  kepak:[[190,90,.06,0,'sawtooth'],[200,90,.06,.09,'sawtooth'],[210,90,.06,.18,'sawtooth']],
  sandung:[[900,300,.12,0,'square'],[760,250,.16,.13,'square']],
  menang:[[523,523,.12,0,'triangle'],[659,659,.12,.13,'triangle'],[784,784,.25,.26,'triangle']],
  kalah:[[330,220,.2,0,'sawtooth'],[220,90,.35,.22,'sawtooth']]
};
function audio(){ // browser hanya mengizinkan suara setelah ada sentuhan
  const A=window.AudioContext||window.webkitAudioContext;
  if(!A)return;
  try{ac=ac||new A();if(ac.state==='suspended')ac.resume();}catch(e){}
}
function sfx(name){
  if(muted||!ac)return;
  for(const [a,b,dur,wait,type] of SFX[name]){
    const o=ac.createOscillator(),v=ac.createGain(),at=ac.currentTime+wait;
    o.type=type;o.frequency.setValueAtTime(a,at);o.frequency.exponentialRampToValueAtTime(b,at+dur);
    v.gain.setValueAtTime(.08,at);v.gain.exponentialRampToValueAtTime(.001,at+dur);
    o.connect(v);v.connect(ac.destination);o.start(at);o.stop(at+dur);
  }
}
const muteBtn=document.getElementById('mute');
const showMute=()=>muteBtn.setAttribute('aria-pressed',muted);
function toggleMute(){muted=!muted;try{localStorage.setItem(KEY+'.mute',muted?'1':'0');}catch(e){}showMute();}
muteBtn.addEventListener('click',()=>{audio();toggleMute();muteBtn.blur();});
addEventListener('pointerdown',audio);addEventListener('pointerup',audio);addEventListener('keydown',audio);
addEventListener('keydown',e=>{if(e.key==='m')toggleMute();});
showMute();

