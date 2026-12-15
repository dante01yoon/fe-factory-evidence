import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const baseUrl = 'http://localhost:8188'
const label = process.env.REPRO_LABEL ?? 'main'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const users = await (await page.request.get(`${baseUrl}/api/users`)).json()
const userId = Object.entries(users.users).find(([, name]) => name === 'factory-triage')?.[0] ?? await (await page.request.post(`${baseUrl}/api/users`, { data: { username: 'factory-triage' } })).json()
await page.goto(`${baseUrl}/api/users`)
await page.evaluate(id => localStorage.setItem('Comfy.userId', id), userId)
await page.goto(baseUrl)
await page.waitForFunction(() => Boolean(window.app?.canvas), { timeout: 60000 })
const workflow = JSON.parse(readFileSync('.repro/issue-23101/workflow.json', 'utf8'))
await page.evaluate(async workflow => {
  await window.app.loadGraphData(workflow)
  await window.app.extensionManager.setting.set('Comfy.VueNodes.Enabled', false)
}, workflow)
await page.waitForFunction(() => window.app.graph.nodes.some(n => n.type === 'ResizeImageMaskNode'))
const before = await page.evaluate(async () => {
  const node = window.app.graph.nodes.find(n => n.type === 'ResizeImageMaskNode')
  return { inputs: node.inputs.map(i => ({ name: i.name, linked: i.link !== null })), prompt: (await window.app.graphToPrompt()).output }
})
await page.screenshot({ path: `.repro/issue-23101/${label}-before.png` })
const after = await page.evaluate(async () => {
  const app = window.app
  const node = app.graph.nodes.find(n => n.type === 'ResizeImageMaskNode')
  const { subgraph } = app.graph.convertToSubgraph(new Set([node]))
  const inner = subgraph.nodes.find(n => n.type === 'ResizeImageMaskNode')
  const result = { inputs: inner.inputs.map(i => ({ name: i.name, linked: i.link !== null })), prompt: (await app.graphToPrompt()).output }
  app.canvas.openSubgraph(subgraph)
  app.canvas.ds.scale = 0.85
  app.canvas.ds.offset = [300, 200]
  app.canvas.setDirty(true, true)
  return result
})
await page.waitForFunction(() => window.app.canvas.graph.nodes.some(n => n.type === 'ResizeImageMaskNode'))
await page.screenshot({ path: `.repro/issue-23101/${label}-after.png` })
const stats = await (await page.request.get(`${baseUrl}/system_stats`)).json()
const result = { frontendCommit: process.env.FRONTEND_COMMIT, frontendVersion: process.env.FRONTEND_VERSION, backend: stats.system.comfyui_version, browser: browser.version(), os: 'Debian 13 Linux', before, after, extensions: await (await page.request.get(`${baseUrl}/extensions`)).json() }
writeFileSync(`.repro/issue-23101/${label}.json`, JSON.stringify(result, null, 2))
console.log(JSON.stringify(result, null, 2))
await browser.close()
