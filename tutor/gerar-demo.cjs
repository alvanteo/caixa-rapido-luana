// Gera o script que deixa o navegador da gravação no modo demonstração, com dados de exemplo.
// Roda na primeira página de cada aba da gravação (sessionStorage evita reiniciar no meio).
const fs=require('node:fs'),D=require('../src/domain.js');
const s=D.seedYear();D.ensureForecasts(s.txs,s.recs,D.todayISO?D.todayISO().slice(0,7):new Date().toISOString().slice(0,7));
const state={...s,budgetMonths:{},customRules:[],alerts:{}};
require('../shared/core.js').validate(state);
const js=`(function(){try{if(location.port!=='5199'&&!/caixa-rapido/.test(location.host))return;if(sessionStorage.getItem('tutor-demo'))return;
var b='caixa-rapido:luana:v1:';localStorage.setItem(b+'mode','demo');localStorage.setItem(b+'demo',${JSON.stringify(JSON.stringify(state))});
localStorage.setItem('cr-luana-ultimo-pagamento','pix');sessionStorage.setItem('tutor-demo','1');}catch(e){}})();\n`;
fs.writeFileSync(__dirname+'/luana/demo/00-dados-demo.js',js);console.log('demo ok:',state.txs.length,'lançamentos');
