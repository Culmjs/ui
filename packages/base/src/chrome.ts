import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { constants, tmpdir } from 'node:os'
import { join } from 'node:path'

// A minimal Chrome DevTools Protocol client over Node's global WebSocket. @culmjs/tools does not export its driver.
const CHROMES = [
  process.env.CULM_CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter((p): p is string => !!p)

export type Page = {
  send(method: string, params?: object): Promise<any>
  eval<T>(expression: string): Promise<T>
  click(x: number, y: number): Promise<void>
  key(key: string, code: string, keyCode: number): Promise<void>
  /** Emulate prefers-color-scheme. */
  setScheme(scheme: 'light' | 'dark'): Promise<void>
  /** A PNG of the clip (CSS px, scale 1), base64. */
  shot(clip: { x: number; y: number; width: number; height: number }): Promise<string>
  /** Move the pointer to (x, y), so :hover applies there. */
  hover(x: number, y: number): Promise<void>
  /** Press Tab until the element matching `selector` has focus (so :focus-visible applies). */
  focusVisible(selector: string): Promise<void>
  close(): Promise<void>
}

/** Run `fn` until it succeeds or `until` (a Date.now() time) has passed, `pause` ms apart; the last failure is thrown as it was. */
export async function retryUntil<T>(fn: () => Promise<T>, until: number, pause = 500): Promise<T> {
  for (;;) {
    try {
      return await fn()
    } catch (e) {
      if (Date.now() >= until) throw e
      await new Promise((r) => setTimeout(r, pause))
    }
  }
}

// A signal ends node without its 'exit' handlers: exit by hand, so each launch's handler stops its Chrome.
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP'] as const) process.once(s, () => process.exit(128 + constants.signals[s]))

export async function openPage(url: string, width: number, height: number, portWait = 30_000): Promise<Page> {
  const exe = CHROMES.find(existsSync)
  if (!exe) throw new Error('No Chrome found: set CULM_CHROME to a Chrome or Chromium executable')
  // Under heavy load Chrome sometimes never writes DevToolsActivePort, and a longer wait does not cure it: a second launch, in a fresh profile, does.
  const launch = async () => {
    const dir = await mkdtemp(join(tmpdir(), 'culm-ui-chrome-'))
    const proc: ChildProcess = spawn(
      exe,
      ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', ...(process.env.CULM_CHROME_ARGS?.split(' ').filter(Boolean) ?? []), '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'],
      { stdio: 'ignore' },
    )
    // SIGKILL: a Chrome hung at start outlives SIGTERM, and a headless one on a temp profile has nothing to save.
    const kill = () => proc.kill('SIGKILL')
    process.once('exit', kill)
    const close = async () => {
      process.off('exit', kill)
      if (kill()) await new Promise((r) => proc.once('exit', r))
      await rm(dir, { recursive: true, force: true, maxRetries: 3 })
    }
    // Chrome writes the port it picked to <profile>/DevToolsActivePort.
    let port = ''
    for (let i = 0; i < portWait / 100 && !port; i++) {
      port = (await readFile(join(dir, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n')[0]
      if (!port) await new Promise((r) => setTimeout(r, 100))
    }
    return { port, close }
  }
  let { port, close } = await launch()
  if (!port) {
    await close()
    ;({ port, close } = await launch())
  }
  try {
    if (!port) throw new Error(`Chrome did not open a DevTools port in ${portWait / 1000} s`)
    // Under load Chrome has opened its DevTools port but does not answer within undici's 10 s connect timeout: ask again, for up to 60 s in all (the last error is thrown as it is).
    const until = Date.now() + 60_000
    const target = await retryUntil(async () => {
      const targets = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[]
      const page = targets.find((t) => t.type === 'page')
      if (!page) throw new Error('Chrome lists no page target')
      return page
    }, until)
    const ws = await retryUntil(
      () =>
        new Promise<WebSocket>((res, rej) => {
          const w = new WebSocket(target.webSocketDebuggerUrl)
          w.onopen = () => res(w)
          w.onerror = () => rej(new Error('DevTools socket failed'))
        }),
      until,
    )
    let id = 0
    const waiting = new Map<number, (m: any) => void>()
    ws.onmessage = (e) => {
      const m = JSON.parse(String(e.data))
      waiting.get(m.id)?.(m)
    }
    const send = (method: string, params: object = {}) =>
      new Promise<any>((res, rej) => {
        const n = ++id
        waiting.set(n, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)))
        ws.send(JSON.stringify({ id: n, method, params }))
      })
    const evaluate = async <T>(expression: string) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description ?? ''))
      return r.result.value as T
    }
    await send('Page.enable')
    // Scrollbars and their gutters take no room in any page, unless CULM_CHROME_ARGS is set: with a mouse connected macOS draws classic scrollbars and headless Chrome follows it, which moves every pin of a page with a scrolling area (sidebar-10 in new-york: 1085 px over becomes 1497). `--hide-scrollbars` is not enough: it leaves the room of `scrollbar-gutter: stable` (11 px in shadcn's chat thread).
    if (process.env.CULM_CHROME_ARGS === undefined) await send('Page.addScriptToEvaluateOnNewDocument', { source: "{const s=new CSSStyleSheet();s.replaceSync('*{scrollbar-width:none!important}');document.adoptedStyleSheets=[...document.adoptedStyleSheets,s]}" })
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    await send('Emulation.setFocusEmulationEnabled', { enabled: true })
    await send('Page.navigate', { url })
    for (let i = 0; i < 100 && (await evaluate<string>('document.readyState')) !== 'complete'; i++) await new Promise((r) => setTimeout(r, 50))
    return {
      send,
      eval: evaluate,
      click: async (x, y) => {
        for (const type of ['mousePressed', 'mouseReleased'])
          await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
      },
      key: async (key, code, keyCode) => {
        for (const type of ['rawKeyDown', 'keyUp'])
          await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: keyCode })
      },
      setScheme: async (scheme) => {
        await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
      },
      shot: async ({ x, y, width, height }) => (await send('Page.captureScreenshot', { format: 'png', clip: { x, y, width, height, scale: 1 } })).data as string,
      hover: async (x, y) => {
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
      },
      focusVisible: async (selector) => {
        for (let i = 0; i < 40; i++) {
          if (await evaluate<boolean>(`!!document.activeElement && document.activeElement.matches(${JSON.stringify(selector)})`)) return
          for (const type of ['rawKeyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
        }
        throw new Error(`Tab did not reach ${selector} in 40 presses`)
      },
      close: async () => {
        ws.close()
        await close()
      },
    }
  } catch (e) {
    await close()
    throw e
  }
}

/**
 * Freeze every running animation and CSS transition on the page at `at` ms into its cycle (default 0, the first frame), so two pages that animate are shot on the same frame.
 * Call it after each navigation: the animations belong to the document. It does nothing on a page with none.
 * Core's JS motion runtime animates through the Web Animations API, so `getAnimations()` holds its turns too. It mounts after the fonts are ready and plays a paused animation again when its first intersection-observer callback reports the element in view: wait for one of ours (queued after the runtime's) before pausing, or a still shot lands mid-turn.
 */
export async function pauseAnimations(page: Page, at = 0): Promise<void> {
  await page.eval(`(async () => {
    await new Promise((res) => { const io = new IntersectionObserver(() => { io.disconnect(); res() }); io.observe(document.documentElement) })
    for (const a of document.getAnimations()) { a.pause(); a.currentTime = ${Number(at)} }
    return true
  })()`)
}
