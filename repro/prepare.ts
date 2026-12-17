import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'

const base = 'http://localhost:8188'
const users = await (await fetch(`${base}/api/users`)).json()
const userId = Object.entries(users.users).find(([, name]) => name === 'factory-triage')?.[0]
if (!userId) throw new Error('Create factory-triage through /api/users first')
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } })
await page.goto(`${base}/api/users`)
await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), userId)
await page.goto(base)
await page.waitForFunction(() => window.app?.graph && window.LiteGraph && document.querySelector('#graph-canvas'))
await page.evaluate(async () => {
  const { app, LiteGraph } = window
  await app.loadGraphData({ nodes: [], links: [], groups: [], config: {}, extra: {}, version: 0.4 })
  for (const [type, x, y] of [['EmptyImage', 80, 200], ['AUSBOSS_NODES_SaveImage', 580, 350]] as const) {
    const node = LiteGraph.createNode(type)
    if (!node) throw new Error(`Missing node ${type}`)
    app.graph.add(node)
    node.pos = [x, y]
  }
  const [source, target] = app.graph._nodes
  source.connect(0, target, 0)
})
const workflow = await page.evaluate(() => window.app.graph.serialize())
await writeFile(new URL('./workflow.json', import.meta.url), JSON.stringify(workflow, null, 2))
console.log(JSON.stringify({ userId, nodes: workflow.nodes.map((n) => ({ id: n.id, type: n.type, pos: n.pos })) }))
await browser.close()
