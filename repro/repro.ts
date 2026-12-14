import { chromium, expect } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const out = path.dirname(new URL(import.meta.url).pathname)
const base = 'http://localhost:8188'
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const stats = await (await page.request.get(`${base}/system_stats`)).json()
  const users = await (await page.request.get(`${base}/api/users`)).json()
  const found = Object.entries(users.users ?? {}).find(([, name]) => name === 'factory-24938')
  const id = found?.[0] ?? await (await page.request.post(`${base}/api/users`, { data: { username: 'factory-24938' } })).json()
  await page.request.post(`${base}/api/devtools/set_settings`, { data: { 'Comfy.userId': id, 'Comfy.TutorialCompleted': true, 'Comfy.VueNodes.Enabled': true } })
  await page.goto(`${base}/api/users`)
  await page.evaluate(id => localStorage.setItem('Comfy.userId', id), id)
  await page.goto(base)
  await page.waitForFunction(() => window.app?.extensionManager && window.app?.canvas && window.LiteGraph)
  await page.getByTestId('app-loading-overlay').waitFor({ state: 'hidden' })
  const requests: { status: number; promptId: string }[] = []
  page.on('response', async response => {
    if (response.url().endsWith('/api/prompt') && response.request().method() === 'POST') {
      const body = await response.json()
      requests.push({ status: response.status(), promptId: body.prompt_id })
    }
  })
  const graph = await page.evaluate(async () => {
    const app = window.app
    app.rootGraph.clear()
    const image = window.LiteGraph.createNode('EmptyImage')
    const save = window.LiteGraph.createNode('SaveImage')
    if (!image || !save) throw new Error('Missing core nodes')
    image.pos = [200, 240]
    save.pos = [650, 220]
    app.rootGraph.add(image)
    app.rootGraph.add(save)
    for (const widget of image.widgets ?? []) {
      if (widget.name === 'width' || widget.name === 'height') widget.value = 64
      if (widget.name === 'color') widget.value = 3394662
    }
    const prefix = save.widgets?.find(w => w.name === 'filename_prefix')
    if (prefix) prefix.value = 'factory_24938'
    image.connect(0, save, 0)
    app.canvas.ds.scale = 1
    app.canvas.ds.offset = [0, 0]
    app.canvas.setDirty(true, true)
    await app.loadGraphData(app.rootGraph.serialize())
    await app.queuePrompt(0, 1)
    return { workflow: app.rootGraph.serialize(), prompt: await app.graphToPrompt() }
  })
  let history = {}
  await expect.poll(async () => {
    history = await (await page.request.get(`${base}/api/history`, { headers: { 'Comfy-User': id } })).json()
    return requests.length === 1 && history[requests[0].promptId]?.status?.completed
  }).toBe(true)
  const preview = await page.getByTestId('main-image').evaluateAll(imgs => imgs.map(img => img instanceof HTMLImageElement ? { complete: img.complete, width: img.naturalWidth, height: img.naturalHeight } : null))
  const result = {
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    frontendVersion: JSON.parse(execFileSync('git', ['show', 'HEAD:package.json'], { encoding: 'utf8' })).version,
    backend: stats,
    browser: browser.version(), platform: process.platform,
    requests, preview,
    jobs: requests.map(request => ({ ...request, status: history[request.promptId]?.status, outputs: history[request.promptId]?.outputs })),
    screenshot: path.join(out, 'main-local-core.png'),
    limitation: 'Browser/local CPU smoke test only. Desktop installation switching, author video workflow and paid services are unavailable.'
  }
  await page.screenshot({ path: result.screenshot })
  await writeFile(path.join(out, 'main-workflow.json'), JSON.stringify(graph.workflow, null, 2))
  await writeFile(path.join(out, 'main-measurements.json'), JSON.stringify(result, null, 2))
  console.log(JSON.stringify(result, null, 2))
} finally {
  await browser.close()
}
