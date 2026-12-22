import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

const directory = '/workspace/frontend/.repro/issue-25014'
const label = process.env.REPRO_LABEL ?? 'main'
const workflow = JSON.parse(await readFile(`${directory}/workflow.json`, 'utf8'))
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const errors: string[] = []
page.on('pageerror', error => errors.push(error.message))
const response = await page.request.get('http://localhost:8188/api/users')
const users = (await response.json()).users
let userId = Object.entries(users).find(([, name]) => name === 'factory-triage-25014')?.[0]
if (!userId) {
  const created = await page.request.post('http://localhost:8188/api/users', { data: { username: 'factory-triage-25014' } })
  userId = await created.json()
}
await page.goto('http://localhost:8188/api/users')
await page.evaluate(id => localStorage.setItem('Comfy.userId', String(id)), userId)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph, { timeout: 60000 })
await page.evaluate(async data => {
  await window.app.loadGraphData(data)
}, workflow)
await page.waitForFunction(() => window.app.rootGraph.nodes.length === 18)
await page.evaluate(async () => {
  await document.fonts.ready
  await new Promise(requestAnimationFrame)
  window.app.canvas.draw(true, true)
  await new Promise(requestAnimationFrame)
})
const roundtrips = await page.evaluate(async () => {
  const results = []
  for (const value of ['dpmpp_3m_sde', 'dpmpp_3m_sde_gpu', 'dpmpp_2m_sde_gpu']) {
    for (const node of window.app.graph.nodes.filter(node => node.type === 'KSampler')) {
      const widget = node.widgets.find(widget => widget.name === 'sampler_name')
      widget.value = value
      widget.callback?.(value)
    }
    const saved = window.app.graph.serialize()
    await window.app.loadGraphData(saved)
    results.push({ selected: value, loaded: window.app.graph.nodes.filter(node => node.type === 'KSampler').map(node => ({ id: node.id, value: node.widgets.find(widget => widget.name === 'sampler_name').value })) })
  }
  return results
})
const info = await (await page.request.get('http://localhost:8188/object_info')).json()
const stats = await (await page.request.get('http://localhost:8188/system_stats')).json()
const result = {
  frontendCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  backendVersion: stats.system.comfyui_version,
  browser: browser.version(),
  roundtrips,
  errors
}
await page.keyboard.press('Escape')
await page.evaluate(() => {
  for (const node of window.app.rootGraph.nodes) {
    if (node.type !== 'KSampler') node.collapse()
  }
  window.app.canvas.ds.scale = 0.9
  window.app.canvas.ds.offset = [-1150, 20]
  window.app.canvas.draw(true, true)
})
await page.screenshot({ path: `${directory}/${label}-roundtrip.png`, fullPage: true })
await writeFile(`${directory}/${label}-roundtrip.json`, JSON.stringify(result, null, 2))
console.log(JSON.stringify(result, null, 2))
await browser.close()
