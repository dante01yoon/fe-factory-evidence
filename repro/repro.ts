import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const dir = import.meta.dirname
const base = 'http://localhost:8188'
const vueNodes = process.env.RENDERER !== 'classic'
const arm = vueNodes ? 'vue' : 'classic'
const users = await (await fetch(`${base}/api/users`)).json()
let user = Object.entries(users.users).find(([, name]) => name === 'factory-repro-23059')?.[0]
if (!user) user = await (await fetch(`${base}/api/users`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'factory-repro-23059' }) })).json()
await fetch(`${base}/api/devtools/set_settings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'Comfy.userId': user, 'Comfy.VueNodes.Enabled': vueNodes, 'Comfy.TutorialCompleted': true, 'Comfy.VersionCompatibility.DisableWarnings': true }) })
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.addInitScript('window.__name = (value) => value')
await page.goto(`${base}/api/users`)
await page.evaluate(id => localStorage.setItem('Comfy.userId', String(id)), user)
await page.goto(base)
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph?.registered_node_types?.EmptyImage, { timeout: 90000 })
await page.evaluate(async () => {
  const node = (id: number, type: string, x: number, y: number, values: unknown[]) => ({ id, type, pos: [x, y], size: [230, 160], flags: {}, order: 0, mode: 0, inputs: [], outputs: [], properties: {}, widgets_values: values })
  const source = { ...node(1, 'EmptyImage', 50, 60, [512, 512, 1, Date.now() % 16777215]), outputs: [{ name: 'IMAGE', type: 'IMAGE', links: [1] }] }
  const preview = { ...node(2, 'PreviewImage', 370, 60, []), inputs: [{ name: 'images', type: 'IMAGE', link: 1 }] }
  const nodes = [source, preview, ...Array.from({ length: 100 }, (_, i) => node(i + 3, 'PrimitiveStringMultiline', (i % 10) * 270, 400 + Math.floor(i / 10) * 200, ['diagnostic']))]
  await window.app.loadGraphData({ nodes, links: [[1, 1, 0, 2, 0, 'IMAGE']], last_node_id: 102, last_link_id: 1, version: 0.4, extra: {} })
  window.app.canvas.ds.scale = 0.35
  window.app.canvas.ds.offset = [100, 100]
  window.app.canvas.setDirty(true, true)
})
const measure = async (name: string, block = false) => page.evaluate(async ({ name, block }) => {
  const intervals: number[] = []
  const scales: number[] = []
  let previous = performance.now()
  const start = previous
  for (let i = 0; i < 90; i++) {
    if (block && i === 20) {
      const until = performance.now() + 100
      while (performance.now() < until) {}
    }
    const now = await new Promise<number>(resolve => requestAnimationFrame(resolve))
    intervals.push(now - previous)
    previous = now
    if (!name.includes('idle') && !block) document.querySelector('#graph-canvas')?.dispatchEvent(new WheelEvent('wheel', { clientX: 600, clientY: 450, deltaY: i < 45 ? -12 : 12, bubbles: true, cancelable: true }))
    scales.push(window.app.canvas.ds.scale)
  }
  const sorted = [...intervals].sort((a, b) => a - b)
  return { name, intervals, minScale: Math.min(...scales), maxScale: Math.max(...scales), durationMs: performance.now() - start, p50Ms: sorted[45], p95Ms: sorted[85], maxMs: sorted[89], over50: intervals.filter(n => n > 50).length, visibility: document.visibilityState, elements: document.querySelectorAll('*').length }
}, { name, block })
writeFileSync(`${dir}/workflow-${arm}.json`, JSON.stringify(await page.evaluate(() => window.app.rootGraph.serialize())))
const pan = async () => {
  const before = await page.evaluate(() => [...window.app.canvas.ds.offset])
  await page.mouse.move(650, 450)
  await page.mouse.down({ button: 'middle' })
  await page.mouse.move(800, 550, { steps: 20 })
  await page.mouse.up({ button: 'middle' })
  return { before, after: await page.evaluate(() => [...window.app.canvas.ds.offset]) }
}
const panBefore = await pan()
const samples = []
samples.push(await measure('idle-before'))
samples.push(await measure('positive-control', true))
for (let i = 0; i < 4; i++) samples.push(await measure(i < 2 ? 'warmup-before' : 'before'))
const submitted = page.waitForResponse(response => response.url().endsWith('/api/prompt') && response.request().method() === 'POST')
await page.evaluate(async () => { await window.app.queuePrompt(0, 1) })
const response = await submitted
const submission = await response.json()
await page.waitForFunction(async id => {
  const history = await (await fetch(`/history/${id}`)).json()
  return history[id]?.status?.completed === true
}, submission.prompt_id, { timeout: 60000 })
for (let i = 0; i < 4; i++) samples.push(await measure(i < 2 ? 'warmup-after' : 'after'))
samples.push(await measure('idle-after'))
const panAfter = await pan()
const history = await (await fetch(`${base}/history/${submission.prompt_id}`)).json()
const identity = await page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl')
  const extension = gl?.getExtension('WEBGL_debug_renderer_info')
  const selectors: string[] = []
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if ('selectorText' in rule && String(rule.selectorText).includes(':has(')) selectors.push(String(rule.selectorText))
      if ('cssRules' in rule) visit(rule.cssRules as CSSRuleList)
    }
  }
  for (const sheet of document.styleSheets) { try { visit(sheet.cssRules) } catch {} }
  return { renderer: extension && gl?.getParameter(extension.UNMASKED_RENDERER_WEBGL), devicePixelRatio, userAgent: navigator.userAgent, nodes: window.app.rootGraph.nodes.length, selectors }
})
await page.screenshot({ path: `${dir}/main-${arm}.png` })
const output = { commit: execFileSync('git', ['rev-parse', 'HEAD']).toString().trim(), frontend: JSON.parse(execFileSync('git', ['show', 'HEAD:package.json']).toString()).version, browser: browser.version(), platform: process.platform, headless: true, vueNodes, viewport: { width: 1440, height: 1000 }, backend: (await (await fetch(`${base}/system_stats`)).json()).system.comfyui_version, packs: ['ComfyUI_devtools (environment fixture)'], ...identity, panBefore, panAfter, promptStatus: response.status(), execution: history[submission.prompt_id]?.status, outputs: Object.keys(history[submission.prompt_id]?.outputs ?? {}), samples }
writeFileSync(`${dir}/measurements-${arm}.json`, JSON.stringify(output, null, 2))
console.log(JSON.stringify({ ...output, samples: samples.map(({ intervals, ...summary }) => summary) }, null, 2))
await browser.close()
