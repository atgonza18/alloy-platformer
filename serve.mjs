// Serve only the playable files and the comparison. The original comes from
// Git, leaving the current working tree in place.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';

const base='edcc66c721de86913da56a919fce6f5afebb071a';
const port=Number(process.env.PORT || 4187);
const original=new Map();
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',png:'image/png',json:'application/json'};
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  if(path==='/original'||path==='/comparison'||path==='/concepts'){
    res.writeHead(302,{Location:path+'/'}).end();return;
  }
  const file=path.endsWith('/')?path+'index.html':path;
  try{
    let body;
    if(/^\/(index\.html|game\.js|Alloy\.html)$/.test(file)){
      body=await readFile(new URL('./dist'+file,import.meta.url));
    }else if(/^\/original\/(index\.html|game\.js)$/.test(file)){
      if(!original.has(file))original.set(file,execFileSync('git',['show',base+':dist/'+file.split('/').pop()],{cwd:new URL('.',import.meta.url),maxBuffer:4*1024*1024}));
      body=original.get(file);
    }else if(/^\/concepts\/(index\.html|01-quicksilver\.png|02-orrery\.png|03-hot-stamp\.png)$/.test(file)){
      body=await readFile(new URL('./art/interface-concepts/'+file.split('/').pop(),import.meta.url));
    }else if(/^\/comparison\/(index\.html|results\.json|shots\/[a-z0-9-]+\.png)$/.test(file)){
      body=await readFile(new URL('.'+file,import.meta.url));
    }else{res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':types[file.split('.').pop()],'Cache-Control':'no-store'}).end(body);
  }catch{res.writeHead(404).end('File unavailable');}
});
server.listen(port,'127.0.0.1',()=>console.log('Alloy is running at http://127.0.0.1:'+port+'/'));
