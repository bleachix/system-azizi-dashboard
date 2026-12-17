import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {timingSafeEqual,randomUUID} from 'node:crypto';
import {emptyState,normalize,applePlan,applyApple} from './assets/core.js';
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const DATA=path.resolve(process.env.AZIZI_DATA_DIR||path.join(ROOT,'.azizi-data'));
const TOKEN=process.env.AZIZI_TOKEN||'',APPLE_TOKEN=process.env.AZIZI_APPLE_TOKEN||'';
const HOST=process.env.AZIZI_HOST||'127.0.0.1',PORT=Number(process.env.PORT||8787);
if(TOKEN.length<32||APPLE_TOKEN.length<32||TOKEN===APPLE_TOKEN){console.error('Set distinct AZIZI_TOKEN and AZIZI_APPLE_TOKEN (at least 32 characters each).');process.exit(1)}
fs.mkdirSync(DATA,{recursive:true,mode:0o700});
const db=path.join(DATA,'state.json');
const read=()=>fs.existsSync(db)?JSON.parse(fs.readFileSync(db,'utf8')):{revision:0,state:null};
function write(data){const tmp=path.join(DATA,'state-'+randomUUID()+'.tmp');try{fs.writeFileSync(tmp,JSON.stringify(data,null,2),{mode:0o600,flag:'wx'});fs.renameSync(tmp,db)}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}}
function authenticated(req,expected){const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+expected);return a.length===b.length&&timingSafeEqual(a,b)}
const json=(res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(obj))};
async function body(req){if(!String(req.headers['content-type']||'').startsWith('application/json'))throw Object.assign(Error('JSON required.'),{status:415});let size=0;const chunks=[];for await(const c of req){size+=c.length;if(size>5_000_000)throw Object.assign(Error('Payload too large.'),{status:413});chunks.push(c)}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Object.assign(Error('Invalid JSON.'),{status:400})}}
const assets={'/':'index.html','/index.html':'index.html','/assets/style.css':'assets/style.css','/assets/app.js':'assets/app.js','/assets/core.js':'assets/core.js','/assets/icon.svg':'assets/icon.svg','/manifest.webmanifest':'manifest.webmanifest','/sw.js':'sw.js'};
function validState(s){if(!s||s.schema!==2||!s.profile||typeof s.profile!=='object'||!Object.keys(emptyState()).filter(k=>Array.isArray(emptyState()[k])).every(k=>Array.isArray(s[k])))throw Object.assign(Error('Invalid state schema.'),{status:400});return normalize(s)}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),p=url.pathname;
 if(p.startsWith('/api/')){
  const apple=p.startsWith('/api/apple/');if(!authenticated(req,apple?APPLE_TOKEN:TOKEN))return json(res,401,{error:'Zugang verweigert.'});
  if(p==='/api/state'&&req.method==='GET')return json(res,200,read());
  if(p==='/api/state'&&req.method==='PUT'){const incoming=await body(req);const state=validState(incoming.state);const current=read();if(incoming.revision!==current.revision)return json(res,409,{error:'Versionskonflikt. Bitte zuerst die Serverversion prüfen.'});const next={revision:current.revision+1,state};write(next);return json(res,200,{revision:next.revision})}
  if(p==='/api/apple/plan'&&req.method==='GET'){const d=read();return json(res,200,{revision:d.revision,...applePlan(d.state||emptyState())})}
  if(p==='/api/apple/feedback'&&req.method==='POST'){const feedback=await body(req);if(!feedback||typeof feedback!=='object'||Array.isArray(feedback))return json(res,400,{error:'Ungültiges Feedback.'});for(const k of ['completedKeys','calendar','reminders','notes'])if(k in feedback&&!Array.isArray(feedback[k]))return json(res,400,{error:k+' muss eine Liste sein.'});const d=read();if(!d.state)return json(res,409,{error:'Dashboard zuerst synchronisieren.'});const result=applyApple(d.state,feedback);const next={revision:d.revision+1,state:result.state};write(next);return json(res,200,{revision:next.revision,completed:result.changed})}
  return json(res,404,{error:'Unbekannter API-Endpunkt.'})
 }
 if(req.method!=='GET'||!Object.hasOwn(assets,p))return json(res,404,{error:'Nicht gefunden.'});
 const f=assets[p],mime=f.endsWith('.html')?'text/html':f.endsWith('.css')?'text/css':f.endsWith('.svg')?'image/svg+xml':f.endsWith('.webmanifest')?'application/manifest+json':'text/javascript';
 res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});res.end(fs.readFileSync(path.join(ROOT,f)))
 }catch(err){console.error(err.message);if(!res.headersSent)json(res,err.status||500,{error:err.status?err.message:'Interner Serverfehler. Daten prüfen.'});else res.end()}
});
server.listen(PORT,HOST,()=>console.log('System Azizi: http://'+HOST+':'+server.address().port));
