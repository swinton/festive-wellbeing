import { chromium, devices, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const origin = new URL(process.argv[2])
if (origin.protocol !== 'https:' && origin.hostname !== '127.0.0.1') throw Error('Use HTTPS')
const safari = process.argv[3] === 'webkit'
const browser = safari ? await webkit.launch() : await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage(devices[safari ? 'iPhone 13' : 'Pixel 7'])
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const select = async (selector, id) => {
    await page.setInputFiles(selector, fileURLToPath(new URL('../benchmark/fixtures/'+id+'.png', import.meta.url)))
    await page.locator('#preview').waitFor()
  }
  async function assess() {
    const [response] = await Promise.all([
      page.waitForResponse(new URL('/verify',origin).href, {timeout:135000}),
      page.tap('#submit')
    ])
    assert.equal(response.status(), 200)
    const data = await response.json()
    assert.equal(data.mode, 'ollama')
    await page.locator('#result').waitFor()
    assert.equal(await page.innerText('#feedback'), data.feedback)
    await fits()
    return data
  }

  await page.goto(origin.href)
  assert.equal(new URL(page.url()).origin, origin.origin)
  await page.locator('#mode').filter({hasText:/Ollama|Mock/}).waitFor()
  assert.equal(await page.innerText('#mode').then(text => text.toLowerCase()), 'ai · ollama')
  await page.locator('.privacy').waitFor()
  assert.match(await page.innerText('.privacy'), /AI assessment is approximate.*do not save it/s)
  await fits()
  await select('#photo','ideal')
  await page.context().setOffline(true)
  await page.tap('#submit')
  await page.getByRole('button', {name:'Try again'}).waitFor()
  assert.ok(await page.locator('#result').isHidden())
  await page.context().setOffline(false)
  const ideal = await assess()
  assert.equal(ideal.grade,'A')
  assert.equal(await page.innerText('#outcome'), 'Grade A · '+ideal.score+'/100')
  assert.deepEqual(await page.locator('#scores dd').allInnerTexts(),
    ['completeness','mapping','palette','craftsmanship'].map(key => ideal.scores[key]+'%'))

  await page.tap('#retake')
  await select('#camera','crayons')
  const crayons = await assess()
  assert.equal(crayons.evidence,'insufficient')
  assert.equal(crayons.grade,undefined)
  assert.equal(await page.innerText('#outcome'),'A clearer view, please')
  assert.equal(await page.locator('#scores dd').count(),0)
  assert.deepEqual(errors,[])
  console.log(browser.browserType().name(), 'mobile emulation passed at', origin.origin)
} finally {
  await browser.close()
}
