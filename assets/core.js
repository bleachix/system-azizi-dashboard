export const VERSION=2;
export const BUDGET_CUTOFF='2027-01-01';
export const validMonth=v=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v);
export const AREAS=['Karriere','Business','Universität','Finanzen','Fitness','Wissen','Privat'];
export const uid=()=>globalThis.crypto?.randomUUID?.()||'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export const str=(v,max=10000)=>String(v??'').slice(0,max);
export const num=(v,min=0,max=1e12)=>{if(typeof v==='string'&&v.trim()==='')return min;const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):min};
export const cents=v=>{if(v===null||v===undefined||String(v).trim()==='')return 0;const n=Number(v);if(!Number.isFinite(n))throw Error('Ungültiger Geldbetrag.');return Math.round(num(n,-1e10,1e10)*100)};
export const eur=v=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(v/100);
export const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const validDay=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return '';const d=new Date(v+'T12:00:00');return !isNaN(d)&&day(d)===v?v:''};
export function weekStart(date=day()){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()-(d.getDay()+6)%7);return day(d)}
export const period=(task,date=day())=>task.repeat==='daily'?date:task.repeat==='weekly'?weekStart(date):'once';
export const completed=(task,date=day())=>task.done.includes(period(task,date));
export const isDue=(task,date=day())=>!task.archived&&!completed(task,date)&&(!task.due||task.due<=date);
export const taskKey=(task,date=day())=>task.id+':'+period(task,date);
export function emptyState(){return {schema:VERSION,profile:{name:'',baseLevel:1},tasks:[],transactions:[],months:[],expenses:[],budgetItems:[],debts:[],payments:[],portfolio:[],goals:[],notes:[],achievements:[],lifeMap:[],apple:{calendar:[],reminders:[],notes:[],lastSync:''}}}
const list=(v,fn)=>Array.isArray(v)?v.slice(0,10000).filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map(fn):[];
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(v)?v:uid();
const unique=arr=>{const seen=new Set();return arr.map(x=>{if(seen.has(x.id))x.id=uid();seen.add(x.id);return x})};
const one=(v,a,d)=>a.includes(v)?v:d;
const base=x=>({id:id(x.id),title:str(x.title,250)});
const money=x=>Math.round(num(Number(x)||0,-1e12,1e12));
export function normalize(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.schema!==VERSION)throw Error('Unbekanntes Datenformat.');
 const s=emptyState();
 s.profile={name:str(raw.profile?.name,120),baseLevel:Math.floor(num(raw.profile?.baseLevel,1,10000))};
 s.tasks=unique(list(raw.tasks,x=>({...base(x),area:one(x.area,AREAS,'Privat'),due:validDay(x.due),repeat:one(x.repeat,['none','daily','weekly'],'none'),xp:Math.floor(num(x.xp,0,100000)),progress:Math.round(num(x.progress,0,100)),done:[...new Set(Array.isArray(x.done)?x.done.filter(y=>y==='once'||validDay(y)):[])].slice(0,10000),doneAt:Object.fromEntries(Object.entries(x.doneAt&&typeof x.doneAt==='object'?x.doneAt:{}).filter(([k,v])=>(k==='once'||validDay(k))&&validDay(v)).slice(0,10000)),notes:str(x.notes),apple:Boolean(x.apple),calendar:Boolean(x.calendar),priority:one(x.priority,['high','normal','low'],'normal'),planned:validDay(x.planned),estimate:Math.round(num(x.estimate,0,1440)),goalId:str(x.goalId,100),archived:Boolean(x.archived),created:validDay(x.created),earned:Object.fromEntries(Object.entries(x.earned&&typeof x.earned==='object'?x.earned:{}).filter(([k,v])=>k==='once'||validDay(k)).map(([k,v])=>[k,Math.round(num(v,0,100000))])),appleIgnored:Array.isArray(x.appleIgnored)?x.appleIgnored.filter(k=>k==='once'||validDay(k)):[]})));
 for(const t of s.tasks){const valid=k=>t.repeat==='none'?k==='once':Boolean(validDay(k))&&period(t,k)===k;t.done=t.done.filter(valid);t.appleIgnored=[...new Set(t.appleIgnored.filter(valid))];t.doneAt=Object.fromEntries(t.done.filter(k=>t.doneAt[k]).map(k=>[k,t.doneAt[k]]));t.earned=Object.fromEntries(t.done.map(k=>[k,t.earned[k]??t.xp]));if(t.repeat==='none')t.progress=t.done.includes('once')?100:Math.min(t.progress,99)}
 s.transactions=unique(list(raw.transactions,x=>({...base(x),date:validDay(x.date)||day(),amount:money(x.amount),category:str(x.category,100)})));
 s.months=unique(list(raw.months,x=>({...base(x),month:/^\d{4}-(0[1-9]|1[0-2])$/.test(x.month)?x.month:day().slice(0,7),income:money(x.income),fixed:money(x.fixed),variable:money(x.variable),payment:money(x.payment),debt:money(x.debt),xp:Math.round(num(x.xp,0,100000))})));
 s.expenses=unique(list(raw.expenses,x=>({...base(x),amount:Math.max(0,money(x.amount)),amountAfter:x.amountAfter==null?null:Math.max(0,money(x.amountAfter)),category:str(x.category,100).trim(),frequency:one(x.frequency,['monthly','yearly','weekly','once'],'monthly'),active:x.active!==false})));
 s.budgetItems=unique(list(raw.budgetItems,x=>({...base(x),month:validMonth(x.month)?x.month:day().slice(0,7),kind:one(x.kind,['income','variable'],'variable'),category:str(x.category,100).trim(),amount:Math.max(0,money(x.amount))})));
 s.debts=unique(list(raw.debts,x=>({...base(x),original:Math.max(0,money(x.original)),balance:Math.max(0,money(x.balance)),rate:num(x.rate,0,1000),payment:Math.max(0,money(x.payment)),due:validDay(x.due),status:one(x.status,['active','paused','paid'],'active')})));
 s.payments=unique(list(raw.payments,x=>({id:id(x.id),debtId:str(x.debtId,100),date:validDay(x.date)||day(),amount:Math.max(0,money(x.amount)),interest:Math.max(0,money(x.interest)),historical:Boolean(x.historical),label:str(x.label,250)})));
 s.portfolio=unique(list(raw.portfolio,x=>({...base(x),type:str(x.type,100),cost:Math.max(0,money(x.cost)),value:Math.max(0,money(x.value)),quantity:num(x.quantity,0),date:validDay(x.date)})));
 s.goals=unique(list(raw.goals,x=>({...base(x),area:one(x.area,AREAS,'Privat'),target:num(x.target),current:num(x.current),unit:str(x.unit,30),due:validDay(x.due),monthly:num(x.monthly),notes:str(x.notes)})));
 s.notes=unique(list(raw.notes,x=>({...base(x),body:str(x.body,50000),date:validDay(x.date)||day(),kind:one(x.kind,['note','review','strategy'],'note'),apple:Boolean(x.apple)})));
 s.achievements=unique(list(raw.achievements,x=>({...base(x),description:str(x.description),date:validDay(x.date)})));
 s.lifeMap=unique(list(raw.lifeMap,x=>({...base(x),body:str(x.body)})));
 s.apple={lastSync:str(raw.apple?.lastSync,50),calendar:list(raw.apple?.calendar,x=>({title:str(x.title,250),date:validDay(x.date),detail:str(x.detail,1000)})),reminders:list(raw.apple?.reminders,x=>({title:str(x.title,250),date:validDay(x.date),completed:Boolean(x.completed)})),notes:list(raw.apple?.notes,x=>({title:str(x.title,250),body:str(x.body,50000)}))};
 for(const d of s.debts){if(d.balance===0)d.status='paid';else if(d.status==='paid')d.status='active'}
 return s
}
export function migrate(raw){
 if(raw&&raw.state&&raw.meta)return migrate(raw.state);
 if(raw?.schema===VERSION){if(!raw.profile||!Object.keys(emptyState()).filter(k=>Array.isArray(emptyState()[k])).every(k=>k==='budgetItems'&&raw[k]===undefined||Array.isArray(raw[k])))throw Error('Unvollständige V2-Sicherung.');return validateState(raw);}
 if(!raw||typeof raw!=='object'||!['mainQuests','finance','debts','study','expenses','thesis','fitness','business','lifeMap','review','achievements','portfolio','investmentGoals','paymentHistory'].some(k=>Array.isArray(raw[k])))throw Error('Keine gültige System-Azizi-Sicherung.');
 const s=emptyState();s.profile={name:str(raw.profile?.name),baseLevel:Math.floor(num(raw.profile?.level,1,10000))};
 const addTask=(x,area,title,due,notes='')=>{const done=Number(x.progress)===100||['completed','Fertig','Bestanden'].includes(x.status);s.tasks.push({id:uid(),title:str(title),area,due:validDay(due),repeat:'none',xp:num(x.xp),progress:done?100:num(x.progress,0,100),done:done?['once']:[],notes,apple:false,calendar:false})};
 for(const x of list(raw.mainQuests,x=>x))addTask(x,'Privat',x.quest,x.deadline,str(x.reward));
 for(const x of list(raw.study,x=>x))addTask(x,'Universität',x.subject,x.date,str(x.next));
 for(const x of list(raw.thesis,x=>x))addTask(x,'Universität',x.phase,'',str(x.notes));
 for(const x of list(raw.business,x=>x))addTask(x,'Business',x.task,x.deadline);
 for(const x of list(raw.fitness,x=>x))addTask({...x,progress:100},'Fitness',x.workout,'',[x.day,x.duration+' min','Intensität '+x.intensity].join(' · '));
 s.months=list(raw.finance,x=>({id:uid(),title:x.month,month:x.month,income:cents(x.income),fixed:cents(x.fixed),variable:cents(x.variable),payment:cents(x.payment),debt:cents(x.debt),xp:num(x.xp)}));
 s.expenses=list(raw.expenses,x=>({id:uid(),title:[x.category,x.desc].filter(Boolean).join(' · '),category:str(x.category,100),amount:cents(x.amount),frequency:x.frequency==='Jährlich'?'yearly':x.frequency==='Wöchentlich'?'weekly':'monthly',active:true}));
 s.debts=list(raw.debts,x=>({id:uid(),title:x.source,original:cents(x.originalAmount),balance:cents(x.currentAmount),rate:num(x.interestRate),payment:cents(x.monthlyPayment),due:x.nextPayment,status:x.status==='paid'?'paid':x.status==='on-hold'?'paused':'active'}));
 s.payments=list(raw.paymentHistory,x=>({id:uid(),debtId:s.debts.find(d=>d.title===x.source)?.id||'',date:x.date,amount:cents(x.amount),interest:cents(x.interest),label:x.source,historical:true}));
 s.portfolio=list(raw.portfolio,x=>({id:uid(),title:x.name,type:x.type,cost:cents(x.purchasePrice),value:cents(x.currentValue),quantity:num(x.quantity),date:x.purchaseDate}));
 s.goals=list(raw.investmentGoals,x=>({id:uid(),title:x.goal,area:'Finanzen',target:num(x.targetAmount),current:num(x.currentAmount),unit:'€',due:validDay(x.timeframe)||validDay(x.timeframe+'-01'),monthly:num(x.monthlyAmount)}));
 s.notes=list(raw.review,x=>({id:uid(),title:x.question,kind:'review',body:x.answer,date:day()}));if(raw.investmentStrategy)s.notes.push({id:uid(),title:'Investmentstrategie',body:raw.investmentStrategy,date:day(),kind:'strategy'});
 if(raw.profile?.currentQuest||raw.profile?.guild)s.notes.push({id:uid(),title:'Früheres Profil',body:[raw.profile.currentQuest,raw.profile.guild].filter(Boolean).join('\n'),date:day(),kind:'note'});
 s.achievements=list(raw.achievements,x=>({id:uid(),title:x.badge,description:x.desc,date:x.date}));
 s.lifeMap=list(raw.lifeMap,x=>({id:uid(),title:x.period,body:[x.life,x.career,x.finance,x.private,x.mental].filter(Boolean).join('\n')}));
 return validateState(normalize(s))
}
export function xpStats(s){
 const xp=s.tasks.reduce((n,t)=>n+t.done.reduce((sum,k)=>sum+(t.earned?.[k]??t.xp),0),0)+s.months.reduce((n,m)=>n+m.xp,0);
 const start=s.profile.baseLevel;const level=start+Math.floor((Math.sqrt((2*start-1)**2+8*xp/100)-(2*start-1))/2);
 const used=100*(level-start)*(start+level-1)/2,rest=xp-used;
 return {xp,level,rest,needed:level*100,percent:Math.floor(rest/(level*100)*100)}
}
export function toggle(s,id,date=day(),desired){
 const t=s.tasks.find(t=>t.id===id);if(!t||t.archived)throw Error('Quest nicht verfügbar.');
 if(t.repeat!=='none'&&t.due&&date<t.due)throw Error('Diese Quest beginnt erst am '+t.due+'.');
 const k=period(t,date),exists=t.done.includes(k),next=desired??!exists;t.doneAt??={};t.earned??={};t.appleIgnored??=[];
 if(next&&!exists){t.done.push(k);t.doneAt[k]=date;t.earned[k]=t.xp;t.appleIgnored=t.appleIgnored.filter(x=>x!==k)}
 if(!next&&exists){t.done=t.done.filter(x=>x!==k);delete t.doneAt[k];delete t.earned[k];if(t.apple&&!t.appleIgnored.includes(k))t.appleIgnored.push(k)}
 if(t.repeat==='none')t.progress=next?100:Math.min(t.progress,99);return next
}
export function focusTasks(s,date=day()){
 const rank={high:0,normal:1,low:2};
 return s.tasks.filter(t=>!t.archived&&!completed(t,date)&&(!t.due||t.repeat==='none'||t.due<=date)).filter(t=>t.planned&&t.planned<=date||t.due&&t.due<=date||t.repeat!=='none'&&(!t.due||t.due<=date)).sort((a,b)=>Number(Boolean(b.due&&b.due<date&&b.repeat==='none'))-Number(Boolean(a.due&&a.due<date&&a.repeat==='none'))||((a.due&&a.due<date&&b.due&&b.due<date&&a.repeat==='none'&&b.repeat==='none')?a.due.localeCompare(b.due):0)||(rank[a.priority]??1)-(rank[b.priority]??1)||Number(b.planned===date)-Number(a.planned===date)||(a.due||'9999').localeCompare(b.due||'9999')||a.title.localeCompare(b.title))
}
export function weekSummary(s,date=day()){
 const start=weekStart(date);let count=0,xp=0;const byArea={},days={};
 for(const t of s.tasks)for(const k of t.done){const d=t.doneAt?.[k];if(d&&d>=start&&d<=date){count++;xp+=t.earned?.[k]??t.xp;byArea[t.area]=(byArea[t.area]||0)+1;days[d]=(days[d]||0)+1}}
 return {start,count,xp,byArea,days}
}
export function streak(t,date=day()){
 if(t.repeat==='none')return 0;let current=period(t,date),n=0;const step=t.repeat==='daily'?1:7;const prev=d=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()-step);return day(x)};if(!t.done.includes(current))current=prev(current);while(t.done.includes(current)){n++;current=prev(current)}return n
}
export function financeStats(s,date=day()){const month=date.slice(0,7);const tx=s.transactions.filter(x=>x.date.startsWith(month));const pay=s.payments.filter(x=>!x.historical&&x.date.startsWith(month));return {income:tx.reduce((n,x)=>n+Math.max(0,x.amount),0),expenses:tx.reduce((n,x)=>n+Math.max(0,-x.amount),0),debtPayments:pay.reduce((n,x)=>n+x.amount,0),principalPaid:pay.reduce((n,x)=>n+x.amount-x.interest,0),fixed:monthlyBudget(s,month).fixed,debt:s.debts.reduce((n,x)=>n+(x.status==='paid'?0:x.balance),0),interest:Math.round(s.debts.filter(x=>x.status!=='paid').reduce((n,x)=>n+x.balance*x.rate/1200,0)),portfolio:s.portfolio.reduce((n,x)=>n+x.value,0),cost:s.portfolio.reduce((n,x)=>n+x.cost,0)}}
// Planned budgets are separate from posted transactions and legacy month snapshots.
export function monthlyBudget(s,month=day().slice(0,7)){
 if(!validMonth(month))throw Error('Ungültiger Budgetmonat.');
 const after=month>=BUDGET_CUTOFF.slice(0,7),items=(s.budgetItems||[]).filter(x=>x.month===month);
 const fixedRows=s.expenses.map(x=>{
  const factor=({monthly:1,yearly:1/12,weekly:52/12,once:0})[x.frequency]??0;
  const before=x.active?Math.round(x.amount*factor):0,from=x.active?Math.round((x.amountAfter??x.amount)*factor):0;
  return {...x,before,after:from,current:after?from:before}
 });
 const sum=(rows,key)=>rows.reduce((n,x)=>n+x[key],0);
 const incomeRows=items.filter(x=>x.kind==='income'),variableRows=items.filter(x=>x.kind==='variable');
 const income=sum(incomeRows,'amount'),variable=sum(variableRows,'amount'),fixedBefore=sum(fixedRows,'before'),fixedAfter=sum(fixedRows,'after'),fixed=after?fixedAfter:fixedBefore;
 const categories=new Map();
 function add(category,key,amount){const name=category?.trim()||'Ohne Kategorie';const row=categories.get(name)||{name,fixed:0,variable:0,total:0};row[key]+=amount;row.total+=amount;categories.set(name,row)}
 for(const x of fixedRows)if(x.current)add(x.category,'fixed',x.current);
 for(const x of variableRows)add(x.category,'variable',x.amount);
 return {month,after,income,variable,fixedBefore,fixedAfter,fixed,remaining:income-fixed-variable,remainingBefore:income-fixedBefore-variable,remainingAfter:income-fixedAfter-variable,incomeRows,variableRows,fixedRows,categories:[...categories.values()].sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'de'))};
}
export function payoffMonths(balance,payment,rate){if(balance<=0)return 0;if(payment<=0)return null;const r=rate/1200;if(payment<=balance*r)return null;if(r===0)return Math.ceil(balance/payment);const n=Math.ceil(-Math.log1p(-balance*r/payment)/Math.log1p(r));return Number.isFinite(n)?n:null}
export function recordPayment(s,p){const d=s.debts.find(x=>x.id===p.debtId);if(!d||d.status==='paid')throw Error('Aktive oder pausierte Schuld auswählen.');if(p.amount<=0||p.interest<0||p.interest>p.amount||p.amount-p.interest>d.balance)throw Error('Zahlung und Zinsanteil prüfen.');d.balance-=p.amount-p.interest;if(d.balance===0)d.status='paid';s.payments.push({...p,id:uid(),historical:false,label:d.title})}
export function applePlan(s,date=day()){
 return {date,reminders:s.tasks.filter(t=>!t.archived&&t.apple&&!completed(t,date)&&(t.repeat==='none'||!t.due||t.due<=date)).map(t=>({id:taskKey(t,date),title:t.title,due:t.repeat==='none'?t.due||'':date,notes:'System Azizi ['+taskKey(t,date)+']\n'+t.notes})),calendar:s.tasks.filter(t=>!t.archived&&t.calendar&&t.due&&t.repeat==='none'&&!completed(t,date)).map(t=>({id:t.id,title:t.title,date:t.due,notes:'System Azizi ['+t.id+']'})),notes:s.notes.filter(n=>n.apple).map(n=>({id:n.id,title:n.title,body:'System Azizi ['+n.id+']\n'+n.body}))}
}
export function applyApple(s,feedback,date=day()){
 if(!feedback||typeof feedback!=='object')throw Error('Ungültiges Apple-Feedback');validateAppleLists(feedback);
 const before=JSON.stringify(s),items=[...(feedback.completedKeys||[]).map(key=>({key})),...(feedback.completions||[])];let changed=0;
 for(const entry of items){const k=entry?.key;if(typeof k!=='string')continue;const [id,p,...rest]=k.split(':');if(rest.length)continue;const t=s.tasks.find(x=>x.id===id&&x.apple&&!x.archived);if(!t||t.appleIgnored?.includes(p))continue;
  if(t.repeat==='none'&&p!=='once')continue;
  if(t.repeat!=='none'&&(!validDay(p)||p>date||period(t,p)!==p||t.due&&p<period(t,t.due)||t.created&&p<period(t,t.created)))continue;
  if(!t.done.includes(p)){t.done.push(p);t.doneAt??={};t.earned??={};const actual=validDay(entry.date);t.doneAt[p]=actual&&actual<=date&&(p==='once'||actual>=p)?actual:p==='once'?date:p;t.earned[p]=t.xp;if(p==='once')t.progress=100;changed++}
 }
 for(const k of ['calendar','reminders','notes'])if(Array.isArray(feedback[k]))s.apple[k]=feedback[k];
 const result=normalize(s);const modified=JSON.stringify(result)!==before;if(modified)result.apple.lastSync=new Date().toISOString();
 return {state:result,changed,modified}
}
export function calendarICS(s){
 const esc=v=>str(v).replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//System Azizi//Life OS//DE','CALSCALE:GREGORIAN'];
 for(const t of s.tasks.filter(x=>x.calendar&&!x.archived&&x.repeat==='none'&&x.due&&!completed(x))){rows.push('BEGIN:VEVENT','UID:'+t.id+'@system-azizi','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+t.due.replaceAll('-',''),'SUMMARY:'+esc(t.title),'DESCRIPTION:'+esc(t.notes),'END:VEVENT')}
 const fold=line=>{let out='',len=0;for(const c of line){const n=new TextEncoder().encode(c).length;if(len+n>75){out+='\r\n ';len=1}out+=c;len+=n}return out};
 return rows.concat('END:VCALENDAR','').map(fold).join('\r\n')
}
export function validateState(raw){
 if(!raw||raw.schema!==VERSION||typeof raw.profile!=='object'||!raw.profile||Array.isArray(raw.profile))throw Error('Ungültiges Datenformat.');
 const template=emptyState();
 for(const k of Object.keys(template).filter(k=>Array.isArray(template[k]))){
  if(k==='budgetItems'&&raw[k]===undefined)continue;
  if(!Array.isArray(raw[k])||raw[k].length>10000)throw Error('Ungültige Liste: '+k);
  const seen=new Set();for(const x of raw[k]){if(!x||typeof x!=='object'||Array.isArray(x)||typeof x.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(x.id)||seen.has(x.id))throw Error('Ungültiger oder doppelter Datensatz: '+k);seen.add(x.id)}
 }
 const moneyFields={transactions:['amount'],expenses:['amount','amountAfter'],budgetItems:['amount'],debts:['original','balance','payment'],months:['income','fixed','variable','payment','debt'],portfolio:['cost','value'],payments:['amount','interest']};for(const [k,fields] of Object.entries(moneyFields))for(const x of raw[k]||[])for(const f of fields)if(x[f]!==undefined&&!(k==='expenses'&&f==='amountAfter'&&x[f]===null)&&(!Number.isSafeInteger(x[f])||Math.abs(x[f])>1e12||(k!=='transactions'&&x[f]<0)))throw Error('Ungültiger Betrag: '+k+' / '+f);
 for(const d of raw.debts)if(!Number.isSafeInteger(d.balance)||d.balance<0||d.status==='paid'&&d.balance>0)throw Error('Ungültige Restschuld.');
 for(const p of raw.payments)if(!Number.isSafeInteger(p.amount)||!Number.isSafeInteger(p.interest)||p.interest<0||p.amount<p.interest||!p.historical&&!raw.debts.some(d=>d.id===p.debtId))throw Error('Ungültige Zahlung.');
 for(const t of raw.tasks){
  if(!Array.isArray(t.done)||t.done.length>10000||!Number.isFinite(t.xp)||t.xp<0||t.xp>100000)throw Error('Ungültige Quest-Historie.');
  const r=t.repeat||'none';for(const k of t.done){if(r==='none'?k!=='once':!validDay(k)||period(t,k)!==k||k>day()||t.due&&k<period(t,t.due)||t.created&&k<period(t,t.created))throw Error('Ungültige Abschlussperiode: '+k)}
  for(const [k,v] of Object.entries(t.earned||{}))if(!t.done.includes(k)||!Number.isFinite(v)||v<0||v>100000)throw Error('Ungültige XP-Historie.');
  for(const [k,v] of Object.entries(t.doneAt||{}))if(!t.done.includes(k)||!validDay(v)||v>day())throw Error('Ungültiges Abschlussdatum.');
 }
 for(const k of Object.keys(template).filter(k=>Array.isArray(template[k])))for(const x of raw[k]||[]){
  if('title' in x&&(typeof x.title!=='string'||x.title.length>250))throw Error('Ungültiger Titel: '+k);
  for(const f of ['notes','body','description'])if(f in x&&(typeof x[f]!=='string'||x[f].length>(f==='body'&&k==='notes'?50000:10000)))throw Error('Ungültiger Text: '+k);
 }
 for(const x of raw.budgetItems||[])if(!validMonth(x.month)||!['income','variable'].includes(x.kind)||!Number.isSafeInteger(x.amount)||x.amount<0||typeof x.category!=='string'||x.category.length>100)throw Error('Ungültiger Budgeteintrag.');
 if(raw.apple)validateAppleLists(raw.apple);
 return normalize(raw)
}

export function validateAppleLists(data){
 for(const [key,fields] of Object.entries({calendar:['title','date','detail'],reminders:['title','date','completed'],notes:['title','body']})){
  if(!(key in data))continue;const rows=data[key];if(!Array.isArray(rows)||rows.length>10000)throw Error('Ungültige Apple-Liste: '+key);
  for(const row of rows){if(!row||typeof row!=='object'||Array.isArray(row)||typeof row.title!=='string'||row.title.length>250)throw Error('Ungültiger Apple-Eintrag: '+key);
   for(const f of fields)if(f!=='title'&&f in row){if(f==='completed'?typeof row[f]!=='boolean':typeof row[f]!=='string'||(f==='date'?row[f]!==''&&!validDay(row[f]):row[f].length>(f==='body'?50000:1000)))throw Error('Ungültiges Apple-Feld: '+key+'/'+f)}
  }
 }
}

// A realistic plan uses the existing priority ordering, at most three steps,
// and an explicit estimate fallback. Skipped large tasks remain in the queue.
export function planDay(s,budget=60,date=day()){
 const focus=focusTasks(s,date),limit=Math.max(0,Number(budget)||0);let remaining=limit;const selected=[];
 for(const t of focus){const minutes=t.estimate||15;if(selected.length<3&&minutes<=remaining){selected.push({task:t,minutes,assumed:!t.estimate});remaining-=minutes}}
 return {selected,remaining,minutes:limit-remaining,excluded:focus.length-selected.length}
}
