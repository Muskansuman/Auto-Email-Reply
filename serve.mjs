import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist'), types={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.json':'application/json','.zip':'application/zip','.md':'text/plain'};
createServer(async (req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    const path=resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
    if(!path.startsWith(root+sep)) {res.writeHead(403);return res.end();}
    const body=await readFile(path);
    res.writeHead(200,{'Content-Type':(types[extname(path)]??'application/octet-stream')+'; charset=utf-8'});
    res.end(body);
  } catch {res.writeHead(404);res.end('Not found');}
}).listen(4173,'0.0.0.0',()=>console.log('Review UI: http://localhost:4173'));
