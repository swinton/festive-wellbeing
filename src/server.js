import { createApp } from './app.js'
const mode=process.env.MODE || 'mock'
const server=createApp({mode}).listen(process.env.PORT || 3000,process.env.RENDER==='true'?'0.0.0.0':'127.0.0.1',
  ()=>console.log('Centre listening in %s mode on port %d', mode, server.address().port))
server.requestTimeout=30000
server.headersTimeout=10000
