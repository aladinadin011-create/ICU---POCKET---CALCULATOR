import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
const root=new URL('../',import.meta.url);
const base='/ICU---POCKET---CALCULATOR/';
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png'};
const host='127.0.0.1',port=Number(process.env.ICU_PREVIEW_PORT||4173);
http.createServer(async(req,res)=>{
 const path=new URL(req.url,'http://'+host).pathname;
 if (path==='/') {res.writeHead(302,{Location:base});res.end();return;}
 const relative=path.slice(base.length)||'index.html';
 const type=mime[extname(relative)];
 if (!path.startsWith(base)||!type||!/^[-a-zA-Z0-9_./]+$/.test(relative)||relative.includes('..')){
   res.writeHead(404).end();return;
 }
 try {
   const content=await readFile(new URL(relative,root));
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
   res.end(content);
 } catch {res.writeHead(404).end();}
}).listen(port,host,()=>console.log('http://'+host+':'+port+base));
