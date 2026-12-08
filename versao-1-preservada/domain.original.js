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
 ['in','Vendas','venda vendi'],['in','Salário','salario pagamento'],['in','Recebimentos','recebi pix deposito reembolso']];
const CATS=[...new Set(RULES.map(r=>r[1]))].concat('Sem categoria');
// frases com espaço interno (ex.: "gasolina moto") ficam em listas separadas por vírgula abaixo
const PHRASES={'Transporte':['gasolina moto'],'Saúde':['plano de saude']};
function catFor(desc,type){
 const n=' '+norm(desc)+' ';let best=null,score=0;
 for(const[t,c,w]of RULES){if(t!==type)continue;
  const list=w.split(' ').filter(x=>x).concat(PHRASES[c]||[]);
  for(const k of list){if(n.includes(' '+k+' ')){const s=k.split(' ').length*100+k.length;if(s>score){score=s;best=c}}}}
 return best||'Sem categoria'}
const IN_WORDS=['recebi','recebido','venda','vendi','salario','ganhei','deposito','reembolso'];
function parseEntry(raw,today=todayISO()){
 const err=[];if(!String(raw).trim())return{ok:false,err:['Digite algo, como “mercado 87,90”.']};
 let s=' '+String(raw).trim()+' ',sign=null;
 const sm=s.match(/^\s*([+-])\s*/);if(sm){sign=sm[1]==='+'?'in':'out';s=' '+s.slice(sm[0].length)}
 const ds=[];s=s.replace(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/g,(m,d,mo,y)=>{ds.push([+d,+mo,y]);return' '});
 const ws=[];s=s.replace(/\b(anteontem|ontem|hoje)\b/gi,m=>{ws.push(m.toLowerCase());return' '});
 let date=today;
 if(ds.length+ws.length>1)err.push('Encontrei mais de uma data. Informe só uma.');
 else if(ds.length){const[d,mo,y]=ds[0];const yy=y?(y.length===2?2000+ +y:+y):+today.slice(0,4);
  if(validDate(yy,mo,d))date=`${yy}-${pad(mo)}-${pad(d)}`;else err.push('Data inválida. Use dia/mês, por exemplo 05/11.')}
 else if(ws.length)date=ws[0]==='ontem'?addDays(today,-1):ws[0]==='anteontem'?addDays(today,-2):today;
 s=s.replace(/R\$\s*/gi,' ');
 const ms=[...s.matchAll(NUM)];let cents=0;
 if(!ms.length)err.push('Não encontrei o valor. Exemplo: mercado 87,90.');
 else if(ms.length>1)err.push('Encontrei mais de um valor. Informe só um.');
 else{cents=toCents(ms[0][1],ms[0][2]);if(cents<=0)err.push('O valor precisa ser maior que zero.');
  s=s.slice(0,ms[0].index)+' '+s.slice(ms[0].index+ms[0][0].length)}
 let desc=s.replace(/\s+/g,' ').trim();desc=desc?desc[0].toUpperCase()+desc.slice(1):'Lançamento';
 const n=' '+norm(desc)+' ';
 const type=sign||(IN_WORDS.some(w=>n.includes(' '+w+' '))?'in':'out');
 return{ok:!err.length,err,type,cents,date,desc,cat:catFor(desc,type),confirm:cents>MAX_FREE}}
function moneyOf(str){const m=[...String(str).replace(/R\$\s*/gi,'').matchAll(NUM)];return m.length===1?toCents(m[0][1],m[0][2]):null}
const newId=()=>'t_'+Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const live=(txs,ym)=>txs.filter(t=>!t.undone&&t.date.startsWith(ym));
function totals(txs,ym){const r=live(txs,ym),sum=(st,ty)=>r.filter(t=>t.st===st&&t.type===ty).reduce((a,t)=>a+t.cents,0);
 const inc=sum('real','in'),out=sum('real','out');return{inc,out,bal:inc-out,fin:sum('prev','in'),fout:sum('prev','out')}}
function byCat(txs,ym){const o={};live(txs,ym).filter(t=>t.st==='real'&&t.type==='out').forEach(t=>o[t.cat]=(o[t.cat]||0)+t.cents);return o}
const pct=(a,b)=>b>0?Math.round(a*1000/b)/10:0;
function budgetLevel(spent,limit){if(!(limit>0))return{p:null,lv:'none'};const p=pct(spent,limit);return{p,lv:p>=100?'over':p>=80?'warn':'ok'}}
function ensureForecasts(txs,recs,ym){const have=new Set(txs.map(t=>t.id));
 recs.filter(r=>r.active).forEach(r=>{const id=`p_${r.id}_${ym}`;if(!have.has(id))txs.push({id,type:r.type,cents:r.cents,desc:r.desc,cat:r.cat,date:clampDay(ym,r.day),st:'prev',undone:false,sync:'local',rec:r.id})});return txs}
function weekly(txs,ym){const[y,m]=ym.split('-').map(Number),n=dim(y,m),cuts=[[1,7],[8,14],[15,21],[22,n>28?28:n]];if(n>28)cuts.push([29,n]);
 const r=live(txs,ym).filter(t=>t.st==='real');
 return cuts.map(([a,b])=>{const w=r.filter(t=>{const d=+t.date.slice(8);return d>=a&&d<=b});
  return{l:a===b?String(a):`${a}–${b}`,inc:w.filter(t=>t.type==='in').reduce((x,t)=>x+t.cents,0),out:w.filter(t=>t.type==='out').reduce((x,t)=>x+t.cents,0)}})}
const cell=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return/[";\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
function toCSV(txs){const head=['data','tipo','descricao','categoria','valor_brl','situacao'];
 const rows=[...txs].sort((a,b)=>a.date.localeCompare(b.date)).map(t=>[t.date,t.type==='in'?'entrada':'saida',t.desc,t.cat,(t.cents/100).toFixed(2).replace('.',','),t.undone?'desfeito':t.st==='prev'?'previsto':'realizado'].map(cell).join(';'));
 return '\ufeff'+[head.join(';'),...rows].join('\r\n')}
function seed(today=todayISO()){const ym=today.slice(0,7),d=n=>`${ym}-${pad(n)}`;
 const t=(type,cents,date,desc,cat,x={})=>({id:newId(),type,cents,date,desc,cat,st:'real',undone:false,sync:'local',...x});
 return{txs:[t('in',200000,d(1),'Recebimento de projeto','Recebimentos'),t('out',10000,d(2),'Mercado do mês','Mercado'),t('out',5000,d(5),'Feira','Mercado'),t('out',5000,d(6),'Salão','Beleza'),t('out',4000,d(7),'Cinema','Lazer',{undone:true})],
  recs:[{id:'r1',type:'out',cents:30000,desc:'Plano de saúde',cat:'Saúde',day:31,active:true}],budgets:{Mercado:18000,Beleza:10000,Lazer:15000}}}
if(typeof module!=='undefined')module.exports={brl,norm,parseEntry,moneyOf,catFor,totals,byCat,pct,budgetLevel,ensureForecasts,weekly,toCSV,seed,clampDay,CATS,addDays,cell};
