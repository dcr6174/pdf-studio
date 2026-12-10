import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readingOrderFixture} from './pdf-reading-order-fixture.mjs'
const require = createRequire(import.meta.url)
const {chromium} = require(process.env.PLAYWRIGHT_PACKAGE || 'playwright')
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--no-sandbox']})
const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:4682'
const route = origin + '/tools/pdf-reading-order-review'
const buffer = options => ({name:'review.pdf', mimeType:'application/pdf', buffer:Buffer.from(readingOrderFixture(options))})
let requests = []
const seen = []
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',error => seen.push(String(error)))
  page.on('request',request => requests.push([request.method(),request.url()]))
  const result = await page.goto(origin+'/tools', {waitUntil:'networkidle'})
  assert.equal(result.status(),200)
  await page.getByRole('link',{name:'Review PDF reading order', exact:false}).click()
  await page.waitForURL(route)
  await page.waitForLoadState('networkidle')
  const input = page.getByLabel('Choose a PDF', {exact:false})
  await input.setInputFiles(buffer())
  await page.getByText('Some linked text appears in a different order.').waitFor()
  assert.deepEqual(await page.locator('.reading-panels section:first-child li').allTextContents(), ['Second paragraph','Running header (artifact)','First paragraph'])
  assert.deepEqual(await page.locator('.reading-panels section:last-child li').allTextContents(), ['P: #3 First paragraph','P: #1 Second paragraph'])
  assert.equal(await page.locator('.reading-panels').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 2)
  await input.setInputFiles(buffer({reordered:false}))
  await page.getByText('No difference detected among the linked text.').waitFor()
  await page.setViewportSize({width:360,height:800})
  await input.setInputFiles(buffer({tagged:false}))
  await page.getByText('PDF.js did not return a tag tree', {exact:false}).waitFor()
  assert.equal(await page.locator('.reading-panels').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 1)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await input.setInputFiles(buffer({tagged:false,text:false}))
  await page.getByText('No extractable text.', {exact:false}).waitFor()
  const submitted = requests.filter(([method]) => !['GET','HEAD'].includes(method))
  assert.deepEqual(submitted, [])
  await page.getByRole('link',{name:'Review the reading order of a tagged two-column PDF'}).click()
  await page.waitForURL(route+'/guides/tagged-two-column')
  await page.getByRole('heading', {name:'Review the reading order of a tagged two-column PDF'}).waitFor()
  await page.getByRole('link',{name:'Open PDF Reading Order Review'}).click()
  await page.waitForURL(route)
  await page.getByRole('link',{name:'Check why a PDF has no tags or extractable text'}).click()
  await page.waitForURL(route+'/guides/no-tags-or-text')
  await page.getByRole('heading', {name:'Check why a PDF has no tags or extractable text'}).waitFor()
  await page.getByRole('link',{name:'Open PDF Reading Order Review'}).waitFor()
  assert.deepEqual(seen, [])
  console.log('PDF reading order browser: tagged reverse/aligned, mobile untagged/text-free, both guides, no upload or JS errors')
} finally {await browser.close()}
