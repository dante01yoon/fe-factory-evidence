import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage()
  const results = await page.evaluate(() => {
    return [1000, 10000, 100000].flatMap((depth) => {
      return ['array', 'object'].map((shape) => {
        const text = shape === 'array'
          ? '['.repeat(depth) + '0' + ']'.repeat(depth)
          : '{"x":'.repeat(depth) + '0' + '}'.repeat(depth)
        try {
          const parsed: unknown = JSON.parse(text)
          return { depth, shape, parsed: true, serializedLength: JSON.stringify(parsed).length }
        } catch (error) {
          return { depth, shape, error: String(error) }
        }
      })
    })
  })
  const output = { node: process.version, browser: browser.version(), results }
  await writeFile(path.join(root, 'serialization-probe.json'), JSON.stringify(output, null, 2))
  console.log(JSON.stringify(output, null, 2))
} finally {
  await browser.close()
}
