import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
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
  close(): Promise<void>
}

export async function openPage(url: string, width: number, height: number): Promise<Page> {
  const exe = CHROMES.find(existsSync)
  if (!exe) throw new Error('No Chrome found: set CULM_CHROME to a Chrome or Chromium executable')
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-chrome-'))
  const proc: ChildProcess = spawn(
    exe,
    ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'],
    { stdio: 'ignore' },
  )
  const close = async () => {
    proc.kill()
    await rm(dir, { recursive: true, force: true, maxRetries: 3 })
  }
  try {
    // Chrome writes the port it picked to <profile>/DevToolsActivePort.
    let port = ''
    for (let i = 0; i < 100 && !port; i++) {
      port = (await readFile(join(dir, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n')[0]
      if (!port) await new Promise((r) => setTimeout(r, 100))
    }
    if (!port) throw new Error('Chrome did not open a DevTools port in 10 s')
    const targets = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[]
    const ws = new WebSocket(targets.find((t) => t.type === 'page')!.webSocketDebuggerUrl)
    await new Promise((res, rej) => ((ws.onopen = res), (ws.onerror = () => rej(new Error('DevTools socket failed')))))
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
