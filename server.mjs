import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {timingSafeEqual} from 'node:crypto';
import {openStore} from './store.mjs';
import {openAccounts} from './accounts.mjs';
import {emptyState,validateState,applePlan,applyApple,validateAppleLists} from './assets/core.js';
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const DATA=path.resolve(process.env.AZIZI_DATA_DIR||path.join(ROOT,'.azizi-data'));
const OFFLINE=process.argv.includes('--offline');
const ACCOUNTS=!OFFLINE&&process.env.AZIZI_MODE==='accounts';
process.env.TZ=process.env.AZIZI_TIMEZONE||'Europe/Berlin';
const TOKEN=process.env.AZIZI_TOKEN||'',APPLE_TOKEN=process.env.AZIZI_APPLE_TOKEN||'';
const HOST=OFFLINE?'127.0.0.1':process.env.AZIZI_HOST||'127.0.0.1',PORT=Number(process.env.PORT||8787);
if(!OFFLINE&&(TOKEN.length<32||APPLE_TOKEN.length<32||TOKEN===APPLE_TOKEN)){console.error('Set distinct AZIZI_TOKEN and AZIZI_APPLE_TOKEN (at least 32 characters each).');process.exit(1)}
const legacyStore=OFFLINE||ACCOUNTS?null:openStore(DATA,TOKEN);
const accounts=ACCOUNTS?openAccounts(DATA):null,workspaces=new Map();
function workspace(user){if(!workspaces.has(user.id))workspaces.set(user.id,openStore(path.join(DATA,'users',user.id),TOKEN));return workspaces.get(user.id)}
const cookieName=ACCOUNTS?'azizi_account':'azizi_session';
const sessionValue=req=>String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';
const publicOrigin=process.env.AZIZI_PUBLIC_ORIGIN||'';
if(publicOrigin&&(!/^https:\/\/[^/]+$/.test(publicOrigin)||new URL(publicOrigin).origin!==publicOrigin)){console.error('AZIZI_PUBLIC_ORIGIN must be an exact HTTPS origin without a path.');process.exit(1)}
if(ACCOUNTS&&!publicOrigin&&!['127.0.0.1','localhost','::1'].includes(HOST)){console.error('Kontomodus benötigt AZIZI_PUBLIC_ORIGIN (HTTPS) oder localhost.');process.exit(1)}
const cookieAllowed=req=>publicOrigin?req.headers.host===new URL(publicOrigin).host:/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host||'');
const expectedOrigin=req=>publicOrigin||'http://'+req.headers.host;
const safeOrigin=req=>Boolean(req.headers.origin&&req.headers.origin===expectedOrigin(req));
const setCookie=(value,age)=>cookieName+'='+value+'; Path='+ (ACCOUNTS?'/':'/api') +'; HttpOnly; SameSite=Strict; Max-Age='+age+(publicOrigin?'; Secure':'');
function authenticated(req,expected){const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+expected);return a.length===b.length&&timingSafeEqual(a,b)}
const json=(res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(obj))};
async function body(req,limit=5_000_000){if(!String(req.headers['content-type']||'').startsWith('application/json'))throw Object.assign(Error('JSON required.'),{status:415});let size=0;const chunks=[];for await(const c of req){size+=c.length;if(size>limit)throw Object.assign(Error('Payload too large.'),{status:413});chunks.push(c)}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Object.assign(Error('Invalid JSON.'),{status:400})}}
const assets={'/':'index.html','/index.html':'index.html','/assets/style.css':'assets/style.css','/assets/app.js':'assets/app.js','/assets/core.js':'assets/core.js','/assets/sync.js':'assets/sync.js','/assets/icon.svg':'assets/icon.svg','/manifest.webmanifest':'manifest.webmanifest','/sw.js':'sw.js','/assets/login.js':'assets/login.js'};
function validState(s){try{return validateState(s)}catch(err){throw Object.assign(Error(err.message),{status:400})}}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),p=url.pathname;
 if(OFFLINE&&p.startsWith('/api/'))return json(res,404,{error:'Offline-Modus.'});
 if(p==='/api/health'&&req.method==='GET')return json(res,200,{service:'system-azizi-private',version:4,mode:ACCOUNTS?'accounts':'private'});
 if(p.startsWith('/api/')){
  const apple=p.startsWith('/api/apple/');
  if(ACCOUNTS&&(!cookieAllowed(req)||apple))return json(res,apple?404:403,{error:apple?'Apple-Sync ist im Kontomodus noch nicht verfügbar.':'Sichere Kontoadresse erforderlich.'});
  if(ACCOUNTS&&(p==='/api/account/login'||p==='/api/account/register')&&req.method==='POST'){
   if(!safeOrigin(req))return json(res,403,{error:'Ursprung nicht erlaubt.'});
   const data=await body(req,8192);if(!data||typeof data!=='object'||Array.isArray(data))return json(res,400,{error:'Ungültige Eingabe.'});
   const result=p.endsWith('/register')?await accounts.register(data):await accounts.login(data);
   accounts.logout(sessionValue(req));res.setHeader('Set-Cookie',setCookie(result.token,30*86400));return json(res,200,{user:result.user});
  }
  const user=ACCOUNTS?accounts.user(sessionValue(req)):null;
  if(ACCOUNTS&&(!user||req.headers['x-azizi-account']!==user.id))return json(res,401,{error:'Anmeldung erforderlich oder Konto gewechselt.'});
  const store=ACCOUNTS?workspace(user):legacyStore,read=()=>store.read();
  const bearer=!ACCOUNTS&&authenticated(req,apple?APPLE_TOKEN:TOKEN),session=ACCOUNTS?Boolean(user):!apple&&cookieAllowed(req)&&store.validSession(sessionValue(req));
  if(!bearer&&!session)return json(res,401,{error:'Zugang verweigert.'});
  if(!bearer&&req.method!=='GET'&&!safeOrigin(req))return json(res,403,{error:'Ursprung nicht erlaubt.'});
  if(p==='/api/session'&&req.method==='POST'){if(ACCOUNTS)return json(res,405,{error:'Bitte Kontoanmeldung verwenden.'});if(!bearer||!cookieAllowed(req)||!safeOrigin(req))return json(res,403,{error:'Sichere lokale oder HTTPS-Verbindung erforderlich.'});const value=store.createSession();res.setHeader('Set-Cookie',setCookie(value,30*86400));return json(res,200,{connected:true})}
  if(p==='/api/session'&&req.method==='DELETE'){if(ACCOUNTS)accounts.logout(sessionValue(req));else store.clearSession(sessionValue(req));res.setHeader('Set-Cookie',setCookie('',0));return json(res,200,{connected:false})}
  if(p==='/api/status'&&req.method==='GET')return json(res,200,{...store.status(),...(ACCOUNTS?{user}: {})});
  if(p==='/api/history'&&req.method==='GET')return json(res,200,{revisions:store.history()});
  if(/^\/api\/history\/\d+$/.test(p)&&req.method==='GET'){const row=store.revision(Number(p.split('/').pop()));return row?json(res,200,row):json(res,404,{error:'Version nicht mehr verfügbar.'})}

  if(p==='/api/state'&&req.method==='GET')return json(res,200,read());
  if(p==='/api/state'&&req.method==='PUT'){const incoming=await body(req);if(!incoming||!Number.isSafeInteger(incoming.revision)||incoming.revision<0)return json(res,400,{error:'Ungültige Revision.'});if(!Array.isArray(incoming.state?.budgetItems))return json(res,400,{error:'Bitte System Azizi auf Version 2.3 aktualisieren, bevor du synchronisierst.'});const state=validState(incoming.state);const result=store.write(incoming.revision,state,'dashboard');return result.conflict?json(res,409,{error:'Versionskonflikt. Bitte zuerst die Serverversion prüfen.'}):json(res,200,result)}
  if(p==='/api/apple/plan'&&req.method==='GET'){const d=read();store.appleContact();return json(res,200,{revision:d.revision,...applePlan(d.state||emptyState())})}
  if(p==='/api/apple/feedback'&&req.method==='POST'){const feedback=await body(req);if(!feedback||typeof feedback!=='object'||Array.isArray(feedback))return json(res,400,{error:'Ungültiges Feedback.'});for(const k of ['completedKeys','completions','calendar','reminders','notes'])if(k in feedback&&!Array.isArray(feedback[k]))return json(res,400,{error:k+' muss eine Liste sein.'});try{validateAppleLists(feedback);if((feedback.completedKeys||[]).length>10000||(feedback.completions||[]).length>10000||!((feedback.completedKeys||[]).every(k=>typeof k==='string'&&k.length<=150))||!((feedback.completions||[]).every(k=>k&&typeof k.key==='string'&&k.key.length<=150)))throw Error('Ungültige Apple-Abschlüsse.')}catch(err){return json(res,400,{error:err.message})}const d=read();if(!d.state)return json(res,409,{error:'Dashboard zuerst synchronisieren.'});if(['calendar','reminders','notes'].some(k=>k in feedback)&&feedback.revision!==d.revision)return json(res,409,{error:'Apple-Übersicht veraltet. Plan erneut abrufen.'});const result=applyApple(d.state,feedback);store.appleContact();if(!result.modified)return json(res,200,{revision:d.revision,completed:0});const saved=store.write(d.revision,result.state,'apple');return saved.conflict?json(res,409,{error:'Versionskonflikt. Erneut abrufen.'}):json(res,200,{revision:saved.revision,completed:result.changed})}
  return json(res,404,{error:'Unbekannter API-Endpunkt.'})
 }
 if(req.method!=='GET'||!Object.hasOwn(assets,p))return json(res,404,{error:'Nicht gefunden.'});
 const root=p==='/'||p==='/index.html';
 const accountUser=ACCOUNTS&&root&&cookieAllowed(req)?accounts.user(sessionValue(req)):null;
 const f=ACCOUNTS&&root&&!accountUser?'login.html':assets[p],mime=f.endsWith('.html')?'text/html':f.endsWith('.css')?'text/css':f.endsWith('.svg')?'image/svg+xml':f.endsWith('.webmanifest')?'application/manifest+json':'text/javascript';
 res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':ACCOUNTS?'no-store':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});if(ACCOUNTS&&root&&accountUser)res.end(fs.readFileSync(path.join(ROOT,f),'utf8').replace('<meta name="azizi-account" content="">','<meta name="azizi-account" content="'+accountUser.id+'">'));
 else if(ACCOUNTS&&p==='/sw.js')res.end("self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('azizi-shell-'))await caches.delete(k);await self.registration.unregister();await self.clients.claim()})()));");
 else res.end(fs.readFileSync(path.join(ROOT,f)))
 }catch(err){console.error(err.message);if(!res.headersSent)json(res,err.status||500,{error:err.status?err.message:'Interner Serverfehler. Daten prüfen.'});else res.end()}
});
server.requestTimeout=15000;server.headersTimeout=10000;
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{server.close(()=>{legacyStore?.close();for(const w of workspaces.values())w.close();accounts?.close();process.exit(0)});setTimeout(()=>process.exit(1),20000).unref()});
server.listen(PORT,HOST,()=>console.log('System Azizi: http://'+HOST+':'+server.address().port));
