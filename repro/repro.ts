import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const dir = import.meta.dirname
const base = 'http://localhost:8188'
const users = await (await fetch(`${base}/api/users`)).json()
let user = Object.entries(users.users).find(([, name]) => name === 'factory-repro-23305')?.[0]
if (!user) user = await (await fetch(`${base}/api/users`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'factory-repro-23305' }) })).json()
await fetch(`${base}/api/devtools/set_settings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'Comfy.userId': user, 'Comfy.VueNodes.Enabled': true, 'Comfy.TutorialCompleted': true, 'Comfy.VersionCompatibility.DisableWarnings': true }) })
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.on('console', message => { if (message.type() === 'log' && message.text().startsWith('{')) console.log(message.text()) })
await page.addInitScript('window.__name = (value) => value')
await page.goto(`${base}/api/users`)
await page.evaluate(id => localStorage.setItem('Comfy.userId', String(id)), user)
await page.goto(base)
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph?.registered_node_types?.PrimitiveStringMultiline, { timeout: 90000 })
const result = await page.evaluate(async () => {
  const app = window.app
  const lg = window.LiteGraph
  const baseNode = (id: number, x: number, y: number) => ({ id, type: 'PrimitiveStringMultiline', pos: [x, y], size: [230, 100], flags: {}, order: 0, mode: 0, inputs: [], outputs: [], properties: {}, widgets_values: ['test'] })
  await app.loadGraphData({ nodes: [baseNode(1, 50, 50)], links: [], version: 0.4, extra: {} })
  app.rootGraph.convertToSubgraph(new Set(app.rootGraph.nodes))
  const template = app.rootGraph.serialize()
  const defTemplate = template.definitions.subgraphs[0]
  const hostTemplate = template.nodes[0]
  const nodes = []
  const definitions = []
  let nextId = 1000
  for (let i = 0; i < 192; i++) {
    const def = structuredClone(defTemplate)
    def.id = crypto.randomUUID()
    def.name = `Diagnostic ${i}`
    def.nodes = Array.from({ length: 20 }, (_, j) => baseNode(nextId++, (j % 5) * 260, Math.floor(j / 5) * 150))
    def.links = []
    def.state.lastNodeId = nextId
    definitions.push(def)
    const host = structuredClone(hostTemplate)
    host.id = i + 1
    host.type = def.id
    host.pos = [(i % 20) * 260, Math.floor(i / 20) * 150]
    nodes.push(host)
  }
  for (let i = nodes.length; i < 551; i++) nodes.push(baseNode(i + 1, (i % 20) * 260, Math.floor(i / 20) * 150))
  const workflow = { ...template, id: crypto.randomUUID(), nodes, links: [], definitions: { subgraphs: definitions }, last_node_id: nextId, last_link_id: 0 }
  const samples = []
  let loadedWorkflow = null
  for (let i = 0; i < 5; i++) {
    const start = performance.now()
    loadedWorkflow = await app.loadGraphData(structuredClone(workflow), true, true, loadedWorkflow)
    const loaded = performance.now()
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    samples.push({ warmup: i < 2, loadMs: loaded - start, settledMs: performance.now() - start })
    console.log(JSON.stringify(samples.at(-1)))
  }
  app.canvas.ds.scale = 0.18
  app.canvas.ds.offset = [100, 100]
  app.canvas.setDirty(true, true)
  return { samples, rootNodes: app.rootGraph.nodes.length, definitions: app.rootGraph.subgraphs.size, innerNodes: definitions.reduce((n, d) => n + d.nodes.length, 0), workflowBytes: JSON.stringify(workflow).length, workflow, registered: Boolean(lg.registered_node_types.PrimitiveStringMultiline) }
})
await page.screenshot({ path: `${dir}/main.png` })
writeFileSync(`${dir}/workflow.json`, JSON.stringify(result.workflow))
const { workflow, ...measurements } = result
const output = { commit: execFileSync('git', ['rev-parse', 'HEAD']).toString().trim(), frontend: JSON.parse(execFileSync('git', ['show', 'HEAD:package.json']).toString()).version, browser: browser.version(), platform: process.platform, headless: true, viewport: { width: 1440, height: 1000 }, backend: (await (await fetch(`${base}/system_stats`)).json()).system.comfyui_version, packs: ['ComfyUI_devtools (environment fixture)'], ...measurements }
writeFileSync(`${dir}/measurements.json`, JSON.stringify(output, null, 2))
console.log(JSON.stringify(output, null, 2))
await browser.close()
