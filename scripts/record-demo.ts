/**
 * Records the silent ~1-minute CareCapsule demo against the live site and saves
 * demo-video/carecapsule-demo.mp4 (1920x1080, H.264, no audio).
 *
 *   npm run demo:video
 *
 * Before recording:
 * - Put DEMO_EMMA_PASSWORD and DEMO_LEO_PASSWORD in .env.local (never printed).
 * - Reset the demo family (supabase/seed/demo_family.sql) shortly before, so Mum's 12 PM Iron is
 *   missed: after 12:30 PM in the seed's demo_tz. Set DEMO_TZ to that same zone (default
 *   America/Los_Angeles); the browsers use it, so dose times match whatever this computer's zone is.
 * - For the Google Calendar shot, run npm run demo:google-login once (saves
 *   demo-video/google-state.json). Without it, or if Google shows its sign-in page anyway, the
 *   video uses demo-video/shot9.mp4 (a hand recording of the Google Calendar shot) if there is
 *   one, else it skips Google's page.
 *
 * How it's made: Emma's tab is one continuous take, from the Welcome page to logging out. Leo's
 * browser and the Google Calendar tab record alongside it, and the edit crossfades (0.4 s) to
 * them and back. Frames come from Chrome's screencast at 1856x1302 CSS px and are scaled down to
 * 1540x1080 (about 83% zoom); the side panel and end card are drawn separately and composited
 * with ffmpeg. The app pages are never zoomed with CSS, so the cursor and click rings land
 * exactly on what they click.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import ffmpegPath from 'ffmpeg-static'
import { chromium, type Browser, type BrowserContext, type CDPSession, type Locator, type Page } from 'playwright'

process.loadEnvFile('.env.local')

const SITE = (process.env.DEMO_SITE ?? 'https://carecapsule.vercel.app').replace(/\/$/, '')
const TIME_ZONE = process.env.DEMO_TZ ?? 'America/Los_Angeles'
const EMMA = { email: 'emma.demo@carecapsule.test', password: process.env.DEMO_EMMA_PASSWORD ?? '' }
const LEO = { email: 'leo.demo@carecapsule.test', password: process.env.DEMO_LEO_PASSWORD ?? '' }

const OUT_DIR = path.resolve('demo-video')
const RAW_DIR = path.join(OUT_DIR, 'raw')
const OUT_FILE = path.join(OUT_DIR, 'carecapsule-demo.mp4')
const GOOGLE_STATE = path.join(OUT_DIR, 'google-state.json')
const MANUAL_SHOT_9 = path.join(OUT_DIR, 'shot9.mp4')

// Final frame: the app on the left, the side panel on the right
const FINAL = { width: 1920, height: 1080 }
const PANEL_WIDTH = 380
const APP_OUT = { width: FINAL.width - PANEL_WIDTH, height: FINAL.height } // 1540x1080
// The browser's viewport, scaled down to APP_OUT: a roomy laptop screen at about 83% zoom
const VIEWPORT = { width: 1856, height: 1302 }
const FPS = 30
const FADE = 0.4
// The end card lasts up to 4 s, less if needed to keep the video to MAX_SECONDS (but at least 3 s)
const END_CARD_SECONDS = 4
const MIN_END_CARD_SECONDS = 3
const MAX_SECONDS = 59.9
// A take that runs long (the live site is slower some days) plays a little faster, up to this
const MAX_SPEED = 1.12

// App colors and fonts (src/index.css, index.html)
const FOREST = '#163a32'
const INK = '#1a3d35'
const PRIMARY = '#1f7a68'
const CAPSULE_BLUE = '#4f8fd8'
const MINT_50 = '#eaf8f4'
const MINT_200 = '#c5e8dc'
const FONTS =
  'https://fonts.googleapis.com/css2?family=Fraunces:wght@600;700&family=Nunito:wght@400;600;700;800&display=swap'

const STEPS = [
  { title: 'CareCapsule', line: "One shared place for a family's medications." },
  { title: 'Sign in', line: 'Each family member has their own private login.' },
  { title: 'Needs attention', line: 'Missed doses and low refills, flagged first.' },
  { title: 'Check-ins', line: 'A quick update the whole family sees.' },
  { title: 'Nudges', line: 'A gentle reminder instead of a phone call.' },
  { title: 'Notifications', line: 'Everything that needs you, in one list.' },
  { title: 'Large view', line: "A simple checklist for a parent's tablet." },
  { title: 'Live updates', line: 'Everyone sees changes instantly.' },
  { title: 'Add medication', line: 'Doses and schedules in one simple form.' },
  { title: 'Doctor-visit summary', line: 'A printable PDF to bring to appointments.' },
  { title: 'Google Calendar', line: 'Doses become reminders on your phone.' },
  { title: 'Family management', line: 'Private by invitation. Coordinators approve.' },
  { title: 'Sign out', line: 'One click, from any page.' },
]
const TOTAL_STEPS = STEPS.length + 1 // the end card is the last step

if (!EMMA.password || !LEO.password) throw new Error('Add DEMO_EMMA_PASSWORD and DEMO_LEO_PASSWORD to .env.local')
if (!ffmpegPath) throw new Error('ffmpeg-static has no binary for this platform')
const FFMPEG = ffmpegPath as unknown as string

const now = () => Date.now() / 1000
const sleep = (page: Page, seconds: number) => page.waitForTimeout(Math.max(0, seconds * 1000))

/* ---------- Visible cursor and click rings, injected into every page ---------- */

