import {makeZip,readZip} from "./zip.js";
import {XHDR,rootRels,rels,contentTypes,relationships,extByMime} from "./office-common.js";
import {xml,esc,parseXML,children,nodes,first,att,dataBytes,toData,mimeFor,hex6,cleanHTML,safeData,imageSize} from "./util.js";
import {newDoc} from "./storage.js";
const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main", R="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const WNS='xmlns:w="'+W+'" xmlns:r="'+R+'" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const pstyles=XHDR+'<w:styles xmlns:w="'+W+'"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:sz w:val="24"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'+Array.from({length:6},(_,i)=>'<w:style w:type="paragraph" w:styleId="Heading'+(i+1)+'"><w:name w:val="heading '+(i+1)+'"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="'+i+'"/><w:spacing w:before="240" w:after="100"/></w:pPr><w:rPr><w:b/><w:sz w:val="'+(i===0?48:i===1?36:28)+'"/></w:rPr></w:style>').join("")+'</w:styles>';
const numbering=XHDR+'<w:numbering xmlns:w="'+W+'">'+["bullet","decimal"].map((typ,i)=>'<w:abstractNum w:abstractNumId="'+i+'">'+Array.from({length:9},(_,j)=>'<w:lvl w:ilvl="'+j+'"><w:start w:val="1"/><w:numFmt w:val="'+typ+'"/><w:lvlText w:val="'+(i===0?"•":"%"+(j+1)+".")+'"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="'+(720+j*360)+'" w:hanging="360"/></w:pPr></w:lvl>').join("")+'</w:abstractNum><w:num w:numId="'+(i+1)+'"><w:abstractNumId w:val="'+i+'"/></w:num>').join("")+'</w:numbering>';
function cssProps(el,base={}){const p={...base},s=el.style,tag=el.tagName;
 if(["B","STRONG"].includes(tag)||s.fontWeight==="bold"||Number(s.fontWeight)>=600)p.bold=true;
 if(["I","EM"].includes(tag)||s.fontStyle==="italic")p.italic=true;if(tag==="U"||s.textDecoration.includes("underline"))p.underline=true;
 if(["S","STRIKE"].includes(tag)||s.textDecoration.includes("line-through"))p.strike=true;
 if(tag==="SUB"||tag==="SUP")p.vert=tag==="SUB"?"subscript":"superscript";
 if(s.color||el.getAttribute("color"))p.color=hex6(s.color||el.getAttribute("color"));
 if(s.backgroundColor)p.bg=hex6(s.backgroundColor);
 if(s.fontFamily||el.getAttribute("face"))p.font=(s.fontFamily||el.getAttribute("face")).split(",")[0].replace(/["']/g,"");
 if(s.fontSize){const size=parseFloat(s.fontSize);if(size>0)p.size=Math.max(10,Math.min(160,Math.round(size*(s.fontSize.endsWith("pt")?2:1.5))))}
 else if(tag==="FONT"&&el.getAttribute("size"))p.size=[16,20,24,28,36,48,72][Math.max(0,Math.min(6,Number(el.getAttribute("size"))-1))];
 if(s.textAlign||el.getAttribute("align"))p.align=s.textAlign||el.getAttribute("align");
 return p;
}
function run(text,p){if(text==="")return "";const props=(p.bold?'<w:b/>':'')+(p.italic?'<w:i/>':'')+(p.underline?'<w:u w:val="single"/>':'')+(p.strike?'<w:strike/>':'')+(p.color?'<w:color w:val="'+p.color+'"/>':'')+(p.bg?'<w:shd w:fill="'+p.bg+'"/>':'')+(p.font?'<w:rFonts w:ascii="'+xml(p.font)+'" w:hAnsi="'+xml(p.font)+'"/>':'')+(p.size?'<w:sz w:val="'+p.size+'"/>':'')+(p.vert?'<w:vertAlign w:val="'+p.vert+'"/>':'');
 return '<w:r>'+(props?'<w:rPr>'+props+'</w:rPr>':'')+String(text).split("\n").map((t,i)=>(i?'<w:br/>':'')+'<w:t xml:space="preserve">'+xml(t)+'</w:t>').join("")+'</w:r>';
}
export async function exportDocx(doc){
 const temp=document.createElement("template");temp.innerHTML=cleanHTML(doc.data.html);const entries={},defaults={},rr=[{id:"rIdStyles",type:"styles",target:"styles.xml"},{id:"rIdNumber",type:"numbering",target:"numbering.xml"}];let media=0,link=0;
 async function inline(n,p){if(n.nodeType===3)return run(n.nodeValue,p);if(n.nodeType!==1)return "";const tag=n.tagName,p2=cssProps(n,p);
 if(tag==="BR")return '<w:r><w:br/></w:r>';
 if(tag==="IMG"&&safeData(n.getAttribute("src"))){
 try{const {bytes,mime}=dataBytes(n.getAttribute("src")), ext=extByMime(mime);if(!["png","jpg","gif"].includes(ext))return run("[Image omitted: unsupported DOCX format]",p);const id=++media, file="image"+id+"."+ext;entries["word/media/"+file]=bytes;defaults[ext]=mime;rr.push({id:"rIdImg"+id,type:"image",target:"media/"+file});let size;try{size=await imageSize(n.src)}catch{size={width:300,height:200}}const w=Math.min(570,parseFloat(n.style.width)||size.width||300),h=w*size.height/size.width,cx=Math.round(w*9525),cy=Math.round(h*9525);
 return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="Image '+id+'"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="'+file+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImg'+id+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
 }catch{return run("[Image could not be exported]",p)}
 }
 const body=(await Promise.all([...n.childNodes].map(x=>inline(x,p2)))).join("");
 if(tag==="A"&&/^https?:|^mailto:/i.test(n.getAttribute("href")||"")){const id="rIdLink"+(++link);rr.push({id,type:"hyperlink",target:n.getAttribute("href"),external:true});return '<w:hyperlink r:id="'+id+'">'+body+'</w:hyperlink>'}
 return body;
 }
 async function para(nodes,p={},style="",list=0,level=0){let prop=(style?'<w:pStyle w:val="'+style+'"/>':'')+(list?'<w:numPr><w:ilvl w:val="'+Math.min(8,level)+'"/><w:numId w:val="'+list+'"/></w:numPr>':'')+(["left","center","right","justify"].includes(p.align)?'<w:jc w:val="'+(p.align==="justify"?"both":p.align)+'"/>':'');const body=(await Promise.all(nodes.map(n=>inline(n,p)))).join("");return '<w:p>'+(prop?'<w:pPr>'+prop+'</w:pPr>':'')+body+'</w:p>'}
 async function blocks(ns,level=0){let out="",buf=[];const flush=async()=>{if(buf.length){out+=await para(buf);buf=[]}};for(const n of ns){if(n.nodeType===3){if(n.nodeValue.trim()||buf.length)buf.push(n);continue}if(n.nodeType!==1)continue;const tag=n.tagName;
 if(tag==="TABLE"){await flush();let rows="";for(const tr of n.querySelectorAll("tr")){let cells="";for(const td of tr.children){if(!["TD","TH"].includes(td.tagName))continue;const span=Number(td.getAttribute("colspan")||1);let b=await blocks([...td.childNodes],level);if(!b)b="<w:p/>";cells+='<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/>'+(span>1?'<w:gridSpan w:val="'+span+'"/>':'')+'</w:tcPr>'+b+'</w:tc>'}rows+='<w:tr>'+cells+'</w:tr>'}out+='<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>'+["top","left","bottom","right","insideH","insideV"].map(k=>'<w:'+k+' w:val="single" w:sz="4" w:color="B0B0B0"/>').join("")+'</w:tblBorders></w:tblPr>'+rows+'</w:tbl>';continue}
 if(tag==="UL"||tag==="OL"){await flush();for(const li of n.children){if(li.tagName!=="LI")continue;out+=await para([...li.childNodes].filter(c=>!["UL","OL"].includes(c.tagName)),cssProps(li),"",tag==="UL"?1:2,level);for(const child of li.children)if(["UL","OL"].includes(child.tagName))out+=await blocks([child],level+1)}continue}
 if(n.className==="page-break"){await flush();out+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';continue}
 if(tag==="HR"){await flush();out+='<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:color="888888"/></w:pBdr></w:pPr></w:p>';continue}
 if(/^(P|DIV|H[1-6]|BLOCKQUOTE|PRE)$/.test(tag)){await flush();if(tag==="DIV"&&[...n.children].some(x=>/^(P|DIV|TABLE|UL|OL|H[1-6])$/.test(x.tagName)))out+=await blocks([...n.childNodes],level);else out+=await para([...n.childNodes],cssProps(n),/^H[1-6]$/.test(tag)?"Heading"+tag[1]:"");continue}
 buf.push(n);
 }await flush();return out}
 let body=await blocks([...temp.content.childNodes]);if(!body)body="<w:p/>";
 const dims=({A4:[11906,16838],Letter:[12240,15840],Legal:[12240,20160]})[doc.data.page]||[11906,16838];if(doc.data.orientation==="landscape")dims.reverse();const m=Math.round((doc.data.margin||76)*15);
 entries["word/document.xml"]=XHDR+'<w:document '+WNS+'><w:body>'+body+'<w:sectPr><w:pgSz w:w="'+dims[0]+'" w:h="'+dims[1]+'"'+(doc.data.orientation==="landscape"?' w:orient="landscape"':'')+'/><w:pgMar w:top="'+m+'" w:right="'+m+'" w:bottom="'+m+'" w:left="'+m+'" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>';
 entries["word/styles.xml"]=pstyles;entries["word/numbering.xml"]=numbering;entries["word/_rels/document.xml.rels"]=rels(rr);entries["_rels/.rels"]=rootRels("word/document.xml");
 entries["[Content_Types].xml"]=contentTypes({"word/document.xml":"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml","word/styles.xml":"application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml","word/numbering.xml":"application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"},defaults);
 return makeZip(entries);
}
export async function importDocx(file){
 const z=await readZip(file),raw=await z.text("word/document.xml");if(!raw)throw Error("No Word document part found");const x=parseXML(raw),rel=await relationships(z,"word/document.xml"),out=newDoc("doc");
 const numberKinds={};const nxml=await z.text("word/numbering.xml");if(nxml){const n=parseXML(nxml),abs={};for(const el of nodes(n,"abstractNum"))abs[att(el,"abstractNumId")]=att(first(el,"numFmt"),"val");for(const el of nodes(n,"num"))numberKinds[att(el,"numId")]=abs[att(first(el,"abstractNumId"),"val")]||"bullet"}
 async function readRun(r){let s="",style=[];const p=first(r,"rPr");
 if(p){if(first(p,"b")&&att(first(p,"b"),"val","1")!=="0")style.push("font-weight:bold");if(first(p,"i")&&att(first(p,"i"),"val","1")!=="0")style.push("font-style:italic");if(first(p,"u")&&att(first(p,"u"),"val")!=="none")style.push("text-decoration:underline");if(first(p,"strike"))style.push("text-decoration:line-through");const size=Number(att(first(p,"sz"),"val"));if(size>0)style.push("font-size:"+size/2+"pt");const col=att(first(p,"color"),"val");if(/^[0-9a-f]{6}$/i.test(col))style.push("color:#"+col);const font=att(first(p,"rFonts"),"ascii");if(font)style.push("font-family:"+font.replace(/[^a-zA-Z0-9 ,\-]/g,""));const bg=att(first(p,"shd"),"fill");if(/^[0-9a-f]{6}$/i.test(bg))style.push("background-color:#"+bg)}
 for(const c of r.children){if(c.localName==="t"||c.localName==="delText")s+=esc(c.textContent);else if(c.localName==="tab")s+="&emsp;";else if(c.localName==="br")s+=att(c,"type")==="page"?'<span> </span>':"<br>";else if(c.localName==="drawing"){const blip=first(c,"blip"),target=rel[att(blip,"embed")];if(target&&mimeFor(target).startsWith("image/")){const b=await z.get(target);if(b){const width=Math.min(550,Math.round(Number(att(first(c,"extent"),"cx",2857500))/9525));s+='<img alt="Imported image" style="width:'+width+'px" src="'+toData(b,mimeFor(target))+'">';}}}}
 return style.length?'<span style="'+style.join(";")+'">'+s+'</span>':s;
 }
 async function readP(p){const pp=first(p,"pPr"),style=att(first(pp,"pStyle"),"val"),h=/heading\s*([1-6])/i.exec(style),tag=h?"h"+h[1]:"p";let s="";for(const c of p.children){if(c.localName==="r")s+=await readRun(c);else if(["hyperlink","ins","smartTag"].includes(c.localName))for(const r of nodes(c,"r"))s+=await readRun(r)}
 const align=att(first(pp,"jc"),"val"),a=["left","center","right","both"].includes(align)?' style="text-align:'+(align==="both"?"justify":align)+'"':"";
 const num=first(pp,"numPr"),list=num?att(first(num,"numId"),"val"):"";if(list)return {html:"<li>"+(s||"<br>")+"</li>",list:numberKinds[list]==="decimal"?"ol":"ul"};
 if(nodes(p,"br").some(br=>att(br,"type")==="page"))return {html:'<div class="page-break" contenteditable="false"></div>'};
 return {html:"<"+tag+a+">"+(s||"<br>")+"</"+tag+">"};
 }
 async function readBlocks(parent){let html="",list="";for(const p of parent.children){if(p.localName==="p"){const r=await readP(p);if(r.list!==list){if(list)html+="</"+list+">";list=r.list||"";if(list)html+="<"+list+">"}html+=r.html}else if(p.localName==="tbl"){if(list){html+="</"+list+">";list=""}html+="<table><tbody>";for(const tr of children(p,"tr")){html+="<tr>";for(const tc of children(tr,"tc")){const span=att(first(tc,"gridSpan"),"val","1");html+='<td colspan="'+esc(span)+'">'+await readBlocks(tc)+"</td>"}html+="</tr>"}html+="</tbody></table>"}}
 if(list)html+="</"+list+">";return html}
 const b=first(x,"body");out.data.html=cleanHTML(await readBlocks(b))||"<p><br></p>";const pg=first(x,"pgSz"),w=Number(att(pg,"w")),h=Number(att(pg,"h"));out.data.orientation=w>h?"landscape":"portrait";const long=Math.max(w,h);out.data.page=long>19000?"Legal":long<16000?"Letter":"A4";const mar=Number(att(first(x,"pgMar"),"left"));if(mar>0)out.data.margin=Math.max(16,Math.min(130,mar/15));
 out.source="office-import";out.warnings=["Imported DOCX is a simplified editable conversion. Headers/footers, complex layouts, revisions, native objects, unsupported images and custom styles may be lost. Keep the original."];return out;
}
