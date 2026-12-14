if(typeof module!=='undefined')globalThis.CR=require('../shared/core.js');
/* Domínio financeiro puro: sem DOM, sem rede. Dinheiro sempre em centavos inteiros. */
const BRL=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const brl=c=>c<0?'− '+BRL.format(-c/100):BRL.format(c/100);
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
/* Grupos e itens da planilha da Luana. Cada item: [nome, palavras extras separadas por vírgula]. */
const TAX=[
 ['out','Lazer e viagem','lazer,viagem,passeio,ferias viagem',[['Gasolina',''],['Estacionamento',''],['Passagem de ônibus','passagem onibus,rodoviaria'],['Passagem de avião','passagem aviao,aviao,voo,latam,gol,azul linhas'],['Passeio',''],['Hospedagem','hotel,pousada,airbnb,hostel'],['Uber',''],['Alimentação','']]],
 ['out','Estética','estetica,beleza',[['Cílios','extensao de cilios,cilio'],['Depilação','depilacao,laser'],['Cabelo','salao,escova,corte,progressiva,cabeleireira'],['Bronzeamento','bronze'],['Maquiagem','make'],['Sumirê','sumire'],['Massagem/Limpeza de pele','massagem,limpeza de pele']]],
 ['out','Vestuário','vestuario',[['Calçado','calcado,tenis,sapato,sandalia,chinelo,bota'],['Roupa','blusa,calca,vestido,saia,short,shein,renner,riachuelo,cea,zara'],['Semijoias','semijoia,semi joia,semi joias,brinco,colar,anel,pulseira']]],
 ['out','Saúde','saude',[['Exame particular','exame'],['Remédio','remedio,farmacia,drogaria'],['Suplemento academia','suplemento,whey,creatina'],['Dente','dentista'],['Fisioterapia','fisio'],['Psicólogo','psicologo,psicologa,terapia'],['Nutricionista','nutri'],['Jiu-Jitsu','jiu,jiu jitsu,jj,kimono'],['Musculação','academia,musculacao'],['CrossFit','crossfit,cross']]],
 ['out','Comida','comida',[['Pizza',''],['Bolo',''],['Cachorro-quente','cachorro quente,hot dog,dogao'],['Pastel',''],['Fast food','mcdonalds,mc donalds,bk,burger king,subway,kfc'],['Padaria','pao'],['Cafeteria','cafe,starbucks'],['Comida japonesa','japonesa,japa,sushi,temaki'],['Lanche','hamburguer,hamburger,ifood'],['Barzinho','bar,boteco'],['Açaí','acai'],['Restaurante','almoco,jantar'],['Supermercado','mercado,feira,hortifruti,atacadao,assai'],['Sorvete',''],['Doce/Sobremesa','doce,sobremesa,chocolate,brigadeiro']]],
 ['out','Festa/Evento/Balada','festa,evento,balada,show,role,night',[['Pagode',''],['Laroc/AME/Folk','laroc,ame,folk'],['Porks',''],['Busca Vida','busca vida'],['Mirage',''],['Rodeio',''],['Bebida','cerveja,drink,vodka,energetico'],['Gasolina',''],['Pedágio','pedagio'],['Estacionamento',''],['Alimentação',''],['Uber','']]],
 ['out','Moto','moto',[['Gasolina','combustivel,posto'],['Seguro',''],['Reparo','conserto,mecanico'],['Manutenção','manutencao,revisao,oleo,troca de oleo,pneu'],['Lavagem','lava jato,lavajato'],['Parcela','parcela moto,prestacao moto'],['Licenciamento','ipva,detran']]],
 ['out','Cursos/Conhecimento','curso,cursos,conhecimento',[['FitDance','fit dance'],['Cursos online','curso online,udemy,hotmart'],['Livro','livros']]],
 ['out','Faculdade','faculdade',[['Mensalidade','mensalidade faculdade'],['Material escolar','material,xerox,apostila']]],
 ['out','Uber','',[['Trajeto aula','uber aula,uber faculdade,99 aula'],['Trajeto pessoal','uber,99,99pop,taxi']]],
 ['out','Celular','celular',[['Película','pelicula'],['Capinha','capa celular'],['Armazenamento iCloud','icloud']]],
 ['out','Espiritualidade','espiritualidade',[['Benzer','benzedeira,benzimento']]],
 ['out','Momentos','momentos',[['Cinema','filme,ingresso cinema'],['Presente','presentes,lembrancinha']]],
 ['out','Família','familia',[['Fisioterapia da mãe','fisioterapia mae,fisio mae'],['Colchão da mãe','colchao mae,colchao'],['Tosa do cachorro','tosa,banho e tosa,pet shop,petshop,racao,veterinario']]],
 ['out','Contas fixas','conta,contas,boleto',[['Vivo','conta vivo'],['Nubank','fatura nubank,fatura'],['Água','agua,conta de agua'],['IPTU','']]],
 ['out','Casa e datas','casa',[['Aniversário','aniversario'],['Decoração','decoracao,decor'],['Utensílios','utensilio,panela']]],
 ['out','Guardado','guardado,guardei,investimento,investi,poupanca',[['Tesouro Direto','tesouro,aplicacao']]],
 ['in','Salário','salario,pagamento do trabalho,pagamento do mes',[['Dia 15','salario 15,salario dia 15,adiantamento,vale'],['Dia 30','salario 30,salario dia 30']]],
 ['in','Renda extra','renda extra,extra,freela,freelance,bico,venda,vendi,lucro,lucros',[['Lucro cerveja','cerveja,lucro cerveja'],['Aula de dança','aula de danca,danca,aula'],['Comissão doce','comissao doce,comissao,doce,doces']]],
 ['in','Reembolsos','reembolso,devolucao,estorno',[['Cartão de crédito','reembolso cartao,reembolso cc,estorno'],['Consultas','reembolso consulta,reembolso consultas,consulta']]],
 ['in','Férias e 13º','',[['Férias','ferias'],['13º','13,13o,decimo terceiro,13 salario']]]];
