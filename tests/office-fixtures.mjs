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
const fixture='<h1>Project report</h1><p>Assignment-Maker test report</p>';
const element=(tag,value)=>({nodeType:1,tagName:tag,attributes:[],className:'',style:{textDecoration:''},children:[],childNodes:[{nodeType:3,nodeValue:value}],getAttribute:()=>null,removeAttribute(){}});
globalThis.document={createElement(tag){if(tag!=='template')throw Error('Unexpected fixture DOM call');const elements=[element('H1','Project report'),element('P','Assignment-Maker test report')];return {set innerHTML(v){if(v!==fixture)throw Error('Unexpected fixture HTML')},get innerHTML(){return fixture},content:{childNodes:elements,querySelectorAll:()=>elements}}}};
const d=newDoc('doc');d.data.html=fixture;
const x=newDoc('sheet','budget');
const p=newDoc('slides');p.data.slides[0].notes='Speaker note';
const second=blankSlide();second.objects=[{...p.data.slides[0].objects[0],x:180},slideText('Slide two')];second.transition='morph';p.data.slides.push(second);
for(const [name,blob] of [['report.docx',await exportDocx(d)],['budget.xlsx',await exportXlsx(x)],['deck.pptx',await exportPptx(p)]]) {
 await writeFile(join(dir,name),new Uint8Array(await blob.arrayBuffer()));
 console.log('Wrote '+name);
}
