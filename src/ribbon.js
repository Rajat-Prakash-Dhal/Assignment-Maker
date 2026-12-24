import {$,$$,esc,ask,toast,clamp} from "./util.js";

// Existing command nodes are moved, never cloned: their listeners and values survive tab changes.
export function ribbon(toolbar, tabs, {type="doc",context=[]}={}){
 const fileCommands=[["file-save","Save","#save-now"],["file-office","Office download",'#export-menu [data-action="office"]'],["file-native","Native backup",'#export-menu [data-action="native"]'],["file-checkpoint","Checkpoint",'#export-menu [data-action="checkpoint"]'],["file-history","Version history",'#export-menu [data-action="history"]'],["file-home","Workspace","#back"]];
 for(const [id,label,selector] of fileCommands){const el=document.createElement("button");el.type="button";el.id="r-"+id;el.textContent=label;el.onclick=()=>document.querySelector(selector)?.click();toolbar.append(el)}
 tabs={File:{"Save and export":"#r-file-save|#r-file-office|#r-file-native","Recovery":"#r-file-checkpoint|#r-file-history","Navigation":"#r-file-home"},...tabs};
 const controls=[...toolbar.children].filter(n=>!n.classList.contains("sep"));
 const iconMap={"r-file-save":"↓","r-file-office":"↗","r-file-native":"↓","r-file-checkpoint":"◇","r-file-history":"◷","r-file-home":"⌂","doc-image":"▧","doc-table":"▦","doc-link":"↗","d-sketch":"✎","d-copy":"▣","d-cut":"✂","d-paste":"▤","sheet-chart":"▥","s-chart-save":"▥","s-filter":"▽","s-sketch":"✎","add-image":"▧","add-text":"T","add-video":"▷","add-audio":"♪","p-draw":"✎","p-table":"▦","p-chart":"▥","p-begin":"▷","p-presenter":"▷","p-timeline":"◷"};
 for(const node of controls)if(iconMap[node.id])node.dataset.commandIcon=iconMap[node.id];
 const strip=document.createElement("div"), rail=document.createElement("div"), panels=document.createElement("div");
 strip.className="ribbon-strip";rail.className="ribbon-tabs";rail.setAttribute("role","tablist");panels.className="ribbon-panels";
 const collapse=document.createElement("button");collapse.type="button";collapse.className="ribbon-collapse";collapse.textContent="▴";collapse.title="Collapse ribbon";collapse.setAttribute("aria-label","Collapse ribbon");collapse.setAttribute("aria-expanded","true");
 strip.append(rail,collapse);const map=new Map(), used=new Set();let active="Home";
 for(const [name,groups] of Object.entries(tabs)){
  const tab=document.createElement("button"), panel=document.createElement("section");const id="ribbon-"+type+"-"+name.toLowerCase().replaceAll(" ","-");
  tab.id=id+"-tab";tab.type="button";tab.className="ribbon-tab";tab.textContent=name;tab.setAttribute("role","tab");tab.setAttribute("aria-controls",id);panel.id=id;panel.className="ribbon-panel";panel.setAttribute("role","tabpanel");panel.setAttribute("aria-labelledby",tab.id);panel.hidden=true;
  for(const [label,selectors] of Object.entries(groups)){const group=document.createElement("div"), body=document.createElement("div"), caption=document.createElement("div");group.className="ribbon-group";body.className="ribbon-tools";caption.className="ribbon-caption";caption.textContent=label;
   for(const selector of selectors.split("|"))for(const node of controls.filter(n=>n.matches(selector.trim()))){if(!used.has(node)){used.add(node);body.append(node)}}
   if(body.childElementCount){group.append(body,caption);panel.append(group)}
  }
  rail.append(tab);panels.append(panel);map.set(name,{tab,panel});tab.onclick=()=>{if(panels.hidden)toggle(false);activate(name)};
 }
 const remaining=controls.filter(n=>!used.has(n));if(remaining.length){const group=document.createElement("div"), body=document.createElement("div"), cap=document.createElement("div");group.className="ribbon-group";body.className="ribbon-tools";cap.className="ribbon-caption";cap.textContent="More";body.append(...remaining);group.append(body,cap);map.get("Home").panel.append(group)}
 function activate(name,focus=false){const item=map.get(name);if(!item||item.tab.hidden)return;active=name;for(const [n,{tab,panel}] of map){const on=n===name;tab.setAttribute("aria-selected",String(on));tab.tabIndex=on?0:-1;panel.hidden=!on}if(focus)item.tab.focus()}
 function toggle(state=!panels.hidden){panels.hidden=state;collapse.textContent=state?"▾":"▴";collapse.title=state?"Expand ribbon":"Collapse ribbon";collapse.setAttribute("aria-label",collapse.title);collapse.setAttribute("aria-expanded",String(!state))}
 rail.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;e.preventDefault();const items=[...map].filter(([,v])=>!v.tab.hidden),i=items.findIndex(([n])=>n===active),j=e.key==="Home"?0:e.key==="End"?items.length-1:(i+(e.key==="ArrowRight"?1:-1)+items.length)%items.length;activate(items[j][0],true)});
 collapse.onclick=()=>toggle();toolbar.replaceChildren(strip,panels);toolbar.classList.add("ribbon","ribbon-"+type);for(const name of context){const item=map.get(name);if(item){item.tab.hidden=true;item.tab.classList.add("context-tab")}}activate("Home");
 return {activate,context(name,show){const item=map.get(name);if(!item)return;item.tab.hidden=!show;if(!show&&active===name)activate("Home")},collapse:toggle};
}
export function appendTools(toolbar,html){toolbar.insertAdjacentHTML("beforeend",html)}
export const tool=(id,label,title=label)=>'<button type="button" id="'+id+'" title="'+esc(title)+'">'+esc(label)+'</button>';
export const menu=(id,label,options,value)=>'<select id="'+id+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+options.map(([v,t])=>'<option value="'+esc(v)+'"'+(v===value?" selected":"")+'>'+esc(t)+'</option>').join("")+'</select>';
export async function clipboardText(){try{return await navigator.clipboard.readText()}catch{toast("Clipboard access unavailable. Use your keyboard’s Paste shortcut.");return null}}
export async function copyText(text){try{await navigator.clipboard.writeText(text);toast("Copied")}catch{toast("Clipboard access unavailable. Use your keyboard’s Copy shortcut.")}}
export async function noteDialog(items, label="Comment",anchor=""){
 const list=Array.isArray(items)?items:[];const val=await ask(label+'s','<div class="review-list">'+(list.length?list.map((c,i)=>'<label class="review-entry"><span><strong>'+esc(c.anchor||"Note")+'</strong><small> '+esc(new Date(c.time||0).toLocaleString())+'</small></span><span>'+esc(c.text)+'</span><span><input type="checkbox" data-remove="'+i+'"> Remove</span></label>').join(""):'<p class="muted">No comments yet.</p>')+'</div><label>Add '+label.toLowerCase()+'<textarea id="review-note" rows="3" maxlength="2000" placeholder="Write a note"></textarea></label><p class="small muted">Saved in the native project only.</p>',[["Cancel",null],["Save",bg=>({remove:$$( "[data-remove]:checked",bg).map(e=>Number(e.dataset.remove)),text:$("#review-note",bg).value.trim()})]]);
 if(!val)return null;const updated=list.filter((_,i)=>!val.remove.includes(i));if(val.text)updated.push({anchor:String(anchor).slice(0,150),text:val.text.slice(0,2000),time:Date.now()});return updated.slice(-200)
}
export async function sketchDialog(){
 const promise=ask("Draw a sketch",'<div class="sketch-tools"><label>Tool<select id="sketch-mode"><option value="pen">Pen</option><option value="highlighter">Highlighter</option><option value="eraser">Eraser</option></select></label><label>Ink<input id="sketch-color" type="color" value="#244a36"></label><label>Width<input id="sketch-width" type="number" min="1" max="40" value="4"></label><button id="sketch-clear" class="secondary">Clear</button></div><canvas id="sketch-pad" width="640" height="320" aria-label="Draw with mouse, pen or touch"></canvas><p class="small muted">Your sketch is inserted as a PNG image.</p>',[["Cancel",null],["Insert",bg=>$("#sketch-pad",bg).toDataURL("image/png")]]);
 const pad=$("#sketch-pad"),g=pad.getContext("2d");let last=null;const point=e=>{const r=pad.getBoundingClientRect();return [(e.clientX-r.left)*pad.width/r.width,(e.clientY-r.top)*pad.height/r.height]};
 function stroke(a,b){const mode=$("#sketch-mode").value;g.lineCap="round";g.lineJoin="round";g.lineWidth=clamp($("#sketch-width").value,1,40)*(mode==="highlighter"?3:1);g.strokeStyle=$("#sketch-color").value;g.globalCompositeOperation=mode==="eraser"?"destination-out":"source-over";g.globalAlpha=mode==="highlighter"?.22:1;g.beginPath();g.moveTo(...a);g.lineTo(b[0]+.01,b[1]+.01);g.stroke()}
 pad.onpointerdown=e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);last=point(e);stroke(last,last)};pad.onpointermove=e=>{if(!last)return;const next=point(e);stroke(last,next);last=next};pad.onpointerup=pad.onpointercancel=()=>last=null;$("#sketch-clear").onclick=()=>g.clearRect(0,0,pad.width,pad.height);return promise
}