// Built with DOM calls and inline styles only, so it also works on pages with a strict CSP
// or Trusted Types (Google Calendar)
function cursorScript() {
  const install = () => {
    if (document.getElementById('demo-cursor')) return
    const svgNs = 'http://www.w3.org/2000/svg'
    const cursor = document.createElement('div')
    cursor.id = 'demo-cursor'
    Object.assign(cursor.style, {
      position: 'fixed',
      left: '0',
      top: '0',
      width: '34px',
      height: '34px',
      zIndex: '2147483647',
      pointerEvents: 'none',
      transform: 'translate(-200px, -200px)',
      filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.35))',
    })
    const svg = document.createElementNS(svgNs, 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('width', '34')
    svg.setAttribute('height', '34')
    const arrow = document.createElementNS(svgNs, 'path')
    arrow.setAttribute('d', 'M4.5 2.5l15 8.6-6.6 1.5 3.9 7.3-2.9 1.5-3.9-7.3-5.5 4.6z')
    arrow.setAttribute('fill', '#111')
    arrow.setAttribute('stroke', '#fff')
    arrow.setAttribute('stroke-width', '1.6')
    arrow.setAttribute('stroke-linejoin', 'round')
    svg.appendChild(arrow)
    cursor.appendChild(svg)
    document.documentElement.appendChild(cursor)

    let x = -200
    let y = -200
    const saved = sessionStorage.getItem('demo-cursor')
    if (saved) [x, y] = saved.split(',').map(Number)
    const place = () => {
      // The arrow's tip is at (4.5, 2.5) of 24, scaled to 34px
      cursor.style.transform = `translate(${x - 6}px, ${y - 3.5}px)`
    }
    place()
    document.addEventListener(
      'mousemove',
      (event) => {
        x = event.clientX
        y = event.clientY
        sessionStorage.setItem('demo-cursor', `${x},${y}`)
        place()
      },
      true,
    )
    document.addEventListener(
      'mousedown',
      () => {
        const ring = document.createElement('div')
        Object.assign(ring.style, {
          position: 'fixed',
          left: `${x - 22}px`,
          top: `${y - 22}px`,
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          border: '4px solid #1f7a68',
          background: 'rgba(31,122,104,.18)',
          boxSizing: 'border-box',
          zIndex: '2147483646',
          pointerEvents: 'none',
        })
        document.documentElement.appendChild(ring)
        ring
          .animate(
            [
              { transform: 'scale(.35)', opacity: 0.95 },
              { transform: 'scale(1.6)', opacity: 0 },
            ],
            { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' },
          )
          .finished.then(() => ring.remove())
        svg.animate([{ transform: 'scale(1)' }, { transform: 'scale(.84)' }, { transform: 'scale(1)' }], {
          duration: 220,
        })
      },
      true,
    )
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install)
    else install()
  } catch {
    // A page that refuses it just has no cursor
  }
}

/* ---------- Screencast recorder: timestamped JPEG frames per page ---------- */

type Frame = { file: string; t: number }

class Recorder {
  readonly name: string
  readonly page: Page
  readonly frames: Frame[] = []
  readonly dir: string
  session?: CDPSession

  constructor(page: Page, name: string) {
    this.page = page
    this.name = name
    this.dir = path.join(RAW_DIR, name)
    fs.mkdirSync(this.dir, { recursive: true })
  }

  async start() {
    const session = await this.page.context().newCDPSession(this.page)
    this.session = session
    session.on('Page.screencastFrame', (frame) => {
      const received = now()
      const stamp = frame.metadata.timestamp
      // The frame's own timestamp when it's wall-clock time, else when it arrived
      const t = stamp && Math.abs(stamp - received) < 2 ? stamp : received
      const file = path.join(this.dir, `${String(this.frames.length).padStart(6, '0')}.jpg`)
      fs.writeFileSync(file, Buffer.from(frame.data, 'base64'))
      this.frames.push({ file, t })
      session.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {})
    })
    await session.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 })
    // Nudge a first frame out of a still page
    await this.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))))
  }

  async stop() {
    await this.session?.send('Page.stopScreencast').catch(() => {})
  }

  /** Encodes [from, to] (wall-clock seconds) to an APP_OUT-sized clip of exactly `frames` frames. */
  clip(from: number, to: number, out: string) {
    const frames = Math.round((to - from) * FPS)
    const shown = this.frames.filter((f) => f.t > from && f.t < to)
    const before = this.frames.filter((f) => f.t <= from).at(-1) ?? this.frames[0]
    if (!before) throw new Error(`No frames recorded for ${this.name}`)
    const list = [{ file: before.file, t: from }, ...shown]
    const lines = ['ffconcat version 1.0']
    list.forEach((f, i) => {
      const next = i + 1 < list.length ? list[i + 1].t : to
      lines.push(`file '${f.file.replace(/\\/g, '/')}'`, `duration ${Math.max(0.001, next - f.t).toFixed(4)}`)
    })
    lines.push(`file '${list.at(-1)!.file.replace(/\\/g, '/')}'`)
    const listFile = `${out}.txt`
    fs.writeFileSync(listFile, lines.join('\n'))
    ffmpeg([
      '-f', 'concat', '-safe', '0', '-i', listFile,
      '-vf', `fps=${FPS},scale=${APP_OUT.width}:${APP_OUT.height}:flags=lanczos,setsar=1,format=yuv420p`,
      '-frames:v', String(frames), '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', out,
    ])
    return frames / FPS
  }
}

function ffmpeg(args: string[]) {
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' })
}

