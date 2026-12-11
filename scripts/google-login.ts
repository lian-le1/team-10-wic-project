/**
 * One-time setup for the demo video's Google Calendar shot.
 *
 *   npm run demo:google-login
 *
 * Opens a visible Chrome window on Google Calendar. Sign in to Google by hand there. As soon as
 * Google Calendar has loaded in any tab, or when you press Enter in the terminal, the session is
 * saved to demo-video/google-state.json (gitignored, like the rest of demo-video/) and the window
 * closes. The recording reuses it so Google's "add event" page shows signed in. Nothing you type
 * in the browser is read or printed.
 *
 * Use a throwaway or demo Google account: anyone with google-state.json is signed in as it.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline'
import { chromium, type BrowserContext } from 'playwright'

const OUT_DIR = path.resolve('demo-video')
const STATE_FILE = path.join(OUT_DIR, 'google-state.json')
const WAIT_MINUTES = 15
const CALENDAR = /^https:\/\/calendar\.google\.com\/calendar\//

/** Resolves when any tab shows Google Calendar (checked every second). */
function calendarOpen(context: BrowserContext) {
  return new Promise<string>((resolve) => {
    const timer = setInterval(() => {
      if (context.pages().some((page) => CALENDAR.test(page.url()))) {
        clearInterval(timer)
        resolve('Google Calendar is open')
      }
    }, 1000)
  })
}

/** Resolves when Enter is pressed in the terminal. */
function enterPressed(lines: readline.Interface) {
  return new Promise<string>((resolve) => lines.once('line', () => resolve('Enter pressed')))
}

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
    console.log(`Sign in to Google in the Chrome window (waiting up to ${WAIT_MINUTES} minutes).`)
    console.log('It saves by itself once Google Calendar opens, or press Enter here to save now.')
    console.log('If Google says the browser may not be secure, close the window and record shot 9 by hand instead.')
    const lines = readline.createInterface({ input: process.stdin })
    const timeout = new Promise<string>((_, reject) =>
      setTimeout(() => reject(new Error(`Nothing saved: no sign-in after ${WAIT_MINUTES} minutes.`)), WAIT_MINUTES * 60_000),
    )
    try {
      const reason = await Promise.race([calendarOpen(context), enterPressed(lines), timeout])
      console.log(`${reason}. Saving…`)
    } finally {
      lines.close()
    }
    // Let Calendar finish setting its cookies
    const calendar = context.pages().find((p) => CALENDAR.test(p.url()))
    if (calendar) await calendar.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {})
    await new Promise((r) => setTimeout(r, 2000))
    await context.storageState({ path: STATE_FILE })
    const signedIn = (await context.cookies('https://calendar.google.com')).some((c) => c.name === 'SID')
    console.log(`Saved the Google session to ${path.relative(process.cwd(), STATE_FILE)}`)
    if (!signedIn) console.warn("It doesn't look signed in to Google yet; run this again after signing in.")
  } finally {
    await context.close()
    fs.rmSync(profile, { recursive: true, force: true })
  }
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  },
)
