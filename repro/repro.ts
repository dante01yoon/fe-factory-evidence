import { chromium, firefox } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

const directory = '/workspace/frontend/.repro/issue-23311'
const label = process.env.REPRO_LABEL ?? 'main-chromium'
const browserType = process.env.REPRO_BROWSER === 'firefox' ? firefox : chromium
const browser = await browserType.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const errors: string[] = []
page.on('pageerror', error => errors.push(error.message))
const users = (await (await page.request.get('http://localhost:8188/api/users')).json()).users
let userId = Object.entries(users).find(([, name]) => name === 'factory-triage-23311')?.[0]
if (!userId) userId = await (await page.request.post('http://localhost:8188/api/users', { data: { username: 'factory-triage-23311' } })).json()
await page.goto('http://localhost:8188/api/users')
await page.evaluate(id => localStorage.setItem('Comfy.userId', String(id)), userId)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph, { timeout: 60000 })
await page.evaluate(async () => {
  await window.app.extensionManager.setting.set('Comfy.VueNodes.Enabled', true)
  await window.app.loadGraphData({ nodes: [], links: [], groups: [], version: 0.4 })
})
const nodeId = await page.evaluate(() => {
  const node = window.LiteGraph.createNode('PrimitiveStringMultiline')
  window.app.canvas.graph.add(node)
  node.pos = [300, 170]
  window.app.canvas.ds.scale = 1
  window.app.canvas.ds.offset = [0, 0]
  window.app.canvas.draw(true, true)
  return node.id
})
const node = page.locator(`[data-node-id="${nodeId}"]`)
await node.waitFor({ state: 'visible' })
await page.keyboard.press('Escape')
await page.evaluate(async () => {
  await document.fonts.ready
  await new Promise(requestAnimationFrame)
  await new Promise(requestAnimationFrame)
})
const measure = async () => ({ rect: await node.boundingBox(), size: await page.evaluate(id => [...window.app.canvas.graph.getNodeById(id).size], nodeId) })
async function drag(deltaY: number) {
  const handle = node.locator('[data-corner="SE"]')
  await handle.hover()
  const box = await handle.boundingBox()
  if (!box) throw new Error('SE resize handle has no box')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + deltaY, { steps: 12 })
  await page.mouse.up()
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  })
}
const before = await measure()
await drag(240)
const enlarged = await measure()
await page.screenshot({ path: `${directory}/${label}-enlarged.png`, fullPage: true })
await drag(-160)
const shrunk = await measure()
await page.screenshot({ path: `${directory}/${label}-shrunk.png`, fullPage: true })
const stats = await (await page.request.get('http://localhost:8188/system_stats')).json()
const extensions = await (await page.request.get('http://localhost:8188/extensions')).json()
const result = {
  frontendCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  frontendVersion: JSON.parse(await readFile('/workspace/frontend/package.json', 'utf8')).version,
  backendVersion: stats.system.comfyui_version,
  browser: browser.version(), browserType: browserType.name(),
  before, enlarged, shrunk, extensions, errors
}
await writeFile(`${directory}/${label}.json`, JSON.stringify(result, null, 2))
console.log(JSON.stringify(result, null, 2))
await browser.close()
