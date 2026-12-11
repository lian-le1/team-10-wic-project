/**
 * One-time setup for the demo video's Google Calendar shot.
 *
 *   npm run demo:google-login
 *
 * Opens a visible Chrome window on Google Calendar. Sign in to Google by hand there; once
 * Google Calendar has loaded, the session is saved to demo-video/google-state.json
 * (gitignored, like the rest of demo-video/) and the window closes. The recording reuses it
 * so Google's "add event" page shows signed in. Nothing you type is read or printed.
 *
 * Use a throwaway or demo Google account: anyone with google-state.json is signed in as it.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright'

const OUT_DIR = path.resolve('demo-video')
const STATE_FILE = path.join(OUT_DIR, 'google-state.json')
const WAIT_MINUTES = 10

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  // A fresh profile each time; installed Chrome without the automation banner, which Google
  // is less likely to refuse than Playwright's own Chromium
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'carecapsule-google-'))
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chrome',
    headless: false,
    viewport: null,
    ignoreDefaultArgs: ['--enable-automation'],
    args: ['--disable-blink-features=AutomationControlled', '--window-size=1200,900'],
  })
  try {
    const page = context.pages()[0] ?? (await context.newPage())
    await page.goto('https://calendar.google.com/calendar/r')
    console.log(`Sign in to Google in the Chrome window (waiting up to ${WAIT_MINUTES} minutes)…`)
    console.log('If Google says the browser may not be secure, close the window and record shot 9 by hand instead.')
    await page.waitForURL(/^https:\/\/calendar\.google\.com\/calendar\//, { timeout: WAIT_MINUTES * 60_000 })
    // Let Calendar finish setting its cookies
    await page.waitForLoadState('networkidle').catch(() => {})
    await page.waitForTimeout(3000)
    await context.storageState({ path: STATE_FILE })
    console.log(`Saved the Google session to ${path.relative(process.cwd(), STATE_FILE)}`)
  } finally {
    await context.close()
    fs.rmSync(profile, { recursive: true, force: true })
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
