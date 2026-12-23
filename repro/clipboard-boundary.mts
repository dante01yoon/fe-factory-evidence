import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const origin = 'http://localhost:8188'
const output = '.repro/issue-25434'
const browser = await chromium.launch({ headless: true })
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const page = await context.newPage()
  const username = 'factory-clipboard-boundary'
  const users = await (await page.request.get(`${origin}/api/users`)).json()
  let userId = Object.entries(users.users).find(([, name]) => name === username)?.[0]
  if (!userId) {
    const user = await page.request.post(`${origin}/api/users`, { data: { username } })
    if (!user.ok()) throw new Error(`User creation failed: ${user.status()}`)
    userId = await user.json()
  }
  await page.goto(`${origin}/api/users`)
  await page.evaluate(id => localStorage.setItem('Comfy.userId', id!), userId)
  await page.goto(origin)
  await page.waitForFunction(() => Boolean(window.app?.canvas), { timeout: 60_000 })
  await page.evaluate(async () => {
    await window.app.extensionManager.setting.set('Comfy.VueNodes.Enabled', true)
    await window.app.loadApiJson({ 1: { class_type: 'LoadImage', inputs: { image: '' } } }, 'clipboard-boundary.json')
  })
  const cases = []
  for (const shift of [0, 3]) {
    const clipboard = await page.evaluate(async shift => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 64
      const ctx = canvas.getContext('2d')!
      for (let x = 0; x < 64; x++) {
        const value = (x - shift + 64) % 64
        ctx.fillStyle = `rgb(${value * 4},${255 - value * 4},128)`
        ctx.fillRect(x, 0, 1, 64)
      }
      const png = await new Promise<Blob>(resolve => canvas.toBlob(blob => resolve(blob!), 'image/png'))
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
      const items = await navigator.clipboard.read()
      const blob = await items[0].getType('image/png')
      return { types: items.map(item => item.types), bytes: Array.from(new Uint8Array(await blob.arrayBuffer())) }
    }, shift)
    const upload = page.waitForResponse(res => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/upload/image'))
    await page.locator('[data-node-id="1"]').click({ button: 'right' })
    await page.getByRole('menuitem', { name: 'Paste Image', exact: true }).click()
    const response = await upload
    if (!response.ok()) throw new Error(`Image upload failed: ${response.status()}`)
    const file = await response.json()
    const query = new URLSearchParams({ filename: file.name, type: 'input', subfolder: file.subfolder ?? '' })
    const uploaded = await page.request.get(`${origin}/api/view?${query}`, { headers: { 'Comfy-User': userId! } })
    if (!uploaded.ok()) throw new Error(`Image read failed: ${uploaded.status()}`)
    const bytes = await uploaded.body()
    const pixels = await page.evaluate(async query => {
      const image = new Image()
      image.src = `/api/view?${query}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      const counts = [0, 0]
      for (const [index, shift] of [0, 3].entries()) {
        for (let i = 0; i < data.length; i += 4) {
          const x = ((i / 4) % canvas.width - shift + 64) % 64
          if (data[i] !== x * 4 || data[i + 1] !== 255 - x * 4 || data[i + 2] !== 128 || data[i + 3] !== 255) counts[index]++
        }
      }
      return { width: canvas.width, height: canvas.height, mismatchedToClean: counts[0], mismatchedToShifted: counts[1] }
    }, query.toString())
    cases.push({ inputShift: shift, types: clipboard.types, uploadStatus: response.status(), bytesMatchClipboardRead: bytes.equals(Buffer.from(clipboard.bytes)), ...pixels })
    await page.locator('[data-node-id="1"] img').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {})
    await page.screenshot({ path: `${output}/clipboard-${shift === 0 ? 'clean' : 'shifted-control'}.png` })
  }
  const stats = await (await page.request.get(`${origin}/api/system_stats`)).json()
  const result = {
    frontendCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    frontendVersion: JSON.parse(execFileSync('git', ['show', 'HEAD:package.json'], { encoding: 'utf8' })).version,
    backend: stats.system.comfyui_version,
    browser: browser.version(),
    os: process.platform,
    source: 'Synthetic PNGs through native Linux clipboard. No Windows DIB or CF_HDROP replay.',
    cases,
  }
  writeFileSync(`${output}/clipboard-boundary.json`, JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result, null, 2))
} finally {
  await browser.close()
}
