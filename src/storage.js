import {normalizePage,pageAppearance} from "./page-settings.js";
import {safeRange} from "./grid-features.js";
import {uid,clone,cleanHTML,TYPES,clamp,safeData,fmtColor} from "./util.js";
const name="assignment-maker-v1"; let dbPromise;
function db(){return dbPromise??=new Promise((resolve,reject)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore("documents",{keyPath:"id"});d.createObjectStore("versions",{keyPath:"id"}).createIndex("docId","docId")};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Storage is locked by another tab"))})}
async function transact(store,mode,fn){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction(store,mode),s=t.objectStore(store),r=fn(s);let value;r.onsuccess=()=>value=r.result;t.oncomplete=()=>resolve(value);t.onerror=()=>reject(t.error||r.error);t.onabort=()=>reject(t.error||Error("Storage transaction aborted"));})}
export const listDocs=()=>transact("documents","readonly",s=>s.getAll());
export const getDoc=id=>transact("documents","readonly",s=>s.get(id));
export const putDoc=d=>transact("documents","readwrite",s=>s.put(d));
export const removeDoc=id=>transact("documents","readwrite",s=>s.delete(id));
export const versions=id=>transact("versions","readonly",s=>s.index("docId").getAll(id));
export const removeVersion=id=>transact("versions","readwrite",s=>s.delete(id));
export async function checkpoint(d){
 const entry={id:uid(),docId:d.id,time:Date.now(),document:clone(d)};await transact("versions","readwrite",s=>s.put(entry));
 const old=(await versions(d.id)).sort((a,b)=>b.time-a.time).slice(5);for(const x of old)await removeVersion(x.id);
}
export function blankSheet(name="Sheet1"){return {id:uid(),name,cells:{},styles:{},rows:200,cols:26,widths:{}}}
export function blankSlide(bg="#ffffff"){return {id:uid(),background:bg,notes:"",transition:"none",duration:.7,objects:[]}}
export function slideText(text,x=90,y=120,w=780,h=120,props={}){return {id:uid(),type:"text",x,y,w,h,rotation:0,text,font:"Arial",size:42,color:"#19382b",fill:"transparent",bold:true,italic:false,align:"left",opacity:1,animation:"none",delay:0,duration:.6,...props}}
export function newDoc(type,template="blank"){
 const d={version:1,id:uid(),type,title:"Untitled "+TYPES[type].name,created:Date.now(),updated:Date.now(),data:{},source:"native",warnings:[]};
 if(type==="doc"){d.data={html:"<p><br></p>",page:"A4",orientation:"portrait",margin:76};if(template==="report"){d.title="Project report";d.data.html="<h1 style='text-align:center'>Project Title</h1><p style='text-align:center'>Student name · Department · Date</p><hr><h2>Abstract</h2><p>Summarise your project here.</p><h2>Introduction</h2><p><br></p><h2>Methodology</h2><p><br></p><h2>Results and discussion</h2><p><br></p><h2>Conclusion</h2><p><br></p><h2>References</h2><ol><li><br></li></ol>"}}
 if(type==="sheet"){d.data={sheets:[blankSheet()],active:0};if(template==="budget"){d.title="Student budget";const s=d.data.sheets[0];s.name="Budget";s.cells={A1:"Category",B1:"Planned",C1:"Actual",D1:"Remaining",A2:"Books",B2:"1000",C2:"750",D2:"=B2-C2",A3:"Travel",B3:"2000",C3:"1500",D3:"=B3-C3",A4:"Total",B4:"=SUM(B2:B3)",C4:"=SUM(C2:C3)",D4:"=SUM(D2:D3)"};for(let i=0;i<4;i++)s.styles[String.fromCharCode(65+i)+"1"]={bold:true,bg:"#dbeee1"}}}
 if(type==="slides"){const s=blankSlide(template==="pitch"?"#e3eee5":"#ffffff");s.objects=[slideText(template==="pitch"?"Your project":"Presentation title",90,164,780,110,{size:57}),slideText("Subtitle · Name · Date",90,282,780,65,{size:24,bold:false,color:"#526e60"})];d.data={slides:[s],active:0}}
 return d;
}
const textList=v=>Array.isArray(v)?v.slice(0,200).map(x=>String(x??"").slice(0,2000)):[];
const commentList=v=>Array.isArray(v)?v.slice(-200).map(x=>({anchor:String(x?.anchor||"").slice(0,150),text:String(x?.text||"").slice(0,2000),time:clamp(x?.time,0,8640000000000000)})):[];
const cellKey=k=>/^[A-Z]{1,3}[1-9][0-9]{0,5}$/.test(k);
export function normalizeDoc(input){
 if(!input||!TYPES[input.type]||!input.data)throw Error("Not a supported Assignment-Maker document");
 const out=newDoc(input.type);out.title=String(input.title||out.title).slice(0,180);out.source="native";out.warnings=[];
 let d=input.data;
 if(out.type==="doc"){const page=normalizePage(d);out.data={html:cleanHTML(d.html),page:["A4","Letter","Legal"].includes(d.page)?d.page:"A4",orientation:d.orientation==="landscape"?"landscape":"portrait",margin:page.margins.left,margins:page.margins,appearance:pageAppearance(d,cleanHTML),comments:commentList(d.comments),sources:textList(d.sources),endnotes:textList(d.endnotes),...(typeof d.baseline==="string"?{baseline:d.baseline.slice(0,1e6)}:{})}}

 if(out.type==="sheet"){if(!Array.isArray(d.sheets)||!d.sheets.length)throw Error("No worksheets");out.data={sheets:d.sheets.slice(0,100).map((s,i)=>{const b=blankSheet(String(s.name||"Sheet"+(i+1)).slice(0,31));b.rows=clamp(s.rows||200,50,20000);b.cols=clamp(s.cols||26,10,256);
 for(const [k,v] of Object.entries(s.cells||{})){if(/^[A-Z]{1,3}[1-9][0-9]{0,5}$/.test(k))b.cells[k]=String(v??"").slice(0,32767)}
 for(const [k,v] of Object.entries(s.styles||{})){if(!/^[A-Z]{1,3}[1-9][0-9]{0,5}$/.test(k)||!v)continue;b.styles[k]={bold:!!v.bold,italic:!!v.italic,underline:!!v.underline,bg:fmtColor(v.bg,""),color:fmtColor(v.color,""),align:["left","center","right"].includes(v.align)?v.align:"",format:["number","percent","currency","date","text"].includes(v.format)?v.format:"",size:clamp(v.size||13,8,30),font:String(v.font||"Arial").slice(0,50)}}
 b.hideGrid=!!s.hideGrid;b.freezeRow=!!s.freezeRow;b.freezeCol=!!s.freezeCol;b.locked=!!s.locked;b.printOrientation=s.printOrientation==="landscape"?"landscape":"portrait";b.printRange=safeRange(s.printRange,b.rows,b.cols);
 if(s.filter){const f=s.filter;b.filter={start:Math.round(clamp(f.start,0,b.rows-1)),end:Math.round(clamp(f.end,0,b.rows-1)),col:Math.round(clamp(f.col,0,b.cols-1)),text:String(f.text||"").slice(0,1000)}}
 b.validation={};for(const [k,v] of Object.entries(s.validation||{}).slice(0,100000))if(cellKey(k)&&["number","whole","list"].includes(v?.type))b.validation[k]={type:v.type,values:String(v.values||"").slice(0,2000)};
 b.comments={};for(const [k,v] of Object.entries(s.comments||{}).slice(0,10000))if(cellKey(k))b.comments[k]=commentList(v);
 b.charts=(Array.isArray(s.charts)?s.charts:[]).slice(0,30).map(x=>({title:String(x?.title||"Chart").slice(0,150),range:safeRange(x?.range,b.rows,b.cols)})).filter(x=>x.range);
 b.attachments=(Array.isArray(s.attachments)?s.attachments:[]).slice(0,20).filter(x=>safeData(x?.src,"image")&&x.src.length<=7e6).map(x=>({name:String(x.name||"Image").slice(0,200),src:x.src}));
 return b}),active:0}}
 if(out.type==="slides"){if(!Array.isArray(d.slides)||!d.slides.length)throw Error("No slides");out.data={slides:d.slides.slice(0,200).map(s=>{const b=blankSlide(fmtColor(s.background,"#ffffff"));b.notes=String(s.notes||"").slice(0,20000);b.comments=commentList(s.comments);b.advance=clamp(s.advance||0,0,600);b.transition=["none","fade","push","wipe","zoom","morph"].includes(s.transition)?s.transition:"none";b.duration=clamp(s.duration||.7,.1,5);b.objects=(s.objects||[]).slice(0,300).map(o=>{if(!["text","rect","ellipse","line","image","video","audio"].includes(o.type))return null;if(["image","video","audio"].includes(o.type)&&!safeData(o.src,o.type))return null;return {...slideText(String(o.text||"").slice(0,20000)),id:typeof o.id==="string"?o.id.slice(0,100):uid(),type:o.type,x:clamp(o.x,-960,1920),y:clamp(o.y,-540,1080),w:clamp(o.w,10,1920),h:clamp(o.h,10,1080),rotation:clamp(o.rotation,-360,360),size:clamp(o.size||26,8,200),font:String(o.font||"Arial").slice(0,55),color:fmtColor(o.color,"#222222"),fill:o.fill==="transparent"?"transparent":fmtColor(o.fill,"#dceee0"),bold:!!o.bold,italic:!!o.italic,align:["left","center","right"].includes(o.align)?o.align:"left",opacity:clamp(o.opacity??1,0,1),animation:["none","fade-in","fly-in","zoom-in","pulse","fade-out"].includes(o.animation)?o.animation:"none",delay:clamp(o.delay||0,0,30),duration:clamp(o.duration||.6,.1,10),src:o.src,name:String(o.name||"").slice(0,200),autoplay:!!o.autoplay,loop:!!o.loop,volume:clamp(o.volume??1,0,1)}}).filter(Boolean);return b}),active:0,size:d.size==="standard"?"standard":"wide"}}
 return out;
}
