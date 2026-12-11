/* Importar a planilha antiga (Excel .xlsx ou .csv) sem enviar nada para a rede.
   Lê o arquivo no próprio aparelho, acha as colunas de data, descrição e valor e devolve lançamentos. */
(function(root){'use strict';
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const pad=n=>String(n).padStart(2,'0');
const MONTHS=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const ent=s=>s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi,(m,e)=>({lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"}[e.toLowerCase()]??(e[1].toLowerCase()==='x'?String.fromCodePoint(parseInt(e.slice(2),16)):String.fromCodePoint(+e.slice(1)))));
/* ---------- ZIP (.xlsx) ---------- */
async function inflate(bytes){const ds=new DecompressionStream('deflate-raw');const out=new Blob([bytes]).stream().pipeThrough(ds);return new Uint8Array(await new Response(out).arrayBuffer());}
async function unzip(buf){const u=new Uint8Array(buf),dv=new DataView(u.buffer,u.byteOffset,u.byteLength);let e=-1;for(let i=u.length-22;i>=Math.max(0,u.length-65558);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw Error('Este arquivo não parece ser uma planilha .xlsx. No Excel, use Salvar como → Pasta de Trabalho do Excel (.xlsx) ou CSV.');
 const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};const td=new TextDecoder();
 for(let k=0;k<n;k++){if(dv.getUint32(p,true)!==0x02014b50)throw Error('Planilha danificada.');const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);const name=td.decode(u.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
  if(!/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|styles\.xml|worksheets\/[^/]+\.xml)$/.test(name))continue;
  const ln=dv.getUint16(off+26,true),lx=dv.getUint16(off+28,true),start=off+30+ln+lx,raw=u.subarray(start,start+csize);
  if(csize>40e6)throw Error('Planilha grande demais.');files[name]=td.decode(method===0?raw:method===8?await inflate(raw):(()=>{throw Error('Formato de compressão não suportado.')})());}
 return files;}
const BUILTIN_DATE=new Set([14,15,16,17,18,19,20,21,22,45,46,47]);
function dateStyles(xml){if(!xml)return new Set();const custom={};for(const m of xml.matchAll(/<numFmt\b[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g))custom[m[1]]=ent(m[2]);const cx=(xml.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)||[])[1]||'';const out=new Set();let i=0;
 for(const m of cx.matchAll(/<xf\b([^>]*)\/?>/g)){const id=+((m[1].match(/numFmtId="(\d+)"/)||[])[1]||0);const code=custom[id]||'';if(BUILTIN_DATE.has(id)||code&&/[dmy]/i.test(code.replace(/\[[^\]]*\]|"[^"]*"/g,''))&&!/^[#0.,\s]+$/.test(code))out.add(i);i++}return out;}
const colIndex=ref=>{let n=0;for(const ch of ref.replace(/\d+/g,''))n=n*26+ch.charCodeAt(0)-64;return n-1};
async function readXlsx(buf){const f=await unzip(buf);if(!f['xl/workbook.xml'])throw Error('Não encontrei as abas da planilha.');
 const ss=[];if(f['xl/sharedStrings.xml'])for(const m of f['xl/sharedStrings.xml'].matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g))ss.push(ent([...m[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g,'').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>x[1]).join('')));
 const ds=dateStyles(f['xl/styles.xml']),rels={};for(const m of (f['xl/_rels/workbook.xml.rels']||'').matchAll(/<Relationship\b[^>]*>/g)){const id=(m[0].match(/Id="([^"]+)"/)||[])[1],t=(m[0].match(/Target="([^"]+)"/)||[])[1];if(id&&t)rels[id]=t.replace(/^\/?(xl\/)?/,'xl/');}
 const sheets=[];for(const m of f['xl/workbook.xml'].matchAll(/<sheet\b[^>]*>/g)){const name=ent((m[0].match(/name="([^"]*)"/)||[])[1]||'Aba'),rid=(m[0].match(/r:id="([^"]+)"/)||m[0].match(/\bid="([^"]+)"/)||[])[1],path=rels[rid];const xml=f[path];if(!xml)continue;const rows=[];
  for(const r of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)){const ri=+((r[1].match(/r="(\d+)"/)||[])[1]||rows.length+1)-1;const row=[];
   for(const c of r[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){const a=c[1],ref=(a.match(/r="([A-Z]+\d+)"/)||[])[1],t=(a.match(/t="(\w+)"/)||[])[1],s=+((a.match(/s="(\d+)"/)||[])[1]||0),body=c[2]||'';let v=(body.match(/<v>([\s\S]*?)<\/v>/)||[])[1];
    if(t==='s')v=ss[+v]??'';else if(t==='inlineStr')v=ent([...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>x[1]).join(''));else if(t==='str'||t==='e')v=v===undefined?'':ent(v);else if(t==='b')v=v==='1'?'VERDADEIRO':'FALSO';else if(v!==undefined){const num=Number(v);v=ds.has(s)&&num>0&&num<80000?{date:serialToISO(num)}:num;}
    if(v===undefined)continue;row[ref?colIndex(ref):row.length]=v;}
   rows[ri]=row;}
  sheets.push({name,rows:Array.from(rows,r=>r||[])});}
 return sheets;}
function serialToISO(n){const d=new Date(Date.UTC(1899,11,30)+Math.floor(n)*86400000);return d.toISOString().slice(0,10)}
/* ---------- CSV ---------- */
function readCSV(text){text=String(text).replace(/^\ufeff/,'');const first=text.split(/\r?\n/).find(l=>l.trim())||'';const d=[';','\t',','].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];const rows=[];let row=[],cell='',q=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}else if(ch==='"')q=true;else if(ch===d){row.push(cell);cell=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''}else cell+=ch}
 if(cell||row.length){row.push(cell);rows.push(row)}return[{name:'CSV',rows}];}
/* ---------- Valores e datas ---------- */
function money(v){if(typeof v==='number')return Number.isFinite(v)?Math.round(v*100):null;let s=String(v??'').trim();if(!s)return null;let neg=false;if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1)}s=s.replace(/r\$|brl|reais/gi,'').replace(/\s/g,'');if(/^-/.test(s)||/-$/.test(s)){neg=true;s=s.replace(/^-|-$/g,'')}if(/^\+/.test(s))s=s.slice(1);if(!/^\d[\d.,]*$/.test(s))return null;
 if(s.includes(',')&&s.includes('.'))s=s.lastIndexOf(',')>s.lastIndexOf('.')?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
 else if(s.includes(','))s=/,\d{1,2}$/.test(s)?s.replace(/,(?=\d{3}(,|$))/g,'').replace(',','.'):/^\d{1,3}(,\d{3})+$/.test(s)?s.replace(/,/g,''):s.replace(',','.');
 else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 const n=Number(s);if(!Number.isFinite(n))return null;const c=Math.round(n*100);return neg?-c:c;}
function validISO(d){if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const x=new Date(d+'T12:00:00Z');return x.toISOString().slice(0,10)===d&&+d.slice(0,4)>=2000}
function dateOf(v,fallbackYear){if(v&&v.date)return v.date;if(typeof v==='number')return v>30000&&v<80000?serialToISO(v):null;const s=String(v??'').trim();let m;
 if(m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)){const d=m[1]+'-'+pad(m[2])+'-'+pad(m[3]);return validISO(d)?d:null}
 if(m=s.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?$/)){const y=m[3]?(m[3].length===2?'20'+m[3]:m[3]):fallbackYear;if(!y)return null;const d=y+'-'+pad(m[2])+'-'+pad(m[1]);return validISO(d)?d:null}
 if(m=norm(s).match(/^(\d{1,2}) (?:de )?([a-z]{3})[a-z]* (?:de )?(\d{4})$/)){const mi=MONTHS.indexOf(m[2]);if(mi<0)return null;const d=m[3]+'-'+pad(mi+1)+'-'+pad(m[1]);return validISO(d)?d:null}return null;}
