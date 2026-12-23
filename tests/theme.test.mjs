import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const css=await fs.readFile(new URL('../assets/style.css',import.meta.url),'utf8');
const colors=block=>Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*(#[\da-fA-F]{6})(?:;|$)/g)].map(([,k,v])=>[k,v]));
const lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
test('theme text and semantic colors meet 4.5:1 contrast on key surfaces',()=>{
 const base=Object.assign({},...[...css.matchAll(/:root\{([^}]+)\}/g)].map(m=>colors(m[1])));
 const variants=[...css.matchAll(/:root\[data-theme="([^"]+)"\]\{([^}]+)\}/g)];
 assert.equal(variants.length,4);
 for(const [name,p] of [['dark',base],...variants.map(([,name,v])=>[name,{...base,...colors(v)}])]){
  for(const [a,b] of [['text','panel'],['muted','panel'],['muted','sidebar'],['text','panel2'],['accent','selected'],['on-primary','primary'],['green','remaining-bg'],['red','remaining-bg'],['blue','tag-bg'],['accent','notice-bg'],['red','error-bg']]){
   assert.ok(ratio(p['--'+a],p['--'+b])>=4.5,name+' '+a+'/'+b);
  }
 }
});
