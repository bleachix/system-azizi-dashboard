export const VERSION=2;
export const AREAS=['Karriere','Business','Universität','Finanzen','Fitness','Wissen','Privat'];
export const uid=()=>globalThis.crypto?.randomUUID?.()||'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export const str=(v,max=10000)=>String(v??'').slice(0,max);
export const num=(v,min=0,max=1e12)=>{if(typeof v==='string'&&v.trim()==='')return min;const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):min};
export const cents=v=>Math.round(num(v,-1e10,1e10)*100);
export const eur=v=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(v/100);
export const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const validDay=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return '';const d=new Date(v+'T12:00:00');return !isNaN(d)&&day(d)===v?v:''};
export function weekStart(date=day()){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()-(d.getDay()+6)%7);return day(d)}
export const period=(task,date=day())=>task.repeat==='daily'?date:task.repeat==='weekly'?weekStart(date):'once';
export const completed=(task,date=day())=>task.done.includes(period(task,date));
export const isDue=(task,date=day())=>!completed(task,date)&&(!task.due||task.due<=date);
export const taskKey=(task,date=day())=>task.id+':'+period(task,date);
export function emptyState(){return {schema:VERSION,profile:{name:'',baseLevel:1},tasks:[],transactions:[],months:[],expenses:[],debts:[],payments:[],portfolio:[],goals:[],notes:[],achievements:[],lifeMap:[],apple:{calendar:[],reminders:[],notes:[],lastSync:''}}}
const list=(v,fn)=>Array.isArray(v)?v.slice(0,10000).filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map(fn):[];
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(v)?v:uid();
const unique=arr=>{const seen=new Set();return arr.map(x=>{if(seen.has(x.id))x.id=uid();seen.add(x.id);return x})};
const one=(v,a,d)=>a.includes(v)?v:d;
const base=x=>({id:id(x.id),title:str(x.title,250)});
const money=x=>Math.round(num(x,-1e12,1e12));
export function normalize(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.schema!==VERSION)throw Error('Unbekanntes Datenformat.');
 const s=emptyState();
 s.profile={name:str(raw.profile?.name,120),baseLevel:Math.floor(num(raw.profile?.baseLevel,1,10000))};
 s.tasks=unique(list(raw.tasks,x=>({...base(x),area:one(x.area,AREAS,'Privat'),due:validDay(x.due),repeat:one(x.repeat,['none','daily','weekly'],'none'),xp:Math.floor(num(x.xp,0,100000)),progress:Math.round(num(x.progress,0,100)),done:[...new Set(Array.isArray(x.done)?x.done.filter(y=>y==='once'||validDay(y)):[])].slice(0,10000),doneAt:Object.fromEntries(Object.entries(x.doneAt&&typeof x.doneAt==='object'?x.doneAt:{}).filter(([k,v])=>(k==='once'||validDay(k))&&validDay(v)).slice(0,10000)),notes:str(x.notes),apple:Boolean(x.apple),calendar:Boolean(x.calendar)})));
 s.transactions=unique(list(raw.transactions,x=>({...base(x),date:validDay(x.date)||day(),amount:money(x.amount),category:str(x.category,100)})));
 s.months=unique(list(raw.months,x=>({...base(x),month:/^\d{4}-(0[1-9]|1[0-2])$/.test(x.month)?x.month:day().slice(0,7),income:money(x.income),fixed:money(x.fixed),variable:money(x.variable),payment:money(x.payment),debt:money(x.debt),xp:Math.round(num(x.xp,0,100000))})));
 s.expenses=unique(list(raw.expenses,x=>({...base(x),amount:Math.max(0,money(x.amount)),frequency:one(x.frequency,['monthly','yearly','weekly','once'],'monthly'),active:x.active!==false})));
 s.debts=unique(list(raw.debts,x=>({...base(x),original:Math.max(0,money(x.original)),balance:Math.max(0,money(x.balance)),rate:num(x.rate,0,1000),payment:Math.max(0,money(x.payment)),due:validDay(x.due),status:one(x.status,['active','paused','paid'],'active')})));
 s.payments=unique(list(raw.payments,x=>({id:id(x.id),debtId:str(x.debtId,100),date:validDay(x.date)||day(),amount:Math.max(0,money(x.amount)),interest:Math.max(0,money(x.interest)),historical:Boolean(x.historical),label:str(x.label,250)})));
 s.portfolio=unique(list(raw.portfolio,x=>({...base(x),type:str(x.type,100),cost:Math.max(0,money(x.cost)),value:Math.max(0,money(x.value)),quantity:num(x.quantity,0),date:validDay(x.date)})));
 s.goals=unique(list(raw.goals,x=>({...base(x),area:one(x.area,AREAS,'Privat'),target:num(x.target),current:num(x.current),unit:str(x.unit,30),due:validDay(x.due),monthly:num(x.monthly),notes:str(x.notes)})));
 s.notes=unique(list(raw.notes,x=>({...base(x),body:str(x.body,50000),date:validDay(x.date)||day(),kind:one(x.kind,['note','review','strategy'],'note'),apple:Boolean(x.apple)})));
 s.achievements=unique(list(raw.achievements,x=>({...base(x),description:str(x.description),date:validDay(x.date)})));
 s.lifeMap=unique(list(raw.lifeMap,x=>({...base(x),body:str(x.body)})));
 s.apple={lastSync:str(raw.apple?.lastSync,50),calendar:list(raw.apple?.calendar,x=>({title:str(x.title,250),date:validDay(x.date),detail:str(x.detail,1000)})),reminders:list(raw.apple?.reminders,x=>({title:str(x.title,250),date:validDay(x.date),completed:Boolean(x.completed)})),notes:list(raw.apple?.notes,x=>({title:str(x.title,250),body:str(x.body,50000)}))};
 return s
}
export function migrate(raw){
 if(raw?.schema===VERSION){if(!raw.profile||!Object.keys(emptyState()).filter(k=>Array.isArray(emptyState()[k])).every(k=>Array.isArray(raw[k])))throw Error('Unvollständige V2-Sicherung.');return normalize(raw);}
 if(!raw||typeof raw!=='object'||!['profile','mainQuests','finance','debts','study'].some(k=>k in raw))throw Error('Keine gültige System-Azizi-Sicherung.');
 const s=emptyState();s.profile={name:str(raw.profile?.name),baseLevel:Math.floor(num(raw.profile?.level,1,10000))};
 const addTask=(x,area,title,due,notes='')=>{const done=Number(x.progress)===100||['completed','Fertig','Bestanden'].includes(x.status);s.tasks.push({id:uid(),title:str(title),area,due:validDay(due),repeat:'none',xp:num(x.xp),progress:done?100:num(x.progress,0,100),done:done?['once']:[],notes,apple:false,calendar:false})};
 for(const x of list(raw.mainQuests,x=>x))addTask(x,'Privat',x.quest,x.deadline,str(x.reward));
 for(const x of list(raw.study,x=>x))addTask(x,'Universität',x.subject,x.date,str(x.next));
 for(const x of list(raw.thesis,x=>x))addTask(x,'Universität',x.phase,'',str(x.notes));
 for(const x of list(raw.business,x=>x))addTask(x,'Business',x.task,x.deadline);
 for(const x of list(raw.fitness,x=>x))addTask({...x,progress:100},'Fitness',x.workout,'',[x.day,x.duration+' min','Intensität '+x.intensity].join(' · '));
 s.months=list(raw.finance,x=>({id:uid(),title:x.month,month:x.month,income:cents(x.income),fixed:cents(x.fixed),variable:cents(x.variable),payment:cents(x.payment),debt:cents(x.debt),xp:num(x.xp)}));
 s.expenses=list(raw.expenses,x=>({id:uid(),title:[x.category,x.desc].filter(Boolean).join(' · '),amount:cents(x.amount),frequency:x.frequency==='Jährlich'?'yearly':x.frequency==='Wöchentlich'?'weekly':'monthly',active:true}));
 s.debts=list(raw.debts,x=>({id:uid(),title:x.source,original:cents(x.originalAmount),balance:cents(x.currentAmount),rate:num(x.interestRate),payment:cents(x.monthlyPayment),due:x.nextPayment,status:x.status==='paid'?'paid':x.status==='on-hold'?'paused':'active'}));
 s.payments=list(raw.paymentHistory,x=>({id:uid(),debtId:s.debts.find(d=>d.title===x.source)?.id||'',date:x.date,amount:cents(x.amount),interest:cents(x.interest),label:x.source,historical:true}));
 s.portfolio=list(raw.portfolio,x=>({id:uid(),title:x.name,type:x.type,cost:cents(x.purchasePrice),value:cents(x.currentValue),quantity:num(x.quantity),date:x.purchaseDate}));
 s.goals=list(raw.investmentGoals,x=>({id:uid(),title:x.goal,area:'Finanzen',target:num(x.targetAmount),current:num(x.currentAmount),unit:'€',due:validDay(x.timeframe)||validDay(x.timeframe+'-01'),monthly:num(x.monthlyAmount)}));
 s.notes=list(raw.review,x=>({id:uid(),title:x.question,kind:'review',body:x.answer,date:day()}));if(raw.investmentStrategy)s.notes.push({id:uid(),title:'Investmentstrategie',body:raw.investmentStrategy,date:day(),kind:'strategy'});
 if(raw.profile?.currentQuest||raw.profile?.guild)s.notes.push({id:uid(),title:'Früheres Profil',body:[raw.profile.currentQuest,raw.profile.guild].filter(Boolean).join('\n'),date:day(),kind:'note'});
 s.achievements=list(raw.achievements,x=>({id:uid(),title:x.badge,description:x.desc,date:x.date}));
 s.lifeMap=list(raw.lifeMap,x=>({id:uid(),title:x.period,body:[x.life,x.career,x.finance,x.private,x.mental].filter(Boolean).join('\n')}));
 return normalize(s)
}
export function xpStats(s){const xp=s.tasks.reduce((n,t)=>n+t.done.length*t.xp,0)+s.months.reduce((n,m)=>n+m.xp,0);let level=s.profile.baseLevel,rest=xp;while(rest>=level*100){rest-=level*100;level++}return {xp,level,rest,needed:level*100,percent:Math.floor(rest/(level*100)*100)}}
export function toggle(s,id,date=day(),desired){const t=s.tasks.find(t=>t.id===id);if(!t)throw Error('Quest nicht gefunden');const k=period(t,date),exists=t.done.includes(k),next=desired??!exists;t.doneAt??={};if(next&&!exists){t.done.push(k);t.doneAt[k]=date}if(!next&&exists){t.done=t.done.filter(x=>x!==k);delete t.doneAt[k]};if(t.repeat==='none')t.progress=next?100:Math.min(t.progress,99);return next}
export function financeStats(s,date=day()){const month=date.slice(0,7);const tx=s.transactions.filter(x=>x.date.startsWith(month));return {income:tx.reduce((n,x)=>n+Math.max(0,x.amount),0),expenses:tx.reduce((n,x)=>n+Math.max(0,-x.amount),0),fixed:Math.round(s.expenses.filter(x=>x.active).reduce((n,x)=>n+x.amount*({monthly:1,yearly:1/12,weekly:52/12,once:0}[x.frequency]),0)),debt:s.debts.reduce((n,x)=>n+(x.status==='paid'?0:x.balance),0),interest:Math.round(s.debts.filter(x=>x.status!=='paid').reduce((n,x)=>n+x.balance*x.rate/1200,0)),portfolio:s.portfolio.reduce((n,x)=>n+x.value,0),cost:s.portfolio.reduce((n,x)=>n+x.cost,0)}}
export function payoffMonths(balance,payment,rate){if(balance<=0)return 0;if(payment<=0)return null;const r=rate/1200;if(payment<=balance*r)return null;if(r===0)return Math.ceil(balance/payment);const n=Math.ceil(-Math.log1p(-balance*r/payment)/Math.log1p(r));return Number.isFinite(n)?n:null}
export function recordPayment(s,p){const d=s.debts.find(x=>x.id===p.debtId);if(!d||d.status==='paid')throw Error('Aktive oder pausierte Schuld auswählen.');if(p.amount<=0||p.interest<0||p.interest>p.amount||p.amount-p.interest>d.balance)throw Error('Zahlung und Zinsanteil prüfen.');d.balance-=p.amount-p.interest;if(d.balance===0)d.status='paid';s.payments.push({...p,id:uid(),historical:false,label:d.title})}
export function applePlan(s,date=day()){return {date,reminders:s.tasks.filter(t=>t.apple&&!completed(t,date)&&(t.repeat==='none'||!t.due||t.due<=date)).map(t=>({id:taskKey(t,date),title:t.title,due:t.repeat==='none'?t.due||'':date,notes:'System Azizi ['+taskKey(t,date)+']\n'+t.notes})),calendar:s.tasks.filter(t=>t.calendar&&t.due&&t.repeat==='none'&&!completed(t,date)).map(t=>({id:t.id,title:t.title,date:t.due,notes:'System Azizi ['+t.id+']'})),notes:s.notes.filter(n=>n.apple).map(n=>({id:n.id,title:n.title,body:'System Azizi ['+n.id+']\n'+n.body}))}}
export function applyApple(s,feedback,date=day()){if(!feedback||typeof feedback!=='object')throw Error('Ungültiges Apple-Feedback');let changed=0;for(const k of Array.isArray(feedback.completedKeys)?feedback.completedKeys:[]){if(typeof k!=='string')continue;const [id,p,...rest]=k.split(':');if(rest.length)continue;const t=s.tasks.find(x=>x.id===id&&x.apple);if(!t)continue;if(t.repeat==='none'&&p!=='once')continue;if(t.repeat!=='none'&&(!validDay(p)||p>date||period(t,p)!==p))continue;if(!t.done.includes(p)){t.done.push(p);t.doneAt??={};t.doneAt[p]=p==='once'?date:p;if(p==='once')t.progress=100;changed++}}
 for(const k of ['calendar','reminders','notes'])if(Array.isArray(feedback[k]))s.apple[k]=feedback[k];s.apple.lastSync=new Date().toISOString();return {state:normalize(s),changed}
}
export function calendarICS(s){const esc=v=>str(v).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//System Azizi//Life OS//DE','CALSCALE:GREGORIAN'];for(const t of s.tasks.filter(x=>x.due&&!completed(x))){rows.push('BEGIN:VEVENT','UID:'+t.id+'@system-azizi','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+t.due.replaceAll('-',''),'SUMMARY:'+esc(t.title),'DESCRIPTION:'+esc(t.notes),'END:VEVENT')}return rows.concat('END:VCALENDAR','').join('\r\n')}
