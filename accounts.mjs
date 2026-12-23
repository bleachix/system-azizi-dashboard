import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,createHash,scrypt as scryptCallback,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const scrypt=promisify(scryptCallback),hash=v=>createHash('sha256').update(v).digest('hex');
const emailOf=v=>typeof v==='string'?v.trim().toLowerCase():'';
const validEmail=e=>e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const passwordOK=p=>typeof p==='string'&&p.length>=12&&p.length<=128&&Buffer.byteLength(p)<=512;
const derive=(p,salt)=>scrypt(p,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});
const err=(message,status=400)=>Object.assign(Error(message),{status});
export function openAccounts(dir){
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const file=path.join(dir,'accounts.sqlite'),db=new DatabaseSync(file);fs.chmodSync(file,0o600);
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,salt TEXT NOT NULL,hash TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS invitations(digest TEXT PRIMARY KEY,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);`);
 const userByEmail=db.prepare('SELECT * FROM users WHERE email=?');
 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}};
 let pending=0;const attempts=new Map();let total=[];
 function throttle(email){
  const now=Date.now();
  total=total.filter(t=>now-t<60000);if(total.length>=20||pending>=4)throw err('Zu viele Anfragen. Bitte später erneut versuchen.',429);total.push(now);
  for(const [k,v] of attempts)if(now-v[0]>=600000)attempts.delete(k);
  const a=attempts.get(email)||[now,0];if(a[1]>=5)throw err('Zu viele Anmeldeversuche. Bitte später erneut versuchen.',429);
  a[1]++;attempts.set(email,a);
 }
 async function calculate(p,salt){pending++;try{return await derive(p,salt)}finally{pending--}}
 function session(id){const token=randomBytes(32).toString('hex');db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(token),id,Date.now()+30*86400000);return token}
 const publicUser=u=>({id:u.id,email:u.email});
 return {
  invite(){const code=randomBytes(24).toString('hex');db.prepare('DELETE FROM invitations WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO invitations VALUES (?,?)').run(hash(code),Date.now()+7*86400000);return code},
  async register({email,password,invite}={}){
   email=emailOf(email);if(!validEmail(email)||!passwordOK(password)||typeof invite!=='string'||!/^[a-f0-9]{48}$/.test(invite))throw err('Gültige E-Mail, Passwort (mindestens 12 Zeichen) und Einladung erforderlich.');
   throttle(email);const digest=hash(invite);
   if(!db.prepare('SELECT 1 FROM invitations WHERE digest=? AND expires>?').get(digest,Date.now())||userByEmail.get(email))throw err('Registrierung nicht möglich. Prüfe die Einladung.');
   const salt=randomBytes(16).toString('hex'),derived=(await calculate(password,salt)).toString('hex');
   return tx(()=>{if(!db.prepare('SELECT 1 FROM invitations WHERE digest=? AND expires>?').get(digest,Date.now())||userByEmail.get(email))throw err('Registrierung nicht möglich. Prüfe die Einladung.');
    const id=randomUUID();db.prepare('INSERT INTO users VALUES (?,?,?,?)').run(id,email,salt,derived);db.prepare('DELETE FROM invitations WHERE digest=?').run(digest);return {user:{id,email},token:session(id)}});
  },
  async login({email,password}={}){
   email=emailOf(email);if(!validEmail(email)||!passwordOK(password))throw err('E-Mail oder Passwort falsch.',401);throttle(email);
   const u=userByEmail.get(email),derived=await calculate(password,u?.salt||'00000000000000000000000000000000');
   const expected=Buffer.from(u?.hash||'0'.repeat(128),'hex');
   if(!timingSafeEqual(derived,expected)||!u)throw err('E-Mail oder Passwort falsch.',401);
   attempts.delete(email);return {user:publicUser(u),token:session(u.id)};
  },
  user(token){if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return null;const u=db.prepare('SELECT u.id,u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.digest=? AND s.expires>?').get(hash(token),Date.now());return u?publicUser(u):null},
  logout(token){if(typeof token==='string'&&/^[a-f0-9]{64}$/.test(token))db.prepare('DELETE FROM sessions WHERE digest=?').run(hash(token))},
  // Administrative recovery: reset with a freshly generated password, revoke every session.
  async reset(email,password){email=emailOf(email);if(!validEmail(email)||!passwordOK(password))throw err('Ungültige E-Mail oder Passwort.');const salt=randomBytes(16).toString('hex'),derived=(await calculate(password,salt)).toString('hex');tx(()=>{const u=userByEmail.get(email);if(!u)throw err('Konto nicht gefunden.');db.prepare('UPDATE users SET salt=?,hash=? WHERE id=?').run(salt,derived,u.id);db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id)})},
  close(){db.close()}
 };
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dir=path.resolve(process.env.AZIZI_DATA_DIR||path.join(path.dirname(fileURLToPath(import.meta.url)),'.azizi-data'));
 const a=openAccounts(dir);
 try{
  if(process.argv[2]==='invite')console.log('Einladung (einmalig, 7 Tage gültig): '+a.invite());
  else if(process.argv[2]==='reset'&&process.argv[3]){const password=randomBytes(18).toString('base64url');await a.reset(process.argv[3],password);console.log('Neues Passwort (privat weitergeben): '+password)}
  else{console.error('Verwendung: node --env-file=.env accounts.mjs invite | reset EMAIL');process.exitCode=1}
 }finally{a.close()}
}
