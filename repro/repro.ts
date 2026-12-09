import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const directory = path.dirname(new URL(import.meta.url).pathname)
const workflow = JSON.parse(await readFile(path.join(directory, 'workflow.json'), 'utf8'))
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const users = await (await page.request.get('http://localhost:8188/api/users')).json()
  const userId = Object.keys(users.users).find(id => users.users[id] === 'factory-repro') ?? await (await page.request.post('http://localhost:8188/api/users', { data: { username: 'factory-repro' } })).json()
  await page.goto('http://localhost:8188/api/users')
  await page.evaluate(id => localStorage.setItem('Comfy.userId', id), userId)
  await page.goto('http://localhost:8188/')
  await page.waitForFunction(() => Boolean(window.app?.graph && window.app?.extensionManager))
  await page.evaluate(async data => { await window.app.loadGraphData(data) }, workflow)
  await page.keyboard.press('Escape')
  const result = await page.evaluate(async () => {
    const prompt = await window.app.graphToPrompt()
    return {
      string_a: prompt.output['3']?.inputs.string_a,
      inputs: window.app.graph.getNodeById(2)?.inputs.map(input => ({ name: input.name, type: input.type })),
      prompt: prompt.output,
      userAgent: navigator.userAgent
    }
  })
  const measurement = { ...result, browser: browser.version() }
  await writeFile(path.join(directory, 'main.json'), JSON.stringify(measurement, null, 2) + '\n')
  await page.screenshot({ path: path.join(directory, 'main.png'), fullPage: true })
  console.log(JSON.stringify(measurement, null, 2))
} finally {
  await browser.close()
}