const ORG='Para organizar',SAVE='Guardado';
/* Item que existe em vários grupos: grupo padrão quando nada no texto decide. */
const AMBIG_DEFAULT={gasolina:'Moto',estacionamento:'Lazer e viagem',alimentacao:'Lazer e viagem',uber:'Uber'};
let TAXX=[];// itens e grupos que ela criou: [type,group,item]
function taxSetCustom(list){TAXX=Array.isArray(list)?list.filter(x=>Array.isArray(x)&&x.length===3):[]}
function groups(type){const out=[];for(const g of TAX)if(g[0]===type&&!out.includes(g[1]))out.push(g[1]);for(const x of TAXX)if(x[0]===type&&!out.includes(x[1]))out.push(x[1]);return out}
function itemsOf(group){const g=TAX.find(x=>x[1]===group),l=g?g[3].map(i=>i[0]):[];for(const x of TAXX)if(x[1]===group&&x[2]&&!l.includes(x[2]))l.push(x[2]);return l}
function typeOfGroup(group){const g=TAX.find(x=>x[1]===group);if(g)return g[0];const c=TAXX.find(x=>x[1]===group);return c?c[0]:'out'}
let KEYS=null;
function keys(){if(KEYS&&KEYS.n===TAXX.length)return KEYS.l;const l=[];
 for(const[t,g,gk,items]of TAX){for(const w of gk.split(',').map(norm).filter(Boolean))l.push({t,g,i:'',k:w,grp:true});
  for(const[name,extra]of items)for(const w of [name,...extra.split(',')].map(norm).filter(Boolean))l.push({t,g,i:name,k:w})}
 for(const[t,g,i]of TAXX){if(i)l.push({t,g,i,k:norm(i)});l.push({t,g,i:'',k:norm(g),grp:true})}
 KEYS={n:TAXX.length,l};return l}
