// The styles the kit draws a block in, by block id: a list of 'nova', 'rhea', 'new-york'.
// Today the kit draws every block in New York only. The style tables (branch `styles`, packages/shadcn/src/styles) will replace this constant when they merge.
// Nothing here guesses that a block has a Nova or Rhea look: add a style only when the kit draws it.
export const stylesBuilt = (_blockId) => ['new-york']