/* "Janeiro 2024", "jan/24", "01-2024" → 2024-01 */
function monthFromName(name,defYear){const n=norm(name);let m=n.match(/\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\b(?: de)? ?(\d{2,4})?/);if(m){const y=m[2]?(m[2].length===2?'20'+m[2]:m[2]):defYear;return y?y+'-'+pad(MONTHS.indexOf(m[1])+1):null}
 m=n.match(/\b(\d{1,2}) (\d{4})\b/)||n.match(/\b(\d{4}) (\d{1,2})\b/);if(m){const[a,b]=m[1].length===4?[m[1],m[2]]:[m[2],m[1]];if(+b>=1&&+b<=12)return a+'-'+pad(b)}return null;}
/* ---------- Colunas ---------- */
const HEAD={date:/^(data|dia|date|quando|dt)\b/,desc:/(descri|historico|lancamento|item|gasto|despesa|o que|nome|produto|servico|detalhe|estabelecimento)/,value:/(valor|^r$|^r |preco|total|quantia|montante|custo)/,type:/^(tipo|natureza|entrada saida|e s|movimento)\b/,cat:/(categoria|grupo|topico|classifica|centro de custo)/,pay:/(pagamento|forma|meio|cartao|conta)/};
function guess(rows){const top=rows.slice(0,15);let best={score:0,header:-1,cols:{}};
 top.forEach((r,i)=>{const cols={};let score=0;(r||[]).forEach((c,j)=>{if(typeof c!=='string')return;const n=norm(c);if(!n||n.length>40)return;for(const[k,re]of Object.entries(HEAD))if(cols[k]===undefined&&re.test(n)&&!Object.values(cols).includes(j)){cols[k]=j;score++;break}});if(cols.value!==undefined)score++;if(score>best.score)best={score,header:i,cols};});
 if(best.score>=2&&best.cols.value!==undefined)return fill(rows,best.header,best.cols);
 return fill(rows,-1,{});}
