import test from 'node:test';
import assert from 'node:assert/strict';
test('automatic sync preserves edits made while a server write is pending',async()=>{
 const nodes=new Map(),events={},win={},storage=new Map([['azizi.autoSync','true'],['azizi.token','a'.repeat(40)]]);
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',open:false,hidden:false,addEventListener(k,v){this[k]=v},showModal(){this.open=true},close(){this.open=false}});return nodes.get(id)};
 globalThis.document={querySelector:node,addEventListener:(k,v)=>events[k]=v,visibilityState:'visible'};
 globalThis.window={addEventListener:(k,v)=>win[k]=v};globalThis.location={hash:'#home',protocol:'http:'};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 globalThis.sessionStorage=globalThis.localStorage;
 const real={setTimeout,clearTimeout,setInterval,fetch};let scheduled,remote={revision:0,state:null,instanceId:'test-server'},release;
 globalThis.setTimeout=fn=>{scheduled=fn;return 1};globalThis.clearTimeout=()=>{scheduled=null};globalThis.setInterval=()=>0;
 const reply=value=>({ok:true,json:async()=>structuredClone(value)});
 globalThis.fetch=async(url,opts)=>{
  if(url.endsWith('/health'))return reply({service:'system-azizi-private',version:4});
  if(url.endsWith('/state')&&opts.method==='PUT'){const incoming=JSON.parse(opts.body);await new Promise(r=>release=r);remote={revision:remote.revision+1,state:incoming.state,instanceId:'test-server'};return reply({revision:remote.revision})}
  if(url.endsWith('/state'))return reply(remote);throw Error('Unexpected request '+url);
 };
 const until=async(fn)=>{for(let i=0;i<100&&!fn();i++)await new Promise(r=>real.setTimeout(r,2));assert.ok(fn(),'condition timeout')};
 const capture=title=>events.submit({preventDefault(){},target:{id:'quickCapture',elements:{title:{value:title}}}});
 const envelope=()=>JSON.parse(storage.get('systemAzizi.envelope'));
 try{
  await import('../assets/app.js');capture('First');assert.ok(scheduled);scheduled();await until(()=>release);
  capture('Second');assert.equal(envelope().state.tasks.length,2);release();release=null;
  await until(()=>envelope().meta.revision===1);assert.equal(envelope().state.tasks.length,2);assert.equal(envelope().meta.base.tasks.length,1);assert.equal(envelope().meta.dirty,true);
  assert.ok(scheduled);scheduled();await until(()=>release);release();await until(()=>envelope().meta.revision===2);
  assert.equal(remote.state.tasks.length,2);assert.equal(envelope().meta.dirty,false);
 }finally{Object.assign(globalThis,real);for(const k of ['document','window','location','localStorage','sessionStorage'])delete globalThis[k]}
});
