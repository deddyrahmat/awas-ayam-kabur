'use strict';
/* ===== RENDERER: dunia 3D (Three.js) + HUD (canvas 2D) ===== */
const DEPTH=32, LX=1.7;
const look=t=>1.9-.8*Math.min(1,t/FENCE); // jendela reaksi (detik)
const travel=t=>-DEPTH*FENCE/.8*Math.log(look(t)/1.9); // jarak tempuh, sinkron dengan rintangan
let R=null,scene,cam,hero,body,head,legs,wings,chaser,kaki,lengan,fence;
const rows=[];
let jaring=null,marah=null;
let helmItem=null,helmKepala=null,pentalAt=-1e4;
function helmPental(){pentalAt=performance.now();}
let kandang=null,pintu=null,pikul=null,tali=null,tadiIntro=false;
let bulu=null,buluAt=-1e4;
function terkena(){buluAt=performance.now();try{navigator.vibrate&&navigator.vibrate(120);}catch(e){}}
let shops,stripes;
// pengukur: fps, frame terlama, dan resolusi adaptif
let prev=0,sum=0,n=0,worst=0,fps=0,stalls=0,stallSwipe=0,lastSwipe=-1e4;
function meter(now){
  const ms=prev?now-prev:16;prev=now;
  if(mode!=='run'||ms>500)return;
  if(ms>100){stalls++;if(now-lastSwipe<500)stallSwipe++;}
  sum+=ms;n++;worst=Math.max(worst,ms);
  if(sum<1000)return;
  fps=Math.round(n*1000/sum);sum=0;n=0;
}
try{
  R=new THREE.WebGLRenderer({canvas:document.getElementById('w'),antialias:false,powerPreference:'high-performance'});
  R.setPixelRatio(1);R.setSize(360,640,false);
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#9fc7d9');scene.fog=new THREE.Fog('#9fc7d9',34,58);
  cam=new THREE.PerspectiveCamera(62,360/640,.1,70);cam.position.set(0,5.2,9);cam.lookAt(0,.8,-5); // cukup jauh agar pengejar terlihat utuh
  // satu material tanpa lampu; bayangan sisi ditanam di warna vertex
  const geo=new THREE.BoxGeometry(1,1,1),flat=new THREE.MeshBasicMaterial({vertexColors:true});
  const base=geo.toNonIndexed(),N=base.attributes.normal;
  // gabungkan semua kotak dalam satu grup menjadi satu mesh (= satu draw call)
  const bake=g3=>{const P=[],C=[];
    for(const m of g3.children.filter(o=>o.userData.c)){
      m.updateMatrix();const a=base.clone().applyMatrix4(m.matrix).attributes.position,c=new THREE.Color(m.userData.c);
      for(let i=0;i<a.count;i++){const k=N.getY(i)>.5?1:N.getZ(i)>.5?.88:.7;P.push(a.getX(i),a.getY(i),a.getZ(i));C.push(c.r*k,c.g*k,c.b*k);}
      g3.remove(m);
    }
    const b=new THREE.BufferGeometry();
    b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
    b.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
    g3.add(new THREE.Mesh(b,flat));return g3;};
  // y = tinggi sisi bawah kotak
  const cube=(p,w,h,d,c,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo);m.userData.c=c;m.scale.set(w,h,d);m.position.set(x,y+h/2,z);p.add(m);return m;};
  const group=p=>{const g3=new THREE.Group();p.add(g3);return g3;};
  const road=group(scene);
  cube(road,5.4,.2,70,'#8d8477',0,-.2,-25);
  for(const x of[-LX/2,LX/2])cube(road,.05,.01,70,'#cfc8bb',x,0,-25);
  bake(road);
  stripes=group(scene);
  for(let i=0;i<18;i++)cube(stripes,5.4,.01,.12,'#a89f92',0,.01,8-i*3);
  bake(stripes);
  shops=group(scene);
  // lapak pasar: warna redup agar rintangan tetap menonjol; pola berulang tiap 4 petak
  const TERPAL=['#a0605a','#5b7891','#8f8a58','#87658a'];
  for(let i=0;i<40;i++){
    const side=i%2?1:-1,n=i>>1,h=2.4+(n%4)*.4,z=10-n*4,j=(n+(i%2)*2)%4;
    // kotak dengan x diukur dari tengah gang
    const k=(w,t,d,c,x,y,dz=0)=>cube(shops,w,t,d,c,side*x,y,z+dz);
    k(1.4,h,3.6,['#8a7666','#74847a','#94807a','#807890'][n%4],3.6,0);
    k(.06,.7,1,'#4d4038',2.88,h-.95,-.8);k(.06,.7,1,'#4d4038',2.88,h-.95,.8); // jendela
    for(let m=0;m<6;m++)k(.7,.1,.5,m%2?'#d8d0c0':TERPAL[j],2.85,1.72,(m-2.5)*.5); // terpal bergaris
    for(const dz of[-1.45,1.45])k(.07,1.72,.07,'#6a4c30',2.72,0,dz);
    k(.34,.6,2.6,'#85623f',2.86,0);k(.4,.06,2.7,'#a98558',2.84,.6); // meja
    const isi=[['#b9574e','#c9883f'],['#7d9a52','#a9b465'],['#c4a24a','#b9574e'],['#8a5f8c','#7d9a52']][j];
    for(let m=0;m<4;m++)k(.28,.17,.48,isi[m%2],2.82,.66,(m-1.5)*.62);
    if(j%2){ // pedagang
      k(.3,.5,.4,['#6b6f86','#9a7b62'][j>>1],3,.62,.2);k(.28,.28,.28,'#c89470',3,1.12,.2);k(.32,.08,.32,'#d9c79a',3,1.4,.2);
    }else{ // tumpukan peti dan karung
      k(.32,.32,.5,'#9a774c',2.78,0,1.75);k(.28,.28,.42,'#b08d5e',2.8,.32,1.75);k(.34,.48,.42,'#bcab86',2.8,0,-1.75);
    }
  }
  bake(shops);
  // rintangan voxel; ukuran luarnya sama dengan kotak lama, jadi aturan tidak berubah
  const make={
    L:g3=>{ // keranjang sayur
      cube(g3,1.2,.38,.65,'#b9813f');for(const y of[.1,.25])cube(g3,1.23,.05,.68,'#7d5226',0,y);
      cube(g3,1.32,.08,.75,'#e0ad62',0,.38);
      for(const [x,c] of[[-.4,'#4caf50'],[-.13,'#e5484d'],[.14,'#7ccf4f'],[.41,'#f28c28']])cube(g3,.24,.18,.4,c,x,.44);
    },
    G:g3=>{ // got
      cube(g3,1.4,.05,.8,'#1c2a30',0,.04);cube(g3,1.3,.02,.5,'#2f8f9d',0,.09);
      for(const z of[-.46,.46]){cube(g3,1.5,.24,.14,'#d9d4c7',0,0,z);for(const x of[-.5,0,.5])cube(g3,.24,.03,.15,'#f5c518',x,.24,z);}
    },
    H:g3=>{ // jemuran
      for(const x of[-.72,.72]){cube(g3,.1,2.2,.1,'#8a5a30',x);cube(g3,.18,.12,.18,'#5d3b1e',x,2.2);}
      cube(g3,1.45,.05,.05,'#f2efe6',0,2.1);
      [['#3aa7ff',1.05],['#ffd23f',1.3],['#ff6fae',1.12]].forEach(([c,y],i)=>{const x=(i-1)*.46;
        cube(g3,.4,2.1-y,.08,c,x,y);cube(g3,.4,.12,.09,'#ffffff',x,y+.2);cube(g3,.07,.14,.14,'#e5484d',x,2.04);});
    },
    C:g3=>{ // gerobak beratap terpal
      cube(g3,1.4,.7,.9,'#a8672f',0,.42);for(const y of[.62,.86])cube(g3,1.43,.05,.93,'#6e401c',0,y);
      for(const x of[-.62,.62]){cube(g3,.18,.55,.6,'#25201e',x);cube(g3,.2,.17,.18,'#c9c2b8',x,.19);cube(g3,.08,.65,.08,'#6e401c',x,1.12,.38);}
      for(const [x,c] of[[-.4,'#7ccf4f'],[0,'#e5484d'],[.4,'#f28c28']])cube(g3,.36,.3,.6,c,x,1.12);
      for(let i=0;i<5;i++)cube(g3,.29,.22,1,i%2?'#ffffff':'#e5484d',(i-2)*.29,1.77);
    },
    K:g3=>{ // kucing oranye, membelakangi jalan datang
      cube(g3,.5,.32,.62,'#f08a24',0,.14);cube(g3,.4,.32,.3,'#f59e3f',0,.3,.34);
      for(const x of[-.13,.13]){cube(g3,.1,.14,.08,'#f08a24',x,.62,.36);cube(g3,.12,.16,.14,'#fbe3c0',x,0,.2);cube(g3,.12,.16,.14,'#fbe3c0',x,0,-.22);cube(g3,.07,.07,.02,'#20252b',x*.7,.47,.5);}
      cube(g3,.11,.24,.11,'#f08a24',0,.42,-.34);cube(g3,.12,.1,.12,'#fbe3c0',0,.66,-.34);
      for(const z of[-.14,.08])cube(g3,.52,.04,.08,'#b85f12',0,.46,z);
    }
  };
  const prefab={};
  make.T=g3=>{ // terpal rendah: tepi bawahnya setinggi jemuran
    for(const x of[-.72,.72])cube(g3,.1,1.65,.1,'#6a4c30',x);
    for(let i=0;i<5;i++){const c=i%2?'#ffffff':'#1f8fe0';cube(g3,.3,.14,.9,c,(i-2)*.3,1.38);cube(g3,.3,.28,.05,c,(i-2)*.3,1.1,.43);cube(g3,.14,.1,.05,c,(i-2)*.3,1.02,.43);}
  };
  for(const k in make){const o=new THREE.Group();cube(o,1.5,.02,1.1,'#4f4941',0,.02);make[k](o);prefab[k]=bake(o);}
  for(const [time,lanes] of LEVEL){
    const row=group(scene);row.visible=false;
    [...lanes].forEach((k,l)=>{if(k==='.')return;const o=prefab[(rows.length+l)%2?({L:'G',H:'T'}[k]||k):k].clone();o.position.x=(l-1)*LX;row.add(o);}); // L: keranjang atau got
    rows.push([time,row]);
  }
  // ayam voxel: tiap bagian bergerak punya grup dengan titik putar sendiri (-z = depan)
  hero=group(scene);body=group(hero);
  const part=(parent,x,y,z,isi)=>{const p=group(parent);isi(p);bake(p);p.position.set(x,y,z);return p;};
  part(body,0,0,0,p=>{
    cube(p,.72,.52,.86,'#ffffff',0,.38);cube(p,.56,.14,.7,'#ffffff',0,.9,.04);
    cube(p,.6,.12,.66,'#e4e4e4',0,.28);cube(p,.5,.34,.16,'#ffffff',0,.46,-.5);
    cube(p,.48,.3,.16,'#c9772e',0,.72,.48);cube(p,.18,.5,.14,'#c9772e',0,.84,.6);
    for(const x of[-.21,.21])cube(p,.15,.38,.13,'#a85a22',x,.82,.57);
  });
  head=part(body,0,.95,-.34,p=>{
    cube(p,.44,.46,.4,'#ffffff');
    for(const z of[-.08,.09])cube(p,.12,.23,.13,'#e5484d',0,.46,z);
    cube(p,.22,.13,.2,'#f5a623',0,.15,-.28);cube(p,.1,.16,.08,'#e5484d',0,-.01,-.23);
    for(const x of[-.23,.23])cube(p,.04,.09,.09,'#20252b',x,.27,-.07);
  });
  wings=[-1,1].map(d=>part(body,d*.42,.86,.04,p=>{
    cube(p,.12,.34,.6,'#e8e8e8',0,-.34);cube(p,.13,.14,.42,'#8f8f8f',0,-.46,.18);
  }));
  legs=[-1,1].map(d=>part(hero,d*.18,.4,.02,p=>{
    cube(p,.1,.34,.1,'#f5a623',0,-.34);cube(p,.2,.07,.28,'#f5a623',0,-.4,-.08);
  }));
  const bayang=group(hero);cube(bayang,.8,.02,.8,'#4f4941',0,.03);bake(bayang);
  // abang: tinggi, kaus hijau, sarung merah, rambut hitam (kontras dengan ayam putih)
  chaser=group(scene);
  const anggota=(x,y,z,isi)=>{const p=group(chaser);isi(p);bake(p);p.position.set(x,y,z);return p;};
  anggota(0,0,0,p=>{
    cube(p,.68,.68,.36,'#2f9e68',0,.72);cube(p,.72,.16,.4,'#2b3a55',0,.62);
    cube(p,.76,.2,.42,'#c93a3a',0,1.18);cube(p,.18,.5,.04,'#c93a3a',.2,.74,.2);
    cube(p,.16,.08,.16,'#e0a878',0,1.4);cube(p,.42,.38,.4,'#e0a878',0,1.46);
    cube(p,.46,.2,.44,'#241a14',0,1.72,.01);
    for(const x of[-.24,.24])cube(p,.07,.13,.1,'#c98f62',x,1.58);
    cube(p,.34,.09,.4,'#f2efe6',0,1.37);cube(p,.7,.07,.38,'#20252b',0,.78);
    for(const y of[.9,1.06])cube(p,.18,.04,.05,'#ffd23f',.2,y,.21);cube(p,.46,.18,.06,'#241a14',0,1.55,.2);
  });
  kaki=[-1,1].map(d=>anggota(d*.18,.66,0,p=>{
    cube(p,.22,.58,.24,'#2b3a55',0,-.58);cube(p,.24,.08,.34,'#ffd23f',0,-.66,-.04);
  }));
  lengan=[-1,1].map(d=>anggota(d*.44,1.34,0,p=>{
    cube(p,.16,.28,.2,'#2f9e68',0,-.28);cube(p,.13,.34,.15,'#e0a878',0,-.62);
  }));
  fence=group(scene);
  // papan utuh di kiri-kanan, papan patah tidak rata di atas lubang
  for(let i=-6;i<=6;i++)if(Math.abs(i)>1)cube(fence,.34,1.9+(i&1)*.08,.2,i&1?'#c4894d':'#b57a40',i*.42);
  // lubang: bukaan gelap bertepi bergerigi, dibingkai ujung patahan berwarna kayu muda
  [.7,1.12,1.34,1.2,1.02,.62].forEach((h,i)=>{const x=(i-2.5)*.25;
    cube(fence,.25,h,.04,'#17100b',x,0,0); // bagian dalam lubang
    cube(fence,.23,1.9-h,.2,i&1?'#c4894d':'#b57a40',x,h);
    cube(fence,.25,.11,.23,'#ffe0a3',x,h);cube(fence,.11,.13,.22,'#ffe0a3',x+(i&1?.05:-.05),h-.12);});
  for(const [x,h] of[[-.76,.74],[.76,.66]])cube(fence,.11,h,.24,'#ffe0a3',x);
  for(const [x,z,w] of[[-.5,.5,.4],[.35,.8,.3],[.6,.35,.22],[-.15,1.15,.18]])cube(fence,w,.07,.09,'#d9a566',x,.03,z);
  for(const [x,z] of[[.1,1.7],[-.2,2.6],[.15,3.5]])cube(fence,.16,.04,.09,'#ffffff',x,.04,z); // bulu menuju lubang
  for(const x of[-1.75,1.75]){ // peti bertumpuk sebagai pijakan
    cube(fence,.9,.55,.7,'#9a6a36',x,0,.5);cube(fence,.94,.07,.74,'#d9a566',x,.55,.5);
    cube(fence,.6,.5,.5,'#a8763f',x*1.08,.62,.4);cube(fence,.64,.07,.54,'#d9a566',x*1.08,1.12,.4);}
  cube(fence,2.05,.2,.25,'#8a5528',-1.68,1.4);cube(fence,2.05,.2,.25,'#8a5528',1.68,1.4);
  cube(fence,1.4,.14,.25,'#8a5528',0,1.62);
  bake(fence);
  // kandang ayam: pintunya di sisi depan dan berengsel di kiri
  kandang=group(scene);
  for(const x of[-.7,.7])for(const z of[-.75,.75])cube(kandang,.12,1.9,.12,'#7d5226',x,0,z);
  for(const x of[-.7,.7])for(let z=-.5;z<=.5;z+=.25)cube(kandang,.05,1.8,.05,'#c4894d',x,0,z);
  for(let x=-.45;x<=.45;x+=.3)cube(kandang,.05,1.8,.05,'#c4894d',x,0,.75);
  for(const y of[.05,1.8])for(const x of[-.7,.7])cube(kandang,.1,.1,1.6,'#9a6a36',x,y,0);
  for(const y of[.05,1.8])cube(kandang,1.5,.1,.1,'#9a6a36',0,y,.75);
  cube(kandang,1.5,.1,.1,'#9a6a36',0,1.8,-.75);
  bake(kandang);
  pintu=group(kandang);
  for(let x=.15;x<1.4;x+=.28)cube(pintu,.06,1.6,.06,'#e0ad62',x,.15);
  for(const y of[.15,.9,1.65])cube(pintu,1.34,.09,.08,'#e0ad62',.7,y);
  bake(pintu);pintu.position.set(-.7,0,-.78);
  // perlengkapan abang saat agresif: jaring ayam (diayun ke samping, tetap rendah) dan tanda marah
  jaring=group(chaser);
  cube(jaring,.4,.07,.07,'#8a5a30',.2,0);
  for(const z of[-.28,.28])cube(jaring,.4,.07,.07,'#d9d4c7',.55,0,z*.75);
  for(const x of[.36,.74])cube(jaring,.07,.07,.46,'#d9d4c7',x,0);
  for(let i=-1;i<=1;i++){cube(jaring,.36,.03,.03,'#f2efe6',.55,-.18,i*.12);cube(jaring,.03,.03,.38,'#f2efe6',.55+i*.12,-.18);}
  bake(jaring);jaring.position.set(.4,.95,0);
  marah=group(chaser);
  for(const [x,y] of[[-.09,0],[.09,0],[-.09,.2],[.09,.2]])cube(marah,.07,.14,.07,'#ff2d20',x,y);
  bake(marah);marah.position.set(.32,2.02,0);
  // helm gayung: satu di jalan, satu di kepala ayam
  const gayung=p=>{const h=group(p);cube(h,.54,.22,.5,'#2f7de1');cube(h,.6,.06,.56,'#5aa2ff');cube(h,.1,.08,.42,'#2f7de1',0,.08,.42);return bake(h);};
  helmItem=gayung(scene);helmKepala=gayung(head);helmKepala.position.y=.46;
  // pikulan bambu dengan keranjang penyeimbang di ujung lain
  pikul=group(scene);
  cube(pikul,2.9,.09,.09,'#c9a45c',0,0);
  cube(pikul,.04,.65,.04,'#5d3b1e',1.3,-.65);
  cube(pikul,.6,.35,.5,'#b9813f',1.3,-.98);cube(pikul,.66,.07,.56,'#e0ad62',1.3,-.65);
  for(const [x,c] of[[-.15,'#4caf50'],[.15,'#e5484d']])cube(pikul,.24,.14,.3,c,1.3+x,-.6);
  bake(pikul);
  tali=group(scene);cube(tali,.04,.22,.04,'#5d3b1e',-.45,1.08,1.3);bake(tali);
  // 16 helai bulu dalam satu draw call
  bulu=new THREE.InstancedMesh(new THREE.BoxGeometry(.16,.04,.1),new THREE.MeshBasicMaterial({color:'#ffffff'}),16);
  bulu.frustumCulled=false;scene.add(bulu);R.compile(scene,cam);
}catch(e){R=null;}

