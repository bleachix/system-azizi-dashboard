import test from 'node:test';
import assert from 'node:assert/strict';
// Lightweight DOM adapter: checks JS initialization and delegated event paths, not layout/browser APIs.
test('UI startup, capture, completion, persistence, filter and render escaping',async()=>{
 const nodes=new Map(),docEvents={},winEvents={},storage=new Map();
 function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',open:false,hidden:false,addEventListener(k,v){this[k]=v},scrollIntoView(){},focus(){},showModal(){this.open=true},close(){this.open=false}});return nodes.get(id)}
 storage.set('azizi.theme','rose');
 const attrs={};
 globalThis.document={documentElement:{setAttribute:(k,v)=>attrs[k]=v},querySelector:node,addEventListener:(k,v)=>docEvents[k]=v};
 globalThis.window={addEventListener:(k,v)=>winEvents[k]=v};
 globalThis.location={hash:'#home',protocol:'http:'};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 globalThis.sessionStorage=globalThis.localStorage;
 const realInterval=globalThis.setInterval;globalThis.setInterval=()=>0;
 try{
  await import('../assets/app.js');
  assert.match(node('#view').innerHTML,/Schnell erfassen/);
  assert.equal(attrs['data-theme'],'rose');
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
  globalThis.location.hash='#finance';winEvents.hashchange();
  assert.match(node('#view').innerHTML,/Gehalt &amp; weitere Einnahmen/);
  docEvents.submit({preventDefault(){},target:{id:'budgetMonthForm',elements:{month:{value:'2027-01'}}}});
  const click=(action,id='')=>docEvents.click({target:{closest:()=>({dataset:{action,id}})}});
  click('new-budget-income');
  node('#modalForm').elements={title:{value:'Gehalt'},month:{value:'2027-01'},kind:{value:'income'},category:{value:'Mein Gehalt'},amount:{value:'2000'}};
  node('#modalForm').submit({preventDefault(){}});
  click('new-expense');
  node('#modalForm').elements={title:{value:'Miete'},category:{value:'Wohnen <privat>'},amount:{value:'500'},amountAfter:{value:'600'},frequency:{value:'monthly'},active:{checked:true}};
  node('#modalForm').submit({preventDefault(){}});
  click('new-budget-variable');
  node('#modalForm').elements={title:{value:'Essen'},month:{value:'2027-01'},kind:{value:'variable'},category:{value:'Wohnen <privat>'},amount:{value:'200'}};
  node('#modalForm').submit({preventDefault(){}});
  assert.equal(state().budgetItems.length,2);
  assert.equal(state().expenses[0].amountAfter,60000);
  assert.match(node('#view').innerHTML,/1.200,00/);
  assert.match(node('#view').innerHTML,/Wohnen &lt;privat&gt;/);
  globalThis.location.hash='#settings';winEvents.hashchange();
  assert.match(node('#view').innerHTML,/Zartrosa/);
  const oldEnvelope=storage.get('systemAzizi.envelope');
  click('theme','lavender');assert.equal(attrs['data-theme'],'lavender');assert.equal(storage.get('azizi.theme'),'lavender');
  click('theme','rose');assert.equal(attrs['data-theme'],'rose');assert.equal(storage.get('azizi.theme'),'rose');
  click('theme','unknown');assert.equal(attrs['data-theme'],'rose');
  assert.equal(storage.get('systemAzizi.envelope'),oldEnvelope);
 }finally{globalThis.setInterval=realInterval;for(const k of ['document','window','location','localStorage','sessionStorage'])delete globalThis[k]}
});
