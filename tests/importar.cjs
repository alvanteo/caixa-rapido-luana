const a=require('node:assert/strict'),fs=require('node:fs'),I=require('../shared/importar.js'),D=require('../src/domain.js');
(async()=>{
 a.equal(I.money('R$ 1.234,56'),123456);a.equal(I.money('1,234.56'),123456);a.equal(I.money('15,90'),1590);a.equal(I.money('-50'),-5000);a.equal(I.money('(30,00)'),-3000);a.equal(I.money(22.5),2250);a.equal(I.money('abc'),null);a.equal(I.money('1.500'),150000);a.equal(I.money('1,5'),150);
 a.equal(I.dateOf('05/01/2025'),'2025-01-05');a.equal(I.dateOf('5/1/25'),'2025-01-05');a.equal(I.dateOf('31/02/2025'),null);a.equal(I.dateOf('2025-03-09'),'2025-03-09');a.equal(I.dateOf('12/03','2024'),'2024-03-12');a.equal(I.dateOf(45663),'2025-01-06');
 a.equal(I.monthFromName('Fevereiro 2025'),'2025-02');a.equal(I.monthFromName('jan/24'),'2024-01');a.equal(I.monthFromName('03-2023'),'2023-03');a.equal(I.monthFromName('Planilha1'),null);
 const sheets=await I.readXlsx(fs.readFileSync(__dirname+'/fixtures/planilha-exemplo.xlsx'));a.deepEqual(sheets.map(s=>s.name),['Lançamentos','Fevereiro 2025','Entradas mar 25']);
 const m=I.guess(sheets[0].rows);a.equal(m.header,0);a.deepEqual(m.cols,{date:0,desc:1,cat:2,value:3,pay:4});
 const r=I.records(sheets[0],m);a.equal(r.items.length,5);a.equal(r.skipped.length,1,'linha de total ignorada');a.equal(r.items[0].date,'2025-01-06');a.equal(r.items[0].cents,2250);a.equal(r.items[3].desc,'Lojinha & cia');
 const r2=I.records(sheets[1],I.guess(sheets[1].rows));a.equal(r2.items.length,3);a.ok(r2.items.every(x=>x.date==='2025-02-01'),'mês vem do nome da aba');a.equal(r2.items[1].cents,1590);
 const r3=I.records(sheets[2],I.guess(sheets[2].rows));a.ok(r3.items.every(x=>x.type==='in'&&x.date.startsWith('2025-03')),'aba de entradas');a.equal(r3.items[0].cents,210000);
 const c=I.readCSV('data;descricao;valor;tipo\n01/02/2024;Pizza;45,00;saida\n02/02/2024;"Freela; site";500;entrada\n');const rc=I.records(c[0],I.guess(c[0].rows));a.equal(rc.items.length,2);a.equal(rc.items[1].type,'in');a.equal(rc.items[1].desc,'Freela; site');
 const cl=x=>D.classify(x.desc,x.type);a.equal(cl(r.items[0]).sub,'Açaí');a.equal(cl(r2.items[0]).cat,'Estética');a.equal(cl(r2.items[2]).cat,'Guardado');a.equal(cl(r3.items[1]).sub,'Aula de dança');
 console.log('Importar planilha: 40 verificações OK');
})().catch(e=>{console.error(e);process.exitCode=1});
