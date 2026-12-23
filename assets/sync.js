import {normalize,validateState} from './core.js';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Three-way merge: concurrent edits to different records or task fields merge.
// Debt + payment records are one accounting unit; do not merge inconsistent balances.
export function mergeStates(base,local,remote){
 const b=normalize(base),l=normalize(local),r=normalize(remote),conflicts=[];
 function value(path,b,l,r){if(eq(l,r))return l;if(eq(b,l))return r;if(eq(b,r))return l;conflicts.push(path);return l}
 function record(path,b,l,r){
  if(eq(l,r)||eq(b,l)||eq(b,r))return value(path,b,l,r);
  if(!b||!l||!r)return value(path,b,l,r);
  const out={};
  if(path.startsWith('tasks/')){
   const skip=new Set(['done','doneAt','earned','appleIgnored','progress']);
   for(const k of Object.keys(b))if(!skip.has(k))out[k]=value(path+'/'+k,b[k],l[k],r[k]);
   const periods=new Set([...b.done,...l.done,...r.done,...b.appleIgnored,...l.appleIgnored,...r.appleIgnored]);
   out.done=[];out.doneAt={};out.earned={};out.appleIgnored=[];
   for(const k of periods){
    const snapshot=t=>({done:t.done.includes(k),date:t.doneAt[k]||'',xp:t.earned[k]??null,ignored:t.appleIgnored.includes(k)});
    const bs=snapshot(b),ls=snapshot(l),rs=snapshot(r);
    let v;if(ls.done&&rs.done&&!bs.done&&!ls.ignored&&!rs.ignored&&ls.xp===rs.xp){v={...ls,date:[ls.date,rs.date].filter(Boolean).sort()[0]||''}}else v=value(path+'/Abschluss '+k,bs,ls,rs);
    if(v.done){out.done.push(k);out.earned[k]=v.xp;if(v.date)out.doneAt[k]=v.date}if(v.ignored)out.appleIgnored.push(k)
   }
   out.progress=out.repeat==='none'&&out.done.includes('once')?100:value(path+'/progress',b.progress,l.progress,r.progress);
   if(out.repeat!==b.repeat&&out.done.length)conflicts.push(path+'/Wiederholung');
   return out;
  }
  for(const k of Object.keys(b))out[k]=value(path+'/'+k,b[k],l[k],r[k]);return out;
 }
 function collection(k){const bm=new Map(b[k].map(x=>[x.id,x])),lm=new Map(l[k].map(x=>[x.id,x])),rm=new Map(r[k].map(x=>[x.id,x]));return [...new Set([...lm.keys(),...rm.keys(),...bm.keys()])].map(id=>record(k+'/'+(lm.get(id)?.title||rm.get(id)?.title||id),bm.get(id),lm.get(id),rm.get(id))).filter(Boolean)}
 const out={schema:b.schema,profile:record('Profil',b.profile,l.profile,r.profile)};
 const accounting=value('Schulden und Zahlungen',{debts:b.debts,payments:b.payments},{debts:l.debts,payments:l.payments},{debts:r.debts,payments:r.payments});Object.assign(out,accounting);
 for(const k of ['tasks','transactions','months','expenses','budgetItems','portfolio','goals','notes','achievements','lifeMap'])out[k]=collection(k);
 out.apple=value('Apple-Daten',b.apple,l.apple,r.apple);
 if(conflicts.length)return {conflicts,state:null};
 return {conflicts:[],state:validateState(normalize(out))}
}