const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x-w/2,y-h,w,h);};
const text=(s,y,size,c='#fff',x=180)=>{g.fillStyle=c;g.font=`700 ${size}px system-ui,sans-serif`;g.textAlign='center';g.fillText(s,x,y);};

// adegan akhir: hanya tampilan, hasilnya sudah ditentukan aturan main
function adeganPagar(now){
  const s=run,jenis=s.over&&s.over.end;
  cam.position.y=5.2;chaser.rotation.x=0;hero.position.z=0;hero.position.y=0;
  if(!jenis){body.rotation.y=0;return;}
  const e=akhir*1.2,p=Math.min(1,e/1.8),q=Math.min(1,e/.9),kibas=Math.sin(now/35);
  body.visible=true;legs.forEach(l=>{l.visible=true;l.position.y=.4;l.scale.y=1;});
  body.position.y=0;body.scale.y=1;body.rotation.set(0,0,0);chaser.visible=true;
  let bz=5.5-5.4*q,tunduk=false,tangkap=false;
  if(jenis==='terbang'){
    hero.position.x*=1-q;hero.position.z=-6*p*p;hero.position.y=Math.sin(p*Math.PI)*3.4;
    wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(1.4+kibas*.9));
    cam.position.y=5.2+Math.sin(p*Math.PI/2)*1.3;
    if(e>.9)chaser.rotation.x=Math.min(.5,(e-.9)*2); // membentur pagar
  }else if(jenis==='lubang'){
    hero.position.x*=1-Math.min(1,e*3);hero.position.z=-5*p;body.scale.y=.55;
    legs.forEach(l=>{l.position.y=.2;l.scale.y=.5;});
    tunduk=e>.7;if(e>1)chaser.rotation.x=-.12+Math.sin(now/90)*.07; // tersangkut
  }else{
    const m=Math.min(1,e/.8);
    hero.position.z=Math.sin(m*Math.PI/2)*.9;
    if(jenis==='pendek')hero.position.y=m<1?Math.sin(m*Math.PI)*1.1:0;
    body.rotation.z=e>.5?Math.sin(now/110)*.25:0; // pusing
    wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(e<.8?1.5:.2));
    bz=5.5-3.6*Math.min(1,e/1.5);tangkap=true;
  }
  chaser.position.x+=((tangkap?hero.position.x:0)-chaser.position.x)*.12;
  chaser.position.z=bz;chaser.position.y=0;chaser.scale.set(.85,tunduk?.5:.85,.85);
  if(tangkap)lengan.forEach(l=>l.rotation.x=1.6+Math.min(1,e/1.5)*.6);
}
// setelah ayam tersandung: abang menerjang, condong, mengayun jaring, dan layar berguncang
function agresif(now){
  const s=run,aktif=s.close>0&&(mode==='run'||mode==='pause'||mode==='count');
  jaring.visible=marah.visible=aktif;
  const guncang=Math.max(0,1-(now-buluAt)/320);
  cam.position.x=Math.sin(now/19)*.22*guncang;cam.position.y+=Math.cos(now/23)*.14*guncang;
  if(!aktif)return;
  const ayun=Math.max(0,Math.sin(s.t*Math.PI*2)); // satu ayunan per detik
  jaring.rotation.y=ayun*1.1;
  chaser.rotation.x=-.1;lengan[1].rotation.x=1.2+ayun*.5;
  const langkah=Math.sin(s.t*25);kaki.forEach((k,i)=>k.rotation.x=(i?-1:1)*langkah);
  marah.scale.setScalar(1+Math.sin(now/80)*.15);
}

