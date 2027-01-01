// jalankan: node --test
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),vm=require('vm'),path=require('path');
const src=['level','domain','chaser'].map(n=>fs.readFileSync(path.join(__dirname,'../src',n+'.js'),'utf8')).join('\n');
const G=vm.runInNewContext(src+';({LEVEL,FENCE,newRun,command,step,chaserPlan})');
const {LEVEL,FENCE,newRun,command,step,chaserPlan}=G;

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
test('tanpa aksi = mentok pagar',()=>assert.equal(atFence(0).win,false));
test('abang tidak ke gerobak dan tidak ke jalur ayam',()=>{
  LEVEL.forEach(([time,row])=>{for(const lane of[0,1,2])for(const from of[0,1,2]){
    const p=chaserPlan(LEVEL,{t:time-.5,lane},{i:-1,lane:from});
    if(p.back)assert.ok([0,1,2].every(l=>l===lane||row[l]==='C'));
    else{assert.notEqual(p.lane,lane);assert.notEqual(row[p.lane],'C');}
  }});
});
test('keputusan abang dikunci setelah rintangan melewati ayam',()=>{
  const [time]=LEVEL[0],p=chaserPlan(LEVEL,{t:time-.5,lane:1},{i:-1,lane:2});
  assert.strictEqual(chaserPlan(LEVEL,{t:time+.05,lane:p.lane},p),p);
});
