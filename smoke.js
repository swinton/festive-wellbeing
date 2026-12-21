import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { createApp } from './src/app.js'
const browser=await chromium.launch({channel:'chrome'})
const server=createApp().listen(0,'127.0.0.1')
await new Promise(resolve=>server.once('listening',resolve))
try {
  for(const width of [360,1280]){
    const page=await browser.newPage({viewport:{width,height:820}})
    page.setDefaultTimeout(5000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto('http://127.0.0.1:'+server.address().port)
    await page.getByText(/Mock · fixed/).waitFor()
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await fits()
    await page.setInputFiles('#photo','benchmark/fixtures/ideal.png')
    await page.route('**/verify',route=>route.fulfill({status:503,json:{error:'Occupied'}}),{times:1})
    await page.click('#submit')
    await page.getByText('Try again').click()
    await page.getByText(/Example grade B/).waitFor()
    assert.equal(await page.locator('#scores dd').count(),4)
    await fits()
    await page.click('#retake')
    await page.setInputFiles('#camera','benchmark/fixtures/crayons.png')
    await page.route('**/verify',route=>route.fulfill({json:{mode:'ollama',evidence:'insufficient',
      observations:['Unclear'],scores:null,feedback:'Try again'}}))
    await page.click('#submit')
    await page.getByText('A clearer view, please').waitFor()
    assert.equal(await page.locator('#scores dd').count(),0)
    assert.deepEqual(errors,[])
    console.log(width,'passed')
  }
} finally {server.close(); await browser.close()}
