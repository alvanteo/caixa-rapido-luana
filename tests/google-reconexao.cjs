const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),CR=require('../shared/core.js'),H=require('../shared/history.js'),crypto=require('node:crypto');
(async()=>{
let now=Date.parse('2026-12-12T20:00:00Z'),cfg=null,dados=null,sub='123',puts=0;const ls=new Map(),nodes={'cr-google-status':{},'cr-google-sheet':{}};
class FakeDate extends Date{static now(){return now}}
const hash=crypto.createHash('sha256').update('luana@example.com').digest('hex');
const ctx={CR:{...CR,today:()=>'2026-12-12'},CRHistory:H,CRGoogleConfig:{clientId:'public',allowedEmailHash:hash,appKey:'t',sheetTitle:'Meu Ritmo'},INSTALLATION_ID:'luana',document:{getElementById:id=>nodes[id]},localStorage:{getItem:k=>ls.has(k)?ls.get(k):null,setItem:(k,v)=>ls.set(k,String(v))},Date:FakeDate,crypto:crypto.webcrypto,TextEncoder,URLSearchParams,console,clearTimeout(){},setTimeout(fn){ctx.queued=fn;return 1},addEventListener(){},confirm:()=>{throw Error('não deveria perguntar nada ao reconectar')},
 google:{accounts:{oauth2:{hasGrantedAllScopes:()=>true,initTokenClient:c=>{cfg=c;return{requestAccessToken(o){cfg.opts=o}}}}}},
 CRLocal:{cloudConfirmed(){},mode:'google:123',activateCloud(){return false},backup(){throw Error('não deveria baixar backup ao reconectar')}},
 fetch:async(url,opt={})=>{let data={};const auth=(opt.headers||{}).Authorization||'';
  if(url.includes('userinfo'))data={sub,email:'luana@example.com',email_verified:true};
  else if(url.includes('/upload/drive/v3/files'))data={id:'c1',name:'x'};
  else if(url.includes('/drive/v3/files?fields=id'))data={id:'pasta'};
  else if(url.includes('/drive/v3/files/'))data={id:'x'};
  else if(url.includes('/drive/v3/files?'))data={files:url.includes('caixaRapidoCopias')?[{id:'pasta'}]:url.includes('in+parents')||url.includes('in%20parents')?[]:[{id:'sheet1'}]};
  else if(url.includes('?fields=sheets'))data={sheets:[{properties:{sheetId:0,title:'Lançamentos'}},{properties:{sheetId:2,title:'_dados'}},{properties:{sheetId:3,title:'Treinos'}}]};
  else if(url.includes(':batchUpdate'))data={replies:[]};
  else if(url.includes(encodeURIComponent('_dados!A1:AB1'))){if(opt.method==='PUT'){puts++;dados=JSON.parse(opt.body).values[0];}else data={values:dados?[dados]:[]};}
  ctx.lastAuth=auth;return{ok:true,status:200,json:async()=>data};}};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('shared/google.js','utf8'),ctx);
const C=ctx.CRCloud,st=n=>({txs:[],recs:[],budgets:{Comida:n}}),budget=()=>H.unpack(dados).state.budgets.Comida;
C.connect();await cfg.callback({access_token:'t1',expires_in:3600});assert.equal(C.connected,true);assert.equal(C.expired,false);
C.changed(st(100));await ctx.queued();assert.equal(budget(),100,'salva normalmente com a sessão ativa');
now+=2*3600e3;assert.equal(C.expired,true,'depois de 1 hora a sessão é marcada como vencida');
C.changed(st(200));await ctx.queued();assert.equal(C.failed,true);assert.equal(C.pending,true,'o lançamento fica pendente no aparelho');assert.equal(budget(),100);
cfg=null;C.retry();assert(cfg,'tentar de novo pede um novo acesso ao Google');assert.equal(cfg.login_hint,'123');assert.equal(cfg.opts.prompt,'');
await cfg.callback({access_token:'t2',expires_in:3600});for(let i=0;i<5&&C.pending;i++)await new Promise(r=>setImmediate(r));
assert.equal(C.expired,false);assert.equal(C.failed,false);assert.equal(budget(),200,'o pendente sobe sem perder nada e sem pedir backup');assert.equal(ctx.lastAuth,'Bearer t2');
now+=2*3600e3;C.changed(st(300));await ctx.queued();sub='999';C.retry();await cfg.callback({access_token:'t3',expires_in:3600});
assert.equal(C.expired,true,'outra conta não reabre a sessão');assert.equal(budget(),200);assert.match(C.status,/mesma conta/);
sub='123';C.retry();await cfg.callback({access_token:'t4',expires_in:3600});for(let i=0;i<5&&C.pending;i++)await new Promise(r=>setImmediate(r));assert.equal(budget(),300);
console.log('Reconexão depois de 1 hora: 4 fluxos simulados OK (não substituem teste real)');
})().catch(e=>{console.error(e);process.exit(1)});
