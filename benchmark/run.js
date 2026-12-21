import sharp from 'sharp'
import { failures } from "./gates.js"
import { execFile } from 'node:child_process'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { promisify } from 'node:util'
import { host, infer, model, options } from '../src/inference.js'
import { assess } from '../src/rubric.js'
import { summarise } from './metrics.js'

const fixture = name => new URL('./fixtures/' + name, import.meta.url)
const cases = JSON.parse(await readFile(fixture('manifest.json')))
async function api(path) {
  const response = await fetch(new URL(path, host), { signal: AbortSignal.timeout(5000) })
  if (!response.ok) throw new Error('Ollama preflight failed')
  return response.json()
}
const {version} = await api('/api/version')
const digest = (await api('/api/tags')).models.find(m => m.name === model)?.digest
if (version !== '0.40.25' || !digest?.replace(/^sha256:/,'').startsWith('afc393e3572c')) {
  throw new Error('Check Ollama version and model digest against benchmark/README.md')
}
const rows = []
const dir = new URL('./results/', import.meta.url)
await mkdir(dir, {recursive:true})
const out = new URL(Date.now()+'.json', dir)
let peakLocalOllamaRssKiB = null
async function sample() {
  try {
    const {stdout} = await promisify(execFile)('ps', ['-axo', 'rss=,comm='])
    const rss = stdout.split('\n').filter(line => /(?:\/|\s)(?:ollama|llama-server)(?:$|[-_])/i.test(line))
      .reduce((sum,line) => sum + parseInt(line,10), 0)
    if (rss) peakLocalOllamaRssKiB = Math.max(peakLocalOllamaRssKiB ?? 0,rss)
  } catch { /* unsupported host */ }
}
const local = ['localhost','127.0.0.1','[::1]'].includes(new URL(host).hostname)
const timer = local && setInterval(sample, 500)
try {
  for (let attempt = 1; attempt <= 3; attempt++) {
    for (const {id,evidence,scores} of cases) {
      if (attempt > 1 && !['ideal','blank','half','occlusion'].includes(id)) continue
      const expected = assess({evidence,scores,observations:['Synthetic benchmark target.']})
      const image = await sharp(await readFile(fixture(id+'.png'))).resize(1024,1024,{fit:'inside',withoutEnlargement:true}).flatten({background:'white'}).jpeg({quality:90}).toBuffer()
      const row = {id,attempt,expected}
      const start = performance.now()
      try {
        row.actual = assess(await infer(image, AbortSignal.timeout(120000), raw => { (row.responses ??= []).push(raw) }))
      } catch (error) {
        row.error = error.name
      }
      row.ms = Math.round(performance.now()-start)
      rows.push(row)
      console.log(id, attempt, row.ms, row.error ?? row.actual.evidence)
      await writeFile(out,JSON.stringify({version,model,digest,options,peakLocalOllamaRssKiB,
        summary:summarise(rows),rows}, null, 2))
    }
  }
} finally { clearInterval(timer) }
console.log(out.pathname, summarise(rows), {peakLocalOllamaRssKiB})
const failed = failures(summarise(rows))
if (failed.length) {
  console.error('Failed release checks:',failed.join(', '))
  process.exitCode = 1
}
