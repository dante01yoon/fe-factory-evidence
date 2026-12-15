import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

const directory = '/workspace/frontend/.repro/issue-25014'
const label = process.env.REPRO_LABEL ?? 'main'
const workflow = JSON.parse(await readFile(`${directory}/workflow.json`, 'utf8'))
if (process.env.REPRO_GPU_VARIANT === '1') {
  const samplers = ['dpmpp_2m_sde_gpu', 'dpmpp_3m_sde_gpu']
  const nodes = workflow.nodes.filter(node => node.type === 'KSampler')
  nodes.forEach((node, index) => {
    node.widgets_values[4] = samplers[index]
    node.widgets_values_named.sampler_name = samplers[index]
  })
}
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
await page.waitForFunction(() => window.app.rootGraph.nodes.length === 17)
await page.evaluate(async () => {
  await document.fonts.ready
  await new Promise(requestAnimationFrame)
  window.app.canvas.draw(true, true)
  await new Promise(requestAnimationFrame)
})
const loaded = await page.evaluate(() => {
  const graph = window.app.rootGraph
  return {
    nodes: graph.nodes.map(node => ({
      id: node.id,
      type: node.type,
      inputs: node.inputs.map(input => ({ name: input.name, link: input.link })),
      outputs: node.outputs.map(output => ({ name: output.name, links: output.links })),
      widgets: node.widgets?.map(widget => ({ name: widget.name, value: widget.value })),
      missing: Boolean(node.has_errors)
    })),
    links: [...graph.links.values()].map(link => [link.id, link.origin_id, link.origin_slot, link.target_id, link.target_slot, link.type])
  }
})
const info = await (await page.request.get('http://localhost:8188/object_info')).json()
const stats = await (await page.request.get('http://localhost:8188/system_stats')).json()
function normalizeLink(link: unknown[]) {
  return JSON.stringify(link.map((value, index) => [0, 1, 3].includes(index) ? String(value) : value))
}
const expectedLinks = workflow.links.map(normalizeLink).sort()
const actualLinks = loaded.links.map(normalizeLink).sort()
function namedLinks(nodes, links) {
  const byId = new Map(nodes.map(node => [String(node.id), node]))
  return links.map(link => JSON.stringify([
    String(link[0]), String(link[1]), byId.get(String(link[1]))?.outputs[link[2]]?.name,
    String(link[3]), byId.get(String(link[3]))?.inputs[link[4]]?.name, link[5]
  ])).sort()
}
const expectedNamedLinks = namedLinks(workflow.nodes, workflow.links)
const actualNamedLinks = namedLinks(loaded.nodes, loaded.links)
const result = {
  workflowVariant: process.env.REPRO_GPU_VARIANT === '1' ? 'synthetic GPU sampler values in second attachment' : 'unmodified second attachment',
  frontendCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  frontendVersion: JSON.parse(await readFile('/workspace/frontend/package.json', 'utf8')).version,
  backendVersion: stats.system.comfyui_version,
  browser: browser.version(),
  registeredSmzNodes: Object.keys(info).filter(key => key.startsWith('smZ')),
  savedFrontendVersion: workflow.extra.frontendVersion,
  savedLinks: workflow.links.length,
  loadedLinks: loaded.links.length,
  removedOrChangedLinks: expectedLinks.filter(link => !actualLinks.includes(link)).map(link => JSON.parse(link)),
  addedOrChangedLinks: actualLinks.filter(link => !expectedLinks.includes(link)).map(link => JSON.parse(link)),
  savedDisconnectedSamplerInputs: workflow.nodes.filter(node => node.type === 'KSampler').map(node => ({ id: node.id, inputs: node.inputs.filter(input => input.link === null).map(input => input.name) })),
  missingOrChangedNamedConnections: expectedNamedLinks.filter(link => !actualNamedLinks.includes(link)).map(link => JSON.parse(link)),
  addedOrChangedNamedConnections: actualNamedLinks.filter(link => !expectedNamedLinks.includes(link)).map(link => JSON.parse(link)),
  savedSamplerWidgets: workflow.nodes.filter(node => node.type === 'KSampler').map(node => ({ id: node.id, widgets_values: node.widgets_values, widgets_values_named: node.widgets_values_named })),
  backendSamplerOptions: info.KSampler.input.required.sampler_name[0],
  loaded,
  errors
}
await page.keyboard.press('Escape')
await page.screenshot({ path: `${directory}/${label}.png`, fullPage: true })
await writeFile(`${directory}/${label}.json`, JSON.stringify(result, null, 2))
console.log(JSON.stringify(result, null, 2))
await browser.close()