const has=(n,k)=>n.includes(' '+k+' ');
const learnKey=desc=>norm(String(desc).replace(/[\d.,]+/g,' ')).split(' ').filter(w=>w.length>1).slice(0,4).join(' ');
/* Decide grupo e item. learned: {chave:[grupo,item]} vindo das correções dela. */
function classify(desc,type,learned={}){const n=' '+norm(desc)+' ',lk=learnKey(desc);
 const L=learned||{},hit=(g,i,sure,alts=[])=>({cat:g,sub:i||'',sure,alts:alts.filter(x=>x!==g)});
 if(lk&&L[lk]&&typeOfGroup(L[lk][0])===type)return hit(L[lk][0],L[lk][1],true);
 const found=keys().filter(x=>x.t===type&&has(n,x.k));
 if(!found.length){for(const[k,v]of Object.entries(L))if(k&&has(n,k)&&typeOfGroup(v[0])===type)return hit(v[0],v[1],true);return hit(ORG,'',false)}
 const best=Math.max(...found.map(x=>x.k.length));
 const items=found.filter(x=>!x.grp&&x.k.length===best),gs=found.filter(x=>x.grp);
 if(!items.length){const it=found.filter(x=>!x.grp).sort((a,b)=>b.k.length-a.k.length);if(!it.length){const g=gs.sort((a,b)=>b.k.length-a.k.length)[0];return hit(g.g,'',true)}return pick(it.filter(x=>x.k.length===it[0].k.length),gs,L)}
 return pick(items,gs,L)}
function pick(items,gs,L){const cands=[...new Set(items.map(x=>x.g))];
 if(cands.length===1)return{cat:cands[0],sub:items[0].i,sure:true,alts:[]};
 const byGroup=gs.find(x=>cands.includes(x.g));const name=items[0].i,key=norm(name);
 if(byGroup){const it=items.find(x=>x.g===byGroup.g);return{cat:byGroup.g,sub:it.i,sure:true,alts:cands.filter(c=>c!==byGroup.g)}}
 const learned=L['@'+key],def=learned&&cands.includes(learned[0])?learned[0]:AMBIG_DEFAULT[key]&&cands.includes(AMBIG_DEFAULT[key])?AMBIG_DEFAULT[key]:cands[0];
 const it=items.find(x=>x.g===def);return{cat:def,sub:it.i,sure:false,alts:cands.filter(c=>c!==def)}}
/* Guarda a escolha dela: o mesmo texto vai para o mesmo lugar na próxima vez. */
function learn(learned,desc,cat,sub){const k=learnKey(desc);if(!k||cat===ORG)return learned;learned[k]=[cat,sub||''];const n=' '+k+' ';
 for(const x of keys())if(!x.grp&&x.i===sub&&has(n,x.k)&&TAX.filter(g=>g[3].some(i=>i[0]===sub)).length>1)learned['@'+norm(sub)]=[cat,sub];
 return learned}
/* Categorias antigas (versão 1) para os grupos novos. */
const OLD={Mercado:['Comida','Supermercado'],Beleza:['Estética',''],Transporte:['Moto','Gasolina'],Lazer:['Lazer e viagem',''],'Alimentação':['Comida',''],Moradia:['Contas fixas',''],'Saúde':['Saúde',''],Assinaturas:['Contas fixas',''],'Sem categoria':[ORG,''],Freelance:['Renda extra',''],'Parcela/Financiamento':['Moto','Parcela'],Contas:['Contas fixas','']};
function migrateCat(t){const known=groups(t.type).includes(t.cat)||t.cat===ORG;if(known)return false;const c=classify(t.desc,t.type);if(c.cat!==ORG){t.cat=c.cat;t.sub=c.sub}else if(OLD[t.cat]){const o=OLD[t.cat];t.cat=o[0];t.sub=o[1]}else{t.cat=ORG;t.sub=''}if(!t.sub)delete t.sub;return true}
const CATS=[...groups('out'),...groups('in'),ORG];
function catFor(desc,type){return classify(desc,type).cat}

const IN_WORDS=['recebi','recebido','venda','vendi','salario','ganhei','deposito','reembolso'];
function parseEntry(raw,today=todayISO(),learned=(typeof S!=='undefined'&&S.learn)||{}){const r=CR.parse(raw,today,[]);if(!r.ok)return r;
 const n=' '+norm(r.desc)+' ';if(!/^\s*[+-]/.test(String(raw))&&/ (lucro|comissao|decimo terceiro|ferias recebid[ao]s?) /.test(n))r.type='in';
 const c=classify(r.desc,r.type,learned);if(c.cat==='Salário'&&!c.sub)c.sub=+r.date.slice(8)<=20?'Dia 15':'Dia 30';r.cat=c.cat;r.sub=c.sub;r.sure=c.sure;r.alts=c.alts;return r}
