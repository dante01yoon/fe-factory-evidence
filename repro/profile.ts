import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const dir = import.meta.dirname
const base = 'http://localhost:8188'
const users = await (await fetch(`${base}/api/users`)).json()
let user = Object.entries(users.users).find(([, name]) => name === 'factory-repro-23305')?.[0]
if (!user) user = await (await fetch(`${base}/api/users`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'factory-repro-23305' }) })).json()
await fetch(`${base}/api/devtools/set_settings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'Comfy.userId': user, 'Comfy.VueNodes.Enabled': true, 'Comfy.TutorialCompleted': true, 'Comfy.VersionCompatibility.DisableWarnings': true }) })
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.addInitScript('window.__name = (value) => value')
await page.goto(`${base}/api/users`)
await page.evaluate(id => localStorage.setItem('Comfy.userId', String(id)), user)
await page.goto(base)
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph?.registered_node_types?.PrimitiveStringMultiline, { timeout: 90000 })
const workflow = JSON.parse(readFileSync(`${dir}/workflow.json`, 'utf8'))
const cdp = await page.context().newCDPSession(page)
await cdp.send('Profiler.enable')
await cdp.send('Profiler.setSamplingInterval', { interval: 1000 })
await cdp.send('Profiler.start')
const loading = page.evaluate(async workflow => {
  const start = performance.now()
  await window.app.loadGraphData(workflow)
  return performance.now() - start
}, workflow)
await new Promise(resolve => setTimeout(resolve, 5000))
const { profile } = await cdp.send('Profiler.stop')
const counts = new Map<number, number>()
for (const id of profile.samples ?? []) counts.set(id, (counts.get(id) ?? 0) + 1)
const summary = profile.nodes.map(n => ({ name: n.callFrame.functionName, url: n.callFrame.url.split('?')[0], line: n.callFrame.lineNumber, samples: counts.get(n.id) ?? 0 })).filter(n => n.samples > 0).sort((a, b) => b.samples - a.samples).slice(0, 30)
const output = { sampledMs: (profile.endTime - profile.startTime) / 1000, totalSamples: profile.samples?.length, loadMs: await loading, summary }
writeFileSync(`${dir}/profile-summary.json`, JSON.stringify(output, null, 2))
console.log(JSON.stringify(output, null, 2))
await cdp.send('Profiler.disable')
await browser.close()
