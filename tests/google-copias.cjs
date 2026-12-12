const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),CR=require('../shared/core.js'),H=require('../shared/history.js'),crypto=require('node:crypto');
(async()=>{
// ---------- Cópia diária no Drive ----------
let callback,dados=null,day='2026-12-12',files=[],folders=[],uploads=0,trashed=[];const ls=new Map();
const hash=crypto.createHash('sha256').update('luana@example.com').digest('hex');const nodes={'cr-google-status':{},'cr-google-sheet':{}};
const C={...CR,today:()=>day};
const ctx={CR:C,CRHistory:H,CRGoogleConfig:{clientId:'public',allowedEmailHash:hash,appKey:'t',sheetTitle:'Meu Ritmo'},INSTALLATION_ID:'luana',document:{getElementById:id=>nodes[id]},localStorage:{getItem:k=>ls.has(k)?ls.get(k):null,setItem:(k,v)=>ls.set(k,String(v))},Date,crypto:crypto.webcrypto,TextEncoder,URLSearchParams,console,clearTimeout(){},setTimeout(fn){ctx.queued=fn;return 1},addEventListener(){},confirm:()=>true,
 google:{accounts:{oauth2:{hasGrantedAllScopes:()=>true,initTokenClient:c=>{ctx.cfg=c;callback=c.callback;return{requestAccessToken(){}}}}}},
 CRLocal:{cloudConfirmed(){},mode:'google:123',activateCloud(){return false},backup(){}},
 fetch:async(url,opt={})=>{let data={};const q=url.includes('?')?new URLSearchParams(url.split('?')[1]).get('q')||'':'';
  if(url.includes('userinfo'))data={sub:'123',email:'luana@example.com',email_verified:true};
  else if(url.includes('/upload/drive/v3/files')){uploads++;const body=opt.body;assert.match(opt.headers['Content-Type'],/^multipart\/related; boundary=/);const meta=JSON.parse(body.split('\r\n\r\n')[1].split('\r\n')[0]);const json=JSON.parse(body.split('\r\n\r\n')[2].split('\r\n--')[0]);assert.equal(json.product,'caixa-rapido');assert(CR.restore(JSON.stringify(json),'luana'));const f={id:'c'+uploads,name:meta.name,parent:meta.parents[0]};files.push(f);data={id:f.id,name:f.name};}
  else if(/\/drive\/v3\/files\/[^?]+\?fields=id/.test(url)&&opt.method==='PATCH'){const id=url.split('/files/')[1].split('?')[0];if(JSON.parse(opt.body).trashed){trashed.push(id);files=files.filter(f=>f.id!==id);}data={id};}
  else if(url.includes('/drive/v3/files?fields=id')&&opt.method==='POST'){const f={id:'pasta'+(folders.length+1)};folders.push(f);data=f;}
  else if(url.includes('/drive/v3/files?')){if(q.includes('caixaRapidoCopias'))data={files:folders};else if(q.includes('in parents'))data={files:files.filter(f=>q.includes(f.parent))};else data={files:[{id:'sheet1'}]};}
  else if(url.includes('?fields=sheets'))data={sheets:[{properties:{sheetId:0,title:'Lançamentos'}},{properties:{sheetId:2,title:'_dados'}},{properties:{sheetId:3,title:'Treinos'}}]};
  else if(url.includes(':batchUpdate'))data={replies:[]};
  else if(url.includes(encodeURIComponent('_dados!A1:AB1'))){if(opt.method==='PUT')dados=JSON.parse(opt.body).values[0];else data={values:dados?[dados]:[]};}
  return{ok:true,status:200,json:async()=>data};}};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('shared/google.js','utf8'),ctx);
ctx.CRCloud.connect();assert.equal(ctx.cfg.login_hint,'123','lembra a conta da Luana ao reconectar');await callback({access_token:'fake',expires_in:3600});
const st=n=>({txs:[],recs:[],budgets:{Comida:n}});
ctx.CRCloud.changed(st(100));await ctx.queued();assert.equal(uploads,1,'primeiro salvamento do dia faz a cópia');assert.equal(files[0].name,'meu-ritmo-2026-12-12.json');assert.equal(folders.length,1);assert.match(ctx.CRCloud.copiesUrl,/drive\.google\.com\/drive\/folders\/pasta1$/);
ctx.CRCloud.changed(st(150));await ctx.queued();assert.equal(uploads,1,'mesmo dia não repete');
day='2026-12-13';ctx.CRCloud.changed(st(200));await ctx.queued();assert.equal(uploads,2,'dia seguinte faz outra');assert.equal(folders.length,1,'usa a mesma pasta');
// 31 cópias: a mais antiga vai para a lixeira, as 30 mais novas ficam
for(let i=1;i<=29;i++)files.push({id:'old'+i,name:'meu-ritmo-2026-11-'+String(i).padStart(2,'0')+'.json',parent:'pasta1'});
day='2026-12-14';ctx.CRCloud.changed(st(300));await ctx.queued();assert.equal(files.length,30);assert.deepEqual([...trashed].sort(),['old1','old2']);assert(files.some(f=>f.name==='meu-ritmo-2026-12-14.json'));
// a planilha continua com a versão completa mais nova
assert.equal(H.unpack(dados).state.budgets.Comida,300);
// ---------- Reconectar sem perder o que foi lançado ----------
const store=new Map();let sent=null,asked=0,downloads=0;
function local(){const c={CR,INSTALLATION_ID:'luana',localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,v)},document:{getElementById:()=>null,createElement:()=>({style:{},append(){},click(){}}),head:{append(){}},body:{append(){}}},URL:{createObjectURL:()=>'u',revokeObjectURL(){}},Blob:class{},confirm:()=>{asked++;return false},alert(){},addEventListener(){},location:{},console,setTimeout(){}};c.window=c;c.CRCloud={changed:s=>{sent=s}};vm.createContext(c);vm.runInContext(fs.readFileSync('shared/local.js','utf8'),c);let cur=null;c.CRLocal.bind({get:()=>cur,replace:s=>{cur=s},demo:()=>({})});return c;}
const tx=(id,c)=>({id,type:'out',cents:c,date:'2026-12-12',desc:'T',cat:'Mercado',st:'real'});const S=a=>({txs:a,recs:[],budgets:{},budgetMonths:{}});
const base='caixa-rapido:luana:v1:';const google=S([tx('a',100)]),offline=S([tx('a',100),tx('b',50)]);
store.set(base+'confirmed:123',JSON.stringify(CR.validate(google)));store.set(base+'google:123',JSON.stringify(CR.validate(offline)));
let L=local();let kept=L.CRLocal.activateCloud('123',CR.validate(JSON.parse(JSON.stringify(google))));
assert.equal(kept,true,'planilha não mudou: fica o que foi lançado no aparelho');assert.equal(sent.txs.length,2,'e isso segue para o Google');assert.equal(asked,0,'sem pergunta');
// planilha mudou em outro aparelho e o aparelho também: pergunta como antes
store.set(base+'confirmed:123',JSON.stringify(CR.validate(google)));store.set(base+'google:123',JSON.stringify(CR.validate(offline)));
L=local();assert.throws(()=>L.CRLocal.activateCloud('123',CR.validate(S([tx('a',100),tx('z',9)]))),/cancelada/);assert.equal(asked,1);
// aparelho sem mudanças e planilha nova: carrega a planilha
store.set(base+'confirmed:123',JSON.stringify(CR.validate(google)));store.set(base+'google:123',JSON.stringify(CR.validate(google)));
L=local();sent=null;kept=L.CRLocal.activateCloud('123',CR.validate(S([tx('a',100),tx('z',9)])));assert.equal(kept,false);assert.equal(sent.txs.length,2);assert.equal(sent.txs[1].id,'z');
console.log('Cópia diária e reconexão: 8 fluxos simulados OK (não substituem teste real)');})().catch(e=>{console.error(e);process.exitCode=1});