function fill(rows,header,cols){const body=rows.slice(header+1,header+201).filter(r=>r&&r.length),w=Math.max(0,...body.map(r=>r.length)),stat=Array.from({length:w},()=>({d:0,n:0,t:0}));
 for(const r of body)for(let j=0;j<w;j++){const v=r[j];if(v===undefined||v==='')continue;if(dateOf(v,'2000'))stat[j].d++;else if(money(v)!==null)stat[j].n++;else if(typeof v==='string'&&/[a-z]/i.test(v))stat[j].t++}
 const used=new Set(Object.values(cols)),pickBy=(k)=>{let bj=-1,bv=0;stat.forEach((s,j)=>{if(!used.has(j)&&s[k]>bv){bv=s[k];bj=j}});if(bj>=0)used.add(bj);return bj<0?undefined:bj};
 if(cols.date===undefined)cols.date=pickBy('d');if(cols.value===undefined)cols.value=pickBy('n');if(cols.desc===undefined)cols.desc=pickBy('t');
 return{header,cols};}
const TYPE_IN=/^(entrada|entradas|receita|receitas|recebido|recebimento|ganho|lucro|lucros|credito|e|in)$/,TYPE_OUT=/^(saida|saidas|despesa|despesas|gasto|gastos|custo|custos|debito|s|out)$/;
/* Monta os lançamentos de uma aba. opts: {typeMode:'auto'|'out'|'in', month:'AAAA-MM' (quando não há coluna de data), defYear} */
function records(sheet,map,opts={}){const{header,cols}=map,out=[],skipped=[];const sheetMonth=opts.month||monthFromName(sheet.name,opts.defYear);const sheetIn=/\b(entrada|entradas|receita|receitas|lucro|lucros|ganho|ganhos)\b/.test(norm(sheet.name)),sheetOut=/\b(saida|saidas|gasto|gastos|despesa|despesas|custo|custos)\b/.test(norm(sheet.name));
 sheet.rows.forEach((r,i)=>{if(i<=header||!r||!r.length)return;const get=k=>cols[k]===undefined?'':r[cols[k]];const c=money(get('value')),descRaw=get('desc');const desc=String(descRaw&&descRaw.date?descRaw.date:descRaw??'').replace(/\s+/g,' ').trim();
  if(c===null||c===0){if(desc||get('value')!=='')skipped.push({row:i+1,why:'sem valor'});return}
  if(desc&&/^(total|subtotal|saldo|soma)\b/.test(norm(desc))){skipped.push({row:i+1,why:'linha de total'});return}
  let date=cols.date!==undefined?dateOf(get('date'),sheetMonth?sheetMonth.slice(0,4):opts.defYear):null;if(!date&&sheetMonth){const d=get('date');const day=typeof d==='number'&&d>=1&&d<=31?d:/^\d{1,2}$/.test(String(d).trim())?+d:1;date=sheetMonth+'-'+pad(day);if(!validISO(date))date=sheetMonth+'-01'}
  if(!date){skipped.push({row:i+1,why:'sem data'});return}
  let type;const tt=norm(get('type'));if(opts.typeMode==='in'||opts.typeMode==='out')type=opts.typeMode;else if(TYPE_IN.test(tt))type='in';else if(TYPE_OUT.test(tt))type='out';else if(/^(lucro|lucros|entrada|entradas|receita|receitas|salario|reembolso)\b/.test(norm(get('cat'))))type='in';else if(sheetIn&&!sheetOut)type='in';else if(c<0)type='out';else type=opts.defaultType||'out';
  out.push({row:i+1,date,cents:Math.abs(c),desc:desc||String(get('cat')||'Lançamento importado'),type,catText:String(get('cat')??'').trim(),payText:String(get('pay')??'').trim()});});
 return{items:out,skipped};}
async function read(file){const name=(file.name||'').toLowerCase();if(file.size>15e6)throw Error('Arquivo maior que 15 MB.');
 if(/\.(csv|txt|tsv)$/.test(name))return readCSV(await file.text());if(/\.xlsx$|\.xlsm$/.test(name))return readXlsx(await file.arrayBuffer());
 if(/\.xls$/.test(name))throw Error('Esse é o formato antigo do Excel (.xls). Abra no Excel e use Salvar como → .xlsx, ou exporte como CSV.');
 if(/\.numbers$/.test(name))throw Error('Arquivo do Numbers: use Arquivo → Exportar para → Excel (.xlsx) ou CSV.');
 const buf=await file.arrayBuffer();if(new Uint8Array(buf)[0]===0x50)return readXlsx(buf);return readCSV(new TextDecoder().decode(buf));}
const API={read,readXlsx,readCSV,guess,records,money,dateOf,monthFromName,serialToISO,norm};
if(typeof module!=='undefined')module.exports=API;else root.CRImport=API;
})(typeof globalThis!=='undefined'?globalThis:this);
