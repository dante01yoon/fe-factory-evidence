import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const base = process.env.REPRO_URL ?? 'http://localhost:8188'
const label = process.env.REPRO_LABEL ?? 'main-listen-bridge'
const dir = path.dirname(new URL(import.meta.url).pathname)
const workflow = JSON.parse(await readFile(path.join(dir, 'workflow.json'), 'utf8'))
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
const requests: { start: number; end?: number; status?: number }[] = []
const pending = new Map<object, typeof requests[number]>()
page.on('request', (request) => {
  if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/prompt') {
    const row = { start: performance.now() }
    requests.push(row)
    pending.set(request, row)
  }
})
page.on('response', async (response) => {
  const row = pending.get(response.request())
  if (row) {
    await response.finished()
    row.end = performance.now()
    row.status = response.status()
  }
})
const trials = []
for (const vue of [false, true]) {
  await page.evaluate(async (enabled) => { await window.app.extensionManager.setting.set('Comfy.VueNodes.Enabled', enabled) }, vue)
  await page.waitForFunction((enabled) => Boolean(document.querySelector('.lg-node')) === enabled, vue)
  for (let trial = 0; trial < 1; trial++) {
    const before = requests.length
    const start = performance.now()
    const success = await page.evaluate(async () => await window.app.queuePrompt(0, 300))
    await page.waitForFunction(() => true)
    const elapsedMs = performance.now() - start
    const rows = requests.slice(before)
    const durations = rows.flatMap((row) => row.end ? [row.end - row.start] : []).sort((a, b) => a - b)
    const gaps = rows.slice(1).map((row, i) => row.start - (rows[i].end ?? row.start)).sort((a, b) => a - b)
    const result = { vue, trial, success, count: rows.length, accepted: rows.filter((row) => row.status === 200).length, elapsedMs, submissionsPerSecond: rows.length * 1000 / elapsedMs, requestMedianMs: durations[Math.floor(durations.length / 2)], requestP95Ms: durations[Math.floor(durations.length * 0.95)], gapMedianMs: gaps[Math.floor(gaps.length / 2)], gapP95Ms: gaps[Math.floor(gaps.length * 0.95)] }
    trials.push(result)
    console.log(JSON.stringify(result))
  }
  await page.screenshot({ path: path.join(dir, `${label}-${vue ? 'vue' : 'classic'}.png`) })
}
const stats = await (await page.request.get(`${base}/system_stats`)).json()
const result = { label, base, frontendCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), frontendVersion: JSON.parse(await readFile('package.json', 'utf8')).version, backend: stats.system, browser: browser.version(), platform: process.platform, trials, requests }
await writeFile(path.join(dir, `${label}.json`), JSON.stringify(result, null, 2))
await browser.close()
