import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const id = await (await page.request.post('http://localhost:8188/api/users', { data: { username: `blur-triage-${Date.now()}` } })).json()
await page.goto('http://localhost:8188/api/users')
await page.evaluate(id => localStorage.setItem('Comfy.userId', id), id)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => window.app?.canvas?.graph, { timeout: 90000 })



await page.evaluate(async () => {
  await window.app.extensionManager.setting.set('Comfy.VueNodes.Enabled', false)
  await window.app.loadGraphData({ last_node_id: 0, last_link_id: 0, nodes: [], links: [], groups: [], config: {}, extra: {}, version: 0.4 })
  const node = window.LiteGraph.createNode('EmptyImage')
  node.pos = [300, 300]
  window.app.canvas.graph.add(node)
  window.app.canvas.ds.scale = 1
  window.app.canvas.ds.offset = [0, 0]
})
const output = await page.evaluate(() => {
  const canvas = window.app.canvas
  const node = canvas.graph.nodes[0]
  const point = node.getOutputPos(0)
  const rect = canvas.canvas.getBoundingClientRect()
  return { x: point[0] + rect.left, y: point[1] + rect.top }
})
await page.mouse.move(output.x, output.y)
await page.mouse.down()
await page.mouse.move(output.x + 100, output.y + 80, { steps: 10 })
const during = await page.evaluate(() => ({ connecting: window.app.canvas.linkConnector.isConnecting }))
await page.evaluate(() => window.dispatchEvent(new Event('blur')))
const afterSyntheticBlur = await page.evaluate(() => ({ connecting: window.app.canvas.linkConnector.isConnecting }))
await page.screenshot({ path: '.repro/issue-21301/after-blur.png' })
await page.keyboard.press('Escape')
const afterEscape = await page.evaluate(() => ({ connecting: window.app.canvas.linkConnector.isConnecting }))
await page.mouse.up()
const measured = { browser: browser.version(), output, during, afterSyntheticBlur, afterEscape, limitation: 'Synthetic blur on Linux Chromium; not Windows Alt+Tab or Cloud 1.57' }
console.log(JSON.stringify(measured, null, 2))
writeFileSync('.repro/issue-21301/measured.json', JSON.stringify(measured, null, 2))
await browser.close()
