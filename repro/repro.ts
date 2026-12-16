import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'

const base = 'http://localhost:8188'
const targetType = process.env.REPRO_NODE || 'GeminiNanoBanana2V2'
const vueNodes = process.env.REPRO_VUE === 'true'
const output = process.env.REPRO_OUTPUT || '.repro/issue-24270/main'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.addInitScript('globalThis.__name = (value) => value')
const users = await (await page.request.get(`${base}/api/users`)).json()
const existing = Object.entries(users.users).find(([, name]) => name === 'factory-24270')
const userId = existing?.[0] || await (await page.request.post(`${base}/api/users`, { data: { username: 'factory-24270' } })).json()
await page.goto(`${base}/api/users`)
await page.evaluate(id => localStorage.setItem('Comfy.userId', id), userId)
await page.goto(base)
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph?.registered_node_types?.OpenAIGPTImageNodeV2)

await page.evaluate(async enabled => window.app!.extensionManager.setting.set('Comfy.VueNodes.Enabled', enabled), vueNodes)
const result = await page.evaluate(async targetType => {
  const app = window.app!
  app.graph.clear()
  const target = window.LiteGraph.createNode(targetType)!
  target.pos = [550, 100]
  app.graph.add(target)
  const snapshots = []
  for (let i = 1; i <= 3; i++) {
    const source = window.LiteGraph.createNode('LoadImage')!
    source.pos = [40, 50 + (i - 1) * 260]
    app.graph.add(source)
    const index = target.inputs.findIndex(input => input.name.endsWith(`images.image_${i}`))
    snapshots.push({ i, index, inputs: target.inputs.map(input => input.name) })
    if (index < 0) throw new Error(JSON.stringify(snapshots))
    if (i === 2) {
      const first = app.graph.nodes.find(node => node.type === 'LoadImage')!
      first.connect(0, target, index)
    }
    source.connect(0, target, target.inputs.findIndex(input => input.name.endsWith(`images.image_${i}`)))
  }
  const measure = () => app.graph.nodes.find(node => node.type === targetType)!.inputs.filter(input => input.link != null).map(input => ({ name: input.name, link: input.link, origin: window.app!.graph.links[input.link!]?.origin_id }))
  const before = measure()
  const workflow = app.graph.serialize()
  await app.loadGraphData(workflow, true, true, 'Repro-24270.json')
  const afterLoad = measure()
  app.canvas.ds.scale = 0.8
  app.canvas.ds.offset = [40, 40]
  return { targetType, before, afterLoad, snapshots, workflow }
}, targetType)
await page.evaluate(async () => {
  const store = window.app!.extensionManager.workflow
  store.activeWorkflow.changeTracker.prepareForSave()
  await store.saveWorkflow(store.activeWorkflow)
  await window.app!.extensionManager.command.execute('Comfy.NewBlankWorkflow')
})
await page.getByTestId('workflow-tab').filter({ hasText: 'Repro-24270' }).click()
await page.waitForFunction(() => window.app!.graph.nodes.some(node => node.type === 'GeminiNanoBanana2V2' || node.type === 'OpenAIGPTImageNodeV2'))
const afterTabSwitch = await page.evaluate(targetType => window.app!.graph.nodes.find(node => node.type === targetType)!.inputs.filter(input => input.link != null).map(input => ({ name: input.name, link: input.link, origin: window.app!.graph.links[input.link!]?.origin_id })), targetType)
await page.reload()
await page.waitForFunction(() => window.app?.graph?.nodes.some(node => node.type === 'GeminiNanoBanana2V2' || node.type === 'OpenAIGPTImageNodeV2'))
const afterRefresh = await page.evaluate(targetType => window.app!.graph.nodes.find(node => node.type === targetType)!.inputs.filter(input => input.link != null).map(input => ({ name: input.name, link: input.link, origin: window.app!.graph.links[input.link!]?.origin_id })), targetType)
await page.evaluate(() => { window.app!.canvas.ds.scale = 0.8; window.app!.canvas.ds.offset = [40, 40] })
await page.screenshot({ path: `${output}.png` })
await writeFile(`${output}.json`, JSON.stringify({ browser: browser.version(), vueNodes, ...result, afterTabSwitch, afterRefresh }, null, 2))
console.log(JSON.stringify({ ...result, afterTabSwitch, afterRefresh }, null, 2))
await browser.close()
