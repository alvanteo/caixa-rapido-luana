/* Conta de teste: entra com a planilha própria, nunca leva os dados do aparelho e mostra o próprio nome. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),CR=require('../shared/core.js'),H=require('../shared/history.js'),crypto=require('node:crypto');
const sha=t=>crypto.createHash('sha256').update(t).digest('hex');
async function run(email,sub){
 let cfg=null,dados=null,created=null,queries=[],uploaded=false;const ls=new Map(),nodes={'cr-google-status':{},'cr-google-sheet':{}};
 const local={txs:[{id:'a_1',type:'out',cents:100,date:'2026-11-11',desc:'dado da Luana',cat:'Mercado',st:'real'}],recs:[],budgets:{}};
 const ctx={CR:{...CR,today:()=>'2026-12-12'},CRHistory:H,
  CRGoogleConfig:{clientId:'public',allowedEmailHash:sha('luana@example.com'),appKey:'t',sheetTitle:'Meu Ritmo — Luana',ownerName:'Luana',testers:[{emailHash:sha('tester@example.com'),nome:'Anderson'}]},
  INSTALLATION_ID:'luana',document:{getElementById:id=>nodes[id]},localStorage:{getItem:k=>ls.has(k)?ls.get(k):null,setItem:(k,v)=>ls.set(k,String(v)),removeItem:k=>ls.delete(k)},
  setTimeout:(f)=>{ctx.queued=async()=>{await f();};return 1},clearTimeout(){},crypto:globalThis.crypto,TextEncoder,URLSearchParams,addEventListener(){},confirm:()=>true,
  google:{accounts:{oauth2:{hasGrantedAllScopes:()=>true,initTokenClient:c=>{cfg=c;return{requestAccessToken(){}}}}}},
  CRLocal:{mode:'personal',current:()=>JSON.parse(JSON.stringify(local)),cloudConfirmed(){},activateCloud(s,state){ctx.activated={s,state};return false},backup(){}},
  fetch:async(url,opt={})=>{let data={};
   if(url.includes('userinfo'))data={sub,email,email_verified:true};
   else if(url==='https://sheets.googleapis.com/v4/spreadsheets'&&opt.method==='POST'){created=JSON.parse(opt.body);data={spreadsheetId:'novo'};}
   else if(url.includes('/drive/v3/files?')&&!url.includes('fields=id')){queries.push(decodeURIComponent(url));data={files:[]};}
   else if(url.includes('/drive/v3/files'))data={id:'x'};
   else if(url.includes('?fields=sheets'))data={sheets:[{properties:{sheetId:0,title:'Lançamentos'}},{properties:{sheetId:2,title:'_dados'}},{properties:{sheetId:3,title:'Treinos'}}]};
   else if(url.includes(':batchUpdate'))data={replies:[]};
   else if(url.includes(encodeURIComponent('_dados!A1:AB1'))){if(opt.method==='PUT'){uploaded=true;dados=JSON.parse(opt.body).values[0];}else data={values:dados?[dados]:[]};}
   return{ok:true,status:200,json:async()=>data};}};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('shared/google.js','utf8'),ctx);
 const C=ctx.CRCloud;C.connect();await cfg.callback({access_token:'t1',expires_in:3600});
 return{C,ctx,ls,created,queries,uploaded};}
(async()=>{
 const t=await run('Tester@Example.com','777');
 assert.equal(t.C.connected,true,'a conta de teste entra');assert.equal(t.C.teste,true);assert.equal(t.C.nome,'Anderson');
 assert.equal(t.uploaded,false,'a conta de teste nunca leva os dados que estavam no aparelho');
 assert.equal(t.ctx.activated.state.txs.length,0,'a conta de teste começa vazia');assert.equal(t.ctx.activated.s,'777');
 assert.equal(t.created&&t.created.properties.title,'Meu Ritmo — teste (Anderson)','planilha separada, com nome de teste');
 assert(t.queries.some(q=>q.includes("value='t-teste'")),'procura só a planilha de teste');assert(!t.queries.some(q=>/value='t'[^-]/.test(q)),'nunca procura a planilha da Luana');
 assert.deepEqual(JSON.parse(t.ls.get('meu-ritmo-nome:777')),{nome:'Anderson',role:'teste'});
 const o=await run('luana@example.com','123');
 assert.equal(o.C.connected,true,o.C.status);assert.equal(o.C.teste,false);assert.equal(o.C.nome,'Luana');assert.equal(o.uploaded,true,'a Luana continua levando os dados do aparelho na primeira vez');
 assert(o.queries.some(q=>/value='t'[^-]/.test(q)),'a Luana usa a planilha dela');assert.equal(o.created.properties.title,'Meu Ritmo — Luana');
 const x=await run('outra@example.com','555');
 assert.equal(x.C.connected,false,'conta fora da lista continua recusada');assert.match(x.C.status,/só da conta Google da Luana/);
 console.log('Conta de teste: 3 fluxos simulados OK (não substituem teste real)');
})().catch(e=>{console.error(e);process.exit(1)});
