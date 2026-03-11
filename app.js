const http = require("http")
const respond=require('./Lib/respond')

const port = process.env.PORT  || 3000;
const server=http.createServer((respond));

server.listen(port,()=>{
    console.log(`listning on port :${port}`);
})