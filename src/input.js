'use strict';
/* ===== INPUT ===== */
const cv=document.getElementById('c'), g=cv.getContext('2d');
const landscape=()=>matchMedia('(pointer:coarse)').matches&&innerWidth>innerHeight;
let from=null;
cv.addEventListener('pointerdown',e=>{
  const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*360/r.width,y=(e.clientY-r.top)*640/r.height;
  if(mode==='run'&&x>300&&y<64){pause();return;}
  from={x:e.clientX,y:e.clientY,id:e.pointerId,tap:mode!=='run'};
  if(from.tap) tap();
});
cv.addEventListener('pointermove',e=>{
  if(!from||from.tap||e.pointerId!==from.id)return;
  const dx=e.clientX-from.x,dy=e.clientY-from.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;
  input(Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down'));
  from=null;
});
addEventListener('pointerup',()=>from=null);
addEventListener('pointercancel',()=>from=null);
addEventListener('keydown',e=>{
  const c={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key];
  if(c){e.preventDefault();if(!e.repeat)input(c);}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();tap();}
  if(e.key==='p'||e.key==='Escape')pause();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
addEventListener('blur',pause);
function fit(){
  const h=document.body.clientHeight,w=document.body.clientWidth,k=Math.min(w/360,h/640),d=Math.min(devicePixelRatio||1,1.25);
  cv.style.width=360*k+'px';cv.style.height=640*k+'px';
  cv.width=360*k*d;cv.height=640*k*d;g.setTransform(k*d,0,0,k*d,0,0);
  if(landscape())pause();
}
addEventListener('resize',fit);fit();

