# Culm UI

The monorepo of Culm's UI kit: shadcn/ui's components rebuilt as Culm blocks, and the gate that holds them to shadcn's own pixels.

Not affiliated with or endorsed by shadcn.

| Package | Published | What it is |
| --- | --- | --- |
| [`packages/shadcn`](packages/shadcn) | `@culmjs/ui-shadcn` | The plug-in: 42 blocks, 5 Looks (`shadcn-neutral`, `-stone`, `-zinc`, `-gray`, `-slate`) and the colour and shadow palette. Plain data, no script. Its README lists every block, its status against shadcn and every gap. |
| [`packages/base`](packages/base) | no (`private`) | The gate: the shadcn reference pages, the pixel compare, the oklch to hex converter and the Chrome driver. The kit's tests use it. It is never a runtime dependency of the plug-in. |

## The gate

The reference is shadcn/ui v4 (new-york) at one commit, `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`, recorded in `packages/base/gate/reference/SOURCE.md` with the Tailwind version, every copied theme value, the check exceptions and the gaps. A block passes a cell when at most 10 pixels differ by more than 2 in any channel, anti-aliased pixels included. A cell is one of 1280, 834 and 390 px, light or dark, and one state (rest, hover, focus-visible). Both screenshots are drawn to a canvas in the browser and compared with `getImageData`.

What beta.9 cannot draw is a named gap in `SOURCE.md`, and the block that has it keeps its closest form. The gaps are the list of changes Culm's core needs next.

## Develop

Core, surface and tools are pinned to `0.0.1-beta.10`. Node 22.18 or later, and Chrome for the browser tests.

```
npm install
npm test                 # unit tests of every package
npm run typecheck
npm run test:browser     # the gate and the checks in Chrome; it takes more than ten minutes
```

`npm pack --dry-run -w @culmjs/ui-shadcn` lists what the plug-in ships: `dist`, `README.md`, `THIRD_PARTY_NOTICES`, `LICENSE` and `package.json`.

## More

- `docs/shadcn-inventory.md`: every shadcn component, the block that stands for it and its tier.
- `docs/spikes/ui-kit.md`: the first measurements behind the plan.

shadcn/ui's MIT notice is in `packages/shadcn/THIRD_PARTY_NOTICES`.
