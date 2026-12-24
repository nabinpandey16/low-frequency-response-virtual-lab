const assert=require('node:assert/strict'),M=require('./model.js');
let n=0;function near(a,b,t=1e-6){assert(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),a+' != '+b);n++}
for(const mode of Object.keys(M.defaults)){
 const p=M.defaults[mode],fc=M.cutoff(mode,p),pass=M.plateau(mode,p);
 near(M.abs(M.response(mode,p,fc).h)/pass,1/Math.sqrt(2));
 near(M.abs(M.response(mode,p,mode==='lp'?fc/1e6:fc*1e6).h),pass,1e-5);
 near(M.abs(M.response(mode,p,0).h),mode==='lp'?pass:0);
 const rows=Array.from({length:81},(_,i)=>M.sample(mode,p,fc*10**(-3+i*6/80),1));
 near(M.estimate(rows,mode).f/fc,1,0.005);
 console.log(mode,'fc =',fc.toFixed(4),'Hz, passband gain =',pass.toFixed(5));
}
let p={...M.defaults.hp};near(M.arg(M.response('hp',p,M.cutoff('hp',p)).h),Math.PI/4);near(M.cutoff('hp',{...p,cap:p.cap*2}),M.cutoff('hp',p)/2);
p={...M.defaults.lp};near(M.arg(M.response('lp',p,M.cutoff('lp',p)).h),-Math.PI/4);
p={...M.defaults.cascade,buffer:1};near(M.cutoff('cascade',p),1/(2*Math.PI*p.r*p.cap*1e-6)/Math.sqrt(Math.sqrt(2)-1));
p={...M.defaults.bjt,bypass:0};near(M.abs(M.response('bjt',p,1e8).h),M.plateau('bjt',p),1e-5);
assert(M.plateau('bjt',p)<M.plateau('bjt',M.defaults.bjt));
assert.equal(M.estimate([], 'hp'),null);
assert.equal(M.sample('hp',M.defaults.hp,0,1).db,null);
console.log(n+' numerical assertions passed; additional edge cases passed');
