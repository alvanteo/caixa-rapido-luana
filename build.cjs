const fs=require('node:fs'),vm=require('node:vm');
const domain=fs.readFileSync('src/domain.js','utf8').replace(/if\(typeof module[^\n]*\n?$/,'');
const html=fs.readFileSync('src/ui.html','utf8').replace('//@@DOMAIN@@',()=>domain);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',html);fs.cpSync('shared','dist/shared',{recursive:true});if(fs.existsSync('public'))fs.cpSync('public','dist',{recursive:true});
let n=0;for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)){if(!m[1].trim())continue;const p=`dist/check-${++n}.js`;fs.writeFileSync(p,m[1]);new vm.Script(m[1],{filename:p});}
console.log('Build local OK:',html.length,'caracteres;',n,'scripts verificados');
