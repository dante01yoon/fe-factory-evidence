import { chromium } from '@playwright/test'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const sourceRoot = '/workspace/frontend/.repro/issue-25495'
const root =
  sourceRoot +
  '/' +
  (process.env.BUILD_LABEL ?? 'main') +
  '-' +
  (process.env.VUE_NODES === 'true' ? 'vue' : 'classic')
await mkdir(root, { recursive: true })
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const users = await (
  await page.request.get('http://localhost:8188/api/users')
).json()
let id = Object.entries(users.users).find(
  ([, name]) => name === 'factory-triage'
)?.[0]
if (!id)
  id = await (
    await page.request.post('http://localhost:8188/api/users', {
      data: { username: 'factory-triage' }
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
for (const name of ['flux', 'ltx']) {
  const workflow = JSON.parse(
    await readFile(sourceRoot + '/' + name + '.json', 'utf8')
  )
  console.log(
    name,
    await page.evaluate(
      async ({ workflow, name }) => {
        await window.app.loadGraphData(workflow, true, true, name)
        return {
          nodes: window.app.rootGraph.nodes.length,
          textareas: document.querySelectorAll('textarea').length
        }
      },
      { workflow, name }
    )
  )
}

const measure = async (stage: string) =>
  page.evaluate(
    (stage) => ({
      stage,
      scale: window.app.canvas.ds.scale,
      nodes: window.app.rootGraph.nodes.length,
      vueNodes: window.app.extensionManager.setting.get(
        'Comfy.VueNodes.Enabled'
      ),
      textareas: Array.from(document.querySelectorAll('textarea')).map((el) => {
        const r = el.getBoundingClientRect()
        const s = getComputedStyle(el)
        return {
          text: el.value.slice(0, 30),
          width: r.width,
          height: r.height,
          display: s.display,
          visibility: s.visibility,
          opacity: s.opacity,
          contentVisibility: s.contentVisibility,
          visible: el.checkVisibility({
            checkOpacity: true,
            checkVisibilityCSS: true
          })
        }
      })
    }),
    stage
  )
const measurements = []
await page.reload()
await page.waitForFunction(() => window.app?.canvas?.graph?.nodes.length > 0)
await page.waitForFunction(() =>
  Array.from(document.querySelectorAll('textarea')).some((el) =>
    el.value.startsWith('Use the provided')
  )
)
await page.screenshot({ path: root + '/before.png' })
measurements.push(await measure('refresh'))
for (let i = 0; i < 3; i++) {
  await page.mouse.move(700, 500)
  await page.mouse.wheel(0, -120)
  await page.getByText('flux', { exact: true }).first().click()
  await page.evaluate(() => new Promise(requestAnimationFrame))
  measurements.push(await measure('flux-zoom-switch-' + i))
  await page.getByText('ltx', { exact: true }).first().click()
  await page.evaluate(() => new Promise(requestAnimationFrame))
  measurements.push(await measure('zoom-switch-' + i))
}
await page.screenshot({ path: root + '/after.png' })
await writeFile(
  root + '/measurements.json',
  JSON.stringify({ browser: browser.version(), measurements }, null, 2)
)
console.log(JSON.stringify(measurements, null, 2))
await browser.close()
