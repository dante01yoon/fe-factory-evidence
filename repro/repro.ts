import { chromium, expect } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const output = dirname(fileURLToPath(import.meta.url))
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.addInitScript('globalThis.__name = (value) => value')
for (let i = 0; i < 4; i++) {
  const response = await page.request.post('http://localhost:8188/api/upload/image', { multipart: { image: { name: `frame-${i}.png`, mimeType: 'image/png', buffer: Buffer.from(['iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeElEQVR4nO3PQQkAMAzAwIqdpumtiD2OQSACLjPn/p0XNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWvDWAudAoOKSjLUFAAAAAElFTkSuQmCC', 'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeklEQVR4nO3PUQkAIBTAwBfMOGYyryH8OITBAtxm7fN1wwUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWPHYB9M9hHny5PMwAAAAASUVORK5CYII=', 'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeklEQVR4nO3PUQkAIBTAwBfWECYxryH8OITBAtxmr/N1wwUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWPHYBAm0hWqRSPSgAAAAASUVORK5CYII=', 'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeklEQVR4nO3PUQkAIBTAwBfWTCYxoCH8OITBAtzmrP11wwUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWPHYBD/zhh2T/uKgAAAAASUVORK5CYII='][i], 'base64') }, subfolder: 'factory-25658', overwrite: 'true' } })
  if (!response.ok()) throw new Error(`Upload failed: ${response.status()}`)
}
const users = await (await page.request.get('http://localhost:8188/api/users')).json()
let userId = Object.entries(users.users ?? {}).find(([, name]) => name === 'factory-repro')?.[0]
if (!userId) userId = await (await page.request.post('http://localhost:8188/api/users', { data: { username: 'factory-repro' } })).json()
await page.goto('http://localhost:8188/api/users')
await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), userId)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph?.registered_node_types.VHS_BatchManager)
console.log('ready')
await page.evaluate(async () => {
  const app = window.app
  await app.loadGraphData({ version: 0.4, nodes: [], links: [], groups: [], config: {}, extra: {}, last_node_id: 0, last_link_id: 0 })
  const manager = window.LiteGraph.createNode('VHS_BatchManager')!
  const load = window.LiteGraph.createNode('VHS_LoadImagesPath')!
  const scale = window.LiteGraph.createNode('ImageScale')!
  const combine = window.LiteGraph.createNode('VHS_VideoCombine')!
  for (const [i, node] of [manager, load, scale, combine].entries()) {
    app.rootGraph.add(node)
    node.pos = [60 + i * 330, 200]
  }
  function setWidget(node: typeof manager, name: string, value: string | number | boolean) {
    const widget = node.widgets?.find((w) => w.name === name)
    if (!widget) throw new Error(`Missing widget ${name}`)
    widget.value = value
    widget.callback?.(value)
  }
  setWidget(manager, 'frames_per_batch', 1)
  setWidget(load, 'directory', '/ComfyUI/input/factory-25658')
  setWidget(scale, 'width', 2048)
  setWidget(scale, 'height', 2048)
  setWidget(scale, 'upscale_method', 'lanczos')
  setWidget(combine, 'format', 'video/h264-mp4')
  setWidget(combine, 'filename_prefix', 'factory-25658')
  manager.connect(0, load, load.inputs.findIndex((i) => i.name === 'meta_batch'))
  manager.connect(0, combine, combine.inputs.findIndex((i) => i.name === 'meta_batch'))
  load.connect(0, scale, 0)
  scale.connect(0, combine, combine.inputs.findIndex((i) => i.name === 'images'))
  const records: object[] = []
  Object.assign(window, { reproRecords: records, reproSamples: [] })
  const sample = () => {
    const samples = Reflect.get(window, 'reproSamples') as object[]
    samples.push({ runningNodeId: app.runningNodeId, starts: records.filter((r) => Reflect.get(r, 'type') === 'execution_start').length })
    requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
  app.api.addEventListener('executing', (event) => {
    records.push({ type: 'executing', detail: event.detail })
  })
  app.api.addEventListener('progress_state', (event) => {
    records.push({ type: 'progress_state', detail: event.detail })
  })
  app.api.addEventListener('execution_start', (event) => records.push({ type: 'execution_start', detail: event.detail }))
  app.api.addEventListener('execution_success', (event) => records.push({ type: 'execution_success', detail: event.detail }))
  app.api.addEventListener('execution_error', (event) => records.push({ type: 'execution_error', detail: event.detail }))
  app.canvas.ds.scale = 0.8
  app.canvas.ds.offset = [0, 0]
  await app.queuePrompt(0, 1)
})
await page.waitForFunction(() => (Reflect.get(window, 'reproRecords') as { type: string }[]).filter((r) => r.type === 'execution_start').length >= 2)
await page.screenshot({ path: join(output, 'second-pass.png') })
await expect.poll(async () => page.evaluate(() => {
  const records = Reflect.get(window, 'reproRecords') as { type: string }[]
  return records.filter((r) => r.type === 'execution_success' || r.type === 'execution_error').length
}), { timeout: 60000 }).toBeGreaterThanOrEqual(4)
const records = await page.evaluate(() => Reflect.get(window, 'reproRecords'))
const samples = await page.evaluate(() => Reflect.get(window, 'reproSamples'))
console.log(JSON.stringify({ records: records.length, samples }, null, 2))
await writeFile(join(output, 'main-measurements.json'), JSON.stringify({ browser: browser.version(), records, samples }, null, 2))
await page.screenshot({ path: join(output, 'main.png') })
await browser.close()