function moneyOf(raw){return CR.money(raw)}
const newId=()=>'t_'+(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36));
const live=(txs,ym)=>txs.filter(t=>!t.undone&&t.date.startsWith(ym));
function totals(txs,ym){const r=live(txs,ym),sum=(st,ty,f=()=>true)=>r.filter(t=>t.st===st&&t.type===ty&&f(t)).reduce((a,t)=>a+t.cents,0),sv=t=>t.cat===SAVE,ns=t=>t.cat!==SAVE;
 const inc=sum('real','in'),out=sum('real','out',ns),save=sum('real','out',sv);return{inc,out,save,bal:inc-out-save,fin:sum('prev','in'),fout:sum('prev','out')}}
function byPay(txs,ym){const o={};live(txs,ym).filter(t=>t.st==='real'&&t.type==='out'&&t.cat!==SAVE).forEach(t=>{const k=t.pay||'';o[k]=(o[k]||0)+t.cents});return o}
function byCat(txs,ym){const o={};live(txs,ym).filter(t=>t.st==='real'&&t.type==='out'&&t.cat!==SAVE).forEach(t=>o[t.cat]=(o[t.cat]||0)+t.cents);return o}
const pct=(a,b)=>b>0?Math.round(a*1000/b)/10:0;
function budgetLevel(spent,limit){if(!(limit>0))return{p:null,lv:'none'};const p=pct(spent,limit);return{p,lv:p>=100?'over':p>=80?'warn':'ok'}}
function ensureForecasts(txs,recs,ym){return CR.forecasts(txs,recs,ym)}
function weekly(txs,ym){const[y,m]=ym.split('-').map(Number),n=dim(y,m),cuts=[[1,7],[8,14],[15,21],[22,n>28?28:n]];if(n>28)cuts.push([29,n]);
 const r=live(txs,ym).filter(t=>t.st==='real');
 return cuts.map(([a,b])=>{const w=r.filter(t=>{const d=+t.date.slice(8);return d>=a&&d<=b});
  return{l:a===b?String(a):`${a}–${b}`,inc:w.filter(t=>t.type==='in').reduce((x,t)=>x+t.cents,0),out:w.filter(t=>t.type==='out'&&t.cat!==SAVE).reduce((x,t)=>x+t.cents,0)}})}
const cell=CR.cell;
function toCSV(txs){return CR.csv(txs)}
function seed(today=todayISO()){const ym=today.slice(0,7),d=n=>`${ym}-${pad(n)}`;
 const t=(type,cents,date,desc,cat,sub,x={})=>({id:newId(),type,cents,date,desc,cat,...(sub?{sub}:{}),st:'real',undone:false,sync:'local',...x});
 return{txs:[t('in',200000,d(1),'Aula de dança','Renda extra','Aula de dança'),t('out',10000,d(2),'Mercado do mês','Comida','Supermercado',{pay:'credito'}),t('out',5000,d(5),'Feira','Comida','Supermercado',{pay:'pix'}),t('out',5000,d(6),'Cílios','Estética','Cílios',{pay:'pix'}),t('out',4000,d(7),'Cinema','Momentos','Cinema',{undone:true,pay:'debito'})],
  recs:[{id:'r1',type:'out',cents:30000,desc:'Vivo',cat:'Contas fixas',sub:'Vivo',day:31,active:true,pay:'debito'}],budgets:{Comida:18000,'Estética':10000,Momentos:15000}}}
