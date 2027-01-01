'use strict';
/* ===== PLATFORM: penyimpanan ===== */
const KEY='ayamkabur.v1';
let rec={best:0,stars:0,runs:0,wins:0};
try{Object.assign(rec,JSON.parse(localStorage.getItem(KEY))||{});}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(rec));}catch(e){}};

