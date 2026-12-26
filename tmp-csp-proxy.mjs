import http from 'node:http';
http.createServer((req,res)=>{
  const up=http.request({hostname:'127.0.0.1',port:5173,path:req.url,method:req.method,headers:{...req.headers,host:'localhost:5173'}},ur=>{
    const h={...ur.headers}; delete h['content-security-policy']; delete h['content-security-policy-report-only'];
    res.writeHead(ur.statusCode,h); ur.pipe(res);
  });
  up.on('error',e=>{res.writeHead(502);res.end('proxy error '+e.message);});
  req.pipe(up);
}).listen(5174,()=>console.log('proxy on 5174'));
