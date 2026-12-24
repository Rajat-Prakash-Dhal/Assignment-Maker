import {addSheetCharts} from "./xlsx-chart.js";
import {filterRows,safeRange} from "./grid-features.js";
import {makeZip,readZip} from "./zip.js";
import {XHDR,rootRels,rels,contentTypes,relationships} from "./office-common.js";
import {xml,parseXML,children,nodes,first,att,hex6} from "./util.js";
import {newDoc,blankSheet} from "./storage.js";
import {createCalculator,decode,addr,parseCSV,writeCSV,displayValue} from "./formula.js";
const NS="http://schemas.openxmlformats.org/spreadsheetml/2006/main",R="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const fmtIds={number:2,percent:10,currency:164,date:14,text:49};
function stylesBuilder(){const fonts=[{font:"Arial",size:11}],fills=["none","gray125"],xfs=[{font:0,fill:0,num:0,align:""}],keys=new Map();
 function get(s){if(!s||!Object.keys(s).length)return 0;const key=JSON.stringify(s);if(keys.has(key))return keys.get(key);const f={font:s.font||"Arial",size:Math.round((s.size||14)*.75),bold:!!s.bold,italic:!!s.italic,underline:!!s.underline,color:s.color||""};let fi=fonts.findIndex(v=>JSON.stringify(v)===JSON.stringify(f));if(fi<0){fi=fonts.length;fonts.push(f)}let fill=0;if(s.bg){const hex=hex6(s.bg);fill=fills.indexOf(hex);if(fill<0){fill=fills.length;fills.push(hex)}}const n=xfs.length;xfs.push({font:fi,fill,num:fmtIds[s.format]||0,align:s.align||""});keys.set(key,n);return n}
 function render(){return XHDR+'<styleSheet xmlns="'+NS+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="₹#,##0.00"/></numFmts><fonts count="'+fonts.length+'">'+fonts.map(f=>'<font>'+(f.bold?'<b/>':'')+(f.italic?'<i/>':'')+(f.underline?'<u/>':'')+'<sz val="'+f.size+'"/>'+(f.color?'<color rgb="FF'+hex6(f.color)+'"/>':'')+'<name val="'+xml(f.font)+'"/><family val="2"/></font>').join("")+'</fonts><fills count="'+fills.length+'">'+fills.map((f,i)=>i<2?'<fill><patternFill patternType="'+f+'"/></fill>':'<fill><patternFill patternType="solid"><fgColor rgb="FF'+f+'"/><bgColor indexed="64"/></patternFill></fill>').join("")+'</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+xfs.length+'">'+xfs.map(f=>'<xf numFmtId="'+f.num+'" fontId="'+f.font+'" fillId="'+f.fill+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1"'+(f.align?' applyAlignment="1"><alignment horizontal="'+f.align+'"/></xf>':'/>')).join("")+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'}
 return {get,render};
}
export async function exportXlsx(doc){
 const sheets=doc.data.sheets,calc=createCalculator(sheets),styles=stylesBuilder(),entries={},rr=[],ov={"xl/workbook.xml":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml","xl/styles.xml":"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"};let list="",defined=[];
 for(const [i,s] of sheets.entries()){const target="worksheets/sheet"+(i+1)+".xml",part="xl/"+target,id="rId"+(i+1);rr.push({id,type:"worksheet",target});ov[part]="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml";list+='<sheet name="'+xml(s.name)+'" sheetId="'+(i+1)+'" r:id="'+id+'"/>';
 const rows=new Map(),keys=new Set([...Object.keys(s.cells),...Object.keys(s.styles||{})]);let maxRow=0,maxCol=0;
 for(const ref of keys){const q=decode(ref);if(!q)continue;maxRow=Math.max(maxRow,q.r);maxCol=Math.max(maxCol,q.c);const raw=String(s.cells[ref]??""),st=styles.get(s.styles[ref]);let body="",type="";
 if(raw.startsWith("=")){let f=raw.slice(1).replace(/\bXLOOKUP\(/gi,"_xlfn.XLOOKUP(");const v=calc.get(i,ref);body="<f>"+xml(f)+"</f>";if(typeof v==="number")body+="<v>"+v+"</v>";else if(typeof v==="boolean"){type=' t="b"';body+="<v>"+(+v)+"</v>"}else if(/^#(DIV\/0!|REF!|VALUE!|N\/A|NAME\?|NUM!|NULL!)/.test(v)){type=' t="e"';body+="<v>"+xml(v)+"</v>"}else{type=' t="str"';body+="<v>"+xml(v)+"</v>"}}
 else if((s.styles[ref]?.format!=="text")&&raw.trim()!==""&&Number.isFinite(Number(raw))){body="<v>"+Number(raw)+"</v>"}
 else if(raw.toUpperCase()==="TRUE"||raw.toUpperCase()==="FALSE"){type=' t="b"';body="<v>"+(raw.toUpperCase()==="TRUE"?1:0)+"</v>"}
 else if(raw!==""){type=' t="inlineStr"';body='<is><t xml:space="preserve">'+xml(raw.startsWith("'")?raw.slice(1):raw)+'</t></is>'}
 if(!rows.has(q.r))rows.set(q.r,[]);rows.get(q.r).push({c:q.c,v:'<c r="'+ref+'"'+(st?' s="'+st+'"':'')+type+'>'+body+'</c>'});
 }
 const visible=s.filter?new Set(filterRows(s,k=>calc.get(i,k))):null;
 const data=[...rows.entries()].sort((a,b)=>a[0]-b[0]).map(([r,cells])=>'<row r="'+(r+1)+'"'+(visible&&!visible.has(r)?' hidden="1"':'')+'>'+cells.sort((a,b)=>a.c-b.c).map(c=>c.v).join("")+'</row>').join("");
 const pane=(s.freezeRow||s.freezeCol)?'<pane'+(s.freezeCol?' xSplit="1"':'')+(s.freezeRow?' ySplit="1"':'')+' topLeftCell="'+addr(s.freezeRow?1:0,s.freezeCol?1:0)+'" activePane="'+(s.freezeCol&&s.freezeRow?"bottomRight":s.freezeCol?"topRight":"bottomLeft")+'" state="frozen"/>':"";
 const f=s.filter, filter=f&&f.start>0&&f.start<=f.end?'<autoFilter ref="'+addr(f.start-1,f.col)+':'+addr(f.end,f.col)+'"><filterColumn colId="0"><customFilters><customFilter operator="equal" val="'+xml("*"+String(f.text||"").replace(/[~*?]/g,"~$&")+"*")+'"/></customFilters></filterColumn></autoFilter>':"";
 const validations=[];for(const [ref,v] of Object.entries(s.validation||{})){if(!decode(ref)||!v)continue;if(v.type==="list"&&String(v.values||"").length<=240)validations.push('<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="'+ref+'"><formula1>'+xml('"'+String(v.values||"").replaceAll('"','""')+'"')+'</formula1></dataValidation>');else if(v.type==="number"||v.type==="whole")validations.push('<dataValidation type="'+(v.type==="whole"?"whole":"decimal")+'" operator="between" allowBlank="1" showErrorMessage="1" sqref="'+ref+'"><formula1>-9007199254740991</formula1><formula2>9007199254740991</formula2></dataValidation>')}
 const pr=safeRange(s.printRange,s.rows,s.cols);if(pr){const ar=(r,c)=>addr(r,c).replace(/([A-Z]+)([0-9]+)/,"$$$1$$$2");defined.push('<definedName name="_xlnm.Print_Area" localSheetId="'+i+'">'+xml("'"+s.name.replaceAll("'","''")+"'!"+ar(pr.r1,pr.c1)+":"+ar(pr.r2,pr.c2))+'</definedName>')}
 const drawing=addSheetCharts({sheet:s,index:i,calc,entries,overrides:ov,part});
 entries[part]=XHDR+'<worksheet xmlns="'+NS+'" xmlns:r="'+R+'"><dimension ref="A1:'+addr(maxRow,maxCol)+'"/><sheetViews><sheetView workbookViewId="0"'+(s.hideGrid?' showGridLines="0"':'')+'>'+pane+'</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><sheetData>'+data+'</sheetData>'+filter+(validations.length?'<dataValidations count="'+validations.length+'">'+validations.join("")+'</dataValidations>':"")+(s.printOrientation?'<pageSetup orientation="'+(s.printOrientation==="landscape"?"landscape":"portrait")+'"/>':"")+drawing+'</worksheet>';

 }
 rr.push({id:"rIdStyles",type:"styles",target:"styles.xml"});entries["xl/workbook.xml"]=XHDR+'<workbook xmlns="'+NS+'" xmlns:r="'+R+'"><bookViews><workbookView activeTab="'+(doc.data.active||0)+'"/></bookViews><sheets>'+list+'</sheets>'+(defined.length?'<definedNames>'+defined.join("")+'</definedNames>':'')+'<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';
 entries["xl/_rels/workbook.xml.rels"]=rels(rr);entries["xl/styles.xml"]=styles.render();entries["_rels/.rels"]=rootRels("xl/workbook.xml");entries["[Content_Types].xml"]=contentTypes(ov);return makeZip(entries)
}
export async function importXlsx(file){
 const z=await readZip(file),raw=await z.text("xl/workbook.xml");if(!raw)throw Error("No workbook part found");const x=parseXML(raw),rel=await relationships(z,"xl/workbook.xml"),out=newDoc("sheet"),sheets=[];
 let shared=[];const ss=await z.text("xl/sharedStrings.xml");if(ss)shared=nodes(parseXML(ss),"si").map(n=>nodes(n,"t").map(t=>t.textContent).join(""));
 let styles=[];const st=await z.text("xl/styles.xml");if(st){const d=parseXML(st),fonts=children(first(d,"fonts"),"font"),fills=children(first(d,"fills"),"fill"),xfs=children(first(d,"cellXfs"),"xf");styles=xfs.map(xf=>{const font=fonts[+att(xf,"fontId","0")],fill=fills[+att(xf,"fillId","0")],rgb=att(first(fill,"fgColor"),"rgb"),col=att(first(font,"color"),"rgb"),n=+att(xf,"numFmtId","0"),align=att(first(xf,"alignment"),"horizontal");return {font:att(first(font,"name"),"val","Arial"),size:Math.round(Number(att(first(font,"sz"),"val","11"))*4/3),bold:!!first(font,"b"),italic:!!first(font,"i"),underline:!!first(font,"u"),color:/^[\da-f]{8}$/i.test(col)?"#"+col.slice(2):"",bg:/^[\da-f]{8}$/i.test(rgb)?"#"+rgb.slice(2):"",align:["left","right","center"].includes(align)?align:"",format:n===9||n===10?"percent":n>=14&&n<=22?"date":n===2||n===4?"number":n===49?"text":""}})}
 let truncated=false,unexpanded=false;
 for(const s of nodes(x,"sheet").slice(0,100)){const path=rel[att(s,"id")];if(!path)continue;const source=await z.text(path);if(!source)continue;const p=parseXML(source),b=blankSheet(att(s,"name","Sheet"+(sheets.length+1)));
 for(const c of nodes(p,"c")){const ref=att(c,"r"),q=decode(ref);if(!q)continue;if(q.r>=20000||q.c>=256){truncated=true;continue}const f=first(c,"f"),v=first(c,"v"),t=att(c,"t"),style=styles[Number(att(c,"s","0"))];let value="";
 if(f&&f.textContent)value="="+f.textContent.replace(/_xlfn\./gi,"");
 else if(f){unexpanded=true;value=v?.textContent||""}
 else if(t==="s")value=shared[Number(v?.textContent)]??"";
 else if(t==="inlineStr")value=nodes(c,"t").map(n=>n.textContent).join("");
 else if(t==="b")value=v?.textContent==="1"?"TRUE":"FALSE";
 else value=v?.textContent??"";
 if(value!=="")b.cells[ref]=value;if(style&&att(c,"s")!=="")b.styles[ref]=style;
 b.rows=Math.max(b.rows,q.r+1);b.cols=Math.max(b.cols,q.c+1);
 }
 const view=first(p,"sheetView"),pane=first(view,"pane");b.hideGrid=att(view,"showGridLines")==="0";b.freezeRow=Number(att(pane,"ySplit"))>0;b.freezeCol=Number(att(pane,"xSplit"))>0;b.printOrientation=att(first(p,"pageSetup"),"orientation")==="landscape"?"landscape":"portrait";
 b.validation={};for(const v of nodes(p,"dataValidation")){const ref=att(v,"sqref"),q=decode(ref);if(!q||q.r>=20000||q.c>=256||!/^[A-Z]+[0-9]+$/.test(ref))continue;const t=att(v,"type"),formula=first(v,"formula1")?.textContent||"";if(t==="list"&&formula.startsWith('"')&&formula.endsWith('"'))b.validation[ref]={type:"list",values:formula.slice(1,-1).replaceAll('""','"')};else if((t==="whole"||t==="decimal")&&formula==="-9007199254740991"&&first(v,"formula2")?.textContent==="9007199254740991")b.validation[ref]={type:t==="whole"?"whole":"number"}}
 sheets.push(b)}
 if(!sheets.length)throw Error("No supported worksheets found");out.data={sheets,active:0};out.source="office-import";out.warnings=["XLSX import is a simplified conversion. Charts, pivots, drawings, macros, merges, external links, validations and custom formats may not be preserved. Only supported formulas calculate here."];
 if(truncated)out.warnings.push("Cells beyond 20,000 rows or 256 columns were excluded. Keep the original.");if(unexpanded)out.warnings.push("Shared/array formula followers were imported as cached values.");return out;
}
export function importCsv(text){const d=newDoc("sheet"),rows=parseCSV(text),s=d.data.sheets[0];if(rows.length>20000||rows.some(r=>r.length>256))throw Error("CSV exceeds the current 20,000 × 256 supported grid");
 rows.forEach((row,r)=>row.forEach((v,c)=>{if(v!=="")s.cells[addr(r,c)]=v}));s.rows=Math.max(s.rows,rows.length);s.cols=Math.max(s.cols,...rows.map(r=>r.length));return d}
export function exportCsv(doc){const i=doc.data.active||0,s=doc.data.sheets[i],calc=createCalculator(doc.data.sheets);let r=0,c=0;for(const k of Object.keys(s.cells)){const q=decode(k);if(q){r=Math.max(r,q.r);c=Math.max(c,q.c)}}if((r+1)*(c+1)>2e6)throw Error("CSV export area is too large; reduce the used range");return writeCSV(Array.from({length:r+1},(_,y)=>Array.from({length:c+1},(_,x)=>{const v=calc.get(i,addr(y,x)); // Neutralize potentially executable text formulas in CSV.
 return typeof v==="string"&&/^[=+\-@\t\r]/.test(v)?"'"+v:v})))}
