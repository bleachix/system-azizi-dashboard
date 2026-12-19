import test from 'node:test';
import assert from 'node:assert/strict';
// Lightweight DOM adapter: checks JS initialization and delegated event paths, not layout/browser APIs.
test('UI startup, capture, completion, persistence, filter and render escaping',async()=>{
 const nodes=new Map(),docEvents={},winEvents={},storage=new Map();
 function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',open:false,hidden:false,addEventListener(k,v){this[k]=v},scrollIntoView(){},focus(){},showModal(){this.open=true},close(){this.open=false}});return nodes.get(id)}
 globalThis.document={querySelector:node,addEventListener:(k,v)=>docEvents[k]=v};
 globalThis.window={addEventListener:(k,v)=>winEvents[k]=v};
 globalThis.location={hash:'#home',protocol:'http:'};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 globalThis.sessionStorage=globalThis.localStorage;
 const realInterval=globalThis.setInterval;globalThis.setInterval=()=>0;
 try{
  await import('../assets/app.js');
  assert.match(node('#view').innerHTML,/Schnell erfassen/);
  docEvents.submit({preventDefault(){},target:{id:'quickCapture',elements:{title:{value:'Test <script>'}}}});
  assert.match(node('#view').innerHTML,/Test &lt;script&gt;/);
  const state=()=>JSON.parse(storage.get('systemAzizi.envelope')).state;
  const id=state().tasks[0].id;
  docEvents.click({target:{closest:()=>({dataset:{action:'toggle-task',id}})}});
  assert.deepEqual(state().tasks[0].done,['once']);
  globalThis.location.hash='#tasks';winEvents.hashchange();
  docEvents.click({target:{closest:()=>({dataset:{action:'filter',id:'done'}})}});
  assert.match(node('#view').innerHTML,/quest done/);
  assert.match(node('#view').innerHTML,/Test &lt;script&gt;/);
 }finally{globalThis.setInterval=realInterval;for(const k of ['document','window','location','localStorage','sessionStorage'])delete globalThis[k]}
});