/* Demonstração com histórico: ano anterior + meses passados, para mostrar a visão anual. */
function seedYear(today=todayISO()){const base=seed(today),[Y,M]=today.slice(0,7).split('-').map(Number),day=+today.slice(8,10);let k=7;const rnd=(a,b)=>{k=(k*9301+49297)%233280;return a+Math.round((b-a)*k/233280)};
 const t=(type,cents,date,desc,cat,sub,pay)=>({id:newId(),type,cents,date,desc,cat,...(sub?{sub}:{}),st:'real',undone:false,sync:'local',...(pay?{pay}:{})}),out=[];
 for(let i=14;i>=0;i--){let m=M-i,y=Y;while(m<1){m+=12;y--}const ym=y+'-'+pad(m),cur=i===0,ok=d=>!cur||d<day,D=d=>ym+'-'+pad(d);
  for(const d of [3,10,17,24])if(ok(d))out.push(t('out',rnd(35,60)*100,D(d),'Gasolina','Moto','Gasolina',d===10?'debito':'credito'));
  if(cur)continue;
  out.push(t('in',rnd(200,220)*1000,D(15),'Salário dia 15','Salário','Dia 15'),t('in',rnd(200,220)*1000,D(28),'Salário dia 30','Salário','Dia 30'));if(m%2===1)out.push(t('in',rnd(30,60)*1000,D(18),'Lucro cerveja','Renda extra','Lucro cerveja'));
  out.push(t('out',rnd(380,520)*100,D(8),'Supermercado','Comida','Supermercado','credito'),t('out',rnd(18,30)*100,D(21),'Açaí','Comida','Açaí','pix'));
  out.push(t('out',rnd(100,160)*100,D(14),'Cílios','Estética','Cílios','pix'),t('out',6990,D(10),'Vivo','Contas fixas','Vivo','debito'),t('out',20000,D(16),'Tesouro Direto','Guardado','Tesouro Direto','pix'));
  if(m%2===0)out.push(t('out',rnd(80,200)*100,D(19),'Pagode','Festa/Evento/Balada','Pagode','credito'));
  if(m===6)out.push(t('out',78000,D(12),'Seguro da moto','Moto','Seguro','credito'),t('out',34000,D(13),'Licenciamento','Moto','Licenciamento','pix'));
  if(m%3===0)out.push(t('out',rnd(40,90)*100,D(26),'Cinema','Momentos','Cinema','dinheiro'))}
 base.txs.push(...out);return base}
/* Visão anual: só lançamentos realizados e não desfeitos. Guardado fica fora dos gastos. */
function yearSummary(txs,year){const y=String(year),months=Array.from({length:12},()=>({inc:0,out:0})),cats={},pays={},incCats={},subs={};let inc=0,out=0,save=0;
 for(const t of txs){if(t.undone||t.st!=='real'||!t.date.startsWith(y+'-'))continue;const m=+t.date.slice(5,7)-1;const sk=t.cat+'|'+(t.sub||'');subs[sk]=(subs[sk]||0)+t.cents;if(t.type==='out'&&t.cat===SAVE){save+=t.cents;continue}if(t.type==='in'){months[m].inc+=t.cents;inc+=t.cents;incCats[t.cat]=(incCats[t.cat]||0)+t.cents}else{months[m].out+=t.cents;out+=t.cents;cats[t.cat]=(cats[t.cat]||0)+t.cents;const k=t.pay||'';pays[k]=(pays[k]||0)+t.cents}}
 return{months,inc,out,save,cats,pays,incCats,subs}}
/* Itens de um grupo no ano, do maior para o menor. */
function yearItems(y,group){return Object.entries(y.subs).filter(([k])=>k.split('|')[0]===group).map(([k,v])=>[k.split('|')[1]||'Sem item',v]).sort((a,b)=>b[1]-a[1])}
function yearSearch(txs,year,q){const y=String(year),n=norm(q);if(!n)return null;const months=Array(12).fill(0);let total=0;const items=[];const g=[...groups('out'),ORG].find(x=>norm(x)===n);
 for(const t of txs){if(t.undone||t.st!=='real'||t.type!=='out'||!t.date.startsWith(y+'-'))continue;if(g){if(t.cat!==g)continue}else if(!(' '+norm(t.desc)+' '+norm(t.cat)+' '+norm(t.sub||'')+' '+norm(t.pay?CR.PAY_LABEL[t.pay]:'')+' ').includes(n))continue;months[+t.date.slice(5,7)-1]+=t.cents;total+=t.cents;items.push(t)}
 items.sort((a,b)=>a.date<b.date?1:-1);return{total,count:items.length,months,items,group:g||''}}
