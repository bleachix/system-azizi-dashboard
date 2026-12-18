import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {emptyState} from '../assets/core.js';
test('private API auth, isolated Apple token, revision protection, completion',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'azizi-'));const token='a'.repeat(40),apple='b'.repeat(40);
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',AZIZI_HOST:'127.0.0.1',AZIZI_DATA_DIR:dir,AZIZI_TOKEN:token,AZIZI_APPLE_TOKEN:apple},stdio:['ignore','pipe','pipe']});
 try{
 const base=await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('server timeout')),5000);child.stdout.on('data',d=>{const m=String(d).match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timeout);resolve(m[0])}});child.on('exit',c=>{clearTimeout(timeout);reject(Error('server exit '+c))})});
 const request=(p,k,method='GET',payload)=>fetch(base+p,{method,headers:{Authorization:'Bearer '+k,'Content-Type':'application/json'},body:payload===undefined?undefined:JSON.stringify(payload)});
 assert.equal((await request('/api/state','bad')).status,401);assert.equal((await request('/api/health','')).status,200);assert.equal((await request('/.env',token)).status,404);assert.equal((await request('/.git/config',token)).status,404);assert.equal((await request('/api/state',token,'PUT',null)).status,400);assert.equal((await request('/api/state',apple)).status,401);assert.equal((await request('/api/apple/plan',token)).status,401);assert.equal((await request('/.azizi-data/state.json',token)).status,404);
 const s=emptyState();s.tasks=[{id:'a',title:'A',apple:true,done:[],xp:50,repeat:'none'}];assert.equal((await request('/api/state',token,'PUT',{state:s,revision:0})).status,200);
 assert.equal((await request('/api/state',token,'PUT',{state:s,revision:0})).status,409);
 const plan=await (await request('/api/apple/plan',apple)).json();assert.equal(plan.reminders[0].id,'a:once');
 const fb=await (await request('/api/apple/feedback',apple,'POST',{completedKeys:['a:once']})).json();assert.equal(fb.completed,1);
 const again=await (await request('/api/apple/feedback',apple,'POST',{completedKeys:['a:once']})).json();assert.equal(again.completed,0);
 const remote=await (await request('/api/state',token)).json();assert.deepEqual(remote.state.tasks[0].done,['once']);assert.equal(remote.revision,2);assert.equal((await request('/api/apple/feedback',apple,'POST',{revision:2,notes:[null]})).status,400);assert.equal((await request('/api/apple/feedback',apple,'POST',{revision:1,notes:[]})).status,409);assert.equal((await request('/api/apple/feedback',apple,'POST',{revision:2,notes:[{title:'N',body:'B'}]})).status,200);assert.equal((await request('/api/apple/feedback',apple,'POST',{revision:2,notes:[]})).status,409);
 assert.equal((await request('/api/state',token,'PUT',{state:{schema:2},revision:2})).status,400);
 }finally{child.kill();await new Promise(r=>child.once('exit',r));await fs.rm(dir,{recursive:true,force:true})}
});
