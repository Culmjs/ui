// A shadcn style as the kit knows it. Each converted block keeps a table of its numbers and colours per style (styles/<block>.ts) and is built from the table.
// Blocks not converted yet are the New York ones in every style: NOT_YET (src/index.ts) lists them.
export type StyleName = 'new-york' | 'nova' | 'rhea'
export const STYLES: readonly StyleName[] = ['new-york', 'nova', 'rhea']