// layar judul dan intro: abang memikul kandang, tersandung, kandang jatuh, ayam kabur

function pembuka(now){
  const diam=mode==='menu',intro=mode==='intro';
  hero.scale.setScalar(1);hero.rotation.z=0;
  kandang.visible=pikul.visible=tali.visible=diam||intro;
  if(!diam&&!intro){
    if(tadiIntro){chaser.position.set(0,0,4.5);chaser.visible=true;} // termasuk saat dilewati
    tadiIntro=false;return;
  }
  tadiIntro=intro;
  const e=intro?akhir:0,antara=(x,y)=>Math.max(0,Math.min(1,(e-x)/(y-x)));
  const jatuh=antara(.08,.5),hantam=antara(.5,.9),intip=antara(.95,1.2),lari=antara(1.35,2);
  // kandang: tergantung di pikulan, terlempar, lalu berguncang di tanah
  const kecil=.6+.4*jatuh,goyang=e>.5&&e<.9?Math.sin(now/22)*.18*(1-hantam):0;
  kandang.scale.setScalar(kecil);
  kandang.position.set(-.45*(1-jatuh)-lari*2.4,.18*(1-jatuh)+Math.sin(jatuh*Math.PI)*1.3,1.3*(1-jatuh)+lari*lari*2.5);
  kandang.rotation.z=Math.sin(jatuh*Math.PI)*.7+goyang;
  pintu.rotation.x=-hantam*1.5; // pintu lepas dan rebah
  pintu.rotation.y=0;
  hero.scale.setScalar(kecil);
  hero.position.set(kandang.position.x,kandang.position.y*(1-lari)+Math.sin(lari*Math.PI)*.8,lari>0?0:kandang.position.z-intip*.45);
  if(lari>0)hero.position.x=0;else hero.rotation.z=kandang.rotation.z; // ayam ikut miring
  body.visible=true;legs.forEach(l=>{l.visible=true;l.position.y=.4;l.scale.y=1;l.rotation.x=0;});
  body.position.y=0;body.scale.y=1;
  head.position.set(0,.95,-.34-intip*.12);head.rotation.x=diam?Math.max(0,Math.sin(now/320))*.3:0;
  wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(jatuh>0&&e<.9||lari>0?1.2+Math.sin(now/35)*.7:0));
  // abang: tersandung ke depan, bangun, lalu mengejar
  const jerembap=antara(0,.3)*(1-antara(1.1,1.5));
  chaser.visible=true;chaser.scale.set(.85,.85,.85);
  chaser.position.set(.9*(1-lari*lari),0,1.3+lari*3.2);chaser.rotation.x=-jerembap*1.35;
  chaser.position.y=-jerembap*.25; // jatuh berlutut
  lengan.forEach(l=>l.rotation.x=e===0?1.5:e<1.35?1.5+jerembap:2.5+Math.sin(now/70)*.3);
  kaki.forEach((k,i)=>k.rotation.x=lari>0?(i?-1:1)*Math.sin(now/60)*.8:0);
  pikul.position.set(.9,1.25*(1-jatuh)+.06,1.3);pikul.rotation.z=jatuh*.12;
  tali.visible=e<.08;
}
let moved=0,abangRun=null,jalur=1,dibaca=0;
function world(now){
  const s=run,t=s.t+(mode==='run'?acc:0),d=travel(t) // acc: interpolasi agar gerak halus
;
  stripes.position.z=d%3;shops.position.z=d%16;
  for(const [time,row] of rows){
    const z=(time-t)/look(t);
    row.visible=mode!=='menu'&&z<1.3&&z>-.3;row.position.z=-z*DEPTH;
  }
  const dt=Math.min(.1,(now-moved)/1000);moved=now;
  hero.position.x+=((s.lane-1)*LX-hero.position.x)*(1-Math.exp(-dt*30));
  const up=s.air>0?Math.min(1,s.air/.25):0;
  // animasi memakai waktu run, jadi ikut berhenti saat jeda
  const air=s.air>0,duck=s.duck>0,flap=air&&s.flap,lari=mode==='run'&&!air,step=t*20;
  const lift=up*(s.flap?2.2:1.6);
  body.position.y=lift+(lari&&!duck?Math.abs(Math.sin(step))*.07:0)-(duck?.12:0);
  body.scale.y=duck?.6:1;
  body.rotation.z=lari?Math.sin(step)*.05:0;
  head.position.set(0,duck?.74:.95,duck?-.52:-.34+(lari?Math.sin(step*2)*.04:0));
  head.rotation.x=air?.15:0;
  wings.forEach((w,i)=>{const d=i?1:-1;
    w.rotation.z=d*(flap?1.4+Math.sin(now/30)*.8:air?.9:duck?.3:lari?.12+Math.sin(step)*.1:0);});
  legs.forEach((l,i)=>{
    l.position.y=.4+lift;l.scale.y=duck?.5:1;if(duck)l.position.y=.2;
    l.rotation.x=air?-1:lari?Math.sin(step+i*Math.PI)*(duck?.5:.9):0;
  });
  const kedip=!(s.safe>0&&Math.floor(now/80)%2);
  body.visible=kedip;legs.forEach(l=>l.visible=kedip);
  const near=s.close>0||t<2.5||(s.over&&!s.over.win);
  // abang lari lurus; ia baru bereaksi kalau ada rintangan di jalurnya sendiri
  if(abangRun!==s){abangRun=s;jalur=s.lane;dibaca=0;chaser.position.set((s.lane-1)*LX,0,4.5);}
  const kalah=s.over&&!s.over.win,sisa=Math.max(s.close,s.intro);
  if(!chaser.visible||kalah)jalur=s.lane;
  while(dibaca<s.next){const row=LEVEL[dibaca++][1];if(row[jalur]!=='.')jalur=row[s.lane]==='C'?row.search(/[^C]/):s.lane;} // baru lewat ayam: ikuti ayam
  // sisa>1: mengejar. sisa 1: mulai kendur. sisa 0: tertinggal pelan-pelan
  const tuju=kalah?3.6:sisa>1?4.5:sisa===1?5.2:7;
  const laju=tuju<chaser.position.z?(s.close>0?14:6):sisa===1?.5:1.2; // unit per detik
  if(mode==='run'||kalah)chaser.position.z+=Math.sign(tuju-chaser.position.z)*Math.min(Math.abs(tuju-chaser.position.z),laju*dt);
  chaser.visible=chaser.position.z<6.4;
  const jeda=chaser.position.z*look(t)/DEPTH;
  chaser.position.x+=((jalur-1)*LX-chaser.position.x)*(1-Math.exp(-dt*25));
  let lompat=0,runduk=false;
  for(const [time,row] of LEVEL){
    const beda=t-time-jeda;
    if(Math.abs(beda)>=.25)continue;
    const k=row[jalur];
    if(k==='L'||k==='K')lompat=.8*Math.sqrt(Math.cos(beda/.25*Math.PI/2));
    if(k==='H')runduk=true;
  }
  chaser.scale.set(.85,runduk?.45:.85,.85);
  const ayun=mode==='run'?Math.sin(t*17):0;
  chaser.position.y=lompat||Math.abs(ayun)*.07;
  kaki.forEach((k,i)=>k.rotation.x=(i?-1:1)*ayun*.8);
  lengan.forEach((l,i)=>l.rotation.x=(i?1:-1)*ayun*.9);
  const fz=(FENCE-t)/look(t);
  fence.visible=fz<1.5;fence.position.z=-Math.max(0,fz)*DEPTH-.6;
  const u=(now-buluAt)/1000;
  bulu.visible=u>=0&&u<.8;
  if(bulu.visible){
    const o=new THREE.Object3D();
    for(let i=0;i<16;i++){
      const a=i*2.4,v=1+(i%4)*.4;
      o.position.set(hero.position.x+Math.cos(a)*v*u,.9+(2+i%3)*u-4*u*u,Math.sin(a)*v*u*.6);
      o.rotation.set(a+u*9,a,u*7);o.updateMatrix();bulu.setMatrixAt(i,o.matrix);
    }
    bulu.instanceMatrix.needsUpdate=true;
  }
  // helm di jalan, di kepala, atau terpental
  const hz=(HELM.t-t)/look(t),terbang=(now-pentalAt)/600;
  helmKepala.visible=s.helm&&mode!=='menu'&&mode!=='intro';
  helmItem.visible=terbang<1||(mode!=='menu'&&mode!=='intro'&&!s.helmLewat&&hz<1.3);
  if(terbang<1){helmItem.position.set(hero.position.x+terbang*1.6,1.6+Math.sin(terbang*Math.PI)*1.6,terbang);helmItem.rotation.set(terbang*9,0,terbang*7);helmItem.scale.setScalar(1);}
  else{helmItem.position.set((HELM.lane-1)*LX,.7+Math.sin(now/200)*.15,-hz*DEPTH);helmItem.rotation.set(0,now/300,0);helmItem.scale.setScalar(1.6);}
  body.rotation.x=s.oleng>0?-Math.sin((.45-s.oleng)/.45*Math.PI)*.7:0; // tersandung
  adeganPagar(now);
  pembuka(now);
  agresif(now);
  R.render(scene,cam);
}

