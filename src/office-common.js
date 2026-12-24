import {xml,parseXML,nodes,att,relMap,resolvePath} from "./util.js";
export const XHDR='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
export const RNS="http://schemas.openxmlformats.org/package/2006/relationships";
export const OR="http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
export const CT="http://schemas.openxmlformats.org/package/2006/content-types";
export const rels=items=>XHDR+'<Relationships xmlns="'+RNS+'">'+items.map(i=>'<Relationship Id="'+xml(i.id)+'" Type="'+xml(i.type.startsWith("http")?i.type:OR+i.type)+'" Target="'+xml(i.target)+'"'+(i.external?' TargetMode="External"':'')+'/>').join("")+'</Relationships>';
export const rootRels=target=>rels([{id:"rId1",type:"officeDocument",target}]);
export function contentTypes(overrides,defaults={}){return XHDR+'<Types xmlns="'+CT+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+Object.entries(defaults).map(([a,b])=>'<Default Extension="'+xml(a)+'" ContentType="'+xml(b)+'"/>').join("")+Object.entries(overrides).map(([a,b])=>'<Override PartName="/'+xml(a)+'" ContentType="'+xml(b)+'"/>').join("")+'</Types>'}
export const RELPATH=path=>{const i=path.lastIndexOf("/");return (i<0?"":path.slice(0,i+1))+"_rels/"+path.slice(i+1)+".rels"};
export async function relationships(z,path){const s=await z.text(RELPATH(path));return s?relMap(parseXML(s),path):{}}
export const extByMime=m=>({ "image/png":"png","image/jpeg":"jpg","image/gif":"gif","image/webp":"webp","audio/mpeg":"mp3","video/mp4":"mp4","video/webm":"webm","audio/wav":"wav","audio/x-wav":"wav","audio/mp4":"m4a","audio/m4a":"m4a","audio/ogg":"ogg"})[m]||"bin";
export function docProps(title){return XHDR+'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>'+xml(title)+'</dc:title><dc:creator>Assignment-Maker</dc:creator></cp:coreProperties>'}
