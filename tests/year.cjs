const a=require('node:assert/strict'),D=require('../src/domain.js');
const tx=(date,cents,desc,cat,type='out',extra={})=>({id:date+desc+cents,type,cents,date,desc,cat,st:'real',undone:false,...extra});
const txs=[tx('2026-01-05',5000,'Gasolina','Transporte'),tx('2026-02-10',6000,'Gasolina moto','Transporte'),tx('2026-02-11',2000,'Uber','Transporte'),
 tx('2026-03-01',9000,'Mercado','Mercado'),tx('2026-03-02',100000,'Salário','Salário','in'),tx('2025-12-30',7000,'Gasolina','Transporte'),
 tx('2026-04-01',3000,'Gasolina','Transporte','out',{undone:true}),tx('2026-12-20',4000,'Gasolina','Transporte','out',{st:'prev'})];
const y=D.yearSummary(txs,2026);
a.equal(y.out,22000);a.equal(y.inc,100000);a.equal(y.cats.Transporte,13000);a.equal(y.months[1].out,8000);a.equal(y.months[11].out,0);
const g=D.yearSearch(txs,2026,'gasolína');
a.equal(g.total,11000);a.equal(g.count,2);a.equal(g.months[0],5000);a.equal(g.items[0].date,'2026-02-10');
a.equal(D.yearSearch(txs,2026,'transporte').total,13000);a.equal(D.yearSearch(txs,2026,'  '),null);
a.equal(D.monthsElapsed(2025,'2026-12-08'),12);a.equal(D.monthsElapsed(2026,'2026-12-08'),12);a.equal(D.monthsElapsed(2026,'2026-03-08'),3);a.equal(D.monthsElapsed(2027,'2026-03-08'),0);
console.log('Visão anual: 15 verificações OK');
