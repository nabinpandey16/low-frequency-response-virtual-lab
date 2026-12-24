/* Complex steady-state circuit analysis; SI units internally. */
(function(root){
'use strict';
const c=(r=0,i=0)=>({r,i}),add=(a,b)=>c(a.r+b.r,a.i+b.i),neg=a=>c(-a.r,-a.i),sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>c(a.r*b.r-a.i*b.i,a.r*b.i+a.i*b.r),div=(a,b)=>{let d=b.r*b.r+b.i*b.i;return c((a.r*b.r+a.i*b.i)/d,(a.i*b.r-a.r*b.i)/d)},abs=a=>Math.hypot(a.r,a.i),arg=a=>Math.atan2(a.i,a.r),db=a=>20*Math.log10(Math.max(abs(a),1e-15)),par=(a,b)=>1/(1/a+1/b);
const defaults={
 hp:{r:1000,rl:10000,cap:0.1},
 lp:{r:1000,rl:10000,cap:0.1},
 cascade:{r:10000,r2:10000,cap:0.1,cap2:0.1,buffer:0},
 bjt:{rs:600,rb:47000,rc:2200,re:1000,rl:10000,cin:1,cout:1,ce:10,beta:100,ic:1,bypass:1},
 opamp:{r:10000,rf:100000,cap:0.1,rs:50}
};
function solve(A,b){
 A=A.map(row=>row.map(v=>c(v.r,v.i)));b=b.map(v=>c(v.r,v.i));
 for(let j=0;j<b.length;j++){let p=j;for(let k=j+1;k<b.length;k++)if(abs(A[k][j])>abs(A[p][j]))p=k;[A[p],A[j]]=[A[j],A[p]];[b[p],b[j]]=[b[j],b[p]];
 let d=A[j][j];if(abs(d)<1e-30)throw Error('Singular network');for(let k=j;k<b.length;k++)A[j][k]=div(A[j][k],d);b[j]=div(b[j],d);
 for(let k=0;k<b.length;k++)if(k!==j){let t=A[k][j];for(let m=j;m<b.length;m++)A[k][m]=sub(A[k][m],mul(t,A[j][m]));b[k]=sub(b[k],mul(t,b[j]));}}
 return b;
}
function response(mode,p,f){
 const w=2*Math.PI*Math.max(0,f), ycap=u=>c(0,w*u*1e-6), zcap=u=>c(0,-1/(w*u*1e-6)), g=r=>c(1/r);
 if(f===0){return {h:mode==='lp'?c(p.rl/(p.r+p.rl)):c(0),vbe:c(0)}}
 if(mode==='hp')return {h:div(c(p.rl),add(c(p.r+p.rl),zcap(p.cap)))};
 if(mode==='lp'){const z=div(c(1),add(g(p.rl),ycap(p.cap)));return {h:div(z,add(c(p.r),z))}}
 if(mode==='cascade'){
 const y1=ycap(p.cap),y2=ycap(p.cap2);
 if(p.buffer)return {h:mul(div(y1,add(y1,g(p.r))),div(y2,add(y2,g(p.r2))))};
 return {h:solve([[add(add(y1,y2),g(p.r)),neg(y2)],[neg(y2),add(y2,g(p.r2))]],[y1,c()])[1]};
 }
 if(mode==='opamp'){return {h:div(c(-p.rf),add(c(p.r+p.rs),zcap(p.cap)))}}
 if(mode==='bjt'){
 // 4 nodes: base, emitter, collector, load. Ideal VCC at AC ground.
 const gm=p.ic*1e-3/0.02585, rpi=p.beta/gm, ypi=g(rpi), yi=div(c(1),add(c(p.rs),zcap(p.cin))),yo=ycap(p.cout),ye=add(g(p.re),p.bypass?ycap(p.ce):c());
 const A=[[add(add(g(p.rb),ypi),yi),neg(ypi),c(),c()],
 [neg(add(ypi,c(gm))),add(add(ypi,c(gm)),ye),c(),c()],
 [c(gm),c(-gm),add(g(p.rc),yo),neg(yo)],
 [c(),c(),neg(yo),add(yo,g(p.rl))]];
 const x=solve(A,[yi,c(),c(),c()]);return {h:x[3],vbe:sub(x[0],x[1])};
 }
 throw Error('Unknown mode');
}
function plateau(mode,p){
 if(mode==='hp'||mode==='lp')return p.rl/(p.r+p.rl);
 if(mode==='cascade')return 1;
 if(mode==='opamp')return p.rf/(p.r+p.rs);
 const gm=p.ic*1e-3/0.02585,rpi=p.beta/gm,rin=rpi+(p.bypass?0:(p.beta+1)*p.re),z=par(p.rb,rin);
 return gm*par(p.rc,p.rl)*rpi/rin*z/(p.rs+z);
}
function cutoff(mode,p){
 const target=plateau(mode,p)/Math.sqrt(2);
 if(mode==='hp')return 1/(2*Math.PI*(p.r+p.rl)*p.cap*1e-6);
 if(mode==='lp')return 1/(2*Math.PI*par(p.r,p.rl)*p.cap*1e-6);
 if(mode==='opamp')return 1/(2*Math.PI*(p.r+p.rs)*p.cap*1e-6);
 // Search in log space, find last upward crossing of asymptotic passband target.
 let lo=-5,hi=10;
 for(let n=0;n<80;n++){let m=(lo+hi)/2;if(abs(response(mode,p,10**m).h)<target)lo=m;else hi=m}
 return 10**((lo+hi)/2);
}
function sample(mode,p,f,vin,resolution=0){
 const a=response(mode,p,f).h;let vo=vin*abs(a);if(resolution)vo=Math.round(vo/resolution)*resolution;
 return {f,vin,vo,gain:vo/vin,db:vo>0?20*Math.log10(vo/vin):null,phase:f>0&&abs(a)>0?arg(a)*180/Math.PI:null};
}
function estimate(rows,mode){
 const a=rows.filter(x=>x.f>0&&x.db!==null).sort((x,y)=>x.f-y.f);if(a.length<7)return null;
 const rising=mode!=='lp', band=(rising?a.slice(-5):a.slice(0,5));
 if(Math.max(...band.map(x=>x.db))-Math.min(...band.map(x=>x.db))>0.5)return null;
 const pass=band.reduce((s,x)=>s+x.db,0)/band.length,target=pass-10*Math.log10(2);
 for(let i=1;i<a.length;i++){let x=a[i-1],y=a[i];if(x.f===y.f||x.db===y.db)continue;
 if((rising&&x.db<=target&&y.db>=target)||(!rising&&x.db>=target&&y.db<=target)){
 const t=(target-x.db)/(y.db-x.db);return {pass,target,f:10**(Math.log10(x.f)+t*Math.log10(y.f/x.f))};
 }}return null;
}
const api={c,add,mul,abs,arg,db,par,response,plateau,cutoff,defaults,sample,estimate};
if(typeof module!=='undefined')module.exports=api;else root.LF=api;
})(typeof window!=='undefined'?window:globalThis);
