import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const dir = import.meta.dirname
const base = 'http://localhost:8188'
const users = await (await fetch(`${base}/api/users`)).json()
let user = Object.entries(users.users).find(([, name]) => name === 'factory-repro-23305')?.[0]
if (!user) user = await (await fetch(`${base}/api/users`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'factory-repro-23305' }) })).json()
await fetch(`${base}/api/devtools/set_settings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'Comfy.userId': user, 'Comfy.VueNodes.Enabled': true, 'Comfy.TutorialCompleted': true, 'Comfy.VersionCompatibility.DisableWarnings': true }) })
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.addInitScript('window.__name = (value) => value')
await page.goto(`${base}/api/users`)
await page.evaluate(id => localStorage.setItem('Comfy.userId', String(id)), user)
await page.goto(base)
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph?.registered_node_types?.PrimitiveStringMultiline, { timeout: 90000 })
const workflow = JSON.parse(readFileSync(`${dir}/workflow.json`, 'utf8'))
const measurements = await page.evaluate(async workflow => {
  const start = performance.now()
  await window.app.loadGraphData(workflow)
  const loaded = performance.now()
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  const settled = performance.now()
  window.app.canvas.ds.scale = 0.18
  window.app.canvas.ds.offset = [100, 100]
  window.app.canvas.setDirty(true, true)
  return { loadMs: loaded - start, settledMs: settled - start, rootNodes: window.app.rootGraph.nodes.length, definitions: window.app.rootGraph.subgraphs.size, innerNodes: workflow.definitions.subgraphs.reduce((sum, def) => sum + def.nodes.length, 0), workflowBytes: JSON.stringify(workflow).length }
}, workflow)
await page.screenshot({ path: `${dir}/main.png` })
const output = { commit: execFileSync('git', ['rev-parse', 'HEAD']).toString().trim(), frontend: JSON.parse(execFileSync('git', ['show', 'HEAD:package.json']).toString()).version, backend: (await (await fetch(`${base}/system_stats`)).json()).system.comfyui_version, browser: browser.version(), platform: process.platform, headless: true, vueNodes: true, viewport: { width: 1440, height: 1000 }, packs: ['ComfyUI_devtools (environment fixture)'], mode: 'cold confirmation with saved synthetic input; not a benchmark', ...measurements }
writeFileSync(`${dir}/confirm-measurements.json`, JSON.stringify(output, null, 2))
console.log(JSON.stringify(output, null, 2))
await browser.close()
