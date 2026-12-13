import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.setDefaultTimeout(15000)
page.on('dialog', dialog => dialog.accept())
const users = await (await page.request.get('http://localhost:8188/api/users')).json()
const userId = Object.entries(users.users).find(([, name]) => name === 'factory-triage')?.[0] ?? await (await page.request.post('http://localhost:8188/api/users', { data: { username: 'factory-triage' } })).json()
await page.goto('http://localhost:8188/api/users')
await page.evaluate(id => localStorage.setItem('Comfy.userId', id), userId)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => Boolean(window.app?.canvas), { timeout: 60000 })
const label = process.env.REPRO_LABEL ?? 'main'
await page.evaluate(async () => {
  await window.app.loadApiJson({
    '1': { class_type: 'EmptyImage', inputs: { width: 64, height: 64, batch_size: 1, color: 26316 } },
    '2': { class_type: 'SaveImage', inputs: { images: ['1', 0], filename_prefix: 'factory_public_feed' } }
  }, 'public-feed-probe.json')
  await window.app.queuePrompt(0, 1)
})
await page.waitForFunction(() => [...document.querySelectorAll('.pysssss-image-feed-list img')].some(image => image.complete && image.naturalWidth === 64), { timeout: 60000 })
const result = await page.evaluate(() => ({
  feed: [...document.querySelectorAll('.pysssss-image-feed')].map(element => ({ rect: element.getBoundingClientRect().toJSON(), display: getComputedStyle(element).display, imageCount: element.querySelectorAll('img').length })),
  images: [...document.querySelectorAll('.pysssss-image-feed-list img')].map(image => ({ naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight, rect: image.getBoundingClientRect().toJSON() })),
  toolbarButton: [...document.querySelectorAll('button')].filter(button => button.textContent?.includes('Show Image Feed')).map(button => ({ rect: button.getBoundingClientRect().toJSON(), text: button.textContent }))
}))
writeFileSync(`.repro/issue-25014/${label}-feed.json`, JSON.stringify({ frontendCommit: process.env.FRONTEND_COMMIT, browser: browser.version(), ...result }, null, 2))
await page.screenshot({ path: `.repro/issue-25014/${label}-feed.png` })
console.log(JSON.stringify(result, null, 2))
await browser.close()
