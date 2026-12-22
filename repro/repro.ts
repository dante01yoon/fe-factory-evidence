import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'

const base = 'http://localhost:8188'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const users = await (await page.request.get(`${base}/api/users`)).json()
const userId = Object.entries(users.users).find(([, name]) => name === 'factory-25753')?.[0] ?? await (await page.request.post(`${base}/api/users`, { data: { username: 'factory-25753' } })).json()
await page.request.post(`${base}/api/settings`, { headers: { 'Comfy-User': userId }, data: { 'Comfy.TutorialCompleted': true, 'Comfy.VueNodes.Enabled': false, 'Comfy.VersionCompatibility.DisableWarnings': true } })
await page.goto(`${base}/api/users`)
await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), userId)
await page.goto(base)
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph?.registered_node_types.PrimitiveNode && window.LiteGraph?.registered_node_types.KSampler)
const results = []
for (const file of ['T0_Seed.json', 'T1_Reroute.json']) {
  const workflow = JSON.parse(await readFile(new URL(file, import.meta.url), 'utf8'))
  const result = await page.evaluate(async ({ workflow, file }) => {
    const app = window.app!
    await app.loadGraphData(workflow)
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    const primitive = app.graph.getNodeById(79)!
    const sampler = app.graph.getNodeById(75)!
    const measurements = []
    for (const value of [999999, 1234567, 7654321]) {
      if (primitive.widgets?.[0]) {
        primitive.widgets[0].value = value
        primitive.widgets[0].callback?.(value)
      }
      const prompt = await app.graphToPrompt()
      measurements.push({ value, displayed: primitive.widgets?.[0]?.value ?? null, primitiveWidgetCount: primitive.widgets?.length ?? 0, samplerWidget: sampler.widgets!.find((w) => w.name === 'seed')!.value, promptSeed: prompt.output['75'].inputs.seed })
    }
    app.canvas.ds.scale = 0.7
    app.canvas.ds.offset = [540, 120]
    return { file, measurements }
  }, { workflow, file })
  results.push(result)
  await page.screenshot({ path: new URL(file.replace('.json', '.png'), import.meta.url).pathname })
}
const output = { browser: browser.version(), system: await (await page.request.get(`${base}/system_stats`)).json(), results }
await writeFile(new URL('measured.json', import.meta.url), JSON.stringify(output, null, 2))
console.log(JSON.stringify(output, null, 2))
await browser.close()
