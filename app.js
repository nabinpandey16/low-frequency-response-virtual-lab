'use strict';
const M=LF,$=id=>document.getElementById(id),fmt=(v,d=4)=>v===null||!Number.isFinite(v)?'—':Number(v.toPrecision(d)).toString(),dbtxt=x=>x===null?'−∞':fmt(x,5);
const modes={
 hp:{tab:'RC high-pass',tag:'MANUAL EXPERIMENT · NO. 1',title:'Low-frequency response (RC high-pass)',desc:'Reproduce the B.Sc. practical: series R and C, with output measured across the load resistor.',fields:[['r','Series resistance R','Ω',10,1e6],['rl','Load resistance RL','Ω',10,1e6],['cap','Coupling capacitor C','μF',.001,1000]],formula:'H(jω) = RL / [R + RL + 1/(jωC)]<br>fₗ = 1 / [2π(R + RL)C]<br>Passband |Av| = RL/(R + RL)',why:'At low frequencies the capacitor has large reactance, so the output is attenuated. The voltage divider sets the high-frequency plateau below unity when R is nonzero.',question:'If you double the capacitor while keeping both resistors constant, what happens to the cutoff frequency and passband gain?',answer:'The cutoff halves because fₗ ∝ 1/C. The passband gain stays the same because it depends only on the resistors.'},
 lp:{tab:'RC low-pass',tag:'EXTENSION · NO. 2',title:'High-frequency response (RC low-pass)',desc:'Contrast high-pass behavior with a loaded shunt-capacitor filter.',fields:[['r','Series resistance R','Ω',10,1e6],['rl','Load resistance RL','Ω',10,1e6],['cap','Shunt capacitor C','μF',.001,1000]],formula:'H = Z / (R + Z), Z = RL ∥ 1/(jωC)<br>fₕ = 1 / [2π(R ∥ RL)C]<br>DC gain = RL/(R + RL)',why:'The capacitor increasingly shunts the output toward ground as frequency increases. The lower-frequency plateau is the reference for the upper cutoff.',question:'What changes if the load resistance becomes smaller?',answer:'The effective resistance R ∥ RL decreases, so the upper cutoff rises. The DC gain decreases because the load draws more current.'},
 cascade:{tab:'Cascaded RC',tag:'EXTENSION · MULTIPLE POLES',title:'Two-stage high-pass filter',desc:'Compare loaded stages with an ideal unity-gain buffer; explore why cascades cannot always be multiplied.',fields:[['r','Stage 1 resistor R1','Ω',10,1e6],['r2','Stage 2 resistor R2','Ω',10,1e6],['cap','Capacitor C1','μF',.001,1000],['cap2','Capacitor C2','μF',.001,1000],['buffer','Ideal buffer between stages','switch']],formula:'Unbuffered: solve two-node admittance equations.<br>Buffered: H = (jωR1C1)/(1+jωR1C1) × (jωR2C2)/(1+jωR2C2).<br>Cutoff: |H| = 1/√2.',why:'Loading changes the response when a second stage draws current from the first. An ideal buffer isolates the two stages. At sufficiently low frequency, both stages together attenuate at 40 dB per decade.',question:'Do two identical high-pass filters have their combined −3 dB point at the same frequency as one stage?',answer:'No. Even with a buffer, each stage is −3.01 dB at its own cutoff, so the combined gain is −6.02 dB there. The combined −3 dB point is higher.'},
 bjt:{tab:'BJT amplifier',tag:'EXTENSION · ACTIVE CIRCUIT',title:'Common-emitter amplifier response',desc:'Explore input/output coupling and emitter-bypass capacitors using a four-node hybrid-π small-signal model.',fields:[['rs','Source resistance Rs','Ω',10,1e5],['rb','AC bias equivalent RB','Ω',100,1e6],['rc','Collector resistor RC','Ω',100,1e5],['re','Emitter resistor RE','Ω',10,1e5],['rl','Load resistance RL','Ω',100,1e6],['cin','Input capacitor Ci','μF',.001,1000],['cout','Output capacitor Co','μF',.001,1000],['ce','Bypass capacitor CE','μF',.001,10000],['beta','Current gain β','',20,400],['ic','Quiescent IC','mA',.1,10],['bypass','Connect emitter bypass','switch']],formula:'gm = IC / VT, VT = 25.85 mV<br>rπ = β / gm<br>H = vo/vi via hybrid-π nodal analysis.<br>Cutoff: |H| = |Hmid| / √2.',why:'Coupling capacitors block DC and attenuate AC at low frequency. The bypass capacitor reduces emitter degeneration as frequency increases, raising the midband gain. The CE amplifier inverts.',question:'Disable the emitter bypass. What changes in the output and why?',answer:'Midband gain is much lower because RE introduces negative feedback; the frequency response now depends principally on the coupling capacitors. The cutoff is defined relative to this new midband gain.'},
 opamp:{tab:'Op-amp high-pass',tag:'EXTENSION · ACTIVE FILTER',title:'AC-coupled inverting op-amp',desc:'An ideal op-amp creates adjustable high-pass gain; compare amplification and phase inversion.',fields:[['rs','Source resistance Rs','Ω',0,1e5],['r','Input resistor Ri','Ω',10,1e6],['rf','Feedback resistor Rf','Ω',10,1e6],['cap','Input capacitor C','μF',.001,1000]],formula:'H(jω) = −Rf / [Rs + Ri + 1/(jωC)]<br>fₗ = 1 / [2π(Rs + Ri)C]<br>|Hmid| = Rf/(Rs + Ri)',why:'Input capacitor blocks DC; the virtual ground at the inverting input sets the RC time constant. Negative feedback produces inversion in the passband. The op-amp is ideal, so no upper cutoff is modeled.',question:'If you double Rf, does the lower cutoff change?',answer:'No. Doubling Rf doubles the passband gain (+6.02 dB) but the time constant involves Rs, Ri and C only.'}
};
let mode='hp',p={...M.defaults.hp},f=20,rows=[],reference=null,frozen=false,cursors=false,scopeSnapshot=null,revision=0;
let lastAmp=1;let cleared=false;
const amp=()=>Math.max(.0001,Math.min(10,Number($('amp').value)||.0001)),wave=()=>$('wave').value;
function choose(next){mode=next;p={...M.defaults[mode]};rows=[];cleared=false;reference=null;revision++;f=M.cutoff(mode,p)/10;lastAmp=mode==='bjt'?.005:mode==='opamp'?.1:1;$('amp').value=lastAmp;$('wave').value='sine';$('answer').hidden=true;$('notes').value='';frozen=false;scopeSnapshot=null;$('freeze').textContent='Freeze CRO';buildComponents();setFreq(f);renderAll()}
function setFreq(v){f=Math.min(1e8,Math.max(0,Number(v)||0));$('freq').value=Math.log10(Math.max(.1,f));$('freqExact').value=fmt(f,8);$('freqText').textContent=fmt(f)+' Hz'}
function invalidate(){if(rows.length){rows=[];cleared=true;}revision++}
function buildComponents(){
 const d=modes[mode];$('components').innerHTML='';
 for(const [key,name,unit,min,max] of d.fields){const wrap=document.createElement('div');wrap.className='component';if(unit==='switch'){wrap.innerHTML='<label><input type="checkbox" id="par-'+key+'" '+(p[key]?'checked':'')+'> '+name+'</label>';wrap.querySelector('input').onchange=e=>{p[key]=+e.target.checked;invalidate();renderAll()};}else{const lmin=Math.log10(min||.1),lmax=Math.log10(max);wrap.innerHTML='<label for="par-'+key+'">'+name+'</label><div class="inline"><input type="number" id="par-'+key+'" min="'+min+'" max="'+max+'" step="any" value="'+p[key]+'"><span>'+unit+'</span></div><input aria-label="'+name+' logarithmic slider" type="range" min="'+lmin+'" max="'+lmax+'" step="0.01" value="'+Math.log10(p[key]||.1)+'">';
 const num=wrap.querySelector('[type=number]'),sl=wrap.querySelector('[type=range]');function update(v){p[key]=Math.min(max,Math.max(min,Number(v)||0));num.value=fmt(p[key],7);sl.value=Math.log10(p[key]||.1);invalidate();renderAll()}num.onchange=()=>update(num.value);sl.oninput=()=>update(10**Number(sl.value));}
 $('components').append(wrap)}
}
function schematic(){
 const wire=(x,y,X,Y)=>'<path d="M'+x+' '+y+' L'+X+' '+Y+'"/>';
 const label=(x,y,s)=>'<text x="'+x+'" y="'+y+'">'+s+'</text>';
 const node=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#138a83" stroke="none"/>';
 const res=(x,y,X,Y,name)=>{const dx=X-x,dy=Y-y,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l;let pts=[[x,y]];for(let k=0;k<=8;k++){let t=(.18+.64*k/8)*l,off=k===0||k===8?0:k%2?7:-7;pts.push([x+ux*t-uy*off,y+uy*t+ux*off])}pts.push([X,Y]);return '<polyline points="'+pts.map(a=>a.join(',')).join(' ')+'"/>'+label((x+X)/2+(dy?25:0),(y+Y)/2+(dx?-14:4),name)};
 const cap=(x,y,X,Y,name)=>{const l=Math.hypot(X-x,Y-y),u=(X-x)/l,v=(Y-y)/l,m=(x+X)/2,n=(y+Y)/2;return wire(x,y,m-u*6,n-v*6)+wire(m+u*6,n+v*6,X,Y)+wire(m-u*6-v*13,n-v*6+u*13,m-u*6+v*13,n-v*6-u*13)+wire(m+u*6-v*13,n+v*6+u*13,m+u*6+v*13,n+v*6-u*13)+label(m+(v?26:0),n+(u?-20:4),name)};
 const ground=(x,y)=>wire(x,y,x,y+8)+wire(x-14,y+8,x+14,y+8)+wire(x-9,y+13,x+9,y+13)+wire(x-4,y+18,x+4,y+18);
 const input=(x,y)=>'<circle cx="'+x+'" cy="'+(y+40)+'" r="18"/><path d="M'+(x-11)+' '+(y+40)+' q5 -13 11 0 t11 0"/>'+wire(x,y,x,y+22)+wire(x,y+58,x,y+86)+ground(x,y+86)+label(x,y-10,'Vin');
 let s='',note='';
 if(mode==='hp'||mode==='lp'){s=input(45,40)+wire(45,40,80,40)+res(80,40,190,40,'R')+(mode==='hp'?cap(190,40,300,40,'C'):wire(190,40,300,40))+wire(300,40,430,40)+node(300,40)+res(430,40,430,155,'RL')+ground(430,155)+label(430,24,'Vout')+(mode==='lp'?cap(300,40,300,155,'C')+ground(300,155):'');note=mode==='hp'?'Exact manual topology: R and C in series, output across RL.':'Loaded low-pass: C and RL in parallel.'}
 if(mode==='cascade'){s=input(45,40)+cap(45,40,150,40,'C1')+res(150,40,150,155,'R1')+ground(150,155)+node(150,40)+wire(150,40,215,40)+(p.buffer?'<path d="M215 20 L215 60 L265 40 Z"/>'+label(240,15,'Buffer'):wire(215,40,265,40))+cap(265,40,390,40,'C2')+wire(390,40,500,40)+res(460,40,460,155,'R2')+ground(460,155)+node(460,40)+label(490,24,'Vout');note=p.buffer?'Unity-gain ideal buffer isolates stage 1 from stage 2.':'Stage 2 loads stage 1; both nodes are solved together.'}
 if(mode==='opamp'){s=input(45,75)+cap(45,75,140,75,'C')+res(140,75,250,75,'Rs + Ri')+wire(250,75,300,75)+'<path d="M300 55 L300 145 L390 100 Z"/>'+label(314,78,'−')+label(314,130,'+')+wire(300,125,270,125)+wire(270,125,270,155)+ground(270,155)+wire(390,100,500,100)+wire(250,75,250,25)+res(250,25,430,25,'Rf')+wire(430,25,430,100)+node(250,75)+node(430,100)+label(490,85,'Vout');note='Ideal op-amp, virtual ground; output inversion and midband gain.'}
 if(mode==='bjt'){
 s=input(30,65)+res(30,65,105,65,'Rs')+cap(105,65,175,65,'Ci')+wire(175,65,245,65)+node(205,65)+res(205,65,205,150,'RB')+ground(205,150)+'<circle cx="285" cy="65" r="30"/><path d="M254 65 L270 65 M270 42 L270 88 M270 49 L300 22 M270 81 L300 112 M287 100 L299 112 L289 110"/>'+wire(245,65,254,65)+wire(300,22,350,22)+res(350,22,350,-35,'RC')+'<g transform="translate(350 -35) rotate(180)">'+ground(0,0)+'</g>'+node(350,22)+cap(350,22,445,22,'Co')+wire(445,22,505,22)+res(480,22,480,150,'RL')+ground(480,150)+label(501,8,'Vo')+wire(300,112,300,130)+node(300,130)+res(300,130,300,180,'RE')+ground(300,180)+(p.bypass?wire(300,130,390,130)+cap(390,130,390,180,'CE')+ground(390,180):'')+label(285,67,'Q');note='AC equivalent: supply and bias network reduced to AC ground; RB is the parallel bias resistance. IC is a specified DC operating point.';
 }
 $('schematic').innerHTML='<svg viewBox="0 '+(mode==='bjt'?-55:0)+' 540 '+(mode==='bjt'?268:190)+'" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#284b5b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+s+'</g><style>text{stroke:none;fill:#204658;font:600 12px system-ui;text-anchor:middle} </style></svg>';$('circuitNotes').textContent=note;
}
function renderInfo(){
 const d=modes[mode],fc=M.cutoff(mode,p),pass=M.plateau(mode,p),hidden=$('hideTheory').checked;
 $('modeTag').textContent=d.tag;$('modeTitle').textContent=d.title;$('modeDesc').textContent=d.desc;
 $('theory').innerHTML=hidden?'<p>Predict and measure first. Reveal the model when ready.</p>':'<p>'+d.why+'</p><div class="formula">'+d.formula+'</div>';
 $('theoryResult').innerHTML=hidden?'<b>?</b><small>Reveal theory to compare with measurements.</small>':'<small>Theoretical '+(mode==='lp'?'upper':'lower')+' cutoff</small><b>'+fmt(fc,5)+' Hz</b><small>Passband: '+fmt(pass)+' V/V ('+fmt(20*Math.log10(pass))+' dB)<br>Cutoff target: '+fmt(20*Math.log10(pass)-10*Math.log10(2))+' dB</small>';
 $('challenge').textContent=d.question;$('answer').textContent=d.answer;
 $('procedure').hidden=!$('guided').checked;$('procedure').innerHTML='<b>Guided experimental procedure</b><ol><li>Set component values. Predict whether frequency will increase or decrease the gain.</li><li>Select sine, keep the input peak fixed, and start at '+(mode==='lp'?'low':'DC or low')+' frequency.</li><li>Record multiple frequencies across the transition and at least five points approaching the passband. Use the CRO or meter readout.</li><li>Find the observed plateau, subtract 3.01 dB, and interpolate the crossing. Compare with theory and explain differences.</li></ol>';
 $('refLabel').textContent=reference?'Saved: '+reference.title+' ('+fmt(reference.fc)+' Hz cutoff)':'No reference saved';
}
function signal(f,t,scale,phase,kind,output){
 if(f===0)return output?(mode==='lp'?scale*M.plateau(mode,p):0):scale;
 if(kind==='sine'){const h=output?M.response(mode,p,f).h:M.c(1);return scale*M.abs(h)*Math.sin(2*Math.PI*f*t+phase+M.arg(h))}
 let sum=0;for(let n=1;n<=29;n+=2){let a=kind==='square'?4/(Math.PI*n):8/(Math.PI**2*n*n)*(-1)**((n-1)/2),h=output?M.response(mode,p,f*n).h:M.c(1);sum+=a*M.abs(h)*Math.sin(n*(2*Math.PI*f*t+phase)+M.arg(h))}return scale*sum;
}
function drawScope(){
 if(frozen&&scopeSnapshot)return;
 const el=$('scope'),ctx=el.getContext('2d'),w=el.width,h=el.height,px=38,py=22,W=w-2*px,H=h-2*py;
 ctx.fillStyle='#0d1d28';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#29414b';ctx.lineWidth=1;
 for(let i=0;i<=10;i++){ctx.beginPath();ctx.moveTo(px+i*W/10,py);ctx.lineTo(px+i*W/10,py+H);ctx.stroke()}
 for(let i=0;i<=8;i++){ctx.beginPath();ctx.moveTo(px,py+i*H/8);ctx.lineTo(px+W,py+i*H/8);ctx.stroke()}
 ctx.strokeStyle='#57727a';ctx.beginPath();ctx.moveTo(px,py+H/2);ctx.lineTo(px+W,py+H/2);ctx.stroke();
 const A=amp(),s=M.response(mode,p,f).h,kind=wave(),dur=$('timeDiv').value==='auto'?(f>0?3/f:1):Number($('timeDiv').value)*.001*10;
 let shift=$('trigger').value==='out'&&kind==='sine'?-M.arg(s):$('trigger').value==='free'?1.2:0;
 let arr=[[],[]];const harmonics=f===0?[]:Array.from({length:kind==='sine'?1:15},(_,i)=>{let n=2*i+1,a=kind==='sine'?1:kind==='square'?4/(Math.PI*n):8/(Math.PI**2*n*n)*(-1)**i,h=M.response(mode,p,f*n).h;return {n,a,m:M.abs(h),phase:M.arg(h)}});for(let j=0;j<=600;j++){let t=dur*j/600,phase=2*Math.PI*f*t+shift;if(f===0){arr[0].push(A);arr[1].push(mode==='lp'?A*M.plateau(mode,p):0)}else{arr[0].push(A*harmonics.reduce((v,q)=>v+q.a*Math.sin(q.n*phase),0));arr[1].push(A*harmonics.reduce((v,q)=>v+q.a*q.m*Math.sin(q.n*phase+q.phase),0))}}
 const auto=a=>Math.max(1e-7,...a.map(Math.abs))/3.1,sc=[ $('v1').value==='auto'?auto(arr[0]):+$('v1').value,$('v2').value==='auto'?auto(arr[1]):+$('v2').value];
 ctx.save();ctx.beginPath();ctx.rect(px,py,W,H);ctx.clip();
 for(let k=0;k<2;k++){if(!$(k?'ch2':'ch1').checked)continue;ctx.strokeStyle=k?'#ffc25c':'#50e6cc';ctx.lineWidth=2.4;ctx.beginPath();arr[k].forEach((v,j)=>{let x=px+j*W/600,y=py+H/2-v/sc[k]*H/8;j?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()}
 if(cursors){ctx.strokeStyle='#d3c2ff';ctx.setLineDash([6,5]);for(let id of ['cursorA','cursorB']){let x=px+(+$ (id).value)*W/100;ctx.beginPath();ctx.moveTo(x,py);ctx.lineTo(x,py+H);ctx.stroke()}ctx.setLineDash([]);let dt=Math.abs(+$('cursorA').value-+$('cursorB').value)*dur/100;$('cursorRead').textContent='Δt = '+fmt(dt*1000)+' ms'+(dt?' · 1/Δt = '+fmt(1/dt)+' Hz':'');}
 ctx.restore();ctx.fillStyle='#a0c3c6';ctx.font='13px system-ui';ctx.fillText('0',px-12,py+H/2-2);ctx.fillText(fmt(dur*1000)+' ms',w-110,h-5);
 $('scopeRead').textContent='CH1 '+fmt(sc[0])+' V/div · CH2 '+fmt(sc[1])+' V/div · '+fmt(dur*100)+' ms/div';$('scopeStatus').textContent=frozen?'Frozen':f===0?'DC':f*dur>50?'Zoom in: undersampled':$('trigger').value==='free'?'Free phase':$('trigger').value==='out'&&kind!=='sine'?'CH1 fallback':'Triggered';scopeSnapshot=true;
}
function bode(isPhase){
 const el=$(isPhase?'phasePlot':'gainPlot'),ctx=el.getContext('2d'),w=el.width,h=el.height,L=78,R=18,T=35,B=56,W=w-L-R,H=h-T-B;
 const fc=M.cutoff(mode,p),pass=20*Math.log10(M.plateau(mode,p)),target=pass-10*Math.log10(2);
 let xmin=Math.floor(Math.log10(Math.min(fc/100,f>0?f:fc/100,reference?reference.fc/100:fc/100))),xmax=Math.ceil(Math.log10(Math.max(fc*100,f||fc,reference?reference.fc*100:fc*100)));
 for(const row of rows)if(row.f>0){xmin=Math.min(xmin,Math.floor(Math.log10(row.f)));xmax=Math.max(xmax,Math.ceil(Math.log10(row.f)))}
 const n=280,points=Array.from({length:n+1},(_,i)=>{let ff=10**(xmin+(xmax-xmin)*i/n),h=M.response(mode,p,ff).h;return [ff,isPhase?M.arg(h)*180/Math.PI:M.db(h)]});
 let ref=reference?points.map(([ff])=>{let h=M.response(reference.mode,reference.p,ff).h;return [ff,isPhase?M.arg(h)*180/Math.PI:M.db(h)]}):[];
 let ymin=isPhase?-180:Math.min(-40,Math.floor(Math.min(...points.map(x=>x[1]),...ref.map(x=>x[1]),...rows.filter(r=>r.db!==null).map(r=>r.db))/20)*20),ymax=isPhase?180:Math.max(0,Math.ceil(Math.max(pass,...points.map(x=>x[1]),...ref.map(x=>x[1]))/10)*10+10);
 if(ymin===ymax)ymax+=20;
 const X=ff=>L+(Math.log10(ff)-xmin)/(xmax-xmin)*W,Y=v=>T+(ymax-v)/(ymax-ymin)*H;
 ctx.fillStyle='#f9fcfd';ctx.fillRect(0,0,w,h);ctx.font='16px system-ui';ctx.fillStyle='#233c4e';ctx.fillText(isPhase?'Phase (degrees)':'Voltage gain (dB)',L,23);
 ctx.strokeStyle='#d6e1e7';ctx.fillStyle='#526a7a';ctx.font='12px system-ui';
 for(let i=xmin;i<=xmax;i++){let x=X(10**i);ctx.beginPath();ctx.moveTo(x,T);ctx.lineTo(x,T+H);ctx.stroke();ctx.textAlign='center';if(xmax-xmin<=9||i%2===0)ctx.fillText(i>=3?fmt(10**(i-3))+'k':fmt(10**i),x,T+H+21)}
 for(let i=0;i<=6;i++){let y=T+i*H/6,v=ymax-(ymax-ymin)*i/6;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(L+W,y);ctx.stroke();ctx.textAlign='right';ctx.fillText(v.toFixed(0),L-8,y+4)}
 ctx.textAlign='center';ctx.fillText('Frequency (Hz, log scale)',L+W/2,h-10);
 function line(arr,col){ctx.strokeStyle=col;ctx.lineWidth=2.6;ctx.beginPath();let prev;for(let a of arr){let x=X(a[0]),y=Y(a[1]);if(prev===undefined||(isPhase&&Math.abs(a[1]-prev)>180))ctx.moveTo(x,y);else ctx.lineTo(x,y);prev=a[1]}ctx.stroke()}
 ctx.save();ctx.beginPath();ctx.rect(L,T,W,H);ctx.clip();
 if(!$('hideTheory').checked){line(points,'#008c85');if(!isPhase){ctx.strokeStyle='#64748b';ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(L,Y(target));ctx.lineTo(L+W,Y(target));ctx.moveTo(X(fc),T);ctx.lineTo(X(fc),T+H);ctx.stroke();ctx.setLineDash([])}}
 if(ref.length&&!$('hideTheory').checked)line(ref,'#815ac2');ctx.fillStyle='#d97706';for(const r of rows){let v=isPhase?r.phase:r.db;if(r.f<=0||v===null)continue;ctx.beginPath();ctx.arc(X(r.f),Y(v),4,0,2*Math.PI);ctx.fill()}
 if(f>0){ctx.strokeStyle='#183b53';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(X(f),T);ctx.lineTo(X(f),T+H);ctx.stroke();ctx.setLineDash([])}
 ctx.restore();el.onclick=e=>{let rect=el.getBoundingClientRect(),x=(e.clientX-rect.left)*w/rect.width;setFreq(10**(xmin+Math.max(0,Math.min(1,(x-L)/W))*(xmax-xmin)));renderAll()};
}
function renderRows(){
 $('rows').innerHTML=rows.length?rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+fmt(r.f,6)+'</td><td>'+fmt(r.vin)+'</td><td>'+fmt(r.vo,6)+'</td><td>'+fmt(r.gain,5)+'</td><td>'+dbtxt(r.db)+'</td><td>'+fmt(r.phase)+'</td><td><button class="secondary small" data-index="'+i+'" aria-label="Delete observation '+(i+1)+'">×</button></td></tr>').join(''):'<tr><td colspan="8" style="text-align:center;color:#64748b">No readings yet. Select sine and record a reading.</td></tr>';
 $('rows').querySelectorAll('button').forEach(b=>b.onclick=()=>{rows.splice(+b.dataset.index,1);renderAll()});$('rowCount').textContent=rows.length+' observations'+(cleared&&!rows.length?' · settings changed':'');
 const est=M.estimate(rows,mode),fc=M.cutoff(mode,p);$('estimate').innerHTML=est?'Observed plateau: <b>'+fmt(est.pass)+' dB</b><br>Target: '+fmt(est.target)+' dB<br>Interpolated cutoff: <b>'+fmt(est.f,5)+' Hz</b>'+($('hideTheory').checked?'':'<br>Difference from model: '+fmt(100*Math.abs(est.f-fc)/fc)+'%'):'Need ≥7 readings, five flat passband points (within 0.5 dB) and a bracket around the −3.01 dB crossing.';
 $('record').disabled=wave()!=='sine';$('sweep').disabled=wave()!=='sine'||$('hideTheory').checked;$('export').disabled=!rows.length;
}
function renderAll(){
 document.querySelectorAll('#modes button').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',b.dataset.mode===mode)});
 schematic();renderInfo();
 const m=M.sample(mode,p,f,amp(),$('precision').checked?.001:0),s=M.response(mode,p,f);
 $('readVin').textContent=fmt(m.vin)+' V';$('readVout').textContent=wave()==='sine'?fmt(m.vo)+' V':'—';$('readGain').textContent=wave()==='sine'?dbtxt(m.db)+' dB':'—';$('readPhase').textContent=wave()==='sine'&&m.phase!==null?fmt(m.phase)+'°':'—';
 $('warning').textContent=(wave()!=='sine'?'Non-sine waveform: meter readings and record are disabled. ':f===0?'DC: phase is undefined. ':'')+(mode==='bjt'&&M.abs(s.vbe)*amp()>.010?'Small-signal warning: peak vπ > 10 mV. Reduce Vin. ': '')+((mode==='bjt'||mode==='opamp')&&m.vo>5?'Large predicted output: model omits supply clipping. ': '')+($('precision').checked?'Meter is rounded to 1 mV; zero readings have undefined finite dB.':'');
 drawScope();bode(false);bode(true);renderRows()
}
function download(name,body,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
$('modes').innerHTML=Object.entries(modes).map(([k,v])=>'<button data-mode="'+k+'">'+v.tab+'</button>').join('');$('modes').querySelectorAll('button').forEach(b=>b.onclick=()=>choose(b.dataset.mode));
$('reset').onclick=()=>choose(mode);$('freq').oninput=()=>{setFreq(10**+$('freq').value);renderAll()};$('freqExact').onchange=()=>{setFreq($('freqExact').value);renderAll()};$('dc').onclick=()=>{setFreq(0);renderAll()};
$('amp').onchange=()=>{let a=amp();$('amp').value=a;if(a!==lastAmp){invalidate();lastAmp=a}renderAll()};$('precision').onchange=()=>{invalidate();renderAll()};
for(let id of ['guided','hideTheory','wave','timeDiv','v1','v2','trigger','ch1','ch2','cursorA','cursorB'])$(id).onchange=()=>renderAll();
$('cursor').onclick=()=>{cursors=!cursors;$('cursorControls').hidden=!cursors;renderAll()};$('freeze').onclick=()=>{frozen=!frozen;$('freeze').textContent=frozen?'Resume CRO':'Freeze CRO';$('scopeStatus').textContent=frozen?'Frozen':'Triggered';if(!frozen)drawScope()};
$('reveal').onclick=()=>{$('answer').hidden=!$('answer').hidden;$('reveal').textContent=$('answer').hidden?'Check reasoning':'Hide reasoning'};
$('reference').onclick=()=>{reference={mode,p:{...p},fc:M.cutoff(mode,p),title:modes[mode].tab};renderAll()};$('clearReference').onclick=()=>{reference=null;renderAll()};
function record(ff){cleared=false;const row=M.sample(mode,p,ff,amp(),$('precision').checked?.001:0);if(rows.some(r=>r.f===ff))rows=rows.filter(r=>r.f!==ff);rows.push(row);rows.sort((a,b)=>a.f-b.f)}
$('record').onclick=()=>{if(wave()==='sine'){record(f);renderAll()}};
$('sweep').onclick=()=>{if(wave()!=='sine'||$('hideTheory').checked)return;const fc=M.cutoff(mode,p);for(let i=0;i<=30;i++)record(fc*10**(-2+i*4/30));renderAll()};
$('clear').onclick=()=>{rows=[];renderAll()};
$('export').onclick=()=>{let header='mode,components_json,measurement_resolution_V,frequency_Hz,Vin_peak_V,Vo_peak_V,gain_V_per_V,gain_dB,phase_deg,data_origin\n',config='"'+JSON.stringify(p).replaceAll('"','""')+'"';download(mode+'_simulated_observations.csv',header+rows.map(r=>[mode,config,$('precision').checked?.001:0,r.f,r.vin,r.vo,r.gain,r.db??'',r.phase??'','simulation'].join(',')).join('\n'),'text/csv')};
$('report').onclick=()=>{let e=M.estimate(rows,mode),fc=M.cutoff(mode,p);download(mode+'_lab_notes.txt',['FREQUENCY RESPONSE VIRTUAL LAB',modes[mode].title,'SIMULATED DATA — not physical measurement','Component values (Ω, μF, mA as labeled): '+JSON.stringify(p),'Number of observations: '+rows.length,'Theoretical cutoff: '+fc+' Hz','Measured cutoff: '+(e?e.f+' Hz':'insufficient observations'),'Discussion: '+$('notes').value,'Model: '+modes[mode].why,'Project by Nabin Pandey; AI-assisted development.'].join('\n'),'text/plain')};
choose('hp');
