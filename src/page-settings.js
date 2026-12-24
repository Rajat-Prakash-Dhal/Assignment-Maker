// All geometry is stored in CSS pixels (96 dpi). Border width and offsets are points.
import {clamp,esc,fmtColor} from "./util.js";
export const SIDES=["top","right","bottom","left"];
export const PAGE_FORMATS=[["decimal","1, 2, 3"],["upperRoman","I, II, III"],["lowerRoman","i, ii, iii"],["upperLetter","A, B, C"],["lowerLetter","a, b, c"]];
export const BORDER_STYLES=[["single","Solid"],["double","Double"],["dashed","Dashed"],["dotted","Dotted"],["thick","Thick solid"]];
export const CM=96/2.54;
export function pageDimensions(data={}){const d=({A4:[210*CM,297*CM],Letter:[816,1056],Legal:[816,1344]})[data.page]||[210*CM,297*CM];return data.orientation==="landscape"?{width:d[1],height:d[0]}:{width:d[0],height:d[1]}}
const bounded=(x,l,h,f)=>Number.isFinite(Number(x))&&x!==null&&x!==""?clamp(x,l,h):f;
export function normalizePage(data={}){
 const a=data.appearance||{},dim=pageDimensions(data),old=bounded(data.margin,0,340,76),src=data.margins||{},margins={};
 for(const side of SIDES)margins[side]=bounded(src[side],0,340,old);
 for(const [a,b,limit] of [["left","right",dim.width-96],["top","bottom",dim.height-96]])if(margins[a]+margins[b]>limit){const k=limit/(margins[a]+margins[b]);margins[a]*=k;margins[b]*=k;}
 const p=a.pageBorder||{},legacy=fmtColor(a.border,""),style=BORDER_STYLES.some(([v])=>v===p.style)?p.style:"single";
 const border={enabled:p.enabled===undefined?!!legacy:!!p.enabled,style,width:bounded(p.width,.25,6,1.5),color:fmtColor(p.color,legacy||"#445566"),offset:p.offset==="text"?"text":"page",shadow:!!p.shadow,space:{},sides:{}};
 for(const side of SIDES){border.space[side]=bounded(p.space?.[side],0,31,16);border.sides[side]=p.sides?.[side]===undefined?true:!!p.sides[side]}
 const num=a.pageNumbers||{},format=PAGE_FORMATS.some(([v])=>v===num.format)?num.format:"decimal";
 const h={headerDistance:bounded(a.headerDistance,0,Math.max(0,margins.top-8),Math.min(48,Math.max(0,margins.top-8))),footerDistance:bounded(a.footerDistance,0,Math.max(0,margins.bottom-8),Math.min(48,Math.max(0,margins.bottom-8))),differentFirst:!!a.differentFirst};
 return {dim,margins,border,numbers:{format,start:Math.round(bounded(num.start,1,999999,1))},...h};
}
export function pageAppearance(data={},sanitize=v=>String(v??"")){
 const a=data.appearance||{},p=normalizePage(data),out={color:fmtColor(a.color,"#ffffff"),border:p.border.enabled?p.border.color:"",pageBorder:p.border,columns:Math.round(clamp(a.columns||1,1,3)),headerDistance:p.headerDistance,footerDistance:p.footerDistance,differentFirst:p.differentFirst,pageNumbers:p.numbers,watermark:String(a.watermark||"").slice(0,60)};
 const legacy=k=>a[k]?'<p style="text-align:center">'+esc(String(a[k]).slice(0,2000))+'</p>':"<p><br></p>";
 for(const k of ["header","footer","firstHeader","firstFooter"]){const html=a[k+"Html"];out[k+"Html"]=sanitize(typeof html==="string"?html.slice(0,12e6):legacy(k))||"<p><br></p>"}
 return out;
}
export function formatPageNumber(value,format="decimal"){let n=Math.max(1,Math.min(999999,Math.round(Number(value)||1)));if(format==="decimal")return String(n);
 if(format==="upperRoman"||format==="lowerRoman"){if(n>3999)return String(n);let s="";for(const [v,c] of [[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]])while(n>=v){s+=c;n-=v}return format==="lowerRoman"?s.toLowerCase():s}
 if(format==="upperLetter"||format==="lowerLetter"){let s="";while(n>0){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26)}return format==="lowerLetter"?s.toLowerCase():s}
 return String(n);
}
export function fieldHTML(kind){const k=kind==="NUMPAGES"?"NUMPAGES":"PAGE";return '<span class="doc-field" data-page-field="'+k+'" contenteditable="false">'+(k==="PAGE"?"[Page]":"[Pages]")+'</span>'}
export function borderCSS(el,p){const {border:b,margins:m,dim}=p;el.hidden=!b.enabled||!SIDES.some(s=>b.sides[s]);for(const side of SIDES){let offset=b.offset==="text"?m[side]-b.space[side]*4/3:b.space[side]*4/3;el.style[side]=Math.max(0,offset)+"px";let st=b.style==="single"||b.style==="thick"?"solid":b.style;el.style.setProperty("border-"+side,b.sides[side]?Math.max(b.style==="double"?3:0,b.width*(b.style==="thick"?1.5:1)*4/3)+"px "+st+" "+b.color:"none")}el.style.boxShadow=b.shadow?"4px 4px 0 "+b.color:"none"}