/* ---------- Calm mouse movement, clicks and typing ---------- */

const mouse = new WeakMap<Page, { x: number; y: number }>()

async function glide(page: Page, x: number, y: number, ms?: number) {
  const from = mouse.get(page) ?? { x: VIEWPORT.width * 0.55, y: VIEWPORT.height * 0.45 }
  const distance = Math.hypot(x - from.x, y - from.y)
  const duration = ms ?? Math.min(560, Math.max(280, 220 + distance * 0.28))
  const steps = Math.max(6, Math.round(duration / 16))
  const start = Date.now()
  for (let i = 1; i <= steps; i++) {
    const p = i / steps
    const ease = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2
    await page.mouse.move(from.x + (x - from.x) * ease, from.y + (y - from.y) * ease)
    const wait = start + p * duration - Date.now()
    if (wait > 0) await page.waitForTimeout(wait)
  }
  mouse.set(page, { x, y })
}

/** Scrolls `target` into the middle of the screen, smoothly, if it isn't fully on screen. */
async function reveal(page: Page, target: Locator) {
  const offscreen = await target.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return r.top < 70 || r.bottom > window.innerHeight - 20
  })
  if (!offscreen) return
  await target.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  await page.waitForTimeout(700)
}

async function pointAt(page: Page, target: Locator, ms?: number) {
  await target.waitFor({ state: 'visible', timeout: 20_000 })
  await reveal(page, target)
  const box = await target.boundingBox()
  if (!box) throw new Error(`Can't find ${target} on screen`)
  await glide(page, box.x + box.width / 2, box.y + box.height / 2, ms)
}

/** Glides to `target`, rests on it for 0.3 s, then clicks with a ring. */
async function click(page: Page, target: Locator, ms?: number) {
  await pointAt(page, target, ms)
  await page.waitForTimeout(300)
  await page.mouse.down()
  await page.waitForTimeout(80)
  await page.mouse.up()
}

/** Types at a quick but readable pace, with a little human unevenness. */
async function type(page: Page, text: string, perChar = 55) {
  for (const char of text) {
    await page.keyboard.type(char)
    await page.waitForTimeout(perChar * (0.6 + Math.random() * 0.8))
  }
}

/**
 * Waits until the page has finished loading: fonts in, no loading message showing and, after a
 * full page load (`network`), the network quiet too.
 */
async function settled(page: Page, network = false) {
  await page.waitForLoadState('load').catch(() => {})
  if (network) await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page
    .waitForFunction(
      () => ![...document.querySelectorAll('[role="status"]')].some((el) => /Loading/i.test(el.textContent ?? '')),
      undefined,
      { timeout: 15_000 },
    )
    .catch(() => {})
  await page.waitForTimeout(100)
}

/* ---------- Shots: each starts at a marker and lasts at least its planned time ---------- */

type Marker = { step: number; recorder: Recorder; t: number }
const markers: Marker[] = []

function mark(step: number, recorder: Recorder) {
  markers.push({ step, recorder, t: now() })
  console.log(`  ${String(step).padStart(2)}. ${STEPS[step - 1]?.title ?? 'End card'}`)
}

/** Waits until `seconds` have passed since `from`. */
async function holdUntil(page: Page, from: number, seconds: number, label: string) {
  const left = from + seconds - now()
  if (left > 0) await sleep(page, left)
  else if (left < -0.3) console.warn(`     (${label} ran ${(-left).toFixed(1)}s over its ${seconds}s)`)
}

/* ---------- Signing in, and the PDF renderer ---------- */

async function newContext(browser: Browser, userAgent: string, storageState?: string): Promise<BrowserContext> {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    timezoneId: TIME_ZONE,
    locale: 'en-US',
    userAgent,
    bypassCSP: true,
    storageState,
  })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: SITE })
  await context.addInitScript(cursorScript)
  return context
}

async function signIn(page: Page, who: { email: string; password: string }) {
  await page.goto(`${SITE}/sign-in`)
  await page.getByLabel('Email address').fill(who.email)
  await page.getByLabel('Password').fill(who.password)
  await page.locator('form button[type="submit"]').click()
  await page.waitForURL(/\/family/, { timeout: 30_000 }).catch(() => {
    throw new Error(`Couldn't sign in as ${who.email}. Check the password in .env.local.`)
  })
}

/** A page with pdf.js loaded from node_modules, ready to turn PDF bytes into page images. */
async function pdfRenderer(browser: Browser) {
  const build = path.resolve('node_modules/pdfjs-dist/build')
  const page = await browser.newPage()
  await page.route('http://pdfjs.local/**', (route) => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (name === 'index.html') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
    return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(build, name)) })
  })
  await page.goto('http://pdfjs.local/index.html')
  await page.evaluate(async () => {
    const pdfjs = await import('http://pdfjs.local/pdf.min.mjs' as string)
    pdfjs.GlobalWorkerOptions.workerSrc = 'http://pdfjs.local/pdf.worker.min.mjs'
    ;(window as unknown as { pdfjs: unknown }).pdfjs = pdfjs
  })
  return async (bytes: Buffer) =>
    page.evaluate(async (base64) => {
      // oxlint-disable-next-line no-explicit-any
      const pdfjs = (window as any).pdfjs
      const data = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
      const doc = await pdfjs.getDocument({ data }).promise
      const first = await doc.getPage(1)
      const viewport = first.getViewport({ scale: 2 })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      await first.render({ canvas, viewport }).promise
      return { image: canvas.toDataURL('image/png'), pages: doc.numPages as number }
    }, bytes.toString('base64'))
}

