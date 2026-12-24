import {test} from "node:test";import assert from "node:assert/strict";
import {createCalculator,addr,decode,parseCSV,writeCSV,displayValue} from "../src/formula.js";
import {makeZip,readZip,crc32} from "../src/zip.js";
test("cell addresses and CSV",()=>{assert.equal(addr(0,26),"AA1");assert.deepEqual(decode("$BC$4"),{r:3,c:54});const rows=[["a,b","quoted\"","line\nbreak"],["1","2","3"]];assert.deepEqual(parseCSV(writeCSV(rows)),rows)});
test("formula arithmetic, ranges, conditional and lookup",()=>{const s=[{name:"Sheet1",cells:{A1:"10",A2:"20",A3:"=SUM(A1:A2)",A4:"=A3*2+5",A5:'=IF(A4=65,"OK","BAD")',A6:"=AVERAGE(A1:A2)",A7:"=VLOOKUP(20,A1:B2,2,FALSE)",B1:"one",B2:"two",A8:"=SUMIF(A1:A2,\">10\")",A9:"=IFERROR(1/0,7)",A10:"='Other Sheet'!A1",A11:"=A11",A12:"=1/0",A13:"=UNKNOWN(3)",A14:'=COUNTIF(A1:A2,">0")'}},{name:"Other Sheet",cells:{A1:"42"}}];const e=createCalculator(s);
for(const [k,v] of Object.entries({A3:30,A4:65,A5:"OK",A6:15,A7:"two",A8:20,A9:7,A10:42,A11:"#CYCLE!",A12:"#DIV/0!",A13:"#NAME?",A14:2}))assert.equal(e.get(0,k),v,k)});
test("numeric formats",()=>{assert.equal(displayValue(.25,{format:"percent"}),"25.00%");assert.equal(displayValue(12,{format:"number"}),"12.00")});
test("ZIP store, integrity, bounds",async()=>{const b=makeZip({"hello.txt":"hello","doc/data.xml":"<root/>"});const z=await readZip(b);assert.equal(await z.text("hello.txt"),"hello");assert.equal(await z.text("doc/data.xml"),"<root/>");assert.equal(await z.text("missing"),null);assert.equal(crc32(new TextEncoder().encode("123456789")),0xcbf43926);await assert.rejects(readZip(b,{maxBytes:1}),/safety limit/);await assert.rejects(readZip(makeZip({"../x":"a"})),/Unsafe/);const bad=new Uint8Array(await b.arrayBuffer());bad[40]^=1;const zz=await readZip(bad);await assert.rejects(zz.get("hello.txt"),/Corrupt/)});
import {validEntry,filterRows,uniqueRows,safeRange} from "../src/grid-features.js";
import {newDoc,normalizeDoc} from "../src/storage.js";
test("validation, filtered rows and duplicate removal preserve source data",()=>{
 assert.equal(validEntry("12",{type:"whole"}),true);assert.equal(validEntry("12.5",{type:"whole"}),false);assert.equal(validEntry("=12",{type:"number"}),false);assert.equal(validEntry("A",{type:"list",values:"A, B"}),true);assert.equal(validEntry("C",{type:"list",values:"A, B"}),false);
 const sheet={rows:5,cells:{A1:"Header",A2:"Apple",A3:"Pear",A4:"Apple"},styles:{},filter:{start:1,end:3,col:0,text:"apple"}};
 assert.deepEqual(filterRows(sheet,k=>sheet.cells[k]),[0,1,3,4]);assert.equal(uniqueRows(sheet,{r1:1,r2:3,c1:0,c2:0}).length,2);assert.equal(sheet.cells.A4,"Apple");assert.equal(safeRange({r1:0,r2:99999,c1:0,c2:0}),null)
});
test("v0.2 sheet and slide native project normalization retains settings",()=>{
 const s=newDoc("sheet","budget"),sh=s.data.sheets[0];Object.assign(sh,{freezeRow:true,hideGrid:true,locked:true,filter:{start:1,end:3,col:0,text:"book"},validation:{B2:{type:"number"}},charts:[{title:"Budget",range:{r1:1,r2:2,c1:1,c2:1}}],comments:{B2:[{text:"Check",anchor:"B2",time:5}]}});
 const n=normalizeDoc(s).data.sheets[0];assert.equal(n.freezeRow,true);assert.equal(n.filter.text,"book");assert.equal(n.validation.B2.type,"number");assert.equal(n.charts[0].title,"Budget");assert.equal(n.comments.B2[0].text,"Check");
 const p=newDoc("slides");p.data.size="standard";p.data.slides[0].advance=6;p.data.slides[0].comments=[{text:"Check",time:2}];const d=normalizeDoc(p);assert.equal(d.data.size,"standard");assert.equal(d.data.slides[0].advance,6);assert.equal(d.data.slides[0].comments[0].text,"Check");
});
import {normalizePage,pageAppearance,pageDimensions,formatPageNumber,fieldHTML} from "../src/page-settings.js";
test("document page dimensions, custom margins and border normalization",()=>{
 const legacy={page:"A4",margin:76,appearance:{header:"Header <text>",border:"#223344"}};
 const p=normalizePage(legacy);assert.equal(p.margins.left,76);assert.equal(p.border.enabled,true);assert.equal(p.border.color,"#223344");assert.ok(pageAppearance(legacy).headerHtml.includes("&lt;text&gt;"));assert.ok(pageDimensions({page:"A4",orientation:"landscape"}).width>1000);
 const q=normalizePage({page:"A4",margins:{top:100,right:70,bottom:90,left:120},appearance:{headerDistance:40,footerDistance:50,pageBorder:{enabled:true,style:"double",width:2.5,offset:"text",space:{left:99},sides:{right:false}},differentFirst:true,pageNumbers:{format:"upperRoman",start:3}}});assert.equal(q.margins.right,70);assert.equal(q.headerDistance,40);assert.equal(q.border.style,"double");assert.equal(q.border.space.left,31);assert.equal(q.border.sides.right,false);assert.equal(q.numbers.start,3);assert.equal(q.differentFirst,true)
});
test("page fields and numbering formats",()=>{assert.equal(formatPageNumber(4,"upperRoman"),"IV");assert.equal(formatPageNumber(9,"lowerRoman"),"ix");assert.equal(formatPageNumber(27,"upperLetter"),"AA");assert.equal(formatPageNumber(28,"lowerLetter"),"ab");assert.equal(formatPageNumber(3,"decimal"),"3");assert.ok(fieldHTML("PAGE").includes('data-page-field="PAGE"'));assert.ok(fieldHTML("NUMPAGES").includes('data-page-field="NUMPAGES"'))});
