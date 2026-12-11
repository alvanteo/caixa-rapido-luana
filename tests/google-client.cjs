const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),CR=require('../shared/core.js'),H=require('../shared/history.js'),crypto=require('node:crypto');
(async()=>{let callback,activated=null,dados=null,legacyRows=[],calls=[],email='luana@example.com',hasDados=true;const nodes={'cr-google-status':{},'cr-google-sheet':{}};
const hash=crypto.createHash('sha256').update('luana@example.com').digest('hex');
const ctx={CR,CRHistory:H,CRGoogleConfig:{clientId:'public',allowedEmailHash:hash,appKey:'t'},document:{getElementById:id=>nodes[id]},Date,crypto:crypto.webcrypto,TextEncoder,URLSearchParams,console,clearTimeout(){},setTimeout(fn){ctx.queued=fn;return 1},addEventListener(){},confirm:()=>true,google:{accounts:{oauth2:{hasGrantedAllScopes:()=>true,initTokenClient:c=>{callback=c.callback;return{requestAccessToken(){}}}}}},CRLocal:{cloudConfirmed(){},mode:'google:123',activateCloud:(sub,state)=>{activated={sub,state}},backup(){}},
 fetch:async(url,opt={})=>{calls.push({url,opt});let data={};
  if(url.includes('userinfo'))data={sub:'123',email,email_verified:true};
  else if(url.includes('/drive/v3/files?'))data={files:[{id:'sheet1'}]};
  else if(url.includes('?fields=sheets'))data={sheets:[{properties:{sheetId:0,title:'Lançamentos'}},{properties:{sheetId:1,title:'_historico'}},...(hasDados?[{properties:{sheetId:2,title:'_dados'}},{properties:{sheetId:3,title:'Treinos'}}]:[])]};
  else if(url.includes(':batchUpdate')){const b=JSON.parse(opt.body);data={replies:b.requests.map(r=>r.addSheet?{addSheet:{properties:{sheetId:9,title:r.addSheet.properties.title}}}:{})};if(b.requests.some(r=>r.addSheet))hasDados=true;}
  else if(url.includes(encodeURIComponent('_dados!A1:AB1'))){if(opt.method==='PUT')dados=JSON.parse(opt.body).values[0];else data={values:dados?[dados]:[]};}
  else if(url.includes(encodeURIComponent('_historico!A1:AB')))data={values:legacyRows};
  return{ok:true,status:200,json:async()=>data};}};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('shared/google.js','utf8'),ctx);
// 1. Conta certa, planilha nova: entra vazia.
ctx.CRCloud.connect();await callback({access_token:'not-a-real-token',expires_in:3600});assert.equal(activated.sub,'123');assert.equal(activated.state.txs.length,0);
// 2. Salva: uma linha só na aba _dados.
ctx.CRCloud.changed({txs:[],recs:[],budgets:{Comida:100}});await ctx.queued();assert.equal(H.unpack(dados).state.budgets.Comida,100);assert.match(nodes['cr-google-status'].textContent,/Confirmado no Google/);
const rev=dados[0];ctx.CRCloud.changed({txs:[],recs:[],budgets:{Comida:100}});await ctx.queued();assert.equal(dados[0],rev,'sem mudança não reescreve');
// 3. Outro aparelho escreveu: não sobrescreve.
dados=H.pack({txs:[],recs:[],budgets:{Comida:200}},rev,'external','now');ctx.CRCloud.changed({txs:[],recs:[],budgets:{Comida:300}});await ctx.queued();assert.equal(H.unpack(dados).state.budgets.Comida,200);assert.match(nodes['cr-google-status'].textContent,/Outro aparelho/);
// 4. Conta errada: nem abre o Drive.
email='outra@example.com';calls=[];ctx.CRCloud.connect();await callback({access_token:'second-fake',expires_in:3600});assert(!calls.some(c=>c.url.includes('drive/v3')));assert.match(nodes['cr-google-status'].textContent,/só da conta Google da Luana/);
// 5. Planilha antiga (só _historico): migra a última versão para _dados.
email='luana@example.com';dados=null;hasDados=false;legacyRows=[H.pack({txs:[],recs:[],budgets:{Comida:700}},'','old1','then')];ctx.CRCloud.connect();await callback({access_token:'third-fake',expires_in:3600});assert.equal(activated.state.budgets.Comida,700);assert.equal(H.unpack(dados).state.budgets.Comida,700);
// 6. E-mail não aparece na configuração pública.
assert(!fs.readFileSync('shared/google-config.js','utf8').includes('@gmail.com'));
console.log('6 fluxos simulados Google OK (não substituem teste real)');})().catch(e=>{console.error(e);process.exitCode=1});
