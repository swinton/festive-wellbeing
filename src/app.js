import express from 'express'
import multer from 'multer'
import sharp from 'sharp'
import { rateLimit } from 'express-rate-limit'
import { assess } from './rubric.js'
import { infer } from './inference.js'

sharp.cache(false)
const limit = 8 * 1024 ** 2
const upload = multer({storage:multer.memoryStorage(),
  limits:{files:1,fields:0,parts:2,fileSize:limit+1}}).single('image')
const example = async () => ({
  evidence:'sufficient', scores:{completeness:90,mapping:80,palette:95,craftsmanship:70},
  observations:['This fixed example illustrates the marking scheme. No AI examined your photograph.']
})
const fail = (res,status,error) => res.status(status).json({error})

export function createApp({mode='mock', predict, timeout=120000, requests=10}={}) {
  if (!['mock','ollama'].includes(mode)) throw Error('Invalid MODE')
  predict ??= mode==='mock' ? example : infer
  const app = express()
  if (process.env.RENDER === 'true') app.set('trust proxy',1)
  app.disable('x-powered-by')
  app.use((req,res,next)=>{
    res.set('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
    res.set('X-Content-Type-Options','nosniff')
    res.set('Cache-Control','no-store')
    next()
  })
  app.get('/health',(req,res)=>res.json({mode}))
  app.get('/tree.svg', (req,res)=>res.sendFile('colour-by-number.svg',{root:'assets'}))
  app.use(express.static('public'))
  let busy=false
  app.post('/verify',rateLimit({windowMs:60000,limit:requests,
    message:{error:'Please allow a minute between visits.'}}), async (req,res)=>{
    if (busy) return fail(res,503,'The Centre is occupied. Please try again shortly.')
    if (!req.is('multipart/form-data')) return fail(res,400,'Please attach one photograph.')
    if (!req.headers['content-length']) return fail(res,411,'A known upload size is required.')
    if (+req.headers['content-length'] > limit+65536) return fail(res,413,'Please choose a smaller photograph.')
    busy=true
    const controller=new AbortController()
    res.on('close',()=>controller.abort())
    try {
      try {
        await new Promise((resolve,reject)=>upload(req,res,e=>e?reject(e):resolve()))
      } catch(e) {
        return fail(res,e.code==='LIMIT_FILE_SIZE'?413:400,'Please attach one photograph up to 8 MiB.')
      }
      if (req.file?.size > limit) return fail(res,413,"Please choose a photograph up to 8 MiB.")
      if (!req.file) return fail(res,400,'Please attach one photograph.')
      let image
      try {
        const input=sharp(req.file.buffer,{limitInputPixels:25000000})
        const {width,height,format,pages}=await input.metadata()
        if (!['jpeg','png','webp'].includes(format) || pages>1 || Math.min(width,height)<128 ||
            req.file.mimetype!=='image/'+format) throw Error()
        image=await input.rotate().resize(1024,1024,{fit:'inside',withoutEnlargement:true})
          .flatten({background:'white'}).jpeg({quality:90}).toBuffer()
      } catch {
        return fail(res,422,'Use a clear, still JPEG, PNG or WebP, at least 128 pixels each way and up to 25 megapixels.')
      }
      const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(timeout)])
      try {
        const raw=await predict(image,signal)
        res.json({mode,...assess(raw)})
      } catch(e) {
        if (signal.aborted) return fail(res,504,'Assessment took too long. Please try again.')
        return fail(res,e instanceof TypeError || e.message==='Ollama unavailable'?503:502,
          'Assessment unavailable. Please try again shortly.')
      }
    } finally { busy=false }
  })
  app.use((err,req,res,next)=>fail(res,500,'The Centre is temporarily unavailable.'))
  return app
}
