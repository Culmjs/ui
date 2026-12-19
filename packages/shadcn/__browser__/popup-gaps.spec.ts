import test from 'node:test'

// The gaps of popover, hover-card, tooltip and dropdown-menu (wave 2, lane n2), one todo each; the text of each is in SOURCE.md's Gaps (task-w2-n2-report.md has it).
// Core 1.34 (anchor) and 1.35 (arrow keys) are not on this pack: when they land, the first four are written off.
test.todo('gap popup-anchor: the panels are placed by fixed offsets from the trigger (side and align), not anchored: no flip at the viewport edge, no shift, no collision padding (popper in shadcn; core 1.34)')
test.todo('gap popup-outside-click: a popover and a menu close on Escape and on the trigger, not on a click outside them (Radix dismisses on pointer down outside)')
test.todo('gap popup-exit-slide: shadcn fades and zooms out and does not slide; the kit slides back where it slid in (one transition runs both ways)')
test.todo('gap dialog-ease-curve (extended): the popups\' opening runs on core\'s `out` curve, cubic-bezier(0, 0, 0.2, 1), where tw-animate-css runs CSS `ease`, cubic-bezier(0.25, 0.1, 0.25, 1)')
test.todo('gap popover-field-row: the docs\' Popover demo holds four Label and Input rows (width, max width, height, max height); the kit popover holds a title and a description')
test.todo('gap hover-card-avatar: the New York hover card holds an avatar beside the text; the kit card has the title, the sentence and the joined line only')
test.todo('gap hover-card-delay: Radix opens the card after 700 ms and closes it after 300 ms (Base: delay 10 ms or 100 ms, closeDelay 100 ms in the examples); the kit opens and closes at once')
test.todo('gap hover-card-joined: the sides example has a title and one sentence; the kit card always draws its "Joined" line')
test.todo('gap tooltip-sides-new-york: New York\'s reference page draws the top tooltip only; left, bottom and right are measured in Nova and Rhea, and drawn but not measured in New York')
test.todo('gap tooltip-kbd: the keyboard example puts a Kbd in the tooltip; the kit tooltip holds one line of text')
test.todo('gap dropdown-menu-keys: arrow keys, Home and End, typeahead and focus on the first item (roving focus; core 1.35)')
test.todo('gap dropdown-menu-sub-place: the submenu opens to the right of its row at a fixed offset; shadcn flips it left near the edge, and its place is measured against no reference page')
test.todo('gap dropdown-menu-sides: a menu opens below its trigger (bottom, start); the other sides and their slides are not drawn')
test.todo('gap dropdown-menu-item-icon: items with a leading icon and a destructive item (the icons, checkboxes-icons, radio-icons and destructive examples) are not drawn')
test.todo('gap menu-shortcut-focus-colour: a focused item\'s shortcut text takes the accent-foreground colour in shadcn; the kit item has one hover layer that colours the label only')
test.todo('gap menu-backdrop-saturate: Nova\'s and Rhea\'s menu is bg-popover/70 with backdrop-blur-2xl and saturate; core has backdrop blur and no saturate')
test.todo('gap menu-roles: the menu rows are plain rows, not role=menu, menuitem, menuitemcheckbox and menuitemradio')
