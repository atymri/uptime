
















// rng.js: seeded pseudo-random numbers (mulberry32), so runs are replayable
// and the daily challenge is the same for everyone.
let _rngSeed = 0;
let _rng = makeRng(0x9E3779B9);

function makeRng(a){
  return function(){
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function rngSeed(seed){
  _rngSeed = (seed >>> 0) || 1;
  _rng = makeRng(_rngSeed);
  return _rngSeed;
}
function rngGet(){ return _rngSeed; }
function rnd(){ return _rng(); }
function rndInt(n){ return Math.floor(_rng() * n); }
function rndRange(a, b){ return a + _rng() * (b - a); }
function rndPick(arr){ return arr[Math.floor(_rng() * arr.length)]; }

function dailySeed(d){
  d = d || new Date();
  return (d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()) >>> 0;
}
