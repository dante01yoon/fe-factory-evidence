import { chromium, expect } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

const directory = '/workspace/frontend/.repro/issue-25839'
const label = process.env.REPRO_LABEL ?? 'main'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.setDefaultTimeout(15000)
const errors: string[] = []
const uploads: { url: string; status: number; body: string }[] = []
page.on('pageerror', error => errors.push(error.message))
page.on('response', async response => {
  if (response.url().includes('/upload/image')) uploads.push({ url: response.url(), status: response.status(), body: await response.text() })
})
const users = (await (await page.request.get('http://localhost:8188/api/users')).json()).users
let userId = Object.entries(users).find(([, name]) => name === 'factory-25839')?.[0]
if (!userId) userId = await (await page.request.post('http://localhost:8188/api/users', { data: { username: 'factory-25839' } })).json()
await page.request.post('http://localhost:8188/api/devtools/set_settings', { data: { 'Comfy.userId': userId, 'Comfy.TutorialCompleted': true, 'Comfy.OnboardingCoachmarks.Seen': ['appMode', 'firstRun'], 'Comfy.VersionCompatibility.DisableWarnings': true } })
await page.goto('http://localhost:8188/api/users')
await page.evaluate(id => { localStorage.clear(); localStorage.setItem('Comfy.userId', String(id)) }, userId)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph, { timeout: 60000 })
await page.evaluate(async () => {
  const app = window.app
  app.graph.clear()
  const node = window.LiteGraph.createNode('LoadImage')
  app.graph.add(node)
  const output = window.LiteGraph.createNode('PreviewImage')
  app.graph.add(output)
  node.connect(0, output, 0)
  const data = app.graph.serialize()
  data.extra.linearData = { inputs: [[String(node.id), 'image']], outputs: [String(output.id)] }
  data.extra.linearMode = true
  await app.loadGraphData(data)
})
await expect(page.getByTestId('linear-widgets')).toBeVisible({ timeout: 30000 })
await page.keyboard.press('Escape')
await page.screenshot({ path: `${directory}/${label}-before.png`, fullPage: true })
console.log('CONTROLS', await page.getByTestId('linear-widgets').innerText())
const before = await page.evaluate(() => window.app.graph.nodes.find(n => n.type === 'LoadImage')?.widgets?.map(w => ({ name: w.name, value: w.value })))
const file = { name: `triage-25839-${label}.png`, mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64') }
if (process.env.REPRO_TRIGGER === 'upload') {
  await page.getByTestId('linear-widgets').getByLabel('Upload', { exact: true }).setInputFiles(file)
} else {
  const chooserPromise = page.waitForEvent('filechooser')
  await page.getByTestId('drop-zone-indicator').click()
  await (await chooserPromise).setFiles(file)
}
let updated = false
try {
  await expect.poll(async () => page.evaluate(() => window.app.graph.nodes.find(n => n.type === 'LoadImage')?.widgets?.find(w => w.name === 'image')?.value), { timeout: 10000 }).toContain(`triage-25839-${label}`)
  updated = true
} catch {}
const after = await page.evaluate(() => window.app.graph.nodes.find(n => n.type === 'LoadImage')?.widgets?.map(w => ({ name: w.name, value: w.value })))
const preview = await page.getByTestId('drop-zone-indicator').locator('img').evaluateAll(images => images.map(image => ({ src: image.getAttribute('src'), complete: image.complete, naturalWidth: image.naturalWidth })))
await page.screenshot({ path: `${directory}/${label}-after.png`, fullPage: true })
const result = { trigger: process.env.REPRO_TRIGGER ?? 'preview', commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), backend: (await (await page.request.get('http://localhost:8188/system_stats')).json()).system.comfyui_version, browser: browser.version(), before, after, uploads, preview, updated, errors }
await writeFile(`${directory}/${label}.json`, JSON.stringify(result, null, 2))
console.log(JSON.stringify(result, null, 2))
await browser.close()
