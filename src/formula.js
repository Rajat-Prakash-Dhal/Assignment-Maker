export function colName(n){let s="";for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
export function colIndex(s){let v=0;for(const c of s.toUpperCase())v=v*26+c.charCodeAt(0)-64;return v-1}
export function addr(r,c){return colName(c)+(r+1)}
export function decode(a){const m=/^\$?([A-Z]{1,3})\$?([1-9][0-9]{0,5})$/i.exec(a);return m?{r:+m[2]-1,c:colIndex(m[1])}:null}
export const rect=(a,b)=>({r1:Math.min(a.r,b.r),r2:Math.max(a.r,b.r),c1:Math.min(a.c,b.c),c2:Math.max(a.c,b.c)});
const err=(s="#VALUE!")=>{throw Error(s)};
const errorCode = e=>/^#[A-Z0-9/?!]+$/.test(e.message)?e.message:"#ERROR!";
const number=v=>typeof v==="boolean"?+v:v===""||v==null?0:typeof v==="number"?v:Number(v);
const num=v=>{const n=number(v);if(!Number.isFinite(n))err();return n};
const truth=v=>typeof v==="string"?v.toUpperCase()==="TRUE"||Number(v)!==0&&Number.isFinite(Number(v)):!!v;
const flatten=(v)=>Array.isArray(v)?v.flat(Infinity):[v];
function lex(source){
 const t=[];let i=0;while(i<source.length){const s=source.slice(i);let m;
 if(/^\s/.test(s)){i++;continue}
 if((m=/^"((?:[^"]|"")*)"/.exec(s))){t.push({t:"str",v:m[1].replace(/""/g,'"')});i+=m[0].length;continue}
 if((m=/^'((?:[^']|'')+)'!/.exec(s))){t.push({t:"sheet",v:m[1].replace(/''/g,"'")});i+=m[0].length;continue}
 if((m=/^([A-Za-z_][A-Za-z0-9_.]*)!/.exec(s))){t.push({t:"sheet",v:m[1]});i+=m[0].length;continue}
 if((m=/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(s))){t.push({t:"num",v:Number(m[0])});i+=m[0].length;continue}
 if((m=/^\$?[A-Za-z]{1,3}\$?[1-9][0-9]{0,5}(?![A-Za-z0-9_])/.exec(s))&&(!/^\s*\(/.test(s.slice(m[0].length)))){t.push({t:"ref",v:m[0].toUpperCase().replaceAll("$","")});i+=m[0].length;continue}
 if((m=/^[A-Za-z_][A-Za-z0-9_.]*/.exec(s))){t.push({t:"id",v:m[0].toUpperCase()});i+=m[0].length;continue}
 if((m=/^<=|^>=|^<>|^[+*/^&%=<>(),:\-;]/.exec(s))){t.push({t:m[0],v:m[0]});i+=m[0].length;continue}
 err("#PARSE!");
 }t.push({t:"eof"});return t;
}
function parse(source){
 if(source.length>8192)err("#VALUE!");const ts=lex(source);let i=0;const peek=()=>ts[i].t, take=()=>ts[i++],eat=t=>peek()===t?(i++,true):false,expect=t=>{if(!eat(t))err("#PARSE!")};
 const primary=()=>{let x=take();
  if(x.t==="num"||x.t==="str")return {k:"lit",v:x.v};
  if(x.t==="("){const n=expr(0);expect(")");return n}
  if(x.t==="sheet"||x.t==="ref"){let sh=x.t==="sheet"?x.v:null;let r=x.t==="ref"?x.v:(peek()==="ref"?take().v:err("#REF!"));if(eat(":")){if(peek()!=="ref")err("#REF!");return {k:"range",sh,a:r,b:take().v}}return {k:"ref",sh,a:r}}
  if(x.t==="id"){if(x.v==="TRUE"||x.v==="FALSE")return{k:"lit",v:x.v==="TRUE"};if(!eat("("))err("#NAME?");const args=[];if(!eat(")")){do{args.push(expr(0))}while(eat(",")||eat(";"));expect(")")}return {k:"call",name:x.v,args}}
  err("#PARSE!");
 };
 const prec={"=":1,"<>":1,"<":1,">":1,"<=":1,">=":1,"&":2,"+":3,"-":3,"*":4,"/":4,"^":5};
 const expr=min=>{let n;if(eat("+"))n={k:"un",op:"+",a:expr(6)};else if(eat("-"))n={k:"un",op:"-",a:expr(6)};else n=primary();while(eat("%"))n={k:"un",op:"%",a:n};
 while(prec[peek()]&&prec[peek()]>=min){const op=take().t,p=prec[op];n={k:"bin",op,a:n,b:expr(p+(op==="^"?0:1))}}return n};
 const out=expr(0);if(peek()!=="eof")err("#PARSE!");return out;
}
function cmp(a,b){const na=number(a),nb=number(b);return Number.isFinite(na)&&Number.isFinite(nb)?na-nb:String(a).toLowerCase().localeCompare(String(b).toLowerCase())}
function criterion(val,c){let m=/^(<=|>=|<>|=|<|>)(.*)$/.exec(String(c));if(!m)m=["","=",String(c)];const n=cmp(val,m[2]);return ({"=":n===0,"<>":n!==0,"<":n<0,">":n>0,"<=":n<=0,">=":n>=0})[m[1]]}
const ints=v=>Math.trunc(num(v));
const excelEpoch=Date.UTC(1899,11,30);
const fromDate=d=>(d.getTime()-excelEpoch)/86400000;
export function createCalculator(sheets){
 const cache=new Map(),active=new Set(), byName=n=>sheets.findIndex(s=>s.name.toLowerCase()===String(n).toLowerCase());
 function cell(sidx,ref){if(sidx<0||sidx>=sheets.length)err("#REF!");if(!decode(ref))err("#REF!");const key=sidx+":"+ref;if(active.has(key))err("#CYCLE!");if(cache.has(key))return cache.get(key);const raw=String(sheets[sidx].cells[ref]??"");let v;
 active.add(key);try{if(raw.startsWith("=")){v=evaluate(parse(raw.slice(1)),sidx);if(Array.isArray(v))v=v[0]?.[0]??"";if(typeof v==="number"&&!Number.isFinite(v))err("#NUM!")}else if(raw.startsWith("'"))v=raw.slice(1);else if(raw.trim()!==""&&Number.isFinite(Number(raw)))v=Number(raw);else if(/^true$/i.test(raw))v=true;else if(/^false$/i.test(raw))v=false;else v=raw;cache.set(key,v);return v}finally{active.delete(key)}
 }
 function evaluate(n,s){if(n.k==="lit")return n.v;
 if(n.k==="ref")return cell(n.sh==null?s:byName(n.sh),n.a);
 if(n.k==="range"){const a=decode(n.a),b=decode(n.b);if(!a||!b)err("#REF!");const q=rect(a,b),i=n.sh==null?s:byName(n.sh);if((q.r2-q.r1+1)*(q.c2-q.c1+1)>100000)err("#LIMIT!");const rows=[];for(let r=q.r1;r<=q.r2;r++){let row=[];for(let c=q.c1;c<=q.c2;c++)row.push(cell(i,addr(r,c)));rows.push(row)}return rows}
 if(n.k==="un"){const a=num(evaluate(n.a,s));return n.op==="-"?-a:n.op==="%"?a/100:a}
 if(n.k==="bin"){const a=evaluate(n.a,s),b=evaluate(n.b,s),op=n.op;
  if(op==="&")return String(a)+String(b);if(["=","<>","<",">","<=",">="].includes(op)){const c=cmp(a,b);return ({"=":c===0,"<>":c!==0,"<":c<0,">":c>0,"<=":c<=0,">=":c>=0})[op]}
  const x=num(a),y=num(b);if(op==="/"&&y===0)err("#DIV/0!");return ({"+":()=>x+y,"-":()=>x-y,"*":()=>x*y,"/":()=>x/y,"^":()=>x**y})[op]();
 }
 if(n.k==="call"){
  const f=n.name, ev=i=>n.args[i]?evaluate(n.args[i],s):"", a=()=>n.args.map(x=>evaluate(x,s));
  if(f==="IF")return truth(ev(0))?ev(1):ev(2);
  if(f==="IFERROR"){try{return ev(0)}catch{return ev(1)}}
  const args=a(),vals=args.flat(Infinity),nums=vals.filter(v=>typeof v==="number"||typeof v==="boolean").map(Number),sum=ns=>ns.reduce((x,y)=>x+y,0),n0=()=>num(args[0]),n1=()=>num(args[1]),i0=()=>ints(args[0]),str=i=>String(args[i]??"");
  switch(f){
   case "SUM":return sum(nums);case "PRODUCT":return nums.reduce((x,y)=>x*y,1);case "AVERAGE":return nums.length?sum(nums)/nums.length:err("#DIV/0!");
   case "MIN":return nums.length?Math.min(...nums):0;case "MAX":return nums.length?Math.max(...nums):0;case "COUNT":return nums.length;case "COUNTA":return vals.filter(x=>x!=="").length;case "COUNTBLANK":return vals.filter(x=>x==="").length;
   case "ABS":return Math.abs(n0());case "SQRT":return n0()>=0?Math.sqrt(n0()):err("#NUM!");case "POWER":return n0()**n1();case "MOD":{const b=n1();return b?((n0()%b)+b)%b:err("#DIV/0!")}
   case "ROUND":{const p=10**clampInt(args[1],-14,14);return Math.round((n0()+Number.EPSILON)*p)/p}
   case "ROUNDUP":{const p=10**clampInt(args[1],-14,14),v=n0();return Math.sign(v)*Math.ceil(Math.abs(v)*p)/p}
   case "ROUNDDOWN":{const p=10**clampInt(args[1],-14,14),v=n0();return Math.sign(v)*Math.floor(Math.abs(v)*p)/p}
   case "INT":return Math.floor(n0());case "CEILING":return n1()?Math.ceil(n0()/n1())*n1():0;case "FLOOR":return n1()?Math.floor(n0()/n1())*n1():0;case "PI":return Math.PI;case "SIN":return Math.sin(n0());case "COS":return Math.cos(n0());case "TAN":return Math.tan(n0());case "LOG":return Math.log(n0())/Math.log(args[1]===undefined?10:n1());case "LN":return Math.log(n0());case "EXP":return Math.exp(n0());
   case "AND":return vals.every(truth);case "OR":return vals.some(truth);case "NOT":return !truth(args[0]);
   case "CONCAT":case "CONCATENATE":return vals.join("");case "TEXTJOIN":return args.slice(2).flat(Infinity).filter(v=>!args[1]||v!=="").join(str(0));
   case "LEN":return str(0).length;case "UPPER":return str(0).toUpperCase();case "LOWER":return str(0).toLowerCase();case "TRIM":return str(0).trim().replace(/\s+/g," ");case "LEFT":return str(0).slice(0,Math.max(0,args[1]==null?1:ints(args[1])));case "RIGHT":{const len=Math.max(0,args[1]==null?1:ints(args[1]));return len?str(0).slice(-len):"";}case "MID":return str(0).substr(Math.max(0,ints(args[1])-1),Math.max(0,ints(args[2])));case "SUBSTITUTE":return str(1)===""?str(0):str(0).split(str(1)).join(str(2));case "VALUE":return n0();
   case "COUNTIF":return flatten(args[0]).filter(v=>criterion(v,args[1])).length;
   case "SUMIF":{const range=flatten(args[0]),sums=flatten(args[2]??args[0]);return range.reduce((z,v,i)=>z+(criterion(v,args[1])?num(sums[i]??0):0),0)}
   case "AVERAGEIF":{const range=flatten(args[0]),sums=flatten(args[2]??args[0]), matching=range.flatMap((v,i)=>criterion(v,args[1])?[num(sums[i]??0)]:[]);return matching.length?sum(matching)/matching.length:err("#DIV/0!")}
   case "MEDIAN":{const ns=[...nums].sort((a,b)=>a-b),l=ns.length;if(!l)err("#NUM!");return l%2?ns[(l-1)/2]:(ns[l/2-1]+ns[l/2])/2}
   case "STDEV":case "STDEV.S":{if(nums.length<2)err("#DIV/0!");const m=sum(nums)/nums.length;return Math.sqrt(sum(nums.map(x=>(x-m)**2))/(nums.length-1))}
   case "VLOOKUP":{const data=args[1],col=ints(args[2])-1;if(!Array.isArray(data)||col<0)err("#REF!");let row=data.find(r=>cmp(r[0],args[0])===0);if(!row&&args[3]!==false&&args[3]!==0){row=[...data].filter(r=>cmp(r[0],args[0])<=0).sort((a,b)=>cmp(b[0],a[0]))[0]}if(!row)err("#N/A");if(col>=row.length)err("#REF!");return row[col]}
   case "XLOOKUP":{const source=flatten(args[1]),result=flatten(args[2]),i=source.findIndex(v=>cmp(v,args[0])===0);return i<0?(args[3]??err("#N/A")):(result[i]??err("#REF!"))}
   case "MATCH":{const list=flatten(args[1]),mode=args[2]??1;let i=list.findIndex(v=>cmp(v,args[0])===0);if(i<0&&mode===1){let best=-1;for(let k=0;k<list.length;k++)if(cmp(list[k],args[0])<=0&&(best<0||cmp(list[k],list[best])>0))best=k;i=best}return i<0?err("#N/A"):i+1}
   case "INDEX":{const m=args[0],r=ints(args[1])-1,c=ints(args[2]??1)-1;return m?.[r]?.[c]??err("#REF!")}
   case "TODAY":{const d=new Date();return fromDate(new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())))}
   case "NOW":return fromDate(new Date());case "DATE":return fromDate(new Date(Date.UTC(i0(),ints(args[1])-1,ints(args[2]))));
   case "YEAR":return new Date(excelEpoch+n0()*86400000).getUTCFullYear();case "MONTH":return new Date(excelEpoch+n0()*86400000).getUTCMonth()+1;case "DAY":return new Date(excelEpoch+n0()*86400000).getUTCDate();
   case "PMT":{const rate=n0(),periods=n1(),pv=num(args[2]),fv=num(args[3]??0),type=num(args[4]??0);return rate===0?-(pv+fv)/periods:-(pv*(1+rate)**periods+fv)*rate/(((1+rate)**periods-1)*(1+rate*type))}
   case "ISNUMBER":return typeof args[0]==="number";case "ISTEXT":return typeof args[0]==="string";case "ISBLANK":return args[0]==="";default:err("#NAME?");
  }
 }
 err("#PARSE!")}
 return {get(s,ref){try{return cell(s,ref.toUpperCase())}catch(e){return errorCode(e)}},clear(){cache.clear()}};
}
function clampInt(v,a,b){return Math.min(b,Math.max(a,Math.trunc(Number(v)||0)))}
export function displayValue(v,style={}){if(typeof v==="boolean")return v?"TRUE":"FALSE";if(typeof v!=="number")return String(v??"");if(style.format==="percent")return (v*100).toFixed(2)+"%";if(style.format==="currency")return "₹"+v.toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});if(style.format==="date"){const d=new Date(excelEpoch+v*86400000);return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):"#DATE!"}if(style.format==="number")return v.toFixed(2);return Number(v.toPrecision(12)).toString()}
export function parseCSV(text,delimiter){const sep=delimiter||((text.split(/\r?\n/,1)[0].match(/\t/g)||[]).length>(text.split(/\r?\n/,1)[0].match(/,/g)||[]).length?"\t":",");const out=[];let row=[],s="",q=false;for(let i=0;i<text.length;i++){const c=text[i];if(q){if(c==='"'&&text[i+1]==='"'){s+='"';i++}else if(c==='"')q=false;else s+=c}else if(c==='"'&&s==="")q=true;else if(c===sep){row.push(s);s=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(s);out.push(row);row=[];s=""}else s+=c}if(q)throw Error("Unclosed quoted CSV field");if(s!==""||row.length)out.push([...row,s]);return out}
export function writeCSV(rows){return rows.map(row=>row.map(v=>'"'+String(v??"").replaceAll('"','""')+'"').join(",")).join("\r\n")}
