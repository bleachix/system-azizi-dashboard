import {DatabaseSync} from 'node:sqlite';
import {randomUUID,randomBytes,createHmac} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {validateState} from './assets/core.js';

// A single personal workspace. Every successful write is a transactional revision,
// not a mutable JSON file. The legacy file remains untouched after migration.
export function openStore(dir,token,{keep=50}={}){
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const file=path.join(dir,'azizi.sqlite');
 const db=new DatabaseSync(file);fs.chmodSync(file,0o600);
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS revisions (revision INTEGER PRIMARY KEY CHECK(revision>0), state TEXT NOT NULL, saved_at TEXT NOT NULL, source TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);`);
 const meta=db.prepare('SELECT value FROM metadata WHERE key=?');
 const setMeta=db.prepare('INSERT INTO metadata(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
 const latest=db.prepare('SELECT revision,state,saved_at,source FROM revisions ORDER BY revision DESC LIMIT 1');
 const insert=db.prepare('INSERT INTO revisions(revision,state,saved_at,source) VALUES (?,?,?,?)');
 const lookup=db.prepare('SELECT revision,state,saved_at,source FROM revisions WHERE revision=?');
 const trim=db.prepare('DELETE FROM revisions WHERE revision NOT IN (SELECT revision FROM revisions ORDER BY revision DESC LIMIT ?)');
 function tx(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result}catch(err){db.exec('ROLLBACK');throw err}}
 const decode=row=>row?{revision:row.revision,state:validateState(JSON.parse(row.state)),savedAt:row.saved_at,source:row.source}:{revision:0,state:null,savedAt:null,source:null};
 tx(()=>{
  if(!meta.get('instance'))setMeta.run('instance',randomUUID());
  if(!latest.get()&&!meta.get('migration')){
   const legacy=path.join(dir,'state.json');
   if(fs.existsSync(legacy)){
    const raw=JSON.parse(fs.readFileSync(legacy,'utf8'));
    if(!Number.isSafeInteger(raw.revision)||raw.revision<1)throw Error('Ungültige Altdaten-Revision; Originaldatei bleibt unverändert.');
    const current=validateState(raw.state);
    const prev=path.join(dir,'state.previous.json');
    if(fs.existsSync(prev)){try{const p=JSON.parse(fs.readFileSync(prev,'utf8'));if(Number.isSafeInteger(p.revision)&&p.revision>0&&p.revision<raw.revision)insert.run(p.revision,JSON.stringify(validateState(p.state)),new Date(fs.statSync(prev).mtimeMs).toISOString(),'migration')}catch{/* current state remains authoritative; original backup retained */}}
    insert.run(raw.revision,JSON.stringify(current),new Date(fs.statSync(legacy).mtimeMs).toISOString(),'migration');
   }
   setMeta.run('migration','done');
  }
 });
 const instanceId=meta.get('instance').value;
 const read=()=>({...decode(latest.get()),instanceId});
 const digest=value=>createHmac('sha256',token).update(value).digest('hex');
 return {
  read,
  write(expected,state,source='dashboard'){
   return tx(()=>{const current=read();if(current.revision!==expected)return {conflict:true,revision:current.revision};
    const safe=validateState(state);if(JSON.stringify(current.state)===JSON.stringify(safe))return {revision:current.revision,instanceId};
    const revision=current.revision+1;insert.run(revision,JSON.stringify(safe),new Date().toISOString(),source);trim.run(keep);return {revision,instanceId};
   });
  },
  history(){return db.prepare('SELECT revision,saved_at AS savedAt,source FROM revisions ORDER BY revision DESC').all()},
  revision(n){const row=lookup.get(n);return row?{...decode(row),instanceId}:null},
  appleContact(){setMeta.run('appleContact',new Date().toISOString())},
  status(){const d=read();return {revision:d.revision,instanceId,savedAt:d.savedAt,historyCount:this.history().length,appleContact:meta.get('appleContact')?.value||null}},
  createSession(){const value=randomBytes(32).toString('hex'),expires=Date.now()+30*86400000;db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO sessions(digest,expires) VALUES (?,?)').run(digest(value),expires);return value},
  validSession(value){return typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)&&Boolean(db.prepare('SELECT 1 FROM sessions WHERE digest=? AND expires>?').get(digest(value),Date.now()))},
  clearSession(value){if(value)db.prepare('DELETE FROM sessions WHERE digest=?').run(digest(value))},
  close(){db.close()}
 };
}
