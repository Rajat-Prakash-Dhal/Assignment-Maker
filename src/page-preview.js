import {$,$$,cleanHTML,toast,esc} from "./util.js";
import {normalizePage,pageAppearance,formatPageNumber,borderCSS} from "./page-settings.js";

function textBoundary(node,index){const w=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);let n,i=index;while(n=w.nextNode()){if(i<=n.length)return [n,i];i-=n.length}return [node,node.childNodes.length]}
function fragments(node,index){const [n,i]=textBoundary(node,index),a=document.createRange(),b=document.createRange();a.selectNodeContents(node);a.setEnd(n,i);b.selectNodeContents(node);b.setStart(n,i);const first=node.cloneNode(false),rest=node.cloneNode(false);first.append(a.cloneContents());rest.append(b.cloneContents());return [first,rest]}
function splitCandidate(node,fits,body){if(node.nodeType!==1||!["P","DIV","H1","H2","H3","H4","H5","H6","BLOCKQUOTE","PRE"].includes(node.tagName)||node.querySelector("table,img,ul,ol,.doc-field,.page-break,hr"))return null;
 const text=node.textContent||"";if(text.length<2)return null;let lo=1,hi=text.length-1,best=0;
 while(lo<=hi){const mid=Math.floor((lo+hi)/2),part=fragments(node,mid)[0];body.append(part);const ok=fits();part.remove();if(ok){best=mid;lo=mid+1}else hi=mid-1}
 if(!best)return null;let cut=best;for(let j=best;j>Math.max(1,best-40);j--)if(/\s/.test(text[j-1])){cut=j;break}
 if(cut===0||cut>=text.length)return null;return fragments(node,cut)
}
function makePage(stage,data,p,a,index){const sheet=document.createElement("section");sheet.className="doc-preview-sheet";sheet.style.width=p.dim.width+"px";sheet.style.minHeight=p.dim.height+"px";sheet.style.backgroundColor=a.color;
 const border=document.createElement("div");border.className="doc-page-border";borderCSS(border,p);sheet.append(border);
 if(a.watermark){const mark=document.createElement("div");mark.className="doc-print-watermark";mark.textContent=a.watermark;sheet.append(mark)}
 const variant=index===0&&a.differentFirst?"first":"",key=k=>variant?variant+k[0].toUpperCase()+k.slice(1)+"Html":k+"Html";
 const top=document.createElement("div"),bottom=document.createElement("div"),body=document.createElement("div");top.className="doc-preview-header doc-content";bottom.className="doc-preview-footer doc-content";body.className="doc-preview-body doc-content";
 top.innerHTML=a[key("header")];bottom.innerHTML=a[key("footer")];for(const el of [top,bottom])for(const f of $$("[data-page-field]",el)){f.textContent=f.dataset.pageField==="PAGE"?formatPageNumber(p.numbers.start+index,p.numbers.format):"888";f.removeAttribute("contenteditable")}
 for(const el of [top,bottom,body]){el.style.width=(p.dim.width-p.margins.left-p.margins.right)+"px";el.style.marginLeft=p.margins.left+"px"}
 top.style.paddingTop=p.headerDistance+"px";bottom.style.paddingBottom=p.footerDistance+"px";sheet.append(top,body,bottom);stage.append(sheet);
 const nonempty=el=>el.textContent.trim()||el.querySelector("img,table,hr,[data-page-field]");
 if(!nonempty(top))top.style.height=p.headerDistance+"px";if(!nonempty(bottom))bottom.style.height=p.footerDistance+"px";
 const topH=Math.max(p.margins.top,top.getBoundingClientRect().height+(nonempty(top)?5:0)),bottomH=Math.max(p.margins.bottom,bottom.getBoundingClientRect().height+(nonempty(bottom)?5:0));top.style.minHeight=topH+"px";bottom.style.minHeight=bottomH+"px";
 const avail=Math.max(24,p.dim.height-topH-bottomH);body.style.columnCount=String(a.columns);body.style.columnGap="32px";if(a.columns>1)body.style.height=avail+"px";
 const fits=()=>a.columns>1?body.scrollWidth<=body.clientWidth+2&&body.scrollHeight<=avail+2:body.getBoundingClientRect().height<=avail+.75;
 return {sheet,body,top,bottom,avail,topH,bottomH,fits,oversize:false,headerTooTall:topH+bottomH>p.dim.height-24}
}
async function preload(html){const t=document.createElement("template");t.innerHTML=html;const imgs=$$("img",t.content).slice(0,100);await Promise.race([Promise.all(imgs.map(el=>{const i=new Image;i.src=el.getAttribute("src");return i.decode?.().catch(()=>{})})),new Promise(r=>setTimeout(r,1700))]);try{await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,900))])}catch{}}
export async function openPagePreview(data,title="Document",printNow=false){
 if($(".doc-preview-overlay"))return;const p=normalizePage(data),a=pageAppearance(data,cleanHTML),html=cleanHTML(data.html);const overlay=document.createElement("div");overlay.className="doc-preview-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","Page preview");
 overlay.innerHTML='<div class="doc-preview-bar"><div><strong>'+esc(title)+'</strong><span class="preview-count">Preparing pages…</span></div><div class="row"><button class="secondary preview-close">Close</button><button class="primary preview-print" disabled>Print / Save PDF</button></div></div><div class="doc-preview-scroll"><div class="doc-preview-stage"></div></div><div class="doc-preview-note" role="status"></div>';
 document.body.append(overlay);const stage=$(".doc-preview-stage",overlay),note=$(".doc-preview-note",overlay),printBtn=$(".preview-print",overlay);stage.classList.add("measuring");
 const close=()=>{document.body.classList.remove("printing-document");overlay.remove();document.removeEventListener("keydown",escape)};const escape=e=>{if(e.key==="Escape")close()};document.addEventListener("keydown",escape);$(".preview-close",overlay).onclick=close;
 await preload(html+a.headerHtml+a.footerHtml+a.firstHeaderHtml+a.firstFooterHtml);if(!overlay.isConnected)return;
 try{
 const t=document.createElement("template");t.innerHTML=html;const queue=[...t.content.childNodes].filter(n=>n.nodeType===1||(n.nodeType===3&&n.nodeValue.trim())).map(n=>{if(n.nodeType===1)return n.cloneNode(true);const el=document.createElement("p");el.textContent=n.nodeValue;return el});let pages=[],current=makePage(stage,data,p,a,0);pages.push(current);
 const add=()=>{current=makePage(stage,data,p,a,pages.length);pages.push(current)};
 let warn=current.headerTooTall,iterations=0;
 while(queue.length){
   if(++iterations>20000||pages.length>=500){throw Error("Preview exceeds the 500-page safety limit. Export DOCX or split the document before printing.")}
   const n=queue.shift();if(n.classList?.contains("page-break")){add();continue}
   current.body.append(n);if(current.fits())continue;n.remove();
   const parts=splitCandidate(n,current.fits,current.body);
   if(parts){current.body.append(parts[0]);queue.unshift(parts[1]);add();continue}
   if(current.body.childElementCount){queue.unshift(n);add();continue}
   // An oversized atomic block must never be cropped. Render it in full, even
   // if the physical print dialog needs to continue it on an additional sheet.
   current.body.append(n);current.body.style.height="auto";current.body.style.columnCount="1";current.sheet.style.minHeight=Math.max(p.dim.height,current.topH+current.body.getBoundingClientRect().height+current.bottomH)+"px";current.sheet.classList.add("doc-oversize");current.oversize=true;warn=true;if(queue.length)add()
 }
 for(const [i,page] of pages.entries()){if(page.headerTooTall)warn=true;for(const f of $$("[data-page-field]",page.sheet)){f.textContent=f.dataset.pageField==="PAGE"?formatPageNumber(p.numbers.start+i,p.numbers.format):String(pages.length);f.removeAttribute("contenteditable")}}
 stage.classList.remove("measuring");$(".preview-count",overlay).textContent=pages.length+" page"+(pages.length===1?"":"s");if(warn)note.textContent="A complex or oversized block extends beyond one page. No content is cropped in preview, but browser print may add sheets and page numbers may differ. For exact pagination, inspect the exported DOCX.";
 else note.textContent="Preview uses browser font metrics. The receiving DOCX reader may paginate differently.";
 printBtn.disabled=false;const print=()=>{const style=document.createElement("style");style.textContent="@page { size: "+p.dim.width+"px "+p.dim.height+"px; margin: 0; }";document.head.append(style);document.body.classList.add("printing-document");const cleanup=()=>{document.body.classList.remove("printing-document");style.remove();window.removeEventListener("afterprint",cleanup)};window.addEventListener("afterprint",cleanup,{once:true});try{window.print()}catch(e){cleanup();toast("Print dialog unavailable.")}setTimeout(cleanup,120000)};printBtn.onclick=print;if(printNow)requestAnimationFrame(()=>{if(overlay.isConnected)print()});
 }catch(e){stage.classList.remove("measuring");stage.replaceChildren();note.textContent=e.message;toast(e.message,6000)}
}
