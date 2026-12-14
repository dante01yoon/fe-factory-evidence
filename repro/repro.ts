import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const id = await (await page.request.post('http://localhost:8188/api/users', { data: { username: `zoom-triage-${Date.now()}` } })).json()
await page.goto('http://localhost:8188/api/users')
await page.evaluate(id => localStorage.setItem('Comfy.userId', id), id)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => window.app?.canvas?.graph, { timeout: 90000 })


await page.evaluate(async () => {
  await window.app.extensionManager.setting.set('Comfy.Workflow.Persist', true)
})
const expected = [0.15, 0.55, 1.55]
const graph = await page.evaluate(() => {
  window.app.canvas.graph.clear()
  const node = window.LiteGraph.createNode('EmptyImage')
  node.pos = [300, 300]
  window.app.canvas.graph.add(node)
  return window.app.canvas.graph.serialize()
})
for (let i = 0; i < expected.length; i++) {
  await page.evaluate(async ({ graph, i }) => {
    await window.app.loadGraphData({ ...graph, id: crypto.randomUUID() }, true, true, `Zoom-${i}.json`)
    const store = window.app.extensionManager.workflow
    await store.saveWorkflow(store.activeWorkflow)
  }, { graph, i })
}
if (await page.getByRole('dialog').isVisible()) {
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
}
await page.screenshot({ path: '.repro/issue-21303/setup.png' })
const before = []
for (let i = 0; i < expected.length; i++) {
  await page.getByTestId('workflow-tab').filter({ hasText: `Zoom-${i}` }).click()
  await page.waitForFunction(i => window.app.extensionManager.workflow.activeWorkflow?.filename === `Zoom-${i}`, i)
  await page.evaluate(scale => {
    window.app.canvas.ds.changeScale(scale)
    window.app.canvas.setDirty(true, true)
  }, expected[i])
  before.push(await page.evaluate(() => ({ name: window.app.extensionManager.workflow.activeWorkflow.filename, scale: window.app.canvas.ds.scale, offset: [...window.app.canvas.ds.offset] })))
}
await page.screenshot({ path: '.repro/issue-21303/before-reload.png' })
await page.reload()
await page.waitForFunction(() => window.app?.canvas?.graph && window.app.extensionManager.workflow.tabsRestored)
const after = []
for (let i = 0; i < expected.length; i++) {
  await page.getByTestId('workflow-tab').filter({ hasText: `Zoom-${i}` }).click()
  await page.waitForFunction(i => window.app.extensionManager.workflow.activeWorkflow?.filename === `Zoom-${i}`, i)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  after.push(await page.evaluate(() => ({ name: window.app.extensionManager.workflow.activeWorkflow.filename, scale: window.app.canvas.ds.scale, offset: [...window.app.canvas.ds.offset] })))
}
const measured = { browser: browser.version(), expected, before, after }
console.log(JSON.stringify(measured, null, 2))
writeFileSync('.repro/issue-21303/measured.json', JSON.stringify(measured, null, 2))
await page.screenshot({path: '.repro/issue-21303/after-reload.png'})
await browser.close()
