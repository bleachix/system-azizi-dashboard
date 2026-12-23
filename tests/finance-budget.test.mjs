import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,validateState,migrate,monthlyBudget,financeStats} from '../assets/core.js';
import {mergeStates} from '../assets/sync.js';
const income=(month='2027-01')=>({id:'salary'+month,title:'Netto',amount:200000,kind:'income',category:'Gehalt',month});
const variable=(month='2027-01')=>({id:'food'+month,title:'Essen',amount:20000,kind:'variable',category:'Alltag',month});
const fixed=(id,amount,amountAfter,extra={})=>({id,title:id,amount,amountAfter,category:'Alltag',frequency:'monthly',active:true,...extra});
test('budget cutoff, category totals, zero vs unchanged and planned remainder',()=>{
 const s=emptyState();s.expenses=[fixed('Miete',50000,60000),fixed('Abo',1000,null),fixed('Alt',3000,0),fixed('Neu',0,4000),fixed('Jahr',12000,24000,{frequency:'yearly'}),fixed('Pause',9999,9999,{active:false}),fixed('Einmalig',12345,45678,{frequency:'once'})];
 s.budgetItems=[income(),variable(),income('2026-12'),variable('2026-12')];
 s.transactions=[{id:'actual',title:'Essen',amount:-20000,date:'2027-01-03',category:'Alltag'}];
 const dec=monthlyBudget(validateState(s),'2026-12'),jan=monthlyBudget(validateState(s),'2027-01');
 assert.equal(dec.fixed,55000);assert.equal(jan.fixed,67000);assert.equal(jan.remaining,113000);assert.equal(dec.remaining,125000);
 assert.equal(jan.remainingBefore,125000);assert.equal(jan.categories[0].total,87000);
 assert.equal(financeStats(s,'2027-01-05').expenses,20000);
 assert.equal(monthlyBudget(s,'2027-02').income,0);assert.equal(monthlyBudget(s,'2027-02').remaining,-67000);
 assert.throws(()=>monthlyBudget(s,'2027-13'));
});
test('old state and backups without budget fields migrate without losing expenses',()=>{
 const s=emptyState();delete s.budgetItems;s.expenses=[{id:'old',title:'Miete',amount:50000,frequency:'monthly',active:true}];s.months=[{id:'m',month:'2026-12',income:100000,fixed:50000,variable:20000}];
 const r=migrate(s);assert.deepEqual(r.budgetItems,[]);assert.equal(r.expenses[0].amountAfter,null);assert.equal(monthlyBudget(r,'2027-01').fixed,50000);assert.equal(r.months[0].income,100000);
});
test('budget entries and changed fixed amounts survive merge; overlapping changes are conflicts',()=>{
 const b=validateState({...emptyState(),expenses:[fixed('m',50000,null)]});const l=structuredClone(b),r=structuredClone(b);l.budgetItems.push(income());r.expenses[0].amountAfter=65000;
 const merged=mergeStates(b,l,r);assert.deepEqual(merged.conflicts,[]);assert.equal(monthlyBudget(merged.state,'2027-01').remaining,135000);
 const l2=structuredClone(l),r2=structuredClone(l);l2.budgetItems[0].amount=100;r2.budgetItems[0].amount=200;assert.ok(mergeStates(l,l2,r2).conflicts.length);
 assert.throws(()=>validateState({...b,budgetItems:[{...income(),amount:-10}]}));
});