/** A simple in-page PDF preview under the summary's top bar, like a PDF viewer tab. */
async function showPdfPreview(page: Page, image: string, fileName: string, pages: number) {
  await page.evaluate(
    ({ image, fileName, pages }) => {
      const bar = document.querySelector('.print\\:hidden') as HTMLElement | null
      const top = bar ? bar.getBoundingClientRect().bottom + 20 : 120
      const viewer = document.createElement('div')
      viewer.id = 'demo-pdf-preview'
      Object.assign(viewer.style, {
        position: 'fixed', left: '50%', top: `${top}px`, bottom: '0', width: 'min(1100px, 92vw)',
        transform: 'translateX(-50%)', background: '#525659', borderRadius: '16px 16px 0 0', zIndex: '1000',
        display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 12px 40px rgba(0,0,0,.25)',
      })
      const toolbar = document.createElement('div')
      Object.assign(toolbar.style, {
        background: '#323639', color: '#fff', font: '600 17px/1 Nunito, system-ui, sans-serif',
        padding: '16px 22px', display: 'flex', justifyContent: 'space-between', gap: '16px',
      })
      const name = document.createElement('span')
      name.textContent = fileName
      const count = document.createElement('span')
      count.textContent = `1 / ${pages}`
      toolbar.append(name, count)
      const scroller = document.createElement('div')
      Object.assign(scroller.style, { flex: '1', overflow: 'hidden', display: 'flex', justifyContent: 'center', padding: '28px' })
      const sheet = document.createElement('img')
      sheet.src = image
      sheet.alt = ''
      Object.assign(sheet.style, { width: '760px', height: 'auto', alignSelf: 'flex-start', boxShadow: '0 4px 18px rgba(0,0,0,.4)' })
      scroller.appendChild(sheet)
      viewer.append(toolbar, scroller)
      document.body.appendChild(viewer)
      // Gone as soon as the app moves to another page
      const path = location.pathname
      const watch = setInterval(() => {
        if (location.pathname !== path) {
          viewer.remove()
          clearInterval(watch)
        }
      }, 16)
      viewer.animate(
        [
          { opacity: 0, transform: 'translateX(-50%) translateY(24px)' },
          { opacity: 1, transform: 'translateX(-50%) translateY(0)' },
        ],
        { duration: 380, easing: 'cubic-bezier(.2,.7,.3,1)' },
      )
    },
    { image, fileName, pages },
  )
}

/* ---------- The side panel and end card, drawn as images ---------- */

async function drawGraphics(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: PANEL_WIDTH, height: FINAL.height } })
  const base = `
    <link rel="stylesheet" href="${FONTS}">
    <style>
      * { box-sizing: border-box; margin: 0; }
      html, body { width: ${PANEL_WIDTH}px; height: ${FINAL.height}px; background: transparent; }
      body { font-family: Nunito, system-ui, sans-serif; color: #fff; -webkit-font-smoothing: antialiased; }
      .capsule { width: 40px; height: 16px; border-radius: 99px; overflow: hidden; display: flex; transform: rotate(-40deg); box-shadow: 0 0 0 2px rgba(255,255,255,.9); }
      .capsule i { flex: 1; } .capsule i:first-child { background: ${CAPSULE_BLUE}; } .capsule i:last-child { background: ${PRIMARY}; }
    </style>`

  // Background: deep green, the wordmark at the top, a thin rule on the left edge
  await page.setContent(`${base}
    <div style="position:absolute;inset:0;background:${FOREST};border-left:1px solid rgba(255,255,255,.12)"></div>
    <div style="position:absolute;left:44px;top:58px;display:flex;align-items:center;gap:16px">
      <span class="capsule"><i></i><i></i></span>
      <span style="font-weight:800;font-size:24px;letter-spacing:.01em">CareCapsule</span>
    </div>`)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const background = path.join(RAW_DIR, 'panel-bg.png')
  await page.screenshot({ path: background })

  // One transparent text layer per step
  const texts: string[] = []
  for (const [i, step] of STEPS.entries()) {
    await page.setContent(`${base}
      <div style="position:absolute;left:44px;right:38px;top:360px;display:flex;flex-direction:column">
        <p style="font-weight:800;font-size:17px;letter-spacing:.14em;text-transform:uppercase;color:${MINT_200}">Step ${i + 1} of ${TOTAL_STEPS}</p>
        <span style="display:block;width:44px;height:4px;border-radius:9px;background:${MINT_200};opacity:.7;margin:22px 0 24px"></span>
        <h1 style="font-family:Fraunces,Georgia,serif;font-weight:700;font-size:35px;line-height:1.12;letter-spacing:-.005em;text-wrap:balance">${step.title}</h1>
        <p style="margin-top:20px;font-weight:600;font-size:22px;line-height:1.45;color:rgba(255,255,255,.88);text-wrap:pretty">${step.line}</p>
      </div>`)
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    const file = path.join(RAW_DIR, `panel-${i + 1}.png`)
    await page.screenshot({ path: file, omitBackground: true })
    texts.push(file)
  }
  await page.close()

  // End card, on the live site so it uses the app's own logo and fonts
  const endPage = await browser.newPage({ viewport: FINAL })
  await endPage.goto(`${SITE}/`)
  await endPage.getByRole('link', { name: 'CareCapsule home' }).first().waitFor()
  await endPage.evaluate(() => document.fonts.ready.then(() => undefined))
  await endPage.evaluate(
    ({ ink, primary, mint }) => {
      const logo = document.querySelector('a[aria-label="CareCapsule home"]')!.cloneNode(true) as HTMLElement
      logo.removeAttribute('href')
      const card = document.createElement('div')
      card.style.cssText = `position:fixed;inset:0;z-index:2147483645;background:${mint};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px;`
      const mark = document.createElement('div')
      mark.style.cssText = 'transform:scale(2.6);margin-bottom:44px;'
      mark.appendChild(logo)
      const line = document.createElement('p')
      line.textContent = 'Never miss a dose.'
      line.style.cssText = `margin:0;font-family:Fraunces,Georgia,serif;font-weight:700;font-size:80px;color:${ink};letter-spacing:-0.01em;`
      const url = document.createElement('p')
      url.textContent = 'carecapsule.vercel.app'
      url.style.cssText = `margin:0;font-family:Nunito,system-ui,sans-serif;font-weight:800;font-size:36px;color:${primary};`
      card.append(mark, line, url)
      document.body.appendChild(card)
    },
    { ink: INK, primary: PRIMARY, mint: MINT_50 },
  )
  await endPage.waitForTimeout(300)
  const endCard = path.join(RAW_DIR, 'end-card.png')
  await endPage.screenshot({ path: endCard })
  await endPage.close()

  return { background, texts, endCard }
}

