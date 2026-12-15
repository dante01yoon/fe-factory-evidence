import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
const baseUrl = process.env.BASE_URL ?? 'http://localhost:8188'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const users = await (await page.request.get(`${baseUrl}/api/users`)).json()
const userId = Object.entries(users.users).find(([, name]) => name === 'factory-triage')?.[0] ?? await (await page.request.post(`${baseUrl}/api/users`, { data: { username: 'factory-triage' } })).json()
await page.goto(`${baseUrl}/api/users`)
await page.evaluate(id => localStorage.setItem('Comfy.userId', id), userId)
await page.goto(`${baseUrl}/`)
await page.waitForFunction(() => Boolean(window.app?.canvas), { timeout: 60000 })
await page.evaluate(async () => {
  await window.app.loadApiJson({
    '1': { class_type: 'EmptyImage', inputs: { width: 64, height: 64, batch_size: 1, color: 0 } },
    '2': { class_type: 'SaveImage', inputs: { images: ['1', 0], filename_prefix: 'factory_queue_probe' } }
  }, 'factory-queue-probe.json')
})
await page.waitForFunction(() => window.app.rootGraph.nodes.length === 2)
await page.evaluate(async enabled => window.app.extensionManager.setting.set('Comfy.VueNodes.Enabled', enabled), process.env.VUE_NODES === 'true')
const posts: { startMs: number, durationMs: number, status: number }[] = []
const started = new Map()
page.on('request', request => {
  if (request.method() === 'POST' && new URL(request.url()).pathname.endsWith('/prompt')) started.set(request, performance.now())
})
page.on('response', response => {
  const start = started.get(response.request())
  if (start !== undefined) posts.push({ startMs: start, durationMs: performance.now() - start, status: response.status() })
})
const runs = []
for (let trial = 0; trial < 3; trial++) {
  const result = await page.evaluate(async () => {
    const start = performance.now()
    const accepted = await window.app.queuePrompt(0, 300)
    return { elapsedMs: performance.now() - start, accepted }
  })
  runs.push({ ...result, submissionsPerSecond: 300000 / result.elapsedMs })
  console.log(JSON.stringify({ trial, ...runs.at(-1) }))
}
const stats = await (await page.request.get(`${baseUrl}/system_stats`)).json()
const result = { frontendCommit: process.env.FRONTEND_COMMIT, baseUrl, listen: process.env.LISTEN_MODE, frontendVersion: '1.62.2', browser: browser.version(), os: 'Debian 13 Linux', backend: stats.system.comfyui_version, workflow: 'EmptyImage 64x64 -> SaveImage; no models', batchCount: 300, vueNodesEnabled: await page.evaluate(() => window.app.extensionManager.setting.get('Comfy.VueNodes.Enabled')), runs, posts, extensions: await (await page.request.get(`${baseUrl}/extensions`)).json() }
const label = process.env.REPRO_LABEL ?? 'main'
writeFileSync(`.repro/issue-24962/${label}.json`, JSON.stringify(result, null, 2))
await page.screenshot({ path: `.repro/issue-24962/${label}.png` })
console.log(JSON.stringify({ ...result, posts: { count: posts.length, statuses: [...new Set(posts.map(p => p.status))], samples: posts.slice(0, 5) } }, null, 2))
await browser.close()
