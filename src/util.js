export const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
export const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const xml=esc;
export const clamp=(v,l,h)=>Math.min(h,Math.max(l,Number(v)||0));
export const clone=v=>structuredClone(v);
export const date=v=>new Date(v).toLocaleString(undefined,{month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"});
export const TYPES={doc:{name:"Document",letter:"D",ext:"docx",mime:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"},sheet:{name:"Spreadsheet",letter:"S",ext:"xlsx",mime:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"},slides:{name:"Presentation",letter:"P",ext:"pptx",mime:"application/vnd.openxmlformats-officedocument.presentationml.presentation"}};
export const FONT_LIST=["Arial","Calibri","Georgia","Times New Roman","Verdana","Trebuchet MS","Tahoma","Courier New","Helvetica","Helvetica Neue","Aptos","Cambria","Consolas","Garamond","Palatino","Book Antiqua","Arial Narrow","Segoe UI","Century Gothic","Open Sans","Liberation Sans","Liberation Serif","Liberation Mono","system-ui","serif","sans-serif","monospace"];
export function filename(s,ext){return ((s||"Untitled").replace(/[\\/:*?"<>|\u0000-\u001f]/g,"_").slice(0,100)||"Untitled")+"."+ext}
export function download(data,name,type="application/octet-stream"){
 const blob=data instanceof Blob?data:new Blob([data],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function toast(msg,ms=3600){const e=$("#toast");e.textContent=msg;e.className="toast";clearTimeout(toast.t);toast.t=setTimeout(()=>{e.className="";e.textContent=""},ms)}
export function ask(title,body,actions=[["Cancel",null],["Continue",true]]){
 return new Promise(resolve=>{const bg=document.createElement("div");bg.className="modal-bg";bg.innerHTML='<section class="modal" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><h2>'+esc(title)+'</h2>'+body+'<div class="modal-actions"></div></section>';document.body.append(bg);
 let done=false;const finish=v=>{if(done)return;done=true;document.removeEventListener("keydown",key);bg.remove();resolve(v)};const key=e=>{if(e.key==="Escape")finish(null)};document.addEventListener("keydown",key);for(const [i,[label,val]] of actions.entries()){const b=document.createElement("button");b.textContent=label;b.className=i===actions.length-1?"primary":"secondary";b.onclick=()=>finish(typeof val==="function"?val(bg):val);$(".modal-actions",bg).append(b)};bg.addEventListener("click",e=>{if(e.target===bg)finish(null)});setTimeout(()=>($("input,textarea,select",bg)||$("button",bg))?.focus(),0)})
}
export function chooseFile(accept){return new Promise(resolve=>{const f=document.createElement("input");f.type="file";f.accept=accept;f.onchange=()=>resolve(f.files[0]||null);f.oncancel=()=>resolve(null);f.click()})}
export const fileData=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});
export function dataBytes(url){const m=/^data:([^;,]+);base64,([a-zA-Z0-9+/=\r\n]+)$/.exec(url||"");if(!m)throw Error("Unsupported embedded file");return {mime:m[1],bytes:Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))}}
export function toData(bytes,mime){let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return "data:"+mime+";base64,"+btoa(s)}
export function mimeFor(name){return ({png:"image/png",jpeg:"image/jpeg",jpg:"image/jpeg",gif:"image/gif",webp:"image/webp",mp4:"video/mp4",webm:"video/webm",mp3:"audio/mpeg",wav:"audio/wav",ogg:"audio/ogg",m4a:"audio/mp4"}[name.toLowerCase().split(".").pop()]||"application/octet-stream")}
export function safeData(s,kind="image"){if(typeof s!=="string"||!["image","video","audio"].includes(kind))return false;return new RegExp("^data:"+kind+"/(?:png|jpeg|jpg|gif|webp|mp4|webm|mpeg|wav|ogg|x-wav|aac|m4a);base64,[A-Za-z0-9+/=\\r\\n]+$","i").test(s)}
export function imageSize(s){return new Promise((resolve,reject)=>{const i=new Image;i.onload=()=>resolve({width:i.naturalWidth,height:i.naturalHeight});i.onerror=()=>reject(Error("Image could not be decoded"));i.src=s})}
const allowed=new Set(["P","DIV","SPAN","BR","H1","H2","H3","H4","H5","H6","B","STRONG","I","EM","U","S","STRIKE","SUB","SUP","UL","OL","LI","TABLE","THEAD","TBODY","TFOOT","TR","TD","TH","IMG","A","BLOCKQUOTE","HR","FONT","PRE","CODE"]);
const allowStyle=new Set(["color","background-color","font-family","font-size","font-weight","font-style","text-decoration","text-decoration-line","text-decoration-style","text-decoration-color","text-align","vertical-align","line-height","margin","margin-left","margin-right","margin-top","margin-bottom","padding","padding-left","padding-right","padding-top","padding-bottom","width","height","border","border-color","border-width","border-style","border-top","border-right","border-bottom","border-left","border-top-width","border-right-width","border-bottom-width","border-left-width","border-top-style","border-right-style","border-bottom-style","border-left-style","border-top-color","border-right-color","border-bottom-color","border-left-color","list-style-type","text-indent","letter-spacing","font-variant","font-variant-caps","white-space","break-after"]);
export function cleanHTML(html){
 const temp=document.createElement("template");temp.innerHTML=String(html??"").slice(0,30_000_000);
 for(const el of [...temp.content.querySelectorAll("*")]){
  if(!allowed.has(el.tagName)){if(["SCRIPT","STYLE","IFRAME","OBJECT","EMBED","LINK","META","SVG","MATH","FORM","VIDEO","AUDIO"].includes(el.tagName)){el.remove();continue}el.replaceWith(...el.childNodes);continue}
  const attrs=[...el.attributes], st=el.getAttribute("style")||"";for(const a of attrs){if(!["style","src","href","alt","width","height","colspan","rowspan","start","face","size","color","class","contenteditable","align","data-page-field","data-page-auto"].includes(a.name))el.removeAttribute(a.name)}
  if(el.tagName==="IMG"){if(!safeData(el.getAttribute("src"))){el.remove();continue}}else el.removeAttribute("src");
  if(el.tagName==="A"){const href=el.getAttribute("href")||"";if(!/^(https?:|mailto:|#)/i.test(href))el.removeAttribute("href");el.setAttribute("rel","noopener noreferrer")}else el.removeAttribute("href");
  const field=el.tagName==="SPAN"&&["PAGE","NUMPAGES"].includes(el.getAttribute("data-page-field"));if(field){el.setAttribute("class","doc-field");el.setAttribute("contenteditable","false");el.textContent=el.getAttribute("data-page-field")==="PAGE"?"[Page]":"[Pages]"}else{el.removeAttribute("data-page-field");if(el.getAttribute("class")!=="page-break")el.removeAttribute("class");else el.setAttribute("contenteditable","false");if(el.getAttribute("class")!=="page-break")el.removeAttribute("contenteditable")}
  if(el.tagName!=="P"||el.getAttribute("data-page-auto")!=="1")el.removeAttribute("data-page-auto");
  if(st){const s=document.createElement("div").style;s.cssText=st;el.removeAttribute("style");for(const prop of Array.from(s)){const v=s.getPropertyValue(prop);if(allowStyle.has(prop)&&!/(url\s*\(|expression\s*\(|var\s*\(|javascript:)/i.test(v))el.style.setProperty(prop,v)}}
 }
 return temp.innerHTML;
}
export function parseXML(s){if(typeof s!=="string"||/<!DOCTYPE|<!ENTITY/i.test(s))throw Error("Unsupported XML");const doc=new DOMParser().parseFromString(s,"application/xml");if(doc.getElementsByTagName("parsererror").length)throw Error("Invalid Office XML");return doc}
export const nodes=(node,name)=>node?[...node.getElementsByTagNameNS("*",name)]:[];
export const first=(node,name)=>node?nodes(node,name)[0]:null;
export const children=(node,name)=>[...(node?.children||[])].filter(x=>x.localName===name);
export const att=(node,name,fallback="")=>{if(!node)return fallback;return [...node.attributes].find(a=>a.localName===name)?.value??fallback};
export function resolvePath(base,target){const parts=(target.startsWith("/")?target.slice(1):base.slice(0,base.lastIndexOf("/")+1)+target).split("/"), out=[];for(const p of parts){if(p==="..")out.pop();else if(p&&p!==".")out.push(p)}return out.join("/")}
export function relMap(doc,base){const out={};for(const r of nodes(doc,"Relationship")){if(att(r,"TargetMode")==="External")continue;out[att(r,"Id")]=resolvePath(base,att(r,"Target"));}return out}
export function tableCell(n){return Number.isFinite(n)?String(Math.round(n*1e10)/1e10):String(n??"")}
export function fmtColor(s,fallback="#222222"){return /^#[0-9a-f]{6}$/i.test(s||"")?s:fallback}
export function hex6(v, fallback="000000"){if(!v)return fallback;let c=String(v).trim();if(/^#[0-9a-f]{6}$/i.test(c))return c.slice(1).toUpperCase();if(/^#[0-9a-f]{3}$/i.test(c))return [...c.slice(1)].map(x=>x+x).join("").toUpperCase();let m=/rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/i.exec(c);return m?m.slice(1,4).map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,"0")).join("").toUpperCase():fallback}
