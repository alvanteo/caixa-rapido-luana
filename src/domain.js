if(typeof module!=='undefined')globalThis.CR=require('../shared/core.js');
/* Domínio financeiro puro: sem DOM, sem rede. Dinheiro sempre em centavos inteiros. */
const BRL=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const brl=c=>BRL.format(c/100);
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const pad=n=>String(n).padStart(2,'0');
const todayISO=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
const dim=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
const clampDay=(ym,d)=>{const[y,m]=ym.split('-').map(Number);return ym+'-'+pad(Math.min(d,dim(y,m)))};
const addDays=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const validDate=(y,m,d)=>{const x=new Date(Date.UTC(y,m-1,d));return x.getUTCFullYear()===y&&x.getUTCMonth()===m-1&&x.getUTCDate()===d};
const shiftYm=(ym,n)=>{let[y,m]=ym.split('-').map(Number);m+=n;y+=Math.floor((m-1)/12);m=((m-1)%12+12)%12+1;return y+'-'+pad(m)};
const MAX_FREE=500000; // R$ 5.000 em centavos
const NUM=/(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(?:[,.](\d{1,2}))?(?!\d)/g;
const toCents=(i,f)=>Number(i.replace(/\./g,''))*100+Number((f||'').padEnd(2,'0'));
const RULES=[
 ['out','Mercado','mercado supermercado feira hortifruti acougue'],
 ['out','Beleza','salao cabelo unha manicure barbeiro estetica'],
 ['out','Transporte','gasolina gasolina moto uber onibus combustivel estacionamento moto'],
 ['out','Lazer','role cinema bar show festa viagem'],
 ['out','Alimentação','lanche ifood restaurante padaria pizza cafe'],
 ['out','Moradia','aluguel condominio luz agua internet'],
 ['out','Saúde','farmacia remedio consulta dentista plano de saude'],
 ['out','Assinaturas','netflix spotify assinatura'],
 ['in','Salário','salario'],['in','Freelance','freela freelance job bico projeto venda vendi recebi deposito reembolso renda extra']];
const CATS=[...new Set(RULES.map(r=>r[1]))].concat('Sem categoria');
// frases com espaço interno (ex.: "gasolina moto") ficam em listas separadas por vírgula abaixo
const PHRASES={'Transporte':['gasolina moto'],'Saúde':['plano de saude'],'Salário':['pagamento do trabalho','pagamento do mes']};
function catFor(desc,type){
 const n=' '+norm(desc)+' ';let best=null,score=0;
 for(const[t,c,w]of RULES){if(t!==type)continue;
  const list=w.split(' ').filter(x=>x).concat(PHRASES[c]||[]);
  for(const k of list){if(n.includes(' '+k+' ')){const s=k.split(' ').length*100+k.length;if(s>score){score=s;best=c}}}}
 return best||(type==='in'?'Freelance':'Sem categoria')}
const IN_WORDS=['recebi','recebido','venda','vendi','salario','ganhei','deposito','reembolso'];
function parseEntry(raw,today=todayISO()){return CR.parse(raw,today,typeof S!=='undefined'?S.customRules||[]:[])}
function moneyOf(raw){return CR.money(raw)}
const newId=()=>'t_'+(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36));
const live=(txs,ym)=>txs.filter(t=>!t.undone&&t.date.startsWith(ym));
function totals(txs,ym){const r=live(txs,ym),sum=(st,ty)=>r.filter(t=>t.st===st&&t.type===ty).reduce((a,t)=>a+t.cents,0);
 const inc=sum('real','in'),out=sum('real','out');return{inc,out,bal:inc-out,fin:sum('prev','in'),fout:sum('prev','out')}}
function byPay(txs,ym){const o={};live(txs,ym).filter(t=>t.st==='real'&&t.type==='out').forEach(t=>{const k=t.pay||'';o[k]=(o[k]||0)+t.cents});return o}
function byCat(txs,ym){const o={};live(txs,ym).filter(t=>t.st==='real'&&t.type==='out').forEach(t=>o[t.cat]=(o[t.cat]||0)+t.cents);return o}
const pct=(a,b)=>b>0?Math.round(a*1000/b)/10:0;
function budgetLevel(spent,limit){if(!(limit>0))return{p:null,lv:'none'};const p=pct(spent,limit);return{p,lv:p>=100?'over':p>=80?'warn':'ok'}}
function ensureForecasts(txs,recs,ym){return CR.forecasts(txs,recs,ym)}
function weekly(txs,ym){const[y,m]=ym.split('-').map(Number),n=dim(y,m),cuts=[[1,7],[8,14],[15,21],[22,n>28?28:n]];if(n>28)cuts.push([29,n]);
 const r=live(txs,ym).filter(t=>t.st==='real');
 return cuts.map(([a,b])=>{const w=r.filter(t=>{const d=+t.date.slice(8);return d>=a&&d<=b});
  return{l:a===b?String(a):`${a}–${b}`,inc:w.filter(t=>t.type==='in').reduce((x,t)=>x+t.cents,0),out:w.filter(t=>t.type==='out').reduce((x,t)=>x+t.cents,0)}})}
