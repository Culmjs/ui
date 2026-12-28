// What core hands a module (`node_modules/@culmjs/core/dist/scripts/islandsHost.js`).
export type IslandCtx = {
  get(name: string): unknown
  set(name: string, value: unknown): void
  load(source: string, send?: unknown): Promise<unknown>
  on(type: 'size' | 'visible', fn: (size: IslandCtx['size']) => void): void
  size: { w: number; h: number; x: number; y: number; visible: boolean }
}
/** The default export of a module. With `keep` (every kit island) `el` still holds the block's own nodes; the function returned runs when the page drops the island. */
export type Mount = (el: HTMLElement, settings: Record<string, unknown>, ctx: IslandCtx) => void | (() => void)
