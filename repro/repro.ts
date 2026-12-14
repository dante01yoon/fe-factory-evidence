import { chromium, expect } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const out = path.dirname(new URL(import.meta.url).pathname)
const label = process.env.REPRO_LABEL ?? 'main'
const base = 'http://localhost:8188'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.addInitScript('window.__name = (fn) => fn')
const errors: string[] = []
page.on('pageerror', e => errors.push(e.message))
const stats = await (await page.request.get(`${base}/system_stats`)).json()
const users = await (await page.request.get(`${base}/api/users`)).json()
const found = Object.entries(users.users ?? {}).find(([, name]) => name === 'factory-24883')
const id = found?.[0] ?? await (await page.request.post(`${base}/api/users`, { data: { username: 'factory-24883' } })).json()
await page.request.post(`${base}/api/devtools/set_settings`, { data: {
  'Comfy.userId': id,
  'Comfy.TutorialCompleted': true,
  'Comfy.VueNodes.Enabled': true,
  'Comfy.Workflow.DefaultGraph': 'Stable Diffusion 1.5'
} })
await page.goto(`${base}/api/users`)
await page.evaluate(id => localStorage.setItem('Comfy.userId', id), id)
await page.goto(base)
await page.waitForFunction(() => window.app?.extensionManager && window.app?.canvas && window.LiteGraph)
await page.getByTestId('app-loading-overlay').waitFor({ state: 'hidden' })
const submission = page.waitForResponse(response => response.url().endsWith('/api/prompt') && response.request().method() === 'POST')
await page.evaluate(async () => {
  const app = window.app
  app.rootGraph.clear()
  const image = window.LiteGraph.createNode('EmptyImage')
  const save = window.LiteGraph.createNode('SaveImage')
  const preview = window.LiteGraph.createNode('PreviewImage')
  if (!image || !save || !preview) throw new Error('Core nodes missing')
  image.pos = [100, 200]
  save.pos = [480, 180]
  preview.pos = [850, 180]
  app.rootGraph.add(image)
  app.rootGraph.add(save)
  app.rootGraph.add(preview)
  for (const widget of image.widgets ?? []) {
    if (widget.name === 'width' || widget.name === 'height') widget.value = 512
    if (widget.name === 'color') widget.value = 3394662
  }
  const prefix = save.widgets?.find(w => w.name === 'filename_prefix')
  if (prefix) prefix.value = 'factory_24883'
  image.connect(0, save, 0)
  image.connect(0, preview, 0)
  app.canvas.ds.scale = 0.9
  app.canvas.ds.offset = [80, 100]
  app.canvas.setDirty(true, true)
  await app.loadGraphData(app.rootGraph.serialize())
    await app.queuePrompt(0, 1)
})
const accepted = await (await submission).json()
let historyOutput = {}
await expect.poll(async () => {
  const history = await (await page.request.get(`${base}/api/history/${accepted.prompt_id}`)).json()
  const job = history[accepted.prompt_id]
  historyOutput = job?.outputs ?? {}
  return job?.status?.completed
}).toBe(true)
const liveImagesBeforeHistory = await page.getByTestId('main-image').count()
if (liveImagesBeforeHistory < 2) {
  await page.evaluate(outputs => { window.app.nodeOutputs = outputs }, historyOutput)
}
await expect(page.getByTestId('main-image')).toHaveCount(2, { timeout: 15000 })
await expect.poll(() => page.getByTestId('main-image').evaluateAll(imgs => imgs.every(img => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0))).toBe(true)
const workflow = await page.evaluate(() => window.app.rootGraph.serialize())
await writeFile(path.join(out, `${label}-workflow.json`), JSON.stringify(workflow, null, 2))
const runs = []
for (const renderer of [true, false]) {
  await page.evaluate(async enabled => {
    await window.app.extensionManager.setting.set('Comfy.VueNodes.Enabled', enabled)
    window.app.canvas.ds.scale = 0.9
    window.app.canvas.setDirty(true, true)
  }, renderer)
  if (renderer) await expect(page.getByTestId('main-image').first()).toBeVisible()
  const before = await page.evaluate(() => ({
    scale: window.app.canvas.ds.scale,
    previews: Object.entries(window.app.nodeOutputs).map(([id, output]) => ({ id, images: output?.images?.length ?? 0 })),
    domImages: [...document.querySelectorAll('[data-node-id] img')].map(img => ({ src: img.getAttribute('src'), complete: img instanceof HTMLImageElement && img.complete, width: img instanceof HTMLImageElement ? img.naturalWidth : 0 }))
  }))
  const requests: string[] = []
  const listener = (request: { url(): string }) => { if (request.url().includes('/view?')) requests.push(request.url()) }
  page.on('request', listener)
  await page.mouse.move(800, 550)
  const sampling = page.evaluate(() => new Promise(resolve => {
    const start = performance.now()
    const samples: { time: number; scale: number; images: number; loaded: number }[] = []
    const frame = () => {
      const imgs = [...document.querySelectorAll('[data-node-id] img')].filter((img): img is HTMLImageElement => img instanceof HTMLImageElement)
      samples.push({ time: performance.now() - start, scale: window.app.canvas.ds.scale, images: imgs.length, loaded: imgs.filter(img => img.complete && img.naturalWidth > 0).length })
      if (performance.now() - start < 3500) requestAnimationFrame(frame)
      else resolve(samples)
    }
    requestAnimationFrame(frame)
  }))
  for (let i = 0; i < 20; i++) {
    await page.mouse.wheel(0, i % 2 === 0 ? -100 : 100)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  }
  const samples = await sampling
  page.off('request', listener)
  const after = await page.evaluate(() => ({ scale: window.app.canvas.ds.scale, outputs: Object.entries(window.app.nodeOutputs).map(([id, output]) => ({ id, images: output?.images?.length ?? 0 })) }))
  const screenshot = path.join(out, `${label}-${renderer ? 'vue' : 'classic'}.png`)
  await page.screenshot({ path: screenshot })
  runs.push({ renderer: renderer ? 'vue' : 'classic', wheelEvents: 20, before, after, viewRequests: requests.length, samples, screenshot })
}
const result = { commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), frontendVersion: JSON.parse(execFileSync('git', ['show', 'HEAD:package.json'], { encoding: 'utf8' })).version, backend: stats, browser: browser.version(), platform: process.platform, liveImagesBeforeHistory, historyOutput, accepted, errors, runs }
await writeFile(path.join(out, `${label}-measurements.json`), JSON.stringify(result, null, 2))
console.log(JSON.stringify({ ...result, runs: runs.map(run => ({ ...run, samples: Array.isArray(run.samples) ? { frames: run.samples.length, missingImageFrames: run.samples.filter(s => s.images < 2).length, unloadedImageFrames: run.samples.filter(s => s.loaded < 2).length, minScale: Math.min(...run.samples.map(s => s.scale)), maxScale: Math.max(...run.samples.map(s => s.scale)) } : run.samples })) }, null, 2))
await browser.close()