/* ---------- The take ---------- */

type Segment = { recorder?: Recorder; from: number; to: number; file?: string }

async function main() {
  fs.rmSync(RAW_DIR, { recursive: true, force: true })
  fs.mkdirSync(RAW_DIR, { recursive: true })

  // The full Chromium in new headless mode, introducing itself as ordinary Chrome
  const browser = await chromium.launch({ channel: 'chromium' })
  const userAgent = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browser.version()} Safari/537.36`
  const segments: Segment[] = []
  let graphics: Awaited<ReturnType<typeof drawGraphics>>
  let googleNote = ''

  try {
    console.log(`Preparing on ${SITE} (time zone ${TIME_ZONE})…`)
    graphics = await drawGraphics(browser)
    const renderPdf = await pdfRenderer(browser)

    // Check Emma's password off camera, so a typo doesn't waste a take
    {
      const check = await newContext(browser, userAgent)
      await signIn(await check.newPage(), EMMA)
      await check.close()
    }

    // Leo: signed in and waiting on Family overview in his own browser
    const leoContext = await newContext(browser, userAgent)
    const leo = await leoContext.newPage()
    await signIn(leo, LEO)
    await leo.getByRole('radio', { name: 'Olivia' }).waitFor({ timeout: 30_000 })
    await settled(leo, true)
    const leoRec = new Recorder(leo, 'leo')
    await leoRec.start()

    // Emma: one tab for the whole take, signed out, with the saved Google session (if any)
    const hasGoogle = fs.existsSync(GOOGLE_STATE)
    const emmaContext = await newContext(browser, userAgent, hasGoogle ? GOOGLE_STATE : undefined)
    const page = await emmaContext.newPage()
    await page.goto(`${SITE}/`)
    await page.getByRole('heading', { level: 1 }).waitFor()
    await settled(page, true)
    await glide(page, VIEWPORT.width * 0.62, VIEWPORT.height * 0.42, 50)
    const emma = new Recorder(page, 'emma')
    await emma.start()
    await sleep(page, 0.3)

    console.log('Recording…')
    const CHECK_IN = 'Dropping off groceries for Mum and Dad at 5!'
    // 1. Welcome → Sign in
    let segStart = now()
    let t = now()
    mark(1, emma)
    await sleep(page, 0.7)
    await click(page, page.getByRole('banner').getByRole('link', { name: 'Sign in' }))
    await page.getByLabel('Email address').waitFor()
    await holdUntil(page, t, 2.6, 'Shot 1')

    // 2. Sign in as Emma
    t = now()
    mark(2, emma)
    await settled(page)
    await click(page, page.getByLabel('Email address'))
    await type(page, EMMA.email, 30)
    await click(page, page.getByLabel('Password'))
    await type(page, EMMA.password, 30)
    await holdUntil(page, t, 2.6, 'Shot 2')
    await click(page, page.locator('form button[type="submit"]'))

    // 3. Family overview: Needs attention
    t = now()
    mark(3, emma)
    const nudgeButton = page.getByRole('button', { name: /^Send Olivia a nudge about .*Iron/ }).first()
    await nudgeButton.waitFor({ timeout: 30_000 }).catch(() => {
      throw new Error("Mum's Iron isn't missed. Reset the demo family after 12:30 PM in DEMO_TZ and run again.")
    })
    await settled(page, true)
    await pointAt(page, page.getByRole('heading', { name: 'Needs attention' }))
    await sleep(page, 0.2)
    await pointAt(page, page.getByText('Missed', { exact: true }).filter({ visible: true }).first())
    await sleep(page, 0.2)
    await pointAt(page, page.getByText(/Refill soon/).filter({ visible: true }).first())
    await holdUntil(page, t, 3.0, 'Shot 3')

    // 4. Send a check-in; it tops the Family check-ins feed
    t = now()
    mark(4, emma)
    await click(page, page.getByRole('button', { name: 'Send a check-in' }).first())
    const checkInBox = page.getByLabel('Your check-in')
    await checkInBox.waitFor()
    await sleep(page, 0.15)
    await type(page, CHECK_IN, 24)
    await click(page, page.getByRole('button', { name: 'Share check-in' }))
    const newCheckIn = page.getByText(CHECK_IN).filter({ visible: true }).first()
    await newCheckIn.waitFor({ timeout: 15_000 })
    await settled(page)
    await pointAt(page, newCheckIn)
    await sleep(page, 0.3)
    await holdUntil(page, t, 4.0, 'Shot 4')

    // 5. Send a nudge on Mum's missed Iron
    t = now()
    mark(5, emma)
    await click(page, nudgeButton)
    await page.getByText(/Nudge sent to/).filter({ visible: true }).first().waitFor({ timeout: 10_000 })
    await holdUntil(page, t, 2.5, 'Shot 5')

    // 6. The bell: the nudge under Recent activity, the missed dose and Refill soon; then close it
    t = now()
    mark(6, emma)
    const bell = page.getByRole('button', { name: /^Notifications/ })
    await click(page, bell)
    const recent = page.getByText(/^Recent activity/).filter({ visible: true }).first()
    await recent.waitFor({ timeout: 10_000 })
    await page.getByText(/^You nudged .*Iron/).filter({ visible: true }).first().waitFor({ timeout: 10_000 })
    await pointAt(page, page.getByText(/^You nudged .*Iron/).filter({ visible: true }).first())
    await sleep(page, 0.7)
    await click(page, bell)
    await holdUntil(page, t, 3.4, 'Shot 6')

    // 7. Large view for Mum: the nudge banner, tick her Iron, then back to the normal overview
    t = now()
    mark(7, emma)
    await click(page, page.getByRole('switch', { name: 'Large view' }))
    await page.getByRole('button', { name: 'Exit large view' }).waitFor()
    await settled(page)
    await click(page, page.getByRole('radio', { name: 'Olivia' }))
    await page.getByRole('button', { name: /^Mark .*Iron.* as taken$/ }).first().waitFor()
    await settled(page)
    await sleep(page, 0.3)
    await click(page, page.getByRole('button', { name: /^Mark .*Iron.* as taken$/ }).first())
    await page.getByRole('button', { name: /^Undo/ }).first().waitFor({ timeout: 10_000 })
    // The capsule closes, then "Taken at …"
    await sleep(page, 0.8)
    await click(page, page.getByRole('button', { name: 'Exit large view' }))
    await page.getByRole('switch', { name: 'Large view' }).waitFor()
    await settled(page)
    await sleep(page, 0.1)
    segments.push({ recorder: emma, from: segStart, to: now() })

    // 8. Leo's screen: Mum's Iron taken and Emma's check-in, arrived live
    const ironTaken = leo.locator('li', { hasText: 'Iron' }).filter({ hasText: /Taken/ }).filter({ visible: true }).first()
    const leoCheckIn = leo.getByText(CHECK_IN).filter({ visible: true }).first()
    await ironTaken.waitFor({ timeout: 20_000 })
    await leoCheckIn.waitFor({ timeout: 20_000 })
    await settled(leo)
    await glide(leo, VIEWPORT.width * 0.45, VIEWPORT.height * 0.3, 50)
    await sleep(leo, 0.2)
    segStart = now()
    t = now()
    mark(8, leoRec)
    await sleep(leo, 0.4)
    await pointAt(leo, ironTaken)
    await sleep(leo, 0.6)
    await pointAt(leo, leoCheckIn)
    await holdUntil(leo, t, 3.2, 'Shot 8')
    segments.push({ recorder: leoRec, from: segStart, to: now() })
    await leoRec.stop()

    // 9. Back to Emma's normal overview: Medication inventory → Add medication
    segStart = now()
    t = now()
    mark(9, emma)
    await sleep(page, 0.3)
    await click(page, page.getByRole('navigation').getByRole('link', { name: 'Medication inventory' }).first())
    await settled(page)
    await click(page, page.getByRole('link', { name: 'Add medication' }).filter({ visible: true }).first())
    await page.getByLabel('Medication name *').waitFor()
    await settled(page)
    // Field to field with Tab, as a person filling it in would
    await click(page, page.getByLabel('Medication name *'))
    await type(page, 'Vitamin B12', 30)
    await page.keyboard.press('Tab')
    await type(page, '1000 mcg', 30)
    await page.keyboard.press('Tab')
    const person = page.getByLabel('Family member *')
    const davidValue = await person.locator('option', { hasText: 'David' }).first().getAttribute('value')
    await sleep(page, 0.1)
    await person.selectOption(davidValue!)
    await sleep(page, 0.25)
    // Past Dose, Route and Frequency to Scheduled times
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab')
      await sleep(page, 0.05)
    }
    const onTimes = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.name === 'times')
    if (!onTimes) await click(page, page.getByLabel('Scheduled times'))
    // An evening time, so the new medication shows "Coming up" rather than missed
    await type(page, '9:00 PM', 38)
    await click(page, page.getByRole('button', { name: 'Save medication' }))
    await page.waitForURL(/\/medications\?/, { timeout: 20_000 })
    await page.getByRole('button', { name: /Vitamin B12/ }).first().waitFor()
    await settled(page)
    await sleep(page, 0.3)
    await holdUntil(page, t, 5.0, 'Shot 9')

    // 10. Dad's Metformin (Refill soon) → Doctor-visit summary → Download PDF
    t = now()
    mark(10, emma)
    // Dad's list already shows Metformin with "Refill soon"; his summary is under any of his medications
    await pointAt(page, page.getByRole('button', { name: /Metformin/ }).first())
    await sleep(page, 0.3)
    await click(page, page.getByRole('button', { name: 'More options' }))
    const summaryLink = page.getByRole('link', { name: /^Doctor-visit summary for David/ })
    await summaryLink.waitFor()
    await click(page, summaryLink)
    await page.getByRole('heading', { level: 1, name: /David/ }).waitFor({ timeout: 30_000 })
    await settled(page)
    const download = page.waitForEvent('download')
    const tab = emmaContext.waitForEvent('page')
    await click(page, page.getByRole('button', { name: 'Download PDF' }))
    const pdfFile = path.join(RAW_DIR, 'summary.pdf')
    const done = await download
    await done.saveAs(pdfFile)
    const preview = await renderPdf(fs.readFileSync(pdfFile))
    // The app's new tab: Playwright's Chromium can't show its PDF viewer, so the page shows a preview
    await (await tab).close()
    await page.getByText('PDF downloaded and opened in a new tab.').waitFor()
    await showPdfPreview(page, preview.image, done.suggestedFilename(), preview.pages)
    await sleep(page, 0.8)
    await holdUntil(page, t, 5.0, 'Shot 10')

    // 11. Family calendar → a dose's "Add to Google Calendar" → Google's event page
    await click(page, page.getByRole('link', { name: /Back to Medication inventory/ }))
    await settled(page)
    t = now()
    mark(11, emma)
    await click(page, page.getByRole('navigation').getByRole('link', { name: 'Family calendar' }).first())
    await settled(page)
    const googleLinks = page.getByRole('link', { name: /^Add to Google Calendar/ }).filter({ visible: true })
    await googleLinks.first().waitFor({ timeout: 20_000 })
    const metforminLink = googleLinks.filter({ hasText: /Metformin at 6:00/ })
    const googleLink = (await metforminLink.count()) ? metforminLink.first() : googleLinks.first()
    const popupPromise = emmaContext.waitForEvent('page')
    await click(page, googleLink)
    const clickedAt = now()
    const popup = await popupPromise
    const googleRec = new Recorder(popup, 'google')
    await googleRec.start()
    await popup.waitForLoadState('domcontentloaded').catch(() => {})
    await settled(popup)
    await sleep(popup, 0.5)
    const signedIn = /calendar\.google\.com\/calendar\//.test(popup.url())
    if (!signedIn) googleNote = `Google showed ${new URL(popup.url()).hostname} instead of the event page.`

    if (signedIn) {
      // Emma's tab up to just after the click, then Google's tab once it has loaded
      segments.push({ recorder: emma, from: segStart, to: clickedAt + 0.5 })
      segStart = now()
      await glide(popup, VIEWPORT.width * 0.3, VIEWPORT.height * 0.2, 50)
      await sleep(popup, 0.3)
      const title = popup.getByRole('textbox', { name: /title/i }).first()
      if (await title.isVisible().catch(() => false)) await pointAt(popup, title, 700)
      await sleep(popup, 1.0)
      segments.push({ recorder: googleRec, from: segStart, to: now() })
    } else if (fs.existsSync(MANUAL_SHOT_9)) {
      segments.push({ recorder: emma, from: segStart, to: clickedAt + 0.5 })
      segments.push({ file: MANUAL_SHOT_9, from: 0, to: 0 })
      googleNote += ' Used demo-video/shot9.mp4 for it.'
    } else {
      googleNote += ' Skipped Google\'s page; the shot ends on the calendar.'
      await holdUntil(page, t, 4.0, 'Shot 11')
    }
    await googleRec.stop()
    await popup.close()
    if (signedIn || fs.existsSync(MANUAL_SHOT_9)) segStart = now()

    // 12. Family management: the code, Copy code, Add someone
    t = now()
    mark(12, emma)
    await click(page, page.getByRole('navigation').getByRole('link', { name: 'Family management' }).first())
    await page.getByRole('button', { name: 'Copy code' }).waitFor({ timeout: 20_000 })
    await settled(page)
    await click(page, page.getByRole('button', { name: 'Copy code' }))
    await page.getByText('Copied!').first().waitFor()
    await sleep(page, 0.2)
    await click(page, page.getByRole('button', { name: 'Add someone' }).filter({ visible: true }).first())
    await page.getByText('Will they use CareCapsule themselves?').waitFor()
    await holdUntil(page, t, 3.2, 'Shot 12')

    // 13. Profile picture → Log out → Welcome page
    t = now()
    mark(13, emma)
    await click(page, page.getByRole('button', { name: /^Account menu for/ }).first())
    await click(page, page.getByRole('button', { name: 'Log out' }).filter({ visible: true }).first())
    await page.getByRole('heading', { level: 1, name: /Everyone's day/ }).waitFor({ timeout: 20_000 })
    await settled(page)
    // The Welcome page stays on screen a moment before the end card
    await sleep(page, 1.0)
    await holdUntil(page, t, 3.0, 'Shot 13')
    segments.push({ recorder: emma, from: segStart, to: now() })
    await emma.stop()
  } finally {
    await browser.close()
  }

  stitch(segments, graphics!)
  if (googleNote) console.warn(`\nNote: ${googleNote.trim()}`)
  fs.rmSync(RAW_DIR, { recursive: true, force: true })
}

/* ---------- The edit: crossfades, side panel, end card ---------- */

function stitch(segments: Segment[], graphics: { background: string; texts: string[]; endCard: string }) {
  console.log('Editing…')
  // Each segment as its own clip
  const clips = segments.map((segment, i) => {
    const out = path.join(RAW_DIR, `segment-${i}.mp4`)
    if (segment.recorder) return { out, duration: segment.recorder.clip(segment.from, segment.to, out), segment }
    // A hand-recorded clip: fitted into the app area, 6 s
    ffmpeg([
      '-i', segment.file!, '-an',
      '-vf', `fps=${FPS},scale=${APP_OUT.width}:${APP_OUT.height}:force_original_aspect_ratio=decrease,pad=${APP_OUT.width}:${APP_OUT.height}:(ow-iw)/2:(oh-ih)/2:white,setsar=1,format=yuv420p`,
      '-frames:v', String(6 * FPS), '-c:v', 'libx264', '-crf', '12', out,
    ])
    return { out, duration: 6, segment }
  })

  // Where each segment starts in the final video (each crossfade overlaps by FADE)
  const starts: number[] = []
  let length = 0
  clips.forEach((clip, i) => {
    starts.push(i === 0 ? 0 : length - FADE)
    length = i === 0 ? clip.duration : length + clip.duration - FADE
  })
  // Faster playback when needed to fit MAX_SECONDS with a full-length end card
  const speed = Math.max(1, Math.min(MAX_SPEED, length / (MAX_SECONDS + FADE - END_CARD_SECONDS)))
  const appLength = length / speed

  // Each step's start time in the final video
  const stepStart = (marker: Marker) => {
    const i = segments.findIndex((s) => s.recorder === marker.recorder && marker.t >= s.from - 0.05 && marker.t <= s.to)
    if (i === -1) throw new Error(`Step ${marker.step} isn't in the edit`)
    return (starts[i] + Math.max(0, marker.t - segments[i].from)) / speed
  }
  const times = markers.map((m) => ({ step: m.step, at: stepStart(m) })).sort((a, b) => a.step - b.step)
  const endCard = Math.max(MIN_END_CARD_SECONDS, Math.min(END_CARD_SECONDS, MAX_SECONDS - (appLength - FADE)))
  const total = appLength - FADE + endCard

  const inputs: string[] = []
  clips.forEach((clip) => inputs.push('-i', clip.out))
  const bgIndex = clips.length
  inputs.push('-loop', '1', '-framerate', String(FPS), '-t', appLength.toFixed(3), '-i', graphics.background)
  const textIndex = bgIndex + 1
  graphics.texts.forEach((file) => inputs.push('-loop', '1', '-framerate', String(FPS), '-t', appLength.toFixed(3), '-i', file))
  const endIndex = textIndex + graphics.texts.length
  inputs.push('-loop', '1', '-framerate', String(FPS), '-t', endCard.toFixed(3), '-i', graphics.endCard)

  const filters: string[] = []
  // App track
  let last = '[0:v]'
  let running = clips[0].duration
  for (let i = 1; i < clips.length; i++) {
    const label = `[a${i}]`
    filters.push(`${last}[${i}:v]xfade=transition=fade:duration=${FADE}:offset=${(running - FADE).toFixed(3)}${label}`)
    running += clips[i].duration - FADE
    last = label
  }
  filters.push(`${last}setpts=PTS/${speed.toFixed(5)},fps=${FPS},settb=AVTB,format=yuv420p[app]`)

  // Panel track: each step's text fades in and rises 16px, then fades out before the next
  filters.push(`[${bgIndex}:v]format=rgba[p0]`)
  let panel = '[p0]'
  times.forEach(({ step, at }, i) => {
    const end = i + 1 < times.length ? times[i + 1].at : appLength
    const fadeOut = Math.max(at + 0.6, end - 0.25)
    const layer = `[t${step}]`
    filters.push(
      `[${textIndex + step - 1}:v]format=rgba,fade=t=in:st=${at.toFixed(3)}:d=0.55:alpha=1,fade=t=out:st=${fadeOut.toFixed(3)}:d=0.25:alpha=1${layer}`,
    )
    const rise = `16*pow(max(0\\,1-(t-${at.toFixed(3)})/0.7)\\,3)`
    const out = `[p${step}]`
    filters.push(`${panel}${layer}overlay=x=0:y='${rise}':enable='between(t,${at.toFixed(3)},${end.toFixed(3)})'${out}`)
    panel = out
  })
  filters.push(`${panel}format=yuv420p[panel]`)

  // Side by side, then crossfade to the end card
  filters.push(`[app][panel]hstack=inputs=2,settb=AVTB,fps=${FPS}[main]`)
  filters.push(`[${endIndex}:v]scale=${FINAL.width}:${FINAL.height},setsar=1,format=yuv420p,settb=AVTB,fps=${FPS}[end]`)
  filters.push(`[main][end]xfade=transition=fade:duration=${FADE}:offset=${(appLength - FADE).toFixed(3)},format=yuv420p[out]`)

  ffmpeg([
    ...inputs,
    '-filter_complex', filters.join(';'),
    '-map', '[out]', '-an',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    '-r', String(FPS), OUT_FILE,
  ])

  console.log('\nTimeline:')
  for (const { step, at } of times) console.log(`  ${formatTime(at)}  ${step}. ${STEPS[step - 1].title}`)
  console.log(`  ${formatTime(appLength - FADE)}  ${TOTAL_STEPS}. End card`)
  if (speed > 1) console.log(`\nThe take ran ${length.toFixed(1)} s, so the app plays at ${speed.toFixed(2)}x.`)
  console.log(`End card: ${endCard.toFixed(1)} s`)
  console.log(`\nSaved ${path.relative(process.cwd(), OUT_FILE)} (${total.toFixed(1)} s, silent, ${FINAL.width}x${FINAL.height})`)
}

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
