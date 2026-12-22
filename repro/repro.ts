import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const base = process.env.REPRO_URL ?? 'http://localhost:8188'
const label = process.env.REPRO_LABEL ?? 'main'
const dir = path.dirname(new URL(import.meta.url).pathname)
const workflow = JSON.parse(await readFile(path.join(dir, 'packed.json'), 'utf8'))
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
const users = await (await page.request.get(`${base}/api/users`)).json()
let id = Object.entries(users.users ?? {}).find(([, name]) => name === 'factory-24962')?.[0]
if (!id) id = await (await page.request.post(`${base}/api/users`, { data: { username: 'factory-24962' } })).json()
await page.request.post(`${base}/api/devtools/set_settings`, { headers: { 'Comfy-User': String(id) }, data: {
  'Comfy.TutorialCompleted': true,
  'Comfy.OnboardingCoachmarks.Seen': ['appMode', 'firstRun'],
  'Comfy.VueNodes.Enabled': false,
  'Comfy.VersionCompatibility.DisableWarnings': true
} })
await page.goto(`${base}/api/users`)
await page.evaluate((userId) => localStorage.setItem('Comfy.userId', String(userId)), id)
await page.goto(base)
await page.waitForFunction(() => window.app?.canvas && window.app?.extensionManager, undefined, { timeout: 60000 })
await page.evaluate(async (graph) => { await window.app.loadGraphData(graph) }, workflow)
const before = await page.evaluate(async () => await window.app.graphToPrompt())
const unpack = await page.evaluate(() => {
 const node = window.app.graph.nodes.find(n => n.isSubgraphNode())
 window.app.graph.unpackSubgraph(node)
 return window.app.graph.nodes.map(n=>({id:n.id,type:n.type}))
})
const after = await page.evaluate(async () => await window.app.graphToPrompt())
const stats = await (await page.request.get(`${base}/system_stats`)).json()
const result = { commit: execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(), frontend: JSON.parse(await readFile('package.json','utf8')).version, backend:stats.system.comfyui_version,browser:browser.version(), unpack, before, after }
await writeFile(path.join(dir, `${label}.json`), JSON.stringify(result,null,2))
const relevant = (p) => Object.entries(p.output ?? {}).filter(([,n]) => ['ComfySwitchNode','TextGenerateV2','TextEncodeQwenImage21'].includes(n.class_type))
console.log(JSON.stringify({commit:result.commit,frontend:result.frontend,backend:result.backend,before:relevant(before),after:relevant(after)},null,2))
await page.screenshot({path:path.join(dir,`${label}.png`)})
await browser.close()