const cell=CR.cell;
function toCSV(txs){return CR.csv(txs)}
function seed(today=todayISO()){const ym=today.slice(0,7),d=n=>`${ym}-${pad(n)}`;
 const t=(type,cents,date,desc,cat,x={})=>({id:newId(),type,cents,date,desc,cat,st:'real',undone:false,sync:'local',...x});
 return{txs:[t('in',200000,d(1),'Projeto de freela','Freelance'),t('out',10000,d(2),'Mercado do mês','Mercado',{pay:'credito'}),t('out',5000,d(5),'Feira','Mercado',{pay:'pix'}),t('out',5000,d(6),'Salão','Beleza',{pay:'pix'}),t('out',4000,d(7),'Cinema','Lazer',{undone:true,pay:'debito'})],
  recs:[{id:'r1',type:'out',cents:30000,desc:'Plano de saúde',cat:'Saúde',day:31,active:true,pay:'debito'}],budgets:{Mercado:18000,Beleza:10000,Lazer:15000}}}
/* Demonstração com histórico: ano anterior + meses passados, para mostrar a visão anual. */
function seedYear(today=todayISO()){const base=seed(today),[Y,M]=today.slice(0,7).split('-').map(Number),day=+today.slice(8,10);let k=7;const rnd=(a,b)=>{k=(k*9301+49297)%233280;return a+Math.round((b-a)*k/233280)};
 const t=(type,cents,date,desc,cat,pay)=>({id:newId(),type,cents,date,desc,cat,st:'real',undone:false,sync:'local',...(pay?{pay}:{})}),out=[];
 for(let i=14;i>=0;i--){let m=M-i,y=Y;while(m<1){m+=12;y--}const ym=y+'-'+pad(m),cur=i===0,ok=d=>!cur||d<day,D=d=>ym+'-'+pad(d);
  for(const d of [3,10,17,24])if(ok(d))out.push(t('out',rnd(55,95)*100,D(d),'Gasolina','Transporte',d===10?'debito':'credito'));
  if(cur)continue;
  out.push(t('in',rnd(240,260)*1000,D(5),'Salário','Salário'));if(m%2===1)out.push(t('in',rnd(30,90)*1000,D(18),'Freela de design','Freelance'));
  out.push(t('out',rnd(380,520)*100,D(8),'Mercado do mês','Mercado','credito'),t('out',rnd(90,160)*100,D(21),'Feira','Mercado','pix'));
  out.push(t('out',rnd(60,120)*100,D(14),'Salão','Beleza','pix'),t('out',9990,D(10),'Internet','Moradia','debito'));
  if(m%2===0)out.push(t('out',rnd(35,70)*100,D(19),'Lanche no ifood','Alimentação','credito'));
  if(m%3===0)out.push(t('out',rnd(40,90)*100,D(26),'Cinema','Lazer','dinheiro'))}
 base.txs.push(...out);return base}
/* Visão anual: só lançamentos realizados e não desfeitos. */
function yearSummary(txs,year){const y=String(year),months=Array.from({length:12},()=>({inc:0,out:0})),cats={},pays={},incCats={};let inc=0,out=0;
 for(const t of txs){if(t.undone||t.st!=='real'||!t.date.startsWith(y+'-'))continue;const m=+t.date.slice(5,7)-1;if(t.type==='in'){months[m].inc+=t.cents;inc+=t.cents;incCats[t.cat]=(incCats[t.cat]||0)+t.cents}else{months[m].out+=t.cents;out+=t.cents;cats[t.cat]=(cats[t.cat]||0)+t.cents;const k=t.pay||'';pays[k]=(pays[k]||0)+t.cents}}
 return{months,inc,out,cats,pays,incCats}}
function yearSearch(txs,year,q){const y=String(year),n=norm(q);if(!n)return null;const months=Array(12).fill(0);let total=0;const items=[];
 for(const t of txs){if(t.undone||t.st!=='real'||t.type!=='out'||!t.date.startsWith(y+'-'))continue;if(!(' '+norm(t.desc)+' '+norm(t.cat)+' '+norm(t.pay?CR.PAY_LABEL[t.pay]:'')+' ').includes(n))continue;months[+t.date.slice(5,7)-1]+=t.cents;total+=t.cents;items.push(t)}
 items.sort((a,b)=>a.date<b.date?1:-1);return{total,count:items.length,months,items}}
function monthsElapsed(year,today){const y=+String(today).slice(0,4);return +year<y?12:+year>y?0:+String(today).slice(5,7)}
if(typeof module!=='undefined')module.exports={byPay,seedYear,yearSummary,yearSearch,monthsElapsed,brl,norm,parseEntry,moneyOf,catFor,totals,byCat,pct,budgetLevel,ensureForecasts,weekly,toCSV,seed,clampDay,CATS,addDays,cell};