const logoJudul=document.getElementById('logo'),bar=document.getElementById('bar'),fill=document.getElementById('fill');
let shown='';
function draw(now){
  const s=run,t=s.t;
  if(R){meter(now);world(now);}
  const playing=mode==='run'||mode==='pause'||mode==='count';
  bar.hidden=!playing;logoJudul.hidden=mode!=='menu'||!R;
  if(playing)fill.style.transform=`scaleX(${Math.min(1,t/FENCE)})`;
  const key=[mode,Math.ceil(count),s.close>0,t>=FENCE-WARN,s.ups>=2,s.down,fps,Math.round(worst),landscape(),cv.width].join();
  if(key===shown)return;
  shown=key;
  g.clearRect(0,0,360,640);
  if(!R){text('3D tidak bisa dimuat. Muat ulang halaman.',320,15,'#fff');return;}
  if(mode!=='menu'){
    text(`${fps} fps, terlama ${Math.round(worst)} ms, ${R.info.render.calls} objek`,mode==='result'?450:58,11,'#15181c',150);
    if(mode==='result')text(`jeda >100 ms: ${stalls}, setelah geser: ${stallSwipe}`,466,11,'#15181c');
  }
  if(mode==='run'||mode==='pause'||mode==='count'){
    box(326,52,40,40,'#20252b');text('II',40,20,'#fff',326);
    if(s.close>0)text('Abang dekat!',90,20,'#c81e24');
    if(!s.over&&t>=FENCE-WARN){
      text('PAGAR!',120,34,'#20252b');
    }
  }
  if(mode==='menu'){text('Ketuk untuk mulai',328,18,'#20252b');}
  else if(mode!=='run'&&mode!=='ending'&&mode!=='intro'){
    g.fillStyle='#15181ccc';g.fillRect(30,180,300,250);
    if(mode==='pause'){text(landscape()?'Putar HP ke tegak':'Jeda',290,26);if(!landscape())text('Ketuk untuk lanjut',335,18);}
    if(mode==='count')text(Math.ceil(count),335,72,'#ffd23f');
    if(mode==='result'){
      const o=s.over;
      text(o.why,235,28,o.win?'#ffd23f':'#ff8a8d');
      text(o.win?'★'.repeat(o.stars)+'☆'.repeat(3-o.stars):o.end?'Tinggal selangkah lagi!':Math.floor(t/FENCE*100)+'% menuju pagar',285,o.win?40:20,'#fff');
      text(`Rekor ${rec.best}%, bintang ${rec.stars}`,330,16);
      text(`Run ${rec.runs}, menang ${rec.wins}`,354,16);
      text(`Kucing terinjak ${s.kucing}, ending ${(rec.endings||[]).length}/2`,378,16);
      text('Ketuk: Kabur lagi',412,22,'#ffd23f');
    }
  }
}

