import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] })
const page = await context.newPage()
const users = await (await page.request.get('http://localhost:8188/api/users')).json()
const userId = Object.entries(users.users).find(([, name]) => name === 'factory-triage')?.[0]
await page.goto('http://localhost:8188/api/users')
await page.evaluate(id => localStorage.setItem('Comfy.userId', String(id)), userId)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => Boolean(window.app?.canvas), { timeout: 60000 })
await page.evaluate(async () => {
  await window.app.extensionManager.setting.set('Comfy.VueNodes.Enabled', true)
  await window.app.loadApiJson({ '1': { class_type: 'LoadImage', inputs: { image: 'example.png' } } }, 'clipboard-probe.json')
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')!
  for (let x = 0; x < 64; x++) {
    ctx.fillStyle = `rgb(${x * 4},${255 - x * 4},128)`
    ctx.fillRect(x, 0, 1, 64)
  }
  const blob = await new Promise<Blob>(resolve => canvas.toBlob(blob => resolve(blob!), 'image/png'))
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
})
const upload = page.waitForResponse(response => response.request().method() === 'POST' && response.url().includes('/upload/image'))
await page.locator('[data-node-id="1"]').click({ button: 'right' })
await page.getByRole('menuitem', { name: 'Paste Image', exact: true }).click()
const response = await upload
const file = await response.json()
const pixels = await page.evaluate(async file => {
  const image = new Image()
  image.src = `/api/view?filename=${encodeURIComponent(file.name)}&type=input&subfolder=${encodeURIComponent(file.subfolder ?? '')}`
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  let mismatchedPixels = 0
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const i = (y * 64 + x) * 4
    if (data[i] !== x * 4 || data[i + 1] !== 255 - x * 4 || data[i + 2] !== 128 || data[i + 3] !== 255) mismatchedPixels++
  }
  return { width: image.width, height: image.height, mismatchedPixels, totalPixels: 4096 }
}, file)
const result = { frontendCommit: process.env.FRONTEND_COMMIT, browser: browser.version(), os: 'Debian 13 Linux', backend: (await (await page.request.get('http://localhost:8188/system_stats')).json()).system.comfyui_version, source: 'browser-generated lossless 64x64 gradient via native Linux clipboard; Windows Photos/CF_HDROP/DIB unavailable', uploadStatus: response.status(), pixels, extensions: await (await page.request.get('http://localhost:8188/extensions')).json() }
writeFileSync('.repro/issue-25434/main.json', JSON.stringify(result, null, 2))
await page.screenshot({ path: '.repro/issue-25434/main.png' })
console.log(JSON.stringify(result, null, 2))
await browser.close()
