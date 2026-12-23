import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {openAccounts} from '../accounts.mjs';
import {openStore} from '../store.mjs';
import {emptyState} from '../assets/core.js';
const token='a'.repeat(40),apple='b'.repeat(40),password='Test-password-2027';
async function start(dir){
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',AZIZI_HOST:'127.0.0.1',AZIZI_MODE:'accounts',AZIZI_DATA_DIR:dir,AZIZI_TOKEN:token,AZIZI_APPLE_TOKEN:apple,AZIZI_PUBLIC_ORIGIN:''},stdio:['ignore','pipe','pipe']});
 const base=await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('server timeout')),5000);child.stdout.on('data',d=>{const m=String(d).match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timeout);resolve(m[0])}});child.on('exit',c=>{clearTimeout(timeout);reject(Error('server exit '+c))})});
 return {base,stop:async()=>{if(child.exitCode!==null)return;const exited=new Promise(r=>child.once('exit',r));child.kill();await exited}};
}
test('invite-only accounts, isolation of state/history, stale-tab guard, logout and restart',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'azizi-accounts-'));let server;
 try{
  // Existing private installation must not be used by any registered account.
  const legacy=openStore(dir,token);const old=emptyState();old.profile.name='Legacy private owner';legacy.write(0,old);legacy.close();
  const a=openAccounts(dir),inviteA=a.invite(),inviteB=a.invite();a.close();
  server=await start(dir);
  const request=(p,{method='GET',user,cookie,body,origin=server.base,headers={}}={})=>fetch(server.base+p,{method,headers:{'Content-Type':'application/json',Origin:origin,...(user?{'X-Azizi-Account':user}:{}),...(cookie?{Cookie:cookie}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)});
  const unauth=await request('/');assert.match(await unauth.text(),/Konto erstellen/);assert.equal(unauth.headers.get('cache-control'),'no-store');
  assert.equal((await request('/api/state',{headers:{Authorization:'Bearer '+token}})).status,401);
  assert.equal((await request('/api/apple/plan',{headers:{Authorization:'Bearer '+apple}})).status,404);
  assert.equal((await request('/api/account/register',{method:'POST',body:{email:'a@example.com',password,invite:inviteA},origin:'https://evil.example'})).status,403);
  const register=async(email,invite)=>{const r=await request('/api/account/register',{method:'POST',body:{email,password,invite}});assert.equal(r.status,200);assert.match(r.headers.get('set-cookie'),/HttpOnly/);assert.match(r.headers.get('set-cookie'),/SameSite=Strict/);return {user:(await r.json()).user.id,cookie:r.headers.get('set-cookie').split(';')[0]}};
  const u1=await register('a@example.com',inviteA);const u2=await register('b@example.com',inviteB);assert.notEqual(u1.user,u2.user);
  assert.equal((await request('/api/account/register',{method:'POST',body:{email:'reuse@example.com',password,invite:inviteA}})).status,400);
  const dashboard=await request('/',u1);assert.match(await dashboard.text(),new RegExp(u1.user));
  assert.equal((await request('/api/state',{cookie:u2.cookie,user:u1.user})).status,401);
  assert.equal((await (await request('/api/state',u1)).json()).state,null);
  assert.equal((await (await request('/api/state',u2)).json()).state,null);
  const s1=emptyState();s1.profile.name='Alice';s1.budgetItems=[{id:'salary',title:'Salary',category:'Income',kind:'income',amount:123000,month:'2027-01'}];
  const s2=emptyState();s2.profile.name='Bob';
  for(const [u,s] of [[u1,s1],[u2,s2]])assert.equal((await request('/api/state',{...u,method:'PUT',body:{revision:0,state:s}})).status,200);
  assert.equal((await (await request('/api/state',u1)).json()).state.profile.name,'Alice');
  assert.equal((await (await request('/api/state',u2)).json()).state.profile.name,'Bob');
  assert.equal((await (await request('/api/history/1',u2)).json()).state.budgetItems.length,0);
  assert.equal((await (await request('/api/history/1',u1)).json()).state.budgetItems[0].amount,123000);
  assert.equal((await request('/api/state',{...u2,method:'PUT',origin:'https://evil.example',body:{revision:1,state:s1}})).status,403);
  assert.equal((await request('/api/session',{...u1,method:'DELETE'})).status,200);
  assert.equal((await request('/api/state',u1)).status,401);
  assert.equal((await request('/api/state',u2)).status,200);
  assert.equal((await request('/api/account/login',{method:'POST',body:{email:'a@example.com',password:'incorrect-password'}})).status,401);
  await server.stop();server=await start(dir);
  const login=await request('/api/account/login',{method:'POST',body:{email:'A@example.com',password}});assert.equal(login.status,200);
  const again={user:(await login.json()).user.id,cookie:login.headers.get('set-cookie').split(';')[0]};
  assert.equal((await (await request('/api/state',again)).json()).state.profile.name,'Alice');
  const admin=openAccounts(dir);await admin.reset('a@example.com','replacement-password');admin.close();
  assert.equal((await request('/api/state',again)).status,401);
  assert.equal((await request('/api/state',u2)).status,200);
 }finally{await server?.stop();await fs.rm(dir,{recursive:true,force:true})}
});
