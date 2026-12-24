// Small standards-based ZIP writer (stored entries) and reader (stored/DEFLATE).
// No external code executed. Office documents are constrained to bounded expanded sizes.
const enc=new TextEncoder(),dec=new TextDecoder();
const table=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
export function crc32(data){let c=0xffffffff;for(const a of data)c=table[(c^a)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function view(n){const a=new Uint8Array(n);return [a,new DataView(a.buffer)]}
export function makeZip(entries){
 const locals=[],centrals=[];let offset=0,cdsize=0,count=0;
 for(const [path,value] of Object.entries(entries)){const n=enc.encode(path),d=typeof value==="string"?enc.encode(value):new Uint8Array(value);if(n.length>65535||d.length>0xffffffff)throw Error("File is too large");
 const crc=crc32(d),[a,av]=view(30);av.setUint32(0,0x04034b50,true);av.setUint16(4,20,true);av.setUint16(6,0x800,true);av.setUint16(12,33,true);av.setUint32(14,crc,true);av.setUint32(18,d.length,true);av.setUint32(22,d.length,true);av.setUint16(26,n.length,true);locals.push(a,n,d);
 const [c,cv]=view(46);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,33,true);cv.setUint32(16,crc,true);cv.setUint32(20,d.length,true);cv.setUint32(24,d.length,true);cv.setUint16(28,n.length,true);cv.setUint32(42,offset,true);centrals.push(c,n);offset+=a.length+n.length+d.length;cdsize+=c.length+n.length;count++}
 if(count>65535||offset+cdsize>0xffffffff)throw Error("ZIP64 is not supported");
 const [e,ev]=view(22);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,count,true);ev.setUint16(10,count,true);ev.setUint32(12,cdsize,true);ev.setUint32(16,offset,true);
 return new Blob([...locals,...centrals,e],{type:"application/zip"});
}
export async function readZip(input,{maxBytes=180*1024*1024,maxEntries=5000}={}){
 const a=input instanceof Uint8Array?input:new Uint8Array(await input.arrayBuffer());const v=new DataView(a.buffer,a.byteOffset,a.byteLength);let e=-1;
 for(let i=a.length-22;i>=Math.max(0,a.length-65557);i--){if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===a.length){e=i;break}}
 if(e<0)throw Error("Not a valid ZIP/Office file");
 if(v.getUint16(e+4,true)||v.getUint16(e+6,true))throw Error("Multi-part archive not supported");
 const count=v.getUint16(e+10,true), starts=v.getUint32(e+16,true);if(count>maxEntries)throw Error("Too many archive entries");
 let pos=starts,total=0;const index=new Map();
 for(let i=0;i<count;i++){if(pos+46>a.length||v.getUint32(pos,true)!==0x02014b50)throw Error("Damaged ZIP central directory");
 const flags=v.getUint16(pos+8,true), method=v.getUint16(pos+10,true),crc=v.getUint32(pos+16,true),cs=v.getUint32(pos+20,true),us=v.getUint32(pos+24,true),nl=v.getUint16(pos+28,true),xl=v.getUint16(pos+30,true),cl=v.getUint16(pos+32,true),off=v.getUint32(pos+42,true);
 const name=dec.decode(a.subarray(pos+46,pos+46+nl));pos+=46+nl+xl+cl;
 if(flags&1)throw Error("Encrypted Office files are not supported");
 if(name.includes("\\")||name.startsWith("/")||name.split("/").includes(".."))throw Error("Unsafe ZIP path");
 total+=us;if(total>maxBytes||us>maxBytes)throw Error("Expanded Office file exceeds the safety limit");
 index.set(name,{method,crc,cs,us,off});
 }
 const get=async name=>{const i=index.get(name);if(!i)return null;const {off,cs,us,method,crc}=i;if(off+30>a.length||v.getUint32(off,true)!==0x04034b50)throw Error("Damaged ZIP entry");const start=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true);if(start+cs>a.length)throw Error("Truncated ZIP entry");let bytes=a.subarray(start,start+cs);
 if(method===8){if(typeof DecompressionStream==="undefined")throw Error("This browser cannot decompress Office files");const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),chunks=[];let n=0;try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>us||n>maxBytes)throw Error("Unexpected decompressed size");chunks.push(value)}}finally{await reader.cancel().catch(()=>{})}bytes=new Uint8Array(n);let p=0;for(const c of chunks){bytes.set(c,p);p+=c.length}}
 else if(method!==0)throw Error("Unsupported ZIP compression method");
 if(bytes.length!==us||crc32(bytes)!==crc)throw Error("Corrupt ZIP entry");return bytes};
 return {names:[...index.keys()],has:n=>index.has(n),get,text:async n=>{const b=await get(n);return b===null?null:dec.decode(b)}};
}
