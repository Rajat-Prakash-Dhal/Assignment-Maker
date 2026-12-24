import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=path.dirname(fileURLToPath(import.meta.url)), port=Number(process.env.PORT||5173);
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".json":"application/json",".png":"image/png",".woff2":"font/woff2",".ttf":"font/ttf",".txt":"text/plain; charset=utf-8"};
http.createServer((req,res)=>{
  let p; try{p=decodeURIComponent(new URL(req.url,"http://localhost").pathname)}catch{res.writeHead(400);return res.end()}
  const f=path.resolve(root,"."+ (p==="/" ? "/index.html" : p));
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end("Not found")}
  res.writeHead(200,{"Content-Type":types[path.extname(f)]||"application/octet-stream","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});
  fs.createReadStream(f).pipe(res);
}).listen(port,"127.0.0.1",()=>console.log("Assignment-Maker: http://127.0.0.1:"+port));
