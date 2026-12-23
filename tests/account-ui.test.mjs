import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState} from '../assets/core.js';
test('account UI loads only authenticated server state, sends account guard and does not persist business data locally',async()=>{
 const id='12345678-1234-1234-1234-123456789abc',nodes=new Map(),events={},win={},store=new Map();
 const legacy=JSON.stringify({state:{...emptyState(),profile:{name:'Never show me',baseLevel:1}},meta:{}});
 store.set('systemAzizi.envelope',legacy);
 const accountState=emptyState();accountState.profile.name='Personal account';
 let remote={state:accountState,revision:1,instanceId:'account-instance'},writes=0,headersSeen=[];
 const node=key=>{if(!nodes.has(key))nodes.set(key,{innerHTML:'',textContent:'',open:false,hidden:false,addEventListener(k,v){this[k]=v},scrollIntoView(){},focus(){},showModal(){this.open=true},close(){this.open=false}});return nodes.get(key)};
 const get=key=>key==='meta[name="azizi-account"]'?{getAttribute:()=>id}:node(key);
 globalThis.document={querySelector:get,addEventListener:(k,v)=>events[k]=v,visibilityState:'visible'};
 globalThis.window={addEventListener:(k,v)=>win[k]=v};
 globalThis.location={hash:'#settings',protocol:'http:',origin:'http://127.0.0.1:8787'};
 globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 globalThis.sessionStorage=globalThis.localStorage;
 const fetchOld=globalThis.fetch,interval=globalThis.setInterval,timeout=globalThis.setTimeout,clear=globalThis.clearTimeout;
 globalThis.setInterval=()=>0;globalThis.setTimeout=()=>0;globalThis.clearTimeout=()=>{};
 globalThis.fetch=async (url,options)=>{
  if(url.endsWith('/health'))return new Response(JSON.stringify({service:'system-azizi-private',version:4,mode:'accounts'}));
  headersSeen.push(options.headers['X-Azizi-Account']);
  if(url.endsWith('/status'))return new Response(JSON.stringify({user:{id,email:'a@example.com'}}));
  if(url.endsWith('/state')&&options.method==='PUT'){const incoming=JSON.parse(options.body);writes++;remote={...remote,state:incoming.state,revision:remote.revision+1};return new Response(JSON.stringify({revision:remote.revision,instanceId:remote.instanceId}))}
  if(url.endsWith('/state'))return new Response(JSON.stringify(remote));
  throw Error(url);
 };
 try{
  await import('../assets/app.js');for(let i=0;i<20;i++)await new Promise(r=>setImmediate(r));
  assert.match(node('#view').innerHTML,/Personal account/);assert.match(node('#view').innerHTML,/a@example.com/);assert.doesNotMatch(node('#view').innerHTML,/Never show me|Gerät verbinden/);
  globalThis.location.hash='#home';win.hashchange();
  events.submit({preventDefault(){},target:{id:'quickCapture',elements:{title:{value:'My task'}}}});
  events.click({target:{closest:()=>({dataset:{action:'sync',id:''}})}});
  for(let i=0;i<20;i++)await new Promise(r=>setImmediate(r));
  assert.equal(writes,1);assert.equal(remote.state.tasks[0].title,'My task');assert.equal(store.get('systemAzizi.envelope'),legacy);
  assert.ok(headersSeen.length>=4&&headersSeen.every(h=>h===id));
 }finally{globalThis.fetch=fetchOld;globalThis.setInterval=interval;globalThis.setTimeout=timeout;globalThis.clearTimeout=clear;for(const k of ['document','window','location','localStorage','sessionStorage'])delete globalThis[k]}
});
