import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { createApp } from './src/app.js'
const browser=await chromium.launch({channel:'chrome'})
const server=createApp().listen(0,'127.0.0.1')
await new Promise(resolve=>server.once('listening',resolve))
try {
  for(const width of [320,390,800,1280]){
    const page=await browser.newPage({viewport:{width,height:820}})
    page.setDefaultTimeout(5000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto('http://127.0.0.1:'+server.address().port)
    await page.getByText(/Mock · fixed/).waitFor()
    const checkPicker=async()=>{
      assert.ok(await page.locator('#pick').isVisible())
      for(const id of ['#submit','#retake','#preview','#result'])
        assert.ok(await page.locator(id).isHidden(),id+' should be hidden before selection')
    }
    await checkPicker()
    await page.locator('.intro img').evaluate(img=>img.decode())
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await fits()
    await page.setInputFiles('#photo','benchmark/fixtures/ideal.png')
    await page.route('**/verify',route=>route.fulfill({status:503,json:{error:'Occupied'}}),{times:1})
    await fits()
    await page.click('#submit')
    await page.getByText('Try again').click()
    await page.getByText(/Example grade B/).waitFor()
    assert.ok(await page.locator('#submit').isHidden())
    assert.equal(await page.locator('#outcome').innerText(),'Human Utility Index (HUI) · 86/100')
    assert.equal(await page.locator('#classification').innerText(),'Productive Human')
    assert.equal(await page.locator('#decision').innerText(),'Recommended for promotion')
    assert.ok(await page.locator('#notes li').count()>0)
    assert.equal(await page.locator('#scores dd').count(),4)
    await fits()
    await page.click('#retake')
    await checkPicker()
    await page.setInputFiles('#camera','benchmark/fixtures/crayons.png')
    await page.route('**/verify',route=>route.fulfill({json:{mode:'ollama',evidence:'insufficient',
      observations:['Unclear'],scores:null,feedback:'Try again'}}))
    await fits()
    await page.click('#submit')
    await page.getByText('A clearer view, please').waitFor()
    assert.equal(await page.locator('#scores dd').count(),0)
    assert.ok(await page.locator('#personnel').isHidden())
    assert.doesNotMatch(await page.locator('#result').innerText(),/Human Utility Index|Human|promotion|demotion/i)
    assert.equal(await page.locator('#notes').innerText(),'Unclear')
    assert.equal(await page.locator('#feedback').innerText(),'Try again')
    await fits()
    await page.click('#retake')
    await checkPicker()
    assert.deepEqual(errors,[])
    console.log(width,'passed')
  }
} finally {server.close(); await browser.close()}
