import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const mode = process.argv[2] ?? 'online'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.addInitScript('window.__name = (target) => target')
const failures: { url: string; error: string | null }[] = []
const external: string[] = []
const requests: { url: string; status: number }[] = []
page.on('response', response => requests.push({ url: new URL(response.url()).origin + new URL(response.url()).pathname, status: response.status() }))
page.on('requestfailed', request => failures.push({ url: new URL(request.url()).origin + new URL(request.url()).pathname, error: request.failure()?.errorText ?? null }))
if (mode === 'offline') await page.route('**/*', route => {
  const url = new URL(route.request().url())
  if (url.hostname === 'localhost' || url.protocol === 'data:' || url.protocol === 'blob:') return route.continue()
  external.push(url.origin + url.pathname)
  return route.abort('internetdisconnected')
})
const users = await (await page.request.get('http://localhost:8188/api/users')).json()
const userId = Object.entries(users.users).find(([, name]) => name === 'factory-triage')?.[0] ?? await (await page.request.post('http://localhost:8188/api/users', { data: { username: 'factory-triage' } })).json()
await page.goto('http://localhost:8188/api/users')
await page.evaluate(id => localStorage.setItem('Comfy.userId', id), userId)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => window.app?.extensionManager?.command)
await page.evaluate(() => window.app.extensionManager.command.execute('Comfy.BrowseTemplates'))
await page.locator('[data-testid="template-workflows-content"]').waitFor({ timeout: 60000 })
await page.waitForFunction(() => document.querySelectorAll('[data-testid^="template-workflow-"]').length > 0, null, { timeout: 60000 })
const samples = []
for (let index = 0; index < 12; index++) {
  await page.waitForTimeout(500)
  samples.push(await page.evaluate(() => [...document.querySelectorAll('[data-testid^="template-workflow-"]')].slice(0, 12).map(card => ({
    id: card.getAttribute('data-testid'),
    images: [...card.querySelectorAll('img')].map(image => ({ src: image.currentSrc, loaded: image.complete && image.naturalWidth > 0, width: image.naturalWidth })),
    videos: [...card.querySelectorAll('video')].map(video => ({ src: video.currentSrc, ready: video.readyState, time: video.currentTime })),
    rect: { width: card.getBoundingClientRect().width, height: card.getBoundingClientRect().height }
  }))))
}
await page.screenshot({ path: `.repro/issue-23461/${mode}.png` })
const result = { commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), frontendVersion: JSON.parse(execFileSync('git', ['show', 'HEAD:package.json'], { encoding: 'utf8' })).version, mode, browser: browser.version(), backend: (await (await page.request.get('http://localhost:8188/system_stats')).json()).system.comfyui_version, sampleCount: samples.length, samples, failures, requests, blockedExternal: external }
writeFileSync(`.repro/issue-23461/${mode}.json`, JSON.stringify(result, null, 2))
console.log(JSON.stringify({mode, sampleCount:samples.length, first:samples[0], last:samples.at(-1), failures:failures.length, blockedExternal:external.length}))
await browser.close()
