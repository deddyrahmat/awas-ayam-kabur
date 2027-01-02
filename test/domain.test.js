// jalankan: node --test
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),vm=require('vm'),path=require('path');
const src=['level','domain'].map(n=>fs.readFileSync(path.join(__dirname,'../src',n+'.js'),'utf8')).join('\n');
const G=vm.runInNewContext(src+';({LEVEL,FENCE,newRun,command,step})');
const {LEVEL,FENCE,newRun,command,step}=G;

// ayam tepat sebelum rintangan jenis k
function before(k){
  const i=LEVEL.findIndex(r=>r[1].includes(k)),s=newRun();
  s.next=i;s.t=LEVEL[i][0]-.01;s.lane=LEVEL[i][1].indexOf(k);return s;
}
function atFence(stumbles,...cmds){
  const s=newRun();s.next=LEVEL.length;s.t=FENCE-1;s.stumbles=stumbles;
  cmds.forEach(c=>command(s,c));s.t=FENCE-.01;step(s,.02);return s.over;
}

test('setiap baris punya jalan lolos',()=>assert.ok(LEVEL.every(r=>r[1]!=='CCC')));
test('lompat melewati rintangan rendah',()=>{const s=before('L');command(s,'up');step(s,.02);assert.equal(s.stumbles,0);});
test('runduk melewati jemuran',()=>{const s=before('H');command(s,'down');step(s,.02);assert.equal(s.stumbles,0);});
test('gerobak langsung menangkap',()=>{const s=before('C');step(s,.02);assert.equal(s.over.win,false);});
test('tersandung sekali lalu dikejar',()=>{const s=before('L');step(s,.02);assert.equal(s.stumbles,1);assert.ok(s.close>0);});
test('tersandung saat dikejar = tertangkap',()=>{const s=before('L');s.close=5;step(s,.02);assert.equal(s.over.win,false);});
test('dua geser atas = terbang, 3 bintang',()=>{const o=atFence(0,'up','up');assert.equal(o.why,'Terbang bebas');assert.equal(o.stars,3);});
test('geser bawah = lolos diam-diam',()=>assert.equal(atFence(1,'down').stars,2));
test('tanpa aksi = tertangkap di pagar',()=>{const o=atFence(0);assert.equal(o.win,false);assert.equal(o.end,'diam');});
test('satu lompatan = kurang tinggi',()=>assert.equal(atFence(0,'up').why,'Kurang tinggi!'));
// lewatkan n baris tanpa kena (safe)
const lewat=(s,n)=>{for(let i=0;i<n;i++){s.safe=1;s.t=LEVEL[s.next][0]-.01;step(s,.02);}};
test('kejaran selesai setelah 4 rintangan',()=>{const s=newRun();s.close=4;lewat(s,3);assert.equal(s.close,1);lewat(s,1);assert.equal(s.close,0);});
test('abang pembuka tidak membuat sandungan pertama fatal',()=>{const s=before('L');assert.equal(s.intro,4);step(s,.02);assert.equal(s.over,null);assert.equal(s.close,4);});
test('helm menahan satu kesalahan termasuk gerobak, lalu habis',()=>{const s=before('C');s.helm=true;step(s,.02);assert.equal(s.over,null);assert.equal(s.helm,false);assert.equal(s.stumbles,0);assert.ok(s.safe>0);});
test('helm diambil hanya di jalurnya',()=>{for(const [lane,dapat] of[[1,true],[0,false]]){const s=newRun();s.lane=lane;s.safe=99;s.t=40;step(s,.02);assert.equal(s.helm,dapat);}});
test('kucing yang diinjak dihitung',()=>{const s=before('K');command(s,'up');step(s,.02);assert.equal(s.kucing,1);});
