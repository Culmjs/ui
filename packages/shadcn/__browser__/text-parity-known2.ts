import type { Known } from './text-parity.ts'

// What the text parity test finds in the families of text-parity-entries2.ts that is understood and named (the rows of the run recorded in task-text-parity.md). Each must still occur, so the list only goes down; a difference that is not here fails the test.
type Row = [el: string, prop: string, ours: string, theirs: string]
const K = (gap: string, entry: string, rows: Row[]): Known[] => rows.map(([el, prop, ours, theirs]) => ({ gap, entry, el, prop, ours, theirs }))

export const KNOWN2: Record<'new-york' | 'nova' | 'rhea', Known[]> = {
  "new-york": [
    ...K("tabs-attribute-names", "tabs", [
      ["control tab \"Disabled\"", "drawn", "missing", "drawn"],
    ]),
    ...K("tabs-attribute-names", "tabs hover", [
      ["control tab \"Disabled\"", "drawn", "missing", "drawn"],
    ]),
    ...K("tabs-attribute-names", "tabs focus", [
      ["control tab \"Disabled\"", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 1 hover", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 1 focus", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 2 hover", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 2 focus", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 4 hover", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 4 focus", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "radio-group", [
      ["icon at 28,268 (8x8)", "drawn", "missing", "drawn"],
      ["icon at 28,88 (8x8)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "radio-group 1 hover", [
      ["icon at 28,268 (8x8)", "drawn", "missing", "drawn"],
      ["icon at 28,88 (8x8)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "radio-group 1 focus", [
      ["icon at 28,268 (8x8)", "drawn", "missing", "drawn"],
      ["icon at 28,88 (8x8)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "radio-group 2 hover", [
      ["icon at 28,268 (8x8)", "drawn", "missing", "drawn"],
      ["icon at 28,88 (8x8)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "radio-group 2 focus", [
      ["icon at 28,268 (8x8)", "drawn", "missing", "drawn"],
      ["icon at 28,88 (8x8)", "drawn", "missing", "drawn"],
    ]),
    ...K("slider-thumb", "slider", [
      ["control slider \"Volume\"", "position", "187,41", "105.5,41"],
      ["control slider \"Volume\"", "position", "187,63", "350,63"],
      ["control slider \"Volume\"", "position", "632,41", "328,41"],
      ["control slider \"Volume\"", "position", "632,63", "1240,63"],
      ["control slider \"Volume\"", "size of box", "1232x6", "16x16"],
      ["control slider \"Volume\"", "size of box", "342x6", "16x16"],
    ]),
    ...K("mono-font-stack", "typography body", [
      ["text \"@radix-ui/react-alert-dialog\"", "family", "ui-monospace,sfmono-regular,menlo,consolas,monospace", "ui-monospace,sfmono-regular,menlo,monaco,consolas,liberationmono,couriernew,monospace"],
    ]),
    ...K("mono-font-stack", "typography run", [
      ["text \"@radix-ui/react-alert-dialog\"", "family", "ui-monospace,sfmono-regular,menlo,consolas,monospace", "ui-monospace,sfmono-regular,menlo,monaco,consolas,liberationmono,couriernew,monospace"],
    ]),
    ...K("sans-font-stack", "sonner 1", [
      ["text \"Event has been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
      ["text \"Sunday, December 03, 2023 at 9:00 AM\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
      ["text \"Undo\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 2", [
      ["text \"Event has been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 3", [
      ["text \"Event has been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 4", [
      ["text \"Be at the area 10 minutes before the event time\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 5", [
      ["text \"Event start time cannot be earlier than 8am\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 6", [
      ["text \"Event has not been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("menu-radio-dot", "dropdown-menu sets 2", [
      ["icon at 40,154 (8x8)", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "dropdown-menu item hover", [
      ["control menuitem \"API\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Billing⌘B\"", "drawn", "missing", "drawn"],
      ["control menuitem \"GitHub\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Invite users\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Keyboard shortcuts⌘K\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Log out⇧⌘Q\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Team⌘+T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Profile⇧⌘P\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Settings⌘S\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Support\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Team\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "popover", [
      ["control dialog \"\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "dropdown-menu", [
      ["control menuitem \"API\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Billing⌘B\"", "drawn", "missing", "drawn"],
      ["control menuitem \"GitHub\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Invite users\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Keyboard shortcuts⌘K\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Log out⇧⌘Q\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Team⌘+T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Profile⇧⌘P\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Settings⌘S\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Support\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Team\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "menubar closed", [
      ["control menuitem \"Edit\"", "drawn", "missing", "drawn"],
      ["control menuitem \"File\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "menubar open", [
      ["control menuitem \"Edit\"", "drawn", "missing", "drawn"],
      ["control menuitem \"File\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Incognito Window\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Tab⌘T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Window⌘N\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Print...⌘P\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "menubar open hover", [
      ["control menuitem \"Edit\"", "drawn", "missing", "drawn"],
      ["control menuitem \"File\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Incognito Window\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Tab⌘T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Window⌘N\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Print...⌘P\"", "drawn", "missing", "drawn"],
    ]),
    ...K("menu-hover-text", "menubar open hover", [
      ["text \"New Tab\"", "colour", "23,23,23,1", "10,10,10,1"],
    ]),
    ...K("carousel-disabled", "carousel 3", [
      ["control button \"Next slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("button-aria-label", "toggle-group", [
      ["control button \"Toggle bold\"", "name", "\"Top\"", "\"Toggle bold\""],
      ["control button \"Toggle italic\"", "name", "\"Bottom\"", "\"Toggle italic\""],
      ["control button \"Toggle underline\"", "name", "\"Left\"", "\"Toggle underline\""],
    ]),
    ...K("button-aria-label", "toggle-group focus", [
      ["control button \"Toggle bold\"", "name", "\"Top\"", "\"Toggle bold\""],
      ["control button \"Toggle italic\"", "name", "\"Bottom\"", "\"Toggle italic\""],
      ["control button \"Toggle underline\"", "name", "\"Left\"", "\"Toggle underline\""],
    ]),
    ...K("button-aria-label", "toggle-group hover", [
      ["control button \"Toggle bold\"", "name", "\"Top\"", "\"Toggle bold\""],
      ["control button \"Toggle italic\"", "name", "\"Bottom\"", "\"Toggle italic\""],
      ["control button \"Toggle underline\"", "name", "\"Left\"", "\"Toggle underline\""],
    ]),
    ...K("carousel-disabled", "carousel 1", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("carousel-disabled", "carousel 4", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("carousel-disabled", "carousel 5", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("carousel-disabled", "carousel 6", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("cover-link-name", "item", [
      ["control button \"Project updateA short note about the pro\"", "name", "\"Open\"", "\"Project updateA short note about the pro\""],
    ]),
    ...K("cover-link-name", "item link focus", [
      ["control button \"Project updateA short note about the pro\"", "name", "\"Open\"", "\"Project updateA short note about the pro\""],
    ]),
    ...K("cover-link-name", "item link hover", [
      ["control button \"Project updateA short note about the pro\"", "name", "\"Open\"", "\"Project updateA short note about the pro\""],
    ]),
    ...K("cover-link-name", "navigation-menu open", [
      ["control button \"IntroductionRe-usable components built w\"", "name", "\"Introduction\"", "\"IntroductionRe-usable components built w\""],
      ["control button \"InstallationHow to install dependencies \"", "name", "\"Installation\"", "\"InstallationHow to install dependencies \""],
      ["control button \"TypographyStyles for headings, paragraph\"", "name", "\"Typography\"", "\"TypographyStyles for headings, paragraph\""],
    ]),
    ...K("menu-hover-text", "dropdown-menu item hover", [
      ["text \"Profile\"", "colour", "23,23,23,1", "10,10,10,1"],
    ]),
  ],
  "nova": [
    ...K("control-role", "questionnaire 1", [
      ["control radio \"Both togetherExplore one unified interac\"", "drawn", "missing", "drawn"],
      ["control radio \"Question promptsShow choices while the a\"", "drawn", "missing", "drawn"],
      ["control radio \"Sub-agent delegationShow when work is de\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "questionnaire 2", [
      ["control radio \"Both togetherExplore one unified interac\"", "drawn", "missing", "drawn"],
      ["control radio \"Question promptsShow choices while the a\"", "drawn", "missing", "drawn"],
      ["control radio \"Sub-agent delegationShow when work is de\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "questionnaire 3", [
      ["control checkbox \"DecisionsChoices the agent made for you.\"", "drawn", "missing", "drawn"],
      ["control checkbox \"ProgressWhat the agent has finished so f\"", "drawn", "missing", "drawn"],
      ["control checkbox \"RisksAnything that could go wrong.\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "questionnaire 4", [
      ["control radio \"LaterNo rush: capture the idea for now.\"", "drawn", "missing", "drawn"],
      ["control radio \"This cycleA considered pass with review.\"", "drawn", "missing", "drawn"],
      ["control radio \"This weekA quick prototype to react to.\"", "drawn", "missing", "drawn"],
    ]),
    ...K("code-inner-font", "code-block", [
      ["text (a word)", "family", "monospace", "ui-monospace,sfmono-regular,menlo,monaco,consolas,liberationmono,couriernew,monospace"],
    ]),
    ...K("sans-font-stack", "code-block", [
      ["text (a word)", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "-apple-system,system-ui,segoeui,roboto,helveticaneue,notosans,arial,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("code-inner-font", "code-block copy hover", [
      ["text (a word)", "family", "monospace", "ui-monospace,sfmono-regular,menlo,monaco,consolas,liberationmono,couriernew,monospace"],
    ]),
    ...K("sans-font-stack", "code-block copy hover", [
      ["text (a word)", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "-apple-system,system-ui,segoeui,roboto,helveticaneue,notosans,arial,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("tabs-attribute-names", "tabs", [
      ["control tab \"Disabled\"", "drawn", "missing", "drawn"],
    ]),
    ...K("tabs-attribute-names", "tabs hover", [
      ["control tab \"Disabled\"", "drawn", "missing", "drawn"],
    ]),
    ...K("tabs-attribute-names", "tabs focus", [
      ["control tab \"Disabled\"", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 1 hover", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 1 focus", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 2 hover", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 2 focus", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 4 hover", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 4 focus", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("slider-thumb", "slider", [
      ["control slider \"Volume\"", "position", "189,40", "106.5,40"],
      ["control slider \"Volume\"", "position", "189,60", "354,60"],
      ["control slider \"Volume\"", "position", "634,40", "329,40"],
      ["control slider \"Volume\"", "position", "634,60", "1244,60"],
      ["control slider \"Volume\"", "size of box", "1232x4", "12x12"],
      ["control slider \"Volume\"", "size of box", "342x4", "12x12"],
    ]),
    ...K("progress-tabular-nums", "progress", [
      ["text \"Progress\"", "position", "22.95,85", "24,85"],
    ]),
    ...K("has-[>svg]", "badge icon", [
      ["control button \"Badge\"", "size of box", "70.77x20", "68.77x20"],
      ["icon at 31,244 (12x12)", "position", "33,244", "31,244"],
      ["icon at 31,280 (12x12)", "position", "33,280", "31,280"],
      ["icon at 31,316 (12x12)", "position", "33,316", "31,316"],
      ["icon at 31,352 (12x12)", "position", "33,352", "31,352"],
      ["icon at 31,388 (12x12)", "position", "33,388", "31,388"],
      ["icon at 31,424 (12x12)", "position", "33,424", "31,424"],
      ["text \"Badge\"", "position", "49,242", "47,242"],
      ["text \"Badge\"", "position", "49,278", "47,278"],
      ["text \"Badge\"", "position", "49,314", "47,314"],
      ["text \"Badge\"", "position", "49,350", "47,350"],
      ["text \"Badge\"", "position", "49,386", "47,386"],
      ["text \"Badge\"", "position", "49,422", "47,422"],
    ]),
    ...K("mono-font-stack", "typography body", [
      ["text \"@radix-ui/react-alert-dialog\"", "family", "ui-monospace,sfmono-regular,menlo,consolas,monospace", "ui-monospace,sfmono-regular,menlo,monaco,consolas,liberationmono,couriernew,monospace"],
    ]),
    ...K("mono-font-stack", "typography run", [
      ["text \"@radix-ui/react-alert-dialog\"", "family", "ui-monospace,sfmono-regular,menlo,consolas,monospace", "ui-monospace,sfmono-regular,menlo,monaco,consolas,liberationmono,couriernew,monospace"],
    ]),
    ...K("control-role", "popover", [
      ["control dialog \"\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "dropdown-menu", [
      ["control menuitem \"API\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Billing⌘B\"", "drawn", "missing", "drawn"],
      ["control menuitem \"GitHub\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Invite users\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Keyboard shortcuts⌘K\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Log out⇧⌘Q\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Team⌘+T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Profile⇧⌘P\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Settings⌘S\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Support\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Team\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "menubar closed", [
      ["control menuitem \"Edit\"", "drawn", "missing", "drawn"],
      ["control menuitem \"File\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "menubar open", [
      ["control menuitem \"Edit\"", "drawn", "missing", "drawn"],
      ["control menuitem \"File\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Incognito Window\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Tab⌘T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Window⌘N\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Print...⌘P\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "menubar open hover", [
      ["control menuitem \"Edit\"", "drawn", "missing", "drawn"],
      ["control menuitem \"File\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Incognito Window\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Tab⌘T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Window⌘N\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Print...⌘P\"", "drawn", "missing", "drawn"],
    ]),
    ...K("menu-hover-text", "menubar open hover", [
      ["text \"New Tab\"", "colour", "23,23,23,1", "10,10,10,1"],
    ]),
    ...K("carousel-disabled", "carousel 3", [
      ["control button \"Next slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("sans-font-stack", "sonner 1", [
      ["text \"Event has been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
      ["text \"Sunday, December 03, 2023 at 9:00 AM\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
      ["text \"Undo\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 2", [
      ["text \"Event has been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 3", [
      ["text \"Event has been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 4", [
      ["text \"Be at the area 10 minutes before the event time\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 5", [
      ["text \"Event start time cannot be earlier than 8am\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 6", [
      ["text \"Event has not been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("control-role", "dropdown-menu item hover", [
      ["control menuitem \"API\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Billing⌘B\"", "drawn", "missing", "drawn"],
      ["control menuitem \"GitHub\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Invite users\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Keyboard shortcuts⌘K\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Log out⇧⌘Q\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Team⌘+T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Profile⇧⌘P\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Settings⌘S\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Support\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Team\"", "drawn", "missing", "drawn"],
    ]),
    ...K("button-aria-label", "toggle-group", [
      ["control button \"Toggle bold\"", "name", "\"Top\"", "\"Toggle bold\""],
      ["control button \"Toggle italic\"", "name", "\"Bottom\"", "\"Toggle italic\""],
      ["control button \"Toggle underline\"", "name", "\"Left\"", "\"Toggle underline\""],
    ]),
    ...K("button-aria-label", "toggle-group focus", [
      ["control button \"Toggle bold\"", "name", "\"Top\"", "\"Toggle bold\""],
      ["control button \"Toggle italic\"", "name", "\"Bottom\"", "\"Toggle italic\""],
      ["control button \"Toggle underline\"", "name", "\"Left\"", "\"Toggle underline\""],
    ]),
    ...K("button-aria-label", "toggle-group hover", [
      ["control button \"Toggle bold\"", "name", "\"Top\"", "\"Toggle bold\""],
      ["control button \"Toggle italic\"", "name", "\"Bottom\"", "\"Toggle italic\""],
      ["control button \"Toggle underline\"", "name", "\"Left\"", "\"Toggle underline\""],
    ]),
    ...K("carousel-disabled", "carousel 1", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("carousel-disabled", "carousel 4", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("carousel-disabled", "carousel 5", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("carousel-disabled", "carousel 6", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("cover-link-name", "item", [
      ["control button \"Project updateA short note about the pro\"", "name", "\"Open\"", "\"Project updateA short note about the pro\""],
    ]),
    ...K("cover-link-name", "item link focus", [
      ["control button \"Project updateA short note about the pro\"", "name", "\"Open\"", "\"Project updateA short note about the pro\""],
    ]),
    ...K("cover-link-name", "item link hover", [
      ["control button \"Project updateA short note about the pro\"", "name", "\"Open\"", "\"Project updateA short note about the pro\""],
    ]),
    ...K("cover-link-name", "navigation-menu open", [
      ["control button \"IntroductionRe-usable components built w\"", "name", "\"Introduction\"", "\"IntroductionRe-usable components built w\""],
      ["control button \"InstallationHow to install dependencies \"", "name", "\"Installation\"", "\"InstallationHow to install dependencies \""],
      ["control button \"TypographyStyles for headings, paragraph\"", "name", "\"Typography\"", "\"TypographyStyles for headings, paragraph\""],
    ]),
    ...K("menu-hover-text", "dropdown-menu item hover", [
      ["text \"Profile\"", "colour", "23,23,23,1", "10,10,10,1"],
    ]),
  ],
  "rhea": [
    ...K("control-role", "questionnaire 1", [
      ["control radio \"Both togetherExplore one unified interac\"", "drawn", "missing", "drawn"],
      ["control radio \"Question promptsShow choices while the a\"", "drawn", "missing", "drawn"],
      ["control radio \"Sub-agent delegationShow when work is de\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "questionnaire 2", [
      ["control radio \"Both togetherExplore one unified interac\"", "drawn", "missing", "drawn"],
      ["control radio \"Question promptsShow choices while the a\"", "drawn", "missing", "drawn"],
      ["control radio \"Sub-agent delegationShow when work is de\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "questionnaire 3", [
      ["control checkbox \"DecisionsChoices the agent made for you.\"", "drawn", "missing", "drawn"],
      ["control checkbox \"ProgressWhat the agent has finished so f\"", "drawn", "missing", "drawn"],
      ["control checkbox \"RisksAnything that could go wrong.\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "questionnaire 4", [
      ["control radio \"LaterNo rush: capture the idea for now.\"", "drawn", "missing", "drawn"],
      ["control radio \"This cycleA considered pass with review.\"", "drawn", "missing", "drawn"],
      ["control radio \"This weekA quick prototype to react to.\"", "drawn", "missing", "drawn"],
    ]),
    ...K("code-inner-font", "code-block", [
      ["text (a word)", "family", "monospace", "ui-monospace,sfmono-regular,menlo,monaco,consolas,liberationmono,couriernew,monospace"],
    ]),
    ...K("sans-font-stack", "code-block", [
      ["text (a word)", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "-apple-system,system-ui,segoeui,roboto,helveticaneue,notosans,arial,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("code-inner-font", "code-block copy hover", [
      ["text (a word)", "family", "monospace", "ui-monospace,sfmono-regular,menlo,monaco,consolas,liberationmono,couriernew,monospace"],
    ]),
    ...K("sans-font-stack", "code-block copy hover", [
      ["text (a word)", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "-apple-system,system-ui,segoeui,roboto,helveticaneue,notosans,arial,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("tabs-attribute-names", "tabs", [
      ["control tab \"Disabled\"", "drawn", "missing", "drawn"],
    ]),
    ...K("tabs-attribute-names", "tabs hover", [
      ["control tab \"Disabled\"", "drawn", "missing", "drawn"],
    ]),
    ...K("tabs-attribute-names", "tabs focus", [
      ["control tab \"Disabled\"", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 1 hover", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 1 focus", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 2 hover", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 2 focus", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 4 hover", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("tick-mark-css", "checkbox 4 focus", [
      ["icon at 25,153 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,185 (14x14)", "drawn", "missing", "drawn"],
      ["icon at 25,57 (14x14)", "drawn", "missing", "drawn"],
    ]),
    ...K("slider-thumb", "slider", [
      ["control slider \"Volume\"", "position", "187,38", "105.5,38"],
      ["control slider \"Volume\"", "position", "187,58", "350,58"],
      ["control slider \"Volume\"", "position", "632,38", "328,38"],
      ["control slider \"Volume\"", "position", "632,58", "1240,58"],
      ["control slider \"Volume\"", "size of box", "1232x4", "16x16"],
      ["control slider \"Volume\"", "size of box", "342x4", "16x16"],
    ]),
    ...K("progress-tabular-nums", "progress", [
      ["text \"Progress\"", "position", "22.95,97", "24,97"],
    ]),
    ...K("has-[>svg]", "badge icon", [
      ["control button \"Badge\"", "size of box", "70.77x20", "68.77x20"],
      ["icon at 31,244 (12x12)", "position", "33,244", "31,244"],
      ["icon at 31,280 (12x12)", "position", "33,280", "31,280"],
      ["icon at 31,316 (12x12)", "position", "33,316", "31,316"],
      ["icon at 31,352 (12x12)", "position", "33,352", "31,352"],
      ["icon at 31,388 (12x12)", "position", "33,388", "31,388"],
      ["icon at 31,424 (12x12)", "position", "33,424", "31,424"],
      ["text \"Badge\"", "position", "49,242", "47,242"],
      ["text \"Badge\"", "position", "49,278", "47,278"],
      ["text \"Badge\"", "position", "49,314", "47,314"],
      ["text \"Badge\"", "position", "49,350", "47,350"],
      ["text \"Badge\"", "position", "49,386", "47,386"],
      ["text \"Badge\"", "position", "49,422", "47,422"],
    ]),
    ...K("mono-font-stack", "typography body", [
      ["text \"@radix-ui/react-alert-dialog\"", "family", "ui-monospace,sfmono-regular,menlo,consolas,monospace", "ui-monospace,sfmono-regular,menlo,monaco,consolas,liberationmono,couriernew,monospace"],
    ]),
    ...K("mono-font-stack", "typography run", [
      ["text \"@radix-ui/react-alert-dialog\"", "family", "ui-monospace,sfmono-regular,menlo,consolas,monospace", "ui-monospace,sfmono-regular,menlo,monaco,consolas,liberationmono,couriernew,monospace"],
    ]),
    ...K("control-role", "popover", [
      ["control dialog \"\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "dropdown-menu", [
      ["control menuitem \"API\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Billing⌘B\"", "drawn", "missing", "drawn"],
      ["control menuitem \"GitHub\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Invite users\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Keyboard shortcuts⌘K\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Log out⇧⌘Q\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Team⌘+T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Profile⇧⌘P\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Settings⌘S\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Support\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Team\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "menubar closed", [
      ["control menuitem \"Edit\"", "drawn", "missing", "drawn"],
      ["control menuitem \"File\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "menubar open", [
      ["control menuitem \"Edit\"", "drawn", "missing", "drawn"],
      ["control menuitem \"File\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Incognito Window\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Tab⌘T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Window⌘N\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Print...⌘P\"", "drawn", "missing", "drawn"],
    ]),
    ...K("control-role", "menubar open hover", [
      ["control menuitem \"Edit\"", "drawn", "missing", "drawn"],
      ["control menuitem \"File\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Incognito Window\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Tab⌘T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Window⌘N\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Print...⌘P\"", "drawn", "missing", "drawn"],
    ]),
    ...K("menu-hover-text", "menubar open hover", [
      ["text \"New Tab\"", "colour", "23,23,23,1", "10,10,10,1"],
    ]),
    ...K("drawer-dialog-box", "drawer open", [
      ["control dialog \"\"", "position", "0,492", "8,500"],
      ["control dialog \"\"", "position", "0,496", "8,504"],
      ["control dialog \"\"", "size of box", "1280x408", "1264x392"],
      ["control dialog \"\"", "size of box", "390x404", "374x388"],
    ]),
    ...K("carousel-disabled", "carousel 3", [
      ["control button \"Next slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("sans-font-stack", "sonner 1", [
      ["text \"Event has been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
      ["text \"Sunday, December 03, 2023 at 9:00 AM\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
      ["text \"Undo\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 2", [
      ["text \"Event has been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 3", [
      ["text \"Event has been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 4", [
      ["text \"Be at the area 10 minutes before the event time\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 5", [
      ["text \"Event start time cannot be earlier than 8am\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("sans-font-stack", "sonner 6", [
      ["text \"Event has not been created\"", "family", "system-ui,-apple-system,segoeui,roboto,sans-serif", "ui-sans-serif,system-ui,-apple-system,system-ui,segoeui,roboto,helveticaneue,arial,notosans,sans-serif,applecoloremoji,segoeuiemoji,segoeuisymbol,notocoloremoji"],
    ]),
    ...K("control-role", "dropdown-menu item hover", [
      ["control menuitem \"API\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Billing⌘B\"", "drawn", "missing", "drawn"],
      ["control menuitem \"GitHub\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Invite users\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Keyboard shortcuts⌘K\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Log out⇧⌘Q\"", "drawn", "missing", "drawn"],
      ["control menuitem \"New Team⌘+T\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Profile⇧⌘P\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Settings⌘S\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Support\"", "drawn", "missing", "drawn"],
      ["control menuitem \"Team\"", "drawn", "missing", "drawn"],
    ]),
    ...K("button-aria-label", "toggle-group", [
      ["control button \"Toggle bold\"", "name", "\"Top\"", "\"Toggle bold\""],
      ["control button \"Toggle italic\"", "name", "\"Bottom\"", "\"Toggle italic\""],
      ["control button \"Toggle underline\"", "name", "\"Left\"", "\"Toggle underline\""],
    ]),
    ...K("button-aria-label", "toggle-group focus", [
      ["control button \"Toggle bold\"", "name", "\"Top\"", "\"Toggle bold\""],
      ["control button \"Toggle italic\"", "name", "\"Bottom\"", "\"Toggle italic\""],
      ["control button \"Toggle underline\"", "name", "\"Left\"", "\"Toggle underline\""],
    ]),
    ...K("button-aria-label", "toggle-group hover", [
      ["control button \"Toggle bold\"", "name", "\"Top\"", "\"Toggle bold\""],
      ["control button \"Toggle italic\"", "name", "\"Bottom\"", "\"Toggle italic\""],
      ["control button \"Toggle underline\"", "name", "\"Left\"", "\"Toggle underline\""],
    ]),
    ...K("carousel-disabled", "carousel 1", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("carousel-disabled", "carousel 4", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("carousel-disabled", "carousel 5", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("carousel-disabled", "carousel 6", [
      ["control button \"Previous slide\"", "drawn", "missing", "drawn"],
    ]),
    ...K("cover-link-name", "item", [
      ["control button \"Project updateA short note about the pro\"", "name", "\"Open\"", "\"Project updateA short note about the pro\""],
    ]),
    ...K("cover-link-name", "item link focus", [
      ["control button \"Project updateA short note about the pro\"", "name", "\"Open\"", "\"Project updateA short note about the pro\""],
    ]),
    ...K("cover-link-name", "item link hover", [
      ["control button \"Project updateA short note about the pro\"", "name", "\"Open\"", "\"Project updateA short note about the pro\""],
    ]),
    ...K("cover-link-name", "navigation-menu open", [
      ["control button \"IntroductionRe-usable components built w\"", "name", "\"Introduction\"", "\"IntroductionRe-usable components built w\""],
      ["control button \"InstallationHow to install dependencies \"", "name", "\"Installation\"", "\"InstallationHow to install dependencies \""],
      ["control button \"TypographyStyles for headings, paragraph\"", "name", "\"Typography\"", "\"TypographyStyles for headings, paragraph\""],
    ]),
    ...K("menu-hover-text", "dropdown-menu item hover", [
      ["text \"Profile\"", "colour", "23,23,23,1", "10,10,10,1"],
    ]),
  ],
}

/** The text of each gap named above (the gap's own text is in SOURCE.md and the README): the test lists one todo for it. */
export const GAPS2: Record<string, string> = {
  "carousel-disabled": "the kit has no disabled button: on the first slide shadcn's disabled `Previous slide` is a faded box here and not a control (SOURCE.md), so it has no partner; its icon and opacity are compared",
  "button-aria-label": "a core button has one label, its visible words are its accessible name: shadcn's `aria-label` beside other words (`Go to previous page` on `Previous`, `Toggle bold` on `Top`) cannot be written",
  "cover-link-name": "a linked item and a navigation menu's link are a transparent link over the box (core's containers take no link), named by its own label (the title, or `Link name`); shadcn's `a` holds the content and is named by all of it",
  "code-inner-font": "core draws a code block as `pre > code` and leaves the browser's `code { font-family: monospace }` on the inner code, so the font set on the block (`sys:mono`) is not inherited: the words are in the generic monospace, not in ui-monospace. Core: `pre > code { font: inherit }` in the base css",
  "control-role": "a control the kit draws as another element: a menu item is a button (shadcn's is role=menuitem), a popover's content has no role=dialog, and a questionnaire's choices are buttons (shadcn's are native radios and checkboxes)",
  "drawer-dialog-box": "the kit's `dialog` element is the full-width frame of the drawer and the panel is inside it; shadcn's role=dialog is the panel (Rhea's is also inset 8 px): the control's box and place differ, the panel's are the pixel cells'",
  "has-[>svg]": "the link badge's icon: a button's padding does not follow its icon (SOURCE.md has-[>svg]), so the text and the icon are 2 px off",
  "menu-hover-text": "shadcn's menu item takes the accent text when it has focus, and Radix moves the focus to the item under the pointer; the kit's hover draws that. The static reference page runs no script, so its hovered item keeps the plain text (a focused item there reads 23,23,23, as the kit's)",
  "menu-radio-dot": "New York's radio dot is a lucide circle of 8 px; the kit draws an 8 px box (SOURCE.md)",
  "mono-font-stack": "shadcn's `font-mono` stack has Monaco, Liberation Mono and Courier New where core's `sys:mono` has none: the same first font on a Mac",
  "progress-tabular-nums": "the Nova and Rhea progress value's digits are proportional where shadcn's are tabular (SOURCE.md progress-tabular-nums), so the value is 1.05 px wide of shadcn's and the label pairs 1.05 px off",
  "sans-font-stack": "core's `sys:sans` is a shorter family list than the reference's: Tailwind's `font-sans` in a code block's header, sonner's own css (vendor/sonner-2.0.7.css) in a sonner. The same first font on a Mac, other fallbacks elsewhere",
  "slider-thumb": "core's range input is one control, track and thumb; shadcn's thumb is a 12 or 16 px `slider` of its own over a 4 or 6 px track: the control's box and place differ (the pixel cells are SOURCE.md's slider-thumb)",
  "tabs-attribute-names": "the disabled look's tab is a row with a text (core refuses a button that sets nothing): it has no tab role, where shadcn's disabled tab is a button",
  "tick-mark-css": "the check, the dot and the thumb of a tick control are drawn by core as a css mark (`mark`) of the input, where shadcn draws an svg icon: the text test sees no icon here (the pixels are the exact specs')",
}
