import {execFile} from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ plugins: [react(),{
 name:'demo-calendar',
 configureServer(server){
  server.middlewares.use('/api/local-coupon',(req,res)=>{
   if(req.method!=='POST'||req.headers['content-type']!=='application/json'){res.writeHead(400);res.end();return}
   const child=execFile('python3',['-c',[
    'from deploy.coupons import handle',
    'import json,sys,pathlib',
    'db=pathlib.Path.home()/".betone-demo.sqlite3"',
    'print(json.dumps(handle(db,json.load(sys.stdin),None)))'
   ].join('\n')],(err,data)=>{
    res.writeHead(err?400:200,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(err?'{}':data)
   })
   req.pipe(child.stdin!)
  })
  server.middlewares.use('/api/visit.ics',(req,res)=>{
   execFile('python3',['-c','from deploy.event_file import event;import sys;sys.stdout.buffer.write(event(sys.argv[1]))',req.url||''],(err,data)=>{
    if(err){res.writeHead(400);res.end();return}
    res.writeHead(200,{'Content-Type':'text/calendar; charset=utf-8','Content-Disposition':'inline; filename="betone.ics"','Cache-Control':'no-store'})
    res.end(data)
   })
  })
 }
}], server: { proxy: { "/api/demo-gift": {target:"https://betone.64.188.65.52.sslip.io",changeOrigin:true}, "/api/certificates": {target:"https://betonebarber.ru",changeOrigin:true,rewrite:()=>"/certificate/form_data.php"} } } });
