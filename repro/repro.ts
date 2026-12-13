import { chromium } from '@playwright/test'
import { writeFile, mkdir, readFile } from 'node:fs/promises'
const root =
  '/workspace/frontend/.repro/issue-25473/' +
  (process.env.BUILD_LABEL ?? 'main')
await mkdir(root, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const users = await (
  await page.request.get('http://localhost:8188/api/users')
).json()
let id = Object.entries(users.users).find(([, n]) => n === 'factory-links')?.[0]
if (!id)
  id = await (
    await page.request.post('http://localhost:8188/api/users', {
      data: { username: 'factory-links' }
    })
  ).json()
await page.goto('http://localhost:8188/api/users')
await page.evaluate(
  (id) => localStorage.setItem('Comfy.userId', String(id)),
  id
)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph)
await page.evaluate(
  async (enabled) =>
    window.app.extensionManager.setting.set('Comfy.VueNodes.Enabled', enabled),
  process.env.VUE_NODES === 'true'
)
const workflow = JSON.parse(
  await readFile('/workspace/frontend/.repro/issue-25473/workflow.json', 'utf8')
)
await writeFile(root + '/workflow.json', JSON.stringify(workflow, null, 2))
await page.evaluate(
  async (wf) => window.app.loadGraphData(wf, true, true, 'autogrow-repro'),
  workflow
)

const measure = async (stage: string) =>
  page.evaluate(
    (stage) => ({
      stage,
      vueNodes: window.app.extensionManager.setting.get(
        'Comfy.VueNodes.Enabled'
      ),
      nodes: window.app.rootGraph.nodes.length,
      links: window.app.rootGraph.links.size,
      inputs: window.app.rootGraph.nodes
        .find((n) => n.type === 'MiniMaxH3ReferenceToVideo')
        ?.inputs.map((s) => ({ name: s.name, link: s.link }))
    }),
    stage
  )
const measurements = [await measure('opened')]
await page.screenshot({ path: root + '/opened.png' })
const setup = await page.request.post(
  'http://localhost:8188/api/devtools/setup_folder_structure',
  {
    data: {
      tree_structure: { 'autogrow-saved.json': JSON.stringify(workflow) },
      base_path: `user/${id}/workflows`
    }
  }
)
if (!setup.ok()) throw new Error(await setup.text())
await page.evaluate(async () => {
  await window.app.extensionManager.workflow.syncWorkflows()
  window.app.extensionManager.sidebarTab.activeSidebarTabId = 'workflows'
})
await page.screenshot({ path: root + '/sidebar.png' })
await page
  .getByTestId('tree-node-root/autogrow-saved.json')
  .getByText('autogrow-saved', { exact: true })
  .click()
await page.waitForFunction(() => window.app.rootGraph.nodes.length === 5)
measurements.push(await measure('sidebar-click'))
await page.evaluate(() => window.app.rootGraph.clear())
await page
  .getByTestId('tree-node-root/autogrow-saved.json')
  .getByText('autogrow-saved', { exact: true })
  .dragTo(page.locator('#graph-canvas'), { targetPosition: { x: 700, y: 400 } })
await page.waitForFunction(() => window.app.rootGraph.nodes.length === 5)
measurements.push(await measure('sidebar-drag'))
await page.screenshot({ path: root + '/dragged.png' })
console.log(JSON.stringify(measurements, null, 2))
await writeFile(
  root + '/measurements.json',
  JSON.stringify(measurements, null, 2)
)
await browser.close()
