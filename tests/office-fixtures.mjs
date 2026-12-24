// Test-only DOM fixture for the two basic DOCX paragraphs. The real browser
// workflow is covered separately by browser_smoke.py.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {newDoc,blankSlide,slideText} from '../src/storage.js';
import {exportDocx} from '../src/docx.js';
import {exportPptx} from '../src/pptx.js';
import {exportXlsx} from '../src/xlsx.js';
const dir=process.argv[2]||'/tmp/assignment-maker-fixtures';
await mkdir(dir,{recursive:true});
const fixture='<h1>Project report</h1><p style="text-align:justify;line-height:1.5;margin-left:12pt;margin-bottom:6pt"><span style="font-family:Times New Roman;font-size:14.5pt;font-weight:bold;font-style:italic">Assignment-Maker test report</span><sub>2</sub></p>';
// Narrow adapter for deterministic fixture XML generation only. The browser smoke
// script exercises the real HTML DOM when a test browser is installed.
const camel=k=>k.replace(/-([a-z])/g,(_,v)=>v.toUpperCase());
function styleObject(raw=""){const map=new Map(),obj={};const set=(k,v)=>{map.set(k,v);obj[camel(k)]=v};Object.defineProperty(obj,"cssText",{set(v){String(v).split(";").forEach(d=>{const i=d.indexOf(":");if(i>=0)set(d.slice(0,i).trim(),d.slice(i+1).trim())})}});obj.setProperty=set;obj.getPropertyValue=k=>map.get(k)||"";obj[Symbol.iterator]=()=>map.keys();obj.cssText=raw;return obj}
function parseFixture(html){const root={childNodes:[]},stack=[root],all=[];for(const match of html.matchAll(/<\/?[A-Za-z][^>]*>|[^<]+/g)){const token=match[0];if(token[0]!=="<"){stack.at(-1).childNodes.push({nodeType:3,nodeValue:token});continue}if(token.startsWith("</")){stack.pop();continue}const tag=/^<([A-Za-z][A-Za-z0-9]*)/.exec(token)[1].toUpperCase(),attrs=new Map();for(const x of token.matchAll(/([\w-]+)="([^"]*)"/g))attrs.set(x[1],x[2]);const el={nodeType:1,tagName:tag,style:styleObject(attrs.get("style")||""),childNodes:[],get children(){return this.childNodes.filter(n=>n.nodeType===1)},get className(){return attrs.get("class")||""},get attributes(){return [...attrs].map(([name,value])=>({name,value}))},getAttribute:k=>attrs.get(k)||null,removeAttribute:k=>attrs.delete(k),setAttribute:(k,v)=>attrs.set(k,v),set textContent(v){this.childNodes=[{nodeType:3,nodeValue:v}]},querySelectorAll:()=>[]};stack.at(-1).childNodes.push(el);all.push(el);if(tag!=="BR"&&tag!=="IMG"&&tag!=="HR")stack.push(el)}root.querySelectorAll=()=>all;return root}
globalThis.document={createElement(tag){if(tag==="div")return {style:styleObject()};if(tag!=="template")throw Error("Unexpected fixture DOM call");let html="",content=parseFixture("");return {set innerHTML(v){html=v;content=parseFixture(v)},get innerHTML(){return html},get content(){return content}}}};
const d=newDoc('doc');d.data.html=fixture;d.data.margins={top:96,right:64,bottom:88,left:120};
d.data.appearance={headerHtml:'<p style="text-align:right"><span style="font-size:15.5pt;font-weight:bold;font-style:italic;color:#224466">Assignment</span></p>',footerHtml:'<p style="text-align:center">Student · Page <span class="doc-field" data-page-field="PAGE" contenteditable="false">[Page]</span> of <span class="doc-field" data-page-field="NUMPAGES" contenteditable="false">[Pages]</span></p>',differentFirst:true,firstHeaderHtml:'<p>First page</p>',firstFooterHtml:'<p>First footer</p>',headerDistance:42,footerDistance:36,pageNumbers:{start:3,format:"upperRoman"},columns:2,pageBorder:{enabled:true,style:"double",width:2.5,offset:"text",color:"#445566",space:{top:8,right:9,bottom:10,left:11},sides:{top:true,right:false,bottom:true,left:true}},color:"#fefefe"};
const x=newDoc('sheet','budget');Object.assign(x.data.sheets[0],{freezeRow:true,freezeCol:true,hideGrid:true,printRange:{r1:0,r2:3,c1:0,c2:3},printOrientation:"landscape",validation:{B2:{type:"number"},A2:{type:"list",values:"Books,Travel"}},charts:[{title:"Budget chart",range:{r1:1,r2:2,c1:1,c2:1}}]});
const p=newDoc('slides');p.data.size='standard';p.data.slides[0].notes='Speaker note';
const second=blankSlide();second.objects=[{...p.data.slides[0].objects[0],x:180},slideText('Slide two')];second.transition='morph';second.advance=3;p.data.slides.push(second);
for(const [name,blob] of [['report.docx',await exportDocx(d)],['budget.xlsx',await exportXlsx(x)],['deck.pptx',await exportPptx(p)]]) {
 await writeFile(join(dir,name),new Uint8Array(await blob.arrayBuffer()));
 console.log('Wrote '+name);
}
