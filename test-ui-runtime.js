/* Runtime smoke test with DOM/canvas stubs; not a real-browser layout test. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const noop=()=>{},ctx=new Proxy({},{get:(o,k)=>o[k]||noop});
class Element{
 constructor(id='',value='',checked=false){Object.assign(this,{id,value,checked,hidden:false,width:800,height:350,children:[],dataset:{},classList:{toggle:noop}});this._html=''}
 set innerHTML(s){this._html=s;this.children=[];if(s.includes('<input'))for(const m of s.matchAll(/<input[^>]*>/g)){let x=new Element(m[0].match(/id="([^"]+)"/)?.[1]||'',m[0].match(/value="([^"]+)"/)?.[1]||'',m[0].includes('checked'));x.type=m[0].match(/type="([^"]+)"/)?.[1];this.children.push(x)}if(this.id==='modes')for(const m of s.matchAll(/data-mode="([^"]+)"/g)){let x=new Element();x.dataset.mode=m[1];this.children.push(x)}}
 get innerHTML(){return this._html}
 querySelector(s){let type=s.match(/type=(\w+)/)?.[1];return type?this.children.find(x=>x.type===type):this.children[0]}
 querySelectorAll(s){return this.children.filter(x=>s==='button'&&x.dataset.mode)}
 append(x){this.children.push(x)}
 setAttribute(){} getContext(){return ctx} getBoundingClientRect(){return {left:0,width:800}} click(){this.onclick?.()}
}
const html=fs.readFileSync('index.html','utf8'), els={};for(const m of html.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)){let [tag,id]=[m[1],m[2]],v=m[0].match(/\bvalue="([^"]+)"/)?.[1]||'';if(tag==='select'){let rest=html.slice(m.index+m[0].length);v=rest.match(/<option(?: value="([^"]+)")?>([^<]+)/)?.[1]||''}els[id]=new Element(id,v,m[0].includes('checked'))}
const doc={getElementById:id=>els[id],createElement:()=>new Element(),querySelectorAll:()=>els.modes.children};
let downloads=[];const sandbox={LF:require('./model.js'),document:doc,URL:{createObjectURL:()=>'',revokeObjectURL:noop},Blob:class{},setTimeout:noop,console};vm.createContext(sandbox);vm.runInContext(fs.readFileSync('app.js','utf8'),sandbox);
for(const mode of ['hp','lp','cascade','bjt','opamp']){
 els.modes.children.find(e=>e.dataset.mode===mode).click();
 els.sweep.click();assert.match(els.rowCount.textContent,/31 observations/);assert.match(els.estimate.innerHTML,/Interpolated cutoff/);
 els.reference.click();assert.match(els.refLabel.textContent,/Saved/);
 els.wave.value='square';els.wave.onchange();assert(els.record.disabled);
 els.wave.value='triangle';els.wave.onchange();assert(els.record.disabled);
 els.wave.value='sine';els.wave.onchange();els.dc.click();els.record.click();assert.match(els.rowCount.textContent,/32 observations/);
 els.hideTheory.checked=true;els.hideTheory.onchange();assert(els.sweep.disabled);els.hideTheory.checked=false;els.hideTheory.onchange();
 els.freeze.click();assert.equal(els.scopeStatus.textContent,'Frozen');els.freeze.click();
 els.cursor.click();els.cursor.click();els.export.click();els.report.click();
 console.log(mode,'UI runtime checks passed');
}
console.log('DOM-stub checks passed; real-browser layout not verified.');