function monthsElapsed(year,today){const y=+String(today).slice(0,4);return +year<y?12:+year>y?0:+String(today).slice(5,7)}
/* ---------- Treinos ---------- */
const KINDS={mus:'Musculação',jj:'Jiu-Jitsu',cond:'Condicionamento'};
function weekStart(iso){const d=new Date(iso+'T12:00:00Z'),w=(d.getUTCDay()+6)%7;return addDays(iso,-w)}
function seedTrain(){const w=(id,kind,name,group,note,items,x={})=>({id,kind,name,group,note,items,rest:0,dur:0,...x});
 return{lib:[
  w('w_tabata','cond','3x4 Tabatas × Módulos','Aquecimento','Módulo: Queda',['Sprawl + flexão de braço','L-sit + queda lateral','Queda + emborcada alternada','Prancha braço estendido + flexão de braço'],{dur:20}),
  w('w_sup1','mus','Superior · Treino 1','Superior','Costas, bíceps e abdômen',['3x12 Puxada romana aberta','3x12 Remada máquina neutra','3x12 Remada unilateral halter','3x15 Pulldown + facepull','3x12 Rosca inversa + rosca direta'],{rest:45}),
  w('w_inf1','mus','Inferior · Treino 1','Inferior','Quadríceps',['2x20 / 2x10 / 1x8 Cadeira extensora','4x12 Agachamento livre barra + afundo livre alternado','4x15 Leg press horizontal unilateral + panturrilha','3x15 Adução máquina','4x10 Stiff unilateral'],{rest:45}),
  w('w_ombro','mus','Ombro','Superior','Modelo: complete com seus exercícios',[]),
  w('w_braco','mus','Braço','Superior','Modelo: complete com seus exercícios',[]),
  w('w_perna','mus','Perna e glúteo','Inferior','Modelo: complete com seus exercícios',[]),
  w('w_abs','mus','Abdômen','Core','Modelo: complete com seus exercícios',[]),
  w('jj_queda','jj','Jiu-Jitsu · Queda','Queda','',[],{warm:'w_tabata'}),
  w('jj_costas','jj','Jiu-Jitsu · Costas','Costas','',[]),
  w('jj_raspagem','jj','Jiu-Jitsu · Raspagem','Raspagem','',[]),
  w('jj_passagem','jj','Jiu-Jitsu · Passagem','Passagem','',[])],
  week:{},checks:{},done:{},module:{}}}
function trainOk(t){if(!t||typeof t!=='object'||!Array.isArray(t.lib)||t.lib.length>300)return false;for(const w of t.lib)if(!w||typeof w.id!=='string'||!KINDS[w.kind]||typeof w.name!=='string'||!Array.isArray(w.items)||w.items.length>80)return false;return['week','checks','done','module'].every(k=>t[k]&&typeof t[k]==='object')}
/* Resumo do mês: dias treinados, contagem por treino e semanas seguidas com treino. */
function trainMonth(t,ym,today=todayISO()){const days={},by={};let n=0;
 for(const[d,ids]of Object.entries(t.done||{})){if(!d.startsWith(ym)||!ids.length)continue;days[d]=ids.length;n+=ids.length;for(const id of ids){const w=t.lib.find(x=>x.id===id);const k=w?(w.kind==='jj'?'Jiu-Jitsu':w.group||w.name):'Outro';by[k]=(by[k]||0)+1}}
 let streak=0,ws=weekStart(today);const trained=ws0=>Object.entries(t.done||{}).some(([d,ids])=>ids.length&&d>=ws0&&d<=addDays(ws0,6));
 if(!trained(ws))ws=addDays(ws,-7);while(trained(ws)&&streak<520){streak++;ws=addDays(ws,-7)}
 return{days,by,count:n,streak}}
const EXPORTS={byPay,seedYear,yearSummary,yearSearch,yearItems,monthsElapsed,brl,norm,parseEntry,moneyOf,catFor,classify,learn,learnKey,migrateCat,groups,itemsOf,typeOfGroup,taxSetCustom,TAX,ORG,SAVE,totals,byCat,pct,budgetLevel,ensureForecasts,weekly,toCSV,seed,clampDay,CATS,addDays,cell,KINDS,weekStart,seedTrain,trainOk,trainMonth};
if(typeof module!=='undefined')module.exports=EXPORTS;
