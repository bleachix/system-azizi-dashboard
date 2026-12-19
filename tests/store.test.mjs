import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {openStore} from '../store.mjs';
import {emptyState,planDay,normalize} from '../assets/core.js';
test('SQLite migrates legacy snapshot, retains history, rejects stale writes and survives restart',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'azizi-sqlite-'));let store;
 try{
  const a=emptyState();a.profile.name='Original';await fs.writeFile(path.join(dir,'state.json'),JSON.stringify({revision:7,state:a}));
  store=openStore(dir,'secret',{keep:3});const initial=store.read();assert.equal(initial.revision,7);assert.equal(initial.state.profile.name,'Original');assert.equal(store.history().length,1);
  const b=structuredClone(a);b.profile.name='New';assert.equal(store.write(7,b).revision,8);assert.equal(store.write(7,a).conflict,true);
  assert.equal(store.write(8,b).revision,8);assert.equal(store.history().length,2);
  assert.equal(store.revision(7).state.profile.name,'Original');
  const session=store.createSession();assert.ok(store.validSession(session));store.appleContact();assert.ok(store.status().appleContact);
  store.close();store=openStore(dir,'secret',{keep:3});assert.equal(store.read().instanceId,initial.instanceId);assert.equal(store.read().revision,8);assert.ok(store.validSession(session));store.clearSession(session);assert.equal(store.validSession(session),false);
  for(let n=0;n<4;n++){const s=structuredClone(b);s.profile.name='Version '+n;store.write(store.read().revision,s)}
  assert.equal(store.history().length,3);assert.equal(store.revision(7),null);assert.equal(JSON.parse(await fs.readFile(path.join(dir,'state.json'),'utf8')).revision,7);
 }finally{store?.close();await fs.rm(dir,{recursive:true,force:true})}
});
test('day plan fits budget, preserves omitted tasks and identifies assumed estimates',()=>{
 const s=normalize({...emptyState(),tasks:[{id:'big',title:'Big',xp:10,done:[],due:'2026-01-01',priority:'high',estimate:90},{id:'small',title:'Small',xp:10,done:[],due:'2026-01-01',estimate:20},{id:'unknown',title:'Unknown',xp:10,done:[],due:'2026-01-01'}]});
 const p=planDay(s,30,'2026-01-02');assert.equal(p.selected.length,1);assert.equal(p.selected[0].task.id,'small');assert.equal(p.remaining,10);assert.equal(p.excluded,2);
 const p2=planDay(s,120,'2026-01-02');assert.ok(p2.minutes<=120);assert.ok(p2.selected.length<=3);
 const p3=planDay(s,15,'2026-01-02');assert.equal(p3.selected[0].assumed,true);
});
