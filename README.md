# horizon-design

<div align="center">
	<a href="https://www.npmjs.com/package/horizon-design">
		<img src="https://img.shields.io/npm/v/horizon-design.svg" alt="npm version" />
	</a>
	<a href="https://www.npmjs.com/package/horizon-design">
		<img src="https://img.shields.io/npm/l/horizon-design.svg" alt="npm license" />
	</a>
</div>

### Horizon's design system and Svelte 5 component library

One OKLCH palette and its tokens, the theme and page-motion helpers, and the components of apps,
websites and a game editor's window, built on [Ark UI](https://ark-ui.com) for behaviour and accessibility and
[Tailwind CSS 4](https://tailwindcss.com) for styling.

**Docs and live examples:** <https://play-horizon.github.io/horizon-design> (every component,
both themes). Each component's props are typed and documented in its source, so editors show
them.

## Entry points

| Import                              | What it holds                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `horizon-design`                    | The general kit: every component below but the editor kit's, `theme` and `THEME_STORAGE_KEY`, `slidePage` and `prefersReducedMotion`, `focusRing`, `cn`, `isApplePlatform`, and Ark's `createTreeCollection` for `VirtualTree`.                                                                                                                                                                                                                                                                            |
| `horizon-design/editor`             | The editor kit, for a game editor's window: `HierarchyView`, `InspectorPanel`, `PropertyGrid` (with its metadata types), `FileTree` (with Ark's `createTreeCollection` and `createFileTreeCollection`), `Vector3Input`, `GradientEditor`, `CurveEditor`, `ConsolePanel`, `Timeline`, `AssetPreview` (with its renderer's types), `HorizonLayout` (with everything horizon-layout exports), `ViewWindow`, `ThumbnailGrid`, `setTextDragPreview`, `createMonacoTheme`, `createBlocklyTheme` and `blockHues`. |
| `horizon-design/tokens`             | `tokenValues`: every colour token of each theme as OKLCH and as sRGB hex, plain TypeScript with no Svelte.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `horizon-design/horizon-design.css` | The stylesheet: fonts, theme tokens, the Tailwind theme, base styles, the touch density, page motion.                                                                                                                                                                                                                                                                                                                                                                                                      |
| `horizon-design/xyflow.css`         | The theme of xyflow's Svelte Flow, for a node graph (see [Code, graph and block editors](#code-graph-and-block-editors)).                                                                                                                                                                                                                                                                                                                                                                                  |

## Setup

```sh
pnpm add horizon-design
```

The components import their icons from [Mingcute](https://www.mingcute.com) through
[unplugin-icons](https://github.com/unplugin/unplugin-icons), which compiles each icon into a
Svelte component when the app is built, so the app sets up the same (see [Icons](#icons)).

Import the stylesheet after Tailwind, in the app's root CSS:

```css
@import 'tailwindcss';
@import 'horizon-design/horizon-design.css';
```

The stylesheet tells Tailwind to scan the library's components itself.

Then initialize the theme once, in the root layout (`theme.initialize` returns the function that removes
its listeners, which `onMount` calls when the layout unmounts):

```svelte
<script lang="ts">
	import { onMount } from 'svelte';
	import { theme } from 'horizon-design';

	onMount(() => theme.initialize());
</script>
```

and set it before the first paint, so the page never flashes the other theme (an inline script in
`app.html`, or the same lines in a preload script under a strict CSP). The script reads the mode
saved under `THEME_STORAGE_KEY` (`horizon-theme`) and, when storage is disabled, follows the OS as
the theme controller does:

```html
<script>
	(function () {
		var mode = null;
		try {
			mode = localStorage.getItem('horizon-theme');
		} catch {
			// Storage disabled: follow the OS, as the theme controller does.
		}
		var dark =
			mode === 'dark' ||
			(mode !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
		document.documentElement.dataset.theme = dark ? 'dark' : 'light';
	})();
</script>
```

## Tokens

One OKLCH palette (neutrals, an orange ramp and the status hues) is mapped, per theme, onto
semantic tokens. Components use only the semantic tokens, so both themes stay consistent; apps do
the same, and never write a colour literal.

| Group                | Tokens (Tailwind: `bg-*`, `text-*`, `border-*`…)                                                                                                                                                                                                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces             | `background` (the page), `sunken` (sidebars, fields, tracks), `surface` (cards, panels), `raised` (popovers, dialogs), `frosted` (what floats over a picture); `hover` and `active`, translucent, over any of them                                                                                                                                  |
| Lines                | `border`, `border-strong`                                                                                                                                                                                                                                                                                                                           |
| Text                 | `fg`, `fg-2`, `muted`, `faint`                                                                                                                                                                                                                                                                                                                      |
| Actions and status   | `primary` (fills and marks), `primary-hover`, `on-primary`, `primary-strong` (the accent as text, icons and rings), `danger`, `on-danger`, `success`, `on-success`, `warning` (no text colour in light), `on-warning`, `info`, `accent`, each with `-subtle` (a tinted fill) and `-border`                                                          |
| Editor               | `server`, `local` (the two object modes), `grid-line`, the code colours `code-keyword`, `code-function`, `code-string`, `code-number`, `code-type`, `code-comment`, `code-attribute`, `code-line`                                                                                                                                                   |
| Fixed in both themes | `paper` (switch and slider thumbs, QR codes), `on-art`, `art-scrim` and `art-scrim-hover` (text, labels and buttons over game art), `avatar-1` to `avatar-5`, and a block editor's category colours `block-red`, `block-orange`, `block-gold`, `block-green`, `block-teal`, `block-blue`, `block-violet` and `block-magenta`, each under white text |
| Overlays             | `scrim`, `art-shadow` (under a title over game art)                                                                                                                                                                                                                                                                                                 |

- **Theme:** dark is the default; `data-theme="light"` on `<html>` (or on any element, for a
  light island) switches to light. `color-scheme` follows, and the browser's own scrollbars take the
  theme's colours, thin and without arrows (a touch screen keeps its own).
- **Type scale:** `text-2xs` (10.5 px) to `text-4xl` (34 px) for apps, 13 px body; `text-display-sm`,
  `text-display` and `text-display-lg` for marketing headlines. Horizon Sans (semi-expanded; see
  [Fonts](#fonts)) and Lilex for code.
- **Radius:** `rounded-xs` 2 px, `sm` 4 px, `md` 6 px, `lg` 10 px, `xl` 14 px, `2xl` 20 px (`floating` panels).
- **Control heights:** `h-control-xs` 22 px, `sm` 26 px, `md` 30 px, `lg` 40 px, `xl` 52 px (only
  buttons, toggles and floating votes); a navigation entry, which isn't a control, is `h-nav-item`,
  34 px. Under the [touch density](#touch-density) they are 32, 48, 48, 56 and 64 px, and 48 px. `touch-target` (`--spacing-touch-target`) is the side
  of a touch target: 3 rem.
- **Focus rings:** `--focus-ring-width` and `--focus-ring-offset`, 2 px each, `--focus-ring-band`,
  transparent, and the focus lift's `--focus-lift-scale`, 1.05 (see [Focus rings](#focus-rings)).
- **Reserved edges:** `--overlay-inset-top`, `-right`, `-bottom` and `-left`, 0 each: what overlays
  keep clear of the window's edges (see [Reserved edges](#reserved-edges)).
- **Elevation:** `shadow-sm`, `shadow-md`, `shadow-lg`, and `inset-shadow-highlight`, the light
  edge on raised surfaces; each theme has its own.
- **Motion:** `ease-standard`, `ease-emphasized`; `--duration-fast` (0.15 s), `--duration-base`
  (0.2 s), `--duration-page` (0.32 s). Animations, each entrance with its exit: `animate-expand` and
  `animate-collapse` (a section opening to Ark's `--height`, and closing), `animate-fade-in` and
  `-out`, `animate-zoom-in` and `-out`, `animate-slide-in-from-below` and `-from-above` with
  `animate-slide-out-to-below` and `-to-above` (a 0.5 rem slide with a fade, for an element that
  rises or drops into place), `animate-sheet-enter-*` and `-exit-*` (`right`, `left`, `top`,
  `bottom`: a slide from the edge), and `animate-swap-in` and `-out`. The docs' first page plays
  each one. With reduced motion every animation and transition ends at once, except `Spinner`'s
  slow turn.
- **No blur by default.** Overlays (`Dialog`, `AlertDialog`, `Sheet`, `Drawer`, `Popover`, `Menu`,
  `ContextMenu`, `HoverCard`, `HoverCardGroup`, `FloatingPanel`, `CommandPalette`) take `frosted`
  for a translucent, blurred surface.
- **Dense panels:** the `quiet-fields` utility takes the border off every field inside an element until
  it is pointed at or holds the focus, as `PropertyGrid` does.
- **Over a picture:** the `art-caption` utility lays light text over the bottom of a picture, on a
  veil sized by the text, which keeps 4.5:1 over any picture. `veil-rise` lays a veil of the page's
  colour behind a block of the page's own text along a large picture's whole bottom, falling evenly
  to nothing above it. A large title in `fg` at the block's top keeps 3:1, and the lines under it
  4.5:1. Over the worst picture (white in the dark theme, black in the light one) they can go lower:
  the title to 2.6:1 in the dark theme, and the first lines of a long text to 3.7:1 there and 4.3:1
  in the light theme. The picture's element clips the veil and isolates it (`relative isolate
overflow-clip`), with the picture at `-z-2`; `--veil-foot` is the room between the block and the
  picture's bottom, and `--veil-lift` strengthens the veil as if the block were that much higher,
  for small text near its top. `art-shadow` colours a soft shadow under a title there. The
  `floating` utility makes any element a panel of an interface laid over a full-window picture: the
  `frosted` fill, a border, the `2xl` radius and the large shadow. Other utilities win over it, such
  as `rounded-full`. Over a live 3D view, add `backdrop-filter-none`: the blur would be computed
  again at every frame, and the fill alone keeps the text readable.
- Tailwind's default palette and shadows are removed: only these tokens produce colour utilities.
- **Contrast:** every text colour keeps 4.5:1 (WCAG 2.2 AA) on every fill it is drawn on, in both
  themes: the neutral texts on every surface and on `hover`, and `fg`, `fg-2` and `muted` also on
  each status tint, and over any picture on the `frosted` fill; the coloured texts (`primary-strong`
  for the accent: `primary` itself is too light for text in the light theme) on every surface, on
  `hover` and on their own tint; the code
  colours on the current line. `active` (a pressed or current item) carries `fg`, `fg-2` or `muted`
  only, and `faint` never sits on a tint. The one exception is the code editor's selection
  highlights, laid by the user over any text. A test checks each pair.

The tokens have one source, `scripts/tokens/tokens.ts`. When the library is built,
`scripts/tokens/generate.ts` writes the theme CSS (`src/lib/generated/theme.css`) and the
exported values (`src/lib/generated/tokens.ts`), converting each OKLCH value to sRGB hex. Every
OKLCH colour of the library lies inside sRGB (the generator refuses one that doesn't, and a test
checks every colour of the token source and every `oklch()` written in `src/`), so the CSS and its
hex show the same colour on every display.

### Token values as data

`horizon-design/tokens` gives every colour token of each theme in both forms, generated when the
library is built: `tokenValues[theme][token]` is `{ oklch, hex }`, where `oklch` is the value the
theme CSS uses (`oklch(0.165 0.005 285)`) and `hex` the same colour as lowercase sRGB hex
(`#0e0e10`, or `#rrggbbaa` for translucent tokens), converted with CSS Color 4's conversion (colorjs.io, at build time). It is
for the colours needed before any CSS loads, which take no CSS variable and, for Electron, no
OKLCH:

```ts
import { tokenValues } from 'horizon-design/tokens';

new BrowserWindow({ backgroundColor: tokenValues[theme].background.hex });
```

## Theme and motion

```ts
import { theme, slidePage } from 'horizon-design';

theme.mode; // 'system' | 'dark' | 'light': the choice (reactive, read-only: change it with theme.set)
theme.resolved; // 'dark' | 'light': the theme in effect, following the OS while the mode is system (reactive)
theme.set('light'); // saves the mode and crossfades the whole page into it; resolves once the crossfade ends
theme.initialize({ blockContextMenu: true }); // applies the theme, follows the OS, blocks the browser's context menu only when asked; returns the function that stops it
```

The mode is saved in `localStorage` under `THEME_STORAGE_KEY`. Without storage (disabled, or
server rendering) the mode starts as system, and a choice lasts until the page is closed; on the
server, where there is no OS theme, `resolved` is dark. Calling `theme.initialize` again replaces the
listeners of the previous call.

Switching themes crossfades the whole page, and navigating slides the screen in the direction of
travel, both with the View Transitions API in 0.32 s, and neither when the browser has no View
Transitions or the system asks for reduced motion (`prefersReducedMotion()` says whether it does).
Under reduced motion the base styles also end every other transition and animation at once, with
no delay, so content a component animates in (such as `Swap`'s) shows as soon as it changes;
`Spinner` alone keeps turning, slowly, so a wait still shows.
While a page slides, what lies beside it, such as a navigation, still takes clicks. While a theme
crossfades, a click ends the crossfade and is passed to what lies under the pointer; what acts on the
press itself, such as a slider or a text field that takes the focus, needs another.
Mark the element that slides with `data-slide-region`, or with `data-slide-region="alone"` when it
stays while its content changes and scrolls that content itself, inside the window. Then, where the
browser can transition one element alone, what floats over the page too stays drawn over it and takes
clicks, with no `view-transition-name` of its own; put what is `fixed` to the window, such as an
`ActionBar`, outside the element, which holds what is fixed inside it while it slides. Start the slide
from SvelteKit's
`onNavigate`, with the direction that matches the app's layout: `'down'` and `'up'` between the
entries of a vertical navigation, `'forward'` and `'backward'` between those of a horizontal one, or
into a screen opened from another and back:

```ts
onNavigate((navigation) => {
	const direction = order(navigation.to) > order(navigation.from) ? 'down' : 'up';
	return new Promise((resolve) => {
		slidePage(direction, async () => {
			resolve();
			// A failed or cancelled navigation is SvelteKit's to report; the slide just ends.
			await navigation.complete.catch(() => {});
		});
	});
});
```

Switching documents or views inside one window is not a navigation: it switches at once.

## Focus rings

Every ring of the kit shows on keyboard focus only (`:focus-visible`; a text field, which matches
it whenever it has the focus, keeps its ring). `focusRing` holds them as class strings, by kind of
element, so an app's own focusable elements (a link around a logo, a poster card that is a link, a
row it renders itself) draw exactly the kit's rings instead of copying them:

```svelte
<script lang="ts">
	import { cn, focusRing } from 'horizon-design';
</script>

<a href="/" class={cn('rounded-lg', focusRing.control)}><Logo /></a>
```

| Kind        | For                                                         | Ring                                                                                       |
| ----------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `control`   | Buttons, links and other controls                           | A primary ring of `--focus-ring-width`, `--focus-ring-offset` outside the box              |
| `field`     | Text fields, and the frames that hold one                   | The primary border and a soft primary halo, one and a half times `--focus-ring-width` wide |
| `stretched` | A link or button whose `::after` covers a card (its target) | The control ring, drawn around that `::after`                                              |
| `row`       | Rows of lists, trees and menus                              | A primary ring of `--focus-ring-width` inside the row, so a scroller never clips it        |

The option or item the keyboard highlights in an open `Select`, `Combobox`, `Menu` or `ContextMenu`
has the row ring too, though the focus stays on the list or its field. It goes as soon as the
pointer moves over the list, which highlights with a fill alone.

The width and the offset are tokens, `--focus-ring-width` and `--focus-ring-offset`, 2 px each by
default, used by every kind, by the rings the components draw themselves (a checkbox's, a
segment's, a star's, a link box's, a highlighted option's) and by the browser's outline on any
other focused element. They are in px, so a raised root font size leaves them as they are: an app
raises them where it needs a ring seen from further away, in both themes alike:

```css
@media (width >= 120rem) {
	:root {
		--focus-ring-width: 4px;
		--focus-ring-offset: 3px;
	}
}
```

Over a picture, `--focus-ring-band: var(--background)` on the element that holds it gives the control
and stretched rings under it a band of the page's colour outside them, as the one inside, so they
show over any picture. `GameHero` and `GameCard` do it.

The focus lift is off unless the app turns it on, such as on a TV: with `data-focus-lift` on
`<html>`, or on any element for its subtree, a focused control (`focusRing.control`, and the
controls with their own ring) and a focused card (`GameCard`, `ThumbCard`, `AssetCard`, a
`LinkBox`) take `--focus-lift-scale` (1.05 by default) as their CSS `scale`, and grow over their
neighbours; `focus-lift:` is the Tailwind variant of an element under it. Without the attribute
the kit sets no `scale` on focus, so a component's own (a swatch's zoom under the pointer) stays.

A card's look under the pointer (`GameCard`'s lift, `ThumbCard`'s border and title
colour) shows under the keyboard's focus too.

## Touch density

`data-density="touch"` on `<html>`, or on any element for its subtree, makes every interactive
element of the general kit, and of the editor kit's fields and panels (`AssetPreview`,
`ConsolePanel`, `CurveEditor`, `GradientEditor`, `PropertyGrid`, `ThumbnailGrid`, `Timeline`,
`Vector3Input`), a target of at least 48 × 48 CSS px (3 rem), for fingers, TV remotes and game
controllers. Without it, nothing changes.

- The control heights grow (`sm` and `md` to 48 px, `lg` to 56 px, `xl` to 64 px, `xs` to 32 px), and so does
  a navigation entry (48 px): buttons, fields, segmented controls and sidebar entries are drawn
  taller.
- A control that keeps a smaller look keeps it, and its **hit area** grows to 48 px instead: an
  `xs` button, a checkbox, a radio, a switch, a star, a swatch, a tag, a calendar cell, a
  carousel's arrow, a field's own button, a link right in a `GameCard`'s `meta` line. Its label, when it has one, is part of its target, and a
  checkbox, radio or switch row is 48 px tall. Its focus ring stays around what is drawn, not
  around the hit area.
- Rows grow to 48 px: menu, select, combobox and listbox options, `Item`, `Collapsible`'s
  trigger, `VirtualTree`'s, `CommandPalette`'s, `ConsolePanel`'s and `Timeline`'s rows (whatever
  `itemHeight` says), a `ThumbnailGrid`'s lines as a list, and `PropertyGrid`'s lines.
- Some components lay themselves out for touch: `NumberInput`'s buttons sit side by side, each
  48 px wide, in a field at least 10 rem wide; a `ButtonGroup`'s buttons are more than 48 px
  along the group; a collapsed `Sidebar` is wide enough for 48 px entries; `RatingGroup`'s stars
  and `ColorPicker`'s swatches and sliders are spaced so their hit areas don't overlap;
  `Calendar` and `DatePicker` cells are 48 px, `DatePicker`'s narrower on a phone too narrow for
  seven (about 45 px wide in 360 px), as `Calendar`'s are where the app limits its width; a `SegmentGroup`'s segments and a `ToggleGroup`'s
  items are at least 48 px wide, and 48 px high in a column; `ThemeSwitch`'s buttons are 48 px
  (three 48 px targets side by side can't fit in its usual width). A press on an `Input`'s or a
  `NumberInput`'s frame, around the text, focuses the text, at any density.

The density is a CSS switch: set it once, from where the app learns the input in use, such as
media queries:

```ts
const coarse = matchMedia('(pointer: coarse), (width >= 120rem)');
const apply = () => {
	if (coarse.matches) document.documentElement.dataset.density = 'touch';
	else delete document.documentElement.dataset.density;
};
apply();
coarse.addEventListener('change', apply);
```

The density on one element applies to that element too, so a single control can take it, such as a
`Switch` shown alone where the rest of the page keeps the default density:
`<Switch data-density="touch" aria-label="Sound" />`. Every component that passes its other
attributes to its root takes it this way (`Switch`, `Checkbox`, `RadioGroup`, `ThemeSwitch`,
`Button`, `IconButton`…).

An app's own elements follow it with three tools of the stylesheet:

- **`hit-area`**, a class: under the touch density it centres an empty `::before` of at least a
  touch target each way on the element, which the pointer hits as the element, and makes the
  element `relative` unless it is already positioned. It can't go on an element that clips its
  overflow (`overflow-hidden`, `truncate`; put those on a child) or uses its own `::before`.
- **`touch:`**, a Tailwind variant for an element under the touch density.
- **`touch-target`**, the side of a touch target as a spacing value (`--spacing-touch-target`:
  3 rem): `touch:min-h-touch-target`.

A hit area reaches past the element's box, up to 8 px each way for a 32 px control and 16 px for
a 16 px one, and the later of two overlapping hit areas wins a press: give small controls that room
from their neighbours.

## Hover and focus

On a TV there is no pointer, so the kit reveals nothing on hover alone: everything shown on hover
also shows on keyboard focus (a toast's close button while the toast holds the focus, a split
handle's line, a card's lift and its title's colour), a component whose only label is a tooltip
(`IconButton`, `IconToggle`, a collapsed `Sidebar`'s entries, the icon-only triggers) opens it on
keyboard focus, and `HoverCard` and `HoverCardGroup` open on keyboard focus too, after a delay of
their own (`focusOpenDelay`) that lets a remote cross a grid of cards without opening each. None of
them opens on the focus a click or a tap gives (`:focus-visible` doesn't match it). A test checks
every component's classes for a hover-only reveal.

## Scaling for TV

Raising the root font size is the supported way to make the whole kit larger, such as for a TV
read from three metres: every size of the theme is in `rem`, so text, spacing, radii, control
heights, icons drawn at a Tailwind size (`size-4`) and the touch density's targets follow it.

```css
@media (width >= 120rem) {
	html {
		font-size: 200%;
	}
}
```

What doesn't follow it, being in px:

- Borders and hairlines (1 px), the focus rings' width and offset (raise the [ring
  tokens](#focus-rings) yourself) and the elevation shadows.
- The rows of `VirtualList`, `VirtualTree`, `CommandPalette`, `ConsolePanel` and `Timeline`
  (`itemHeight`, in px, as a virtual list places rows by it; under the touch density they are at
  least 3 rem), and `VirtualTree`'s indent.
- The lines `CurveEditor` draws.
- Sizes given as numbers of pixels: `Switch`'s track, thumb and icons,
  `Checkbox`'s check, `AngleSlider`, `CircularProgress`, `Ring` and `QrCode`'s `size` and
  thickness.
- `ImageCropper`'s handles.

## Reserved edges

An app may keep a margin around its whole interface, such as on a TV that crops the picture's
edges. Four custom properties tell the kit how much of the window to keep clear, each edge on its
own, in any length unit; they are 0 unless the app sets them on `:root`. A percentage isn't a length
and counts as 0: write `vh` or `vw` for a share of the window.

```css
:root {
	--overlay-inset-top: 2vh;
	--overlay-inset-right: 3vw;
	--overlay-inset-bottom: 4vh;
	--overlay-inset-left: 3vw;
}
```

The kit keeps controls and text inside these edges.

- `Select`, `Combobox`, `DatePicker`, `ColorPicker`, `Menu`, `ContextMenu`, `Popover`, `HoverCard`,
  `HoverCardGroup` and the tooltips flip, shift and take their available height and width from what
  is left, their `overflowPadding` (8 px unless `positioning` sets it) kept inside the edges. A
  change shows as the overlay is next placed: as it opens, as the page scrolls or as the window
  changes size.
- `Dialog`, `AlertDialog`, `CommandPalette` and a `Tour`'s dialog steps are centred in what is left.
  Their scrim still covers the window.
- `Sheet` and `Drawer` slide from the window's edge. Their surfaces and footer bands reach the
  edge, with their contents and close buttons inside the insets. A side panel grows by its
  side's inset so the space for content stays the same.
- `Toaster`, `Float` and `ActionBar` add them to their own distance from the edges.

What doesn't follow them: a `Tour`'s step anchored to its target, whose placement Ark doesn't let
the kit set; `FloatingPanel`, which the user moves (Ark's `getBoundaryEl` keeps it inside an
element); and `Sidebar` and `BottomNavigation`, which are part of the app's own layout.

## Text

Components hold no interface text of their own: every label, placeholder and accessible name is a
prop (`closeLabel`, `labels`, `emptyText`…) or a snippet, so apps pass their i18n messages; the
texts a component can't do without are required props. Numbers and dates arrive formatted
(`PlayerCount`'s `count`, `CircularProgress`'s `valueText`, a notification's `time`).

Ark UI components whose parts Ark names in English take Ark's `translations` prop, so the app
gives those names translated. It is required by `Calendar`, `Carousel`, `Clipboard`, `Combobox`,
`DatePicker`, `Editable`, `ImageCropper`, `NumberInput` (`incrementLabel`, `decrementLabel`,
`roleDescription`), `Pagination` (`rootLabel`, `prevTriggerLabel`, `nextTriggerLabel`,
`itemLabel`), `PinInput` (`inputLabel`) and `RatingGroup` (`ratingValueText`, `roleDescription`),
each with the keys it shows; `Calendar`, `Carousel` and `DatePicker` add the roles their parts are
announced as (`tableRoleDescription`; `roleDescription` and `slideRoleDescription`;
`contentRoleDescription` and `tableRoleDescription`), and `Calendar` and `DatePicker` the text of
a span of years, the year view's decade (`visibleRange(start, end)`). The other Ark components take props of their own instead: `Tour`'s
`closeLabel` and `progressText`, `Marquee`'s `label` and `roleDescription`, `SignaturePad`'s
`label`, `roleDescription` and `clearLabel`, `FileUpload`'s `prompt` and `hint`, `VirtualTree`'s `label` and `rename.label`, `FileTree`'s `label`, `HierarchyView`'s `label` and `renameLabel` and the
`closeLabel` of `Toaster`, `ToastItem` and `FloatingPanel` replace the names Ark gives in English,
and `ColorPicker`'s `labels` (each control, the area's role, the values its area and sliders
announce and its copy buttons) and `Timer`'s `labels` (its buttons) name the controls Ark leaves unnamed.
`AngleSlider`'s `valueText` formats the angle it shows and announces.

`HorizonLayout` takes horizon-layout's `translations` (`resizePane`, `floatingPanel`, `tabList`)
required and complete, where horizon-layout itself would fill in English for a key left out, and
its `formatRatio` required, where horizon-layout would write a split's ratio in English ("40.00%"):
`new Intl.NumberFormat(locale, { style: 'percent' }).format` writes it in the app's language.

## Text selection

Like a desktop app's, interface text isn't selectable: the base styles set `user-select: none` on
`<body>`. The base styles turn selection back on in what the user types (`<input>`, `<textarea>`,
editable `contenteditable` elements, so `Input`, `Textarea`, `Editable`, `PinInput`,
`NumberInput`, `Clipboard`'s value and the other fields), and the components that show text to
read or to copy turn it on with `select-text`: `Prose` and `ColorPicker`'s list of values.

Anywhere else that needs it, opt in with Tailwind's `select-text` class on the element:
documentation and other reading text, code (a Monaco editor's host element, a code block), and
values a user copies (an id, a link to share). Elements a pointer drags (`Slider`, `ScrollArea`'s
scroll bar, the `Splitter` handles, the `ImageCropper` image, the layout's tabs) keep
`select-none`, so a drag never selects text even inside a selectable region.

```svelte
<pre class="select-text"><code>{source}</code></pre>
```

## Icons

Icons are the [Mingcute](https://www.mingcute.com) set, through
[unplugin-icons](https://github.com/unplugin/unplugin-icons), and nothing else: no inline `<svg>`
markup in a component. Any other graphic (a logo, an illustration, example art) is a file (an
`.svg` or an image) referenced by its path. The library's components follow the same rule, and
import their icons as `~icons/mingcute/<name>`, which the app's build resolves. An app sets it up
once:

```sh
pnpm add -D unplugin-icons @iconify-json/mingcute
```

```ts
// vite.config.ts
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import Icons from 'unplugin-icons/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit(), Icons({ compiler: 'svelte' })]
});
```

```jsonc
// tsconfig.json: the types of the `~icons/*` imports. A SvelteKit app keeps `$app/types`, which
// its `$app/tsconfig` sets and `types` replaces.
{
	"extends": "$app/tsconfig",
	"compilerOptions": { "types": ["$app/types", "unplugin-icons/types/svelte"] }
}
```

Then import an icon as a component; it takes the `class` of its size and colour and inherits
`currentColor`:

```svelte
<script lang="ts">
	import SearchIcon from '~icons/mingcute/search-line';
</script>

<SearchIcon class="size-4 text-muted" aria-hidden="true" />
```

Browse the set's names on [mingcute.com](https://www.mingcute.com) (`-line` and `-fill`
variants).

## Components

A small component whose natural size is its content's (`SegmentGroup`, `ToggleGroup`, `VoteButtons`,
`ThemeSwitch`, `Badge`, `Announcement`, `PlayerCount`, `Kbd` and `CircularProgress`) keeps that size
in any layout: a flex column or a grid, which stretches its items by default, doesn't widen it. To
stretch one, give it `class="w-full"`. A `Button`, a `Toggle` and a `NavLink` follow their layout
instead, so the buttons of a stacked form or the links of a column are all as wide as it; give one
`class="w-fit"` to keep it as wide as its text.

### Actions

| Component                                                                     | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`ActionBar`](https://play-horizon.github.io/horizon-design/action-bar)       | A floating bar of actions at the bottom of the window, for the current selection, inside the window's width and above its safe area: a `toolbar` named by `label`, required. `ToolbarSeparator` divides its groups; a selection text in a `min-w-0 truncate` span is cut short when room runs out. It is one stop of the Tab order, and the arrow keys, Home and End move between its actions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| [`Button`](https://play-horizon.github.io/horizon-design/button)              | A button: `variant` sets its look (`art` for an action over game art, such as a game page's Back) and `size` its height, xs to xl; it shows text, with optional icons (an icon-only button is an `IconButton`), never wider than its container, which cuts a long text short; `loading` shows a spinner over its hidden content, at the same width, and turns it off as a disabled `IconButton` (`aria-disabled`), so it keeps the focus while its presses do nothing. `buttonVariants` gives its classes to other elements, such as an overlay's trigger.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| [`ButtonGroup`](https://play-horizon.github.io/horizon-design/button-group)   | Groups buttons into one connected row or column (`orientation`); a column's buttons all take the widest one's width.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [`Clipboard`](https://play-horizon.github.io/horizon-design/clipboard)        | Copies `value` to the clipboard, showing it in a read-only text field (a long value scrolls) named by `label`, required (`hideLabel` keeps it for assistive technology only), with a copy button that confirms the copy (Ark Clipboard); Ark `translations` (`triggerLabel`), required, name the button, as its accessible name and its tooltip.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| [`IconButton`](https://play-horizon.github.io/horizon-design/icon-button)     | An icon-only button with a tooltip that names it: `label`, required, is both the tooltip's text and the button's accessible name; `variant` as `Button`'s, `size` its square size; `side` places the tooltip, and `positioning` takes Ark's positioning options over the kit's, as `Tooltip`'s does (its `placement` wins over `side`); `disabled` turns it off while it stays focusable (`aria-disabled`), so its tooltip still names it. Every icon-only button should be one; an icon-only trigger an overlay renders itself takes its classes, `iconButtonVariants`, and carries a `Tooltip` with the same name. As another component's part (its `asChild`), it keeps the `id` and `data-slot` it receives.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| [`IconToggle`](https://play-horizon.github.io/horizon-design/icon-toggle)     | An icon-only toggle, such as a toolbar's Bold (Ark Toggle), with a tooltip that names it: `label`, required, is both the tooltip's text and the toggle's accessible name, and `pressed` binds its state. `variant` and `size` are `Toggle`'s, on a square, as is its pressed look; `side` places the tooltip, and `disabled` turns it off while it stays focusable (`aria-disabled`), so its tooltip still names it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [`SegmentGroup`](https://play-horizon.github.io/horizon-design/segment-group) | A segmented control (Ark SegmentGroup): the `default` variant raises the chosen segment on a sunken track, such as a view switch; `solid` fills the chosen segment in the text's colour on a softer track, its segments all as wide as the widest, for the main choice of a page; `underline` draws a bar under the chosen label, for the views of a page (the app renders the view of `value`). The segment or bar slides to the choice; `size` sets a row's height (a control's, 26 to 40 px), or a column segment's (less the track's inset), with the segments 3 px inside its border (4 px at `lg`) and their corners concentric with its own; it is a row, or with `orientation="vertical"` a column, as `aria-orientation` says; `value` binds it, and an `aria-label` names the group. Each item has a `label`, required, an `icon` before it, and can be `disabled`; an `iconOnly` item shows its icon alone, with `label` as its tooltip and accessible name. `itemEnd` draws something small after an item's label or icon (an `AvatarStack`, a `Badge`), out of its accessible name. With `onItemClose`, for the `underline` variant as a row of tabs, each item has a close button, named by `itemCloseLabel`, and a middle click on the item closes it too: the app removes it. For several choices, use `ToggleGroup`. |
| [`Swap`](https://play-horizon.github.io/horizon-design/swap)                  | Swaps between two contents with an animation, such as a play and a pause icon (Ark Swap): `on` while `swap` is true, `off` while it is false.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| [`Toggle`](https://play-horizon.github.io/horizon-design/toggle)              | A button with text that stays pressed or not (Ark Toggle), such as a filter; `pressed` binds its state. `variant` (`default`, `ghost`, `art`) and `size` (xs to xl) are `Button`'s; pressed, it takes `Button`'s `tint` (the primary tint and text), its border in the full colour under the pointer. An icon-only toggle is an `IconToggle`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| [`ToggleGroup`](https://play-horizon.github.io/horizon-design/toggle-group)   | A row of toggles of which several can be pressed at once (Ark ToggleGroup), such as a text's bold, italic and underline, each pressed item raised on a sunken track; for one choice, use `SegmentGroup`. `value` binds the pressed items and an `aria-label` names the group; it is a row, which Left and Right move along, or with `orientation="vertical"` a column, which Up and Down move along. Each item has a `label`, required, an `icon` before it, and can be `disabled`; an `iconOnly` item shows its icon alone, with `label` as its tooltip and accessible name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| [`Toolbar`](https://play-horizon.github.io/horizon-design/toolbar)            | A row or a column (`orientation`) of tools, a `toolbar` named by `label`, required; `floating` draws it as a capsule over a picture, a map or a live view, and `ToolbarSeparator` divides its groups. A row wraps when it runs out of room. It is one stop of the Tab order, and the arrow keys along it, Home and End move between its tools.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| [`VoteButtons`](https://play-horizon.github.io/horizon-design/vote-buttons)   | Up and down votes, side by side on a segmented track, each with its count (`upCount`, `downCount`, formatted); `vote` binds the account's vote, and `labels` names the group and the buttons, each also in its tooltip. The track is sunken and the vote raised on it, as on every segmented track; `variant="floating"` is a frosted pill for a page over a picture, as high as an `xl` button, the vote in the accent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

### Forms

| Component                                                                       | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`AngleSlider`](https://play-horizon.github.io/horizon-design/angle-slider)     | A circular control that picks an angle in degrees from 0 to 359, 0 at the top and clockwise (Ark AngleSlider), drawn by `variant` as a `dial` (a disc and its needle, the angle under it) or a `ring` that fills up to its thumb (`thickness`; the angle in its centre where it fits); `label`, required, is its accessible name, `valueText`, required, formats the angle shown and announced (such as `45°`), and `value` binds the angle; a press turns it to the pointer, and ArrowUp and ArrowRight raise it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| [`Calendar`](https://play-horizon.github.io/horizon-design/calendar)            | A month calendar to pick a date or a range, inline (Ark DatePicker without its field); Ark `translations`, required, name it, its days and its controls (the arrows show theirs in a tooltip), and give the roles of its tables and the text of the year view's decade (`visibleRange`). The day view always shows six weeks, the month and year views keep its size, and a range is filled between its ends.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| [`Checkbox`](https://play-horizon.github.io/horizon-design/checkbox)            | A checkbox with its label (Ark Checkbox), named by the `label` text, `children` or, for a box shown alone, an `aria-label` (one of them is required); `checked` binds true, false or indeterminate (a bar as thick as the check). The label is in the regular weight of an option, and an unchecked box's border turns stronger under the pointer.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| [`ColorPicker`](https://play-horizon.github.io/horizon-design/color-picker)     | Picks a colour: a hex field and a swatch trigger opening an area, hue and alpha sliders and fields (Ark ColorPicker). The hex fields show 8 digits (`FF` alpha if opaque) and take 3, 4, 6 or 8; `opacity={false}`, for a colour whose opacity means nothing, leaves out the alpha slider and field, writes colours without their alpha (6 digits) and keeps every one opaque; `formats` (`hexa`, `rgba`, `hsla`, `hsba`; the first three by default) writes the colour under the controls, each value in a `Clipboard` that copies it; `size` sets the height of the hex field and its trigger (26, 30 or 40 px); `swatches`, 24 px presets that wrap, the chosen one ringed in the text colour and pressed, none by default. `value` binds the colour (from `parseColor`), `label`, which `hideLabel` keeps for assistive technology only, names the hex fields and the trigger, before their own names, and `labels`, required, names every control (the trigger and each swatch also in its tooltip, the copy buttons too), the list of formats, the area's role and the rounded values the area and sliders announce. `onValueChange` reports every change as it happens and `onValueChangeEnd` each finished one, once. |
| [`Combobox`](https://play-horizon.github.io/horizon-design/combobox)            | A text field that filters a list of options to choose from (Ark Combobox), the list zooming in from the field; `label`, required, names the field, `emptyText`, required, shows when none matches, and Ark `translations` (`triggerLabel`), required, name its open button (also its tooltip); `openOnClick` opens the options as soon as the field is pressed, ready for typing; Ark announces the options found to screen readers only when `translations` gives the messages (`resultsCount`, `noResults`, `loading`), and on Apple devices the highlighted option, by its label alone or in the text `translations` gives (`highlightedItem`, from the option's `label` and whether it is `selected`). `size` sets its height (26, 30 or 40 px).                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| [`DatePicker`](https://play-horizon.github.io/horizon-design/date-picker)       | A date field with a calendar popover (Ark DatePicker); `label`, required, names the field, `value` binds the chosen dates, `placeholder`, required, shows while none is chosen, and Ark `translations`, required, name its controls (the icon buttons show theirs in a tooltip) and the roles of its popover and tables; its calendar is `Calendar`'s, and `openOnClick` opens it as soon as the field is pressed. `size` sets the field's height (26, 30 or 40 px) and its calendar button's (22, 26 or 30 px).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| [`Editable`](https://play-horizon.github.io/horizon-design/editable)            | Text that turns into a field when edited, then back (Ark Editable); `value` binds the text, and Ark `translations` (`input`, `edit`), required, name the field (when there is no `label`, which names it otherwise) and the text. When an edit ends by Enter or Escape, focus returns to the text. A read-only or disabled text shows no hover look and no text cursor. `size` sets the height (26, 30 or 40 px) of the field and of the text, which share it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| [`FacetedSearch`](https://play-horizon.github.io/horizon-design/faceted-search) | Search with facets: a search field and an optional sort at the top, the facets in a column at the side (each a group of checkboxes, with optional counts), and the results, which the app renders in `children`; below 40 rem of its own width (a container query), the facets go above the results. `query`, `selected` and `sort` bind, `onChange` reports each change, and `searchLabel`, `sortLabel` and `clearLabel` are required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| [`Field`](https://play-horizon.github.io/horizon-design/field)                  | A form field: its label, the control, a help text and an error message (`label`, `helperText`, `errorText`), wired together for assistive technology (Ark Field). Ark's `required` marks the label (`requiredIndicator`, an asterisk unless given) and `disabled` dims it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| [`FileUpload`](https://play-horizon.github.io/horizon-design/file-upload)       | A dropzone that takes files by drop or by browsing (Ark FileUpload); `prompt`, required, is its text and `hint` a second line, which together name it; a `disabled` dropzone is dimmed. Under it, the files it holds: an accepted one by its name and size, a rejected one by its name and why, in the danger colour (`errorText(error)`, required, from Ark's error code), each with a remove button named by `removeLabel(file)`, required, also its tooltip.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| [`Hint`](https://play-horizon.github.io/horizon-design/hint)                    | A short help text under a field, which the field's `aria-describedby` points at through the hint's `id`; inside a `Field`, its `helperText` takes its place.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [`ImageCropper`](https://play-horizon.github.io/horizon-design/image-cropper)   | Crops an image (`src`) to a frame that can be moved and resized (Ark ImageCropper), for avatars and thumbnails; Ark `translations`, all required, name and describe it for assistive technology.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| [`Input`](https://play-horizon.github.io/horizon-design/input)                  | A text input on a sunken field, with optional icons or controls at its start and end (`start`, `end`); `value` binds its text, `invalid` marks it invalid and `size` sets its height (26, 30 or 40 px). Inside a `Field`, it takes the field's label, description and error. `fieldVariants` gives the classes every field of the kit shares (the field recipe) to other elements.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| [`InputGroup`](https://play-horizon.github.io/horizon-design/input-group)       | An `Input` with `InputAddon`s (text or an icon, such as `https://`) attached to its sides, joined into one field; `size` sizes the input and the addons together. The group acts as one field: the pointer strengthens every part's border, and the input's focus turns them primary with one ring round the group.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| [`Listbox`](https://play-horizon.github.io/horizon-design/listbox)              | A list of options to choose one or several from (Ark Listbox), a sunken, bordered box in the page; `label`, required, names it, and `value` binds the chosen options, tinted primary beside their check. An option with `disabled` can't be chosen, an option's `icon` shows before its label, and Ark's horizontal `orientation` lays the options out in a row. With `iconOnly`, every option shows its icon alone, its `label`, required, as its name and tooltip.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| [`NativeSelect`](https://play-horizon.github.io/horizon-design/native-select)   | The browser's own select, drawn as the other fields; `value` binds the chosen option, `size` sets its height (26, 30 or 40 px), a `<label for>` or an `aria-label` names it, and `aria-invalid` turns its border danger. Like a text field, it keeps its focus ring whenever it has the focus (Chromium's ring after a click included).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| [`NumberInput`](https://play-horizon.github.io/horizon-design/number-input)     | A number field with increment and decrement buttons (Ark NumberInput); `value` binds the field's text, and `translations` (`incrementLabel`, `decrementLabel`, `roleDescription`), required, name the buttons, shown as their tooltips too, and the field's role. `size` sets its height (26, 30 or 40 px), `children` (a hint) shows under the field, and Ark's `invalid` turns the border danger. `onValueCommit` reports the value as the focus leaves, on Enter and at the end of a touch on a step button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| [`PinInput`](https://play-horizon.github.io/horizon-design/pin-input)           | A row of `count` one-character fields for a code, such as the sign-up code (Ark PinInput); `value` binds the characters, Ark `translations.inputLabel` names each field, `groupSize` parts the fields into groups with a short line between them (4 for a code written `K7M2-9QXA`, which can be pasted as it is), `children` (a hint) shows under the fields and describes them, and Ark's `invalid` turns the borders danger. A whole code pasted replaces the one typed. Each field is a 40 px square drawn as the other fields, narrower in a row with less room, its text `text-md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| [`RadioGroup`](https://play-horizon.github.io/horizon-design/radio-group)       | A group of radio buttons to choose one option (Ark RadioGroup), from `items` or Ark's `RadioGroup.Item` parts; `value` binds the chosen option, and `label` or, without one, an `aria-label`, required, names the group. Under the pointer, an unchosen circle's border turns stronger. Ark's `orientation="horizontal"` lays the options out in a row, and `invalid` turns the circles danger.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| [`RatingGroup`](https://play-horizon.github.io/horizon-design/rating-group)     | A row of `count` stars to give a rating (Ark RatingGroup); `value` binds the rating, `label`, required, names the group, and `translations` (`ratingValueText`, `roleDescription`), required, name each star and its role. With Ark's `allowHalf`, a half rating fills half a star.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| [`Select`](https://play-horizon.github.io/horizon-design/select)                | A select field with a dropdown list of options (Ark Select), zooming in from the field; `value` binds the chosen values, `label`, required, names the field (`hideLabel` keeps it for assistive technology only), `description` is a help text under it, `placeholder` shows while none is chosen, and `size` sets its height (26, 30 or 40 px). The chosen options are tinted primary beside their check, and `itemEnd` draws something small at the end of an option's row (an `AvatarStack`, a `Badge`), out of its accessible name and of the field. Ark's `invalid` turns its border danger.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| [`SignaturePad`](https://play-horizon.github.io/horizon-design/signature-pad)   | A pad to draw a signature or a sketch (Ark SignaturePad), with a clear button (a `Button` of size `sm`), off while nothing is drawn or the pad is read-only; `label`, `roleDescription` and `clearLabel`, required, name the pad, its role and the button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| [`Slider`](https://play-horizon.github.io/horizon-design/slider)                | A slider to pick a value, or a range with one thumb per value (Ark Slider); `value` binds the values, `label`, required, names the thumbs (`hideLabel` keeps it for assistive technology only), `description` is a help text under the track, and Ark's `orientation="vertical"` stands it up.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| [`Switch`](https://play-horizon.github.io/horizon-design/switch)                | An on/off switch with its label (Ark Switch), named by the `label` text, `children` or, for a switch shown alone, an `aria-label` (one of them is required), with a help text under it, `description`; `checked` binds its state. The label is in the regular weight of an option. `checkedContent` and `uncheckedContent` put an icon on the thumb, sized and centred by the switch; the thumb travels with the same gap at both ends at every `size`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| [`TagPicker`](https://play-horizon.github.io/horizon-design/tag-picker)         | Chooses tags from a fixed list, never free text: every tag is a toggle chip, the chosen ones shown by their colour only. `value` binds the chosen ids, in the order chosen, `max` caps how many, and `label`, required, names the group.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| [`Textarea`](https://play-horizon.github.io/horizon-design/textarea)            | A multi-line text field on a sunken field; `value` binds its text, and `invalid` (or an invalid `Field`) turns it danger. Inside a `Field`, it takes the field's label, description and error.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

### Display

| Component                                                                    | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`Announcement`](https://play-horizon.github.io/horizon-design/announcement) | A small pill that announces something new: its text (`children`), with an icon or a tag before it (`start`) and an arrow after it (`end`); it stays on one line, a long text cut short with an ellipsis.                                                                                                                                                                                                                                                                                                     |
| [`AspectRatio`](https://play-horizon.github.io/horizon-design/aspect-ratio)  | Keeps its content at a fixed width-to-height ratio (`ratio`, such as `16 / 9`), clipping what overflows it.                                                                                                                                                                                                                                                                                                                                                                                                  |
| [`AssetCard`](https://play-horizon.github.io/horizon-design/asset-card)      | An asset in a list (a store's listing, an entry of a user's or a game's assets): its square thumbnail, its `name`, then its `kind` and a `meta` line (votes, the rig profile, whose links and controls stay their own) in muted text and `actions` (an Add button). It is a link with `href`, a button with `onclick`, a toggle pressed while `selected` with `selectable` (for pickers), and a plain display with none of them. `name` and `kind`, translated, are required.                                |
| [`Avatar`](https://play-horizon.github.io/horizon-design/avatar)             | A person's avatar: their image, or their initials (`fallback`) on a coloured disc while it loads or when there is none, the same size either way. The disc's colour is `tone`, or one picked from `personId` (a stable id), one of the two required. `alt`, the person's name, names it; without it, it is decorative.                                                                                                                                                                                       |
| [`AvatarStack`](https://play-horizon.github.io/horizon-design/avatar-stack)  | A row of overlapping avatars, such as who is editing a game now: up to `max` people (at least one), each coloured from their `id` and named in a tooltip, then a chip whose text `overflowText` gives; `label`, required, names the group.                                                                                                                                                                                                                                                                   |
| [`Badge`](https://play-horizon.github.io/horizon-design/badge)               | A small label for state the user must notice (a status, an unread or error count, a restriction badge; metadata such as tags is muted text instead); `variant` sets its colour (a warning's text is the text colour, its icon yellow), `size` its height and `icon` an icon before the text; never wider than what holds it, it cuts a long text short with an ellipsis.                                                                                                                                     |
| [`Card`](https://play-horizon.github.io/horizon-design/card)                 | A surface that groups related content: an optional title and description, the content, and an optional footer. The title is a heading of `headingLevel` (3 by default, 2 right under the page's title).                                                                                                                                                                                                                                                                                                      |
| [`Carousel`](https://play-horizon.github.io/horizon-design/carousel)         | A horizontal slideshow of `slides` with previous and next controls and indicators (Ark Carousel); `label`, required, names it, and Ark `translations`, required, name the slides and the controls and the roles of the carousel and its slides. The arrows and dots show their names in tooltips; each dot is a 24 px target. Under reduced motion they change the slide at once.                                                                                                                            |
| [`DataList`](https://play-horizon.github.io/horizon-design/data-list)        | A list of label and value pairs (`items`), such as the details of a game: the values line up in one column, and long text wraps.                                                                                                                                                                                                                                                                                                                                                                             |
| [`Frame`](https://play-horizon.github.io/horizon-design/frame)               | A window-like frame around content, such as a code sample or a screenshot; with a `title`, a title bar shows it, with three window controls at its end. The content scrolls in a `ScrollArea`, a region named by `label` or else by `title`, so a frame without a title takes a `label`.                                                                                                                                                                                                                     |
| [`GameCard`](https://play-horizon.github.io/horizon-design/game-card)        | A game in a list: its 16:9 thumbnail (a game icon without one), with its name over the bottom, readable over any picture, a `meta` line under it, an `icon` beside it, and an `end` at its right (a count, or a control such as Play); `overlay` and `corner` draw at the top left and right. A link with `href`, a button with `onclick`, either covering the whole card, but for the links and controls drawn on it; a plain display with neither. `current` rings the card of the game the page is about. |
| [`GameHero`](https://play-horizon.github.io/horizon-design/game-hero)        | The top of a page about a game, as tall as its `class` makes it: the thumbnail over its whole width, and at its bottom left the name (a link with `href`), a `byline`, the `tags` and what the page adds (the description, Play), on a veil of the page's colour that rises from the bottom and keeps them readable over any picture; an `aside` at its bottom right, under them when room runs out, and a `top` slot at its top left (Back).                                                                |
| [`Item`](https://play-horizon.github.io/horizon-design/item)                 | A row of a list, laying out what it is given (media, a title, a description, actions) in a line: a link with `href`, a button with `onclick` (its content then holds no other control), a plain row with neither. Its children shrink (`min-w-0`) and a long word wraps, so nothing runs out of the row.                                                                                                                                                                                                     |
| [`Kbd`](https://play-horizon.github.io/horizon-design/kbd)                   | A keyboard key or shortcut, such as `Ctrl K`, drawn as a raised key. With `command` (its names, translated), the platform's command key: ⌘ on Apple's platforms, Ctrl elsewhere, from the user agent once mounted, without changing size. `isApplePlatform` tells the app which key its shortcuts use.                                                                                                                                                                                                       |
| [`Marquee`](https://play-horizon.github.io/horizon-design/marquee)           | Content (`MarqueeItem`s) that scrolls continuously, pausing while hovered or focused (the region itself takes the keyboard focus) and still under reduced motion (Ark Marquee); `label` and `roleDescription`, required, name the region and its role.                                                                                                                                                                                                                                                       |
| [`PlayerCount`](https://play-horizon.github.io/horizon-design/player-count)  | How many people are playing a game now: a live dot and the count. `count` (formatted) and `label` (`playing now`) are required; `variant` is `inline`, which wraps a long label, or an `overlay` label on game art.                                                                                                                                                                                                                                                                                          |
| [`Prose`](https://play-horizon.github.io/horizon-design/prose)               | Typography for long-form text, such as rendered Markdown, nested lists and code blocks included; its text is selectable.                                                                                                                                                                                                                                                                                                                                                                                     |
| [`QrCode`](https://play-horizon.github.io/horizon-design/qr-code)            | A QR code of `value` on the fixed `paper` background, so scanners read it in both themes, with a quiet zone of 4 modules at every size (Ark QrCode); `label`, required, names the image.                                                                                                                                                                                                                                                                                                                     |
| [`ScrollArea`](https://play-horizon.github.io/horizon-design/scroll-area)    | A scrolling region with thin, themed scrollbars, vertical and horizontal, each shown only while the content overflows that way and kept 8 px from the region's ends (Ark ScrollArea); the region needs a height and a `label`, required, which names it, and takes the keyboard focus while it scrolls, so the arrow keys scroll it.                                                                                                                                                                         |
| [`Separator`](https://play-horizon.github.io/horizon-design/separator)       | A horizontal or vertical divider, hidden from assistive technology unless `decorative` is false; a vertical one stretches to the height of the flex or grid row it sits in.                                                                                                                                                                                                                                                                                                                                  |
| [`Shelf`](https://play-horizon.github.io/horizon-design/shelf)               | A row of cards that scrolls sideways under its `heading`, each card an `<li>` with a width of its own; previous and next buttons, named by `labels`, required, move it by the cards in view, and are there only while the cards don't all fit. It runs `--shelf-bleed` (8 px) past its box on both sides: set it to the page's padding for cards that scroll to the page's edges.                                                                                                                            |
| [`Status`](https://play-horizon.github.io/horizon-design/status)             | A small dot that shows a status: online (or running), away, busy (or failing) or offline, with a soft ring in its colour; `label` names it, and without it the dot is decorative.                                                                                                                                                                                                                                                                                                                            |
| [`Table`](https://play-horizon.github.io/horizon-design/table)               | A data table from `columns` and `rows`: a column shows each row's field named by its `key`, or renders its `cell` snippet with the row; `rowKey`, required, gives each row's stable key.                                                                                                                                                                                                                                                                                                                     |
| [`ThemeSwitch`](https://play-horizon.github.io/horizon-design/theme-switch)  | The theme switch: three round icon buttons (system, dark, light) on a sunken pill track, which call `theme.set`, with a raised round thumb that slides to the chosen one; `labels`, required, names the group and each mode, also in each button's tooltip (`tooltipSide` places them).                                                                                                                                                                                                                      |
| [`ThumbCard`](https://play-horizon.github.io/horizon-design/thumb-card)      | A card showing a preview (its content) with a `label` under it: a link with `href`, a button with `onclick`, either covering the whole card; a plain display with neither.                                                                                                                                                                                                                                                                                                                                   |
| [`Timer`](https://play-horizon.github.io/horizon-design/timer)               | A countdown or a stopwatch (Ark Timer), with the days before the hours from one day on (`01:02:00:00`), and two `IconButton`s that `labels`, required, names (also in their tooltips): one starts, pauses and resumes it (its name follows the state, the focus stays on it), the other resets it. It starts paused unless `autoStart`.                                                                                                                                                                      |

### Feedback

| Component                                                                                 | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`Alert`](https://play-horizon.github.io/horizon-design/alert)                            | An inline message (a banner): a neutral, info, success, warning or error tint, an icon in the tint's colour (an info icon for the neutral one), a title, a description and `children` (an action), at its own width.                                                                                                                                                                                                                          |
| [`CircularProgress`](https://play-horizon.github.io/horizon-design/circular-progress)     | A ring that fills with progress (`value` out of `max`), with round ends and an optional value in its centre; `label`, required, names the progress bar, and `valueText` (formatted, such as `72%`) is announced, and shown in the centre of a ring whose hole is 32 px or more.                                                                                                                                                               |
| [`NotificationCenter`](https://play-horizon.github.io/horizon-design/notification-center) | The notification centre: a heading (of `headingLevel`, 2 by default, 1 where the centre is the page) with "Mark all as read", then the account's notifications, newest first, each with its image (a game's icon), its text, its time and, while unread, a dot. `heading`, `emptyText`, `markAllLabel` and `unreadLabel` are required, and `actions` renders a notification's buttons, given the id of its text for their `aria-describedby`. |
| [`Progress`](https://play-horizon.github.io/horizon-design/progress)                      | A horizontal progress bar of `value`, required, clamped between `min` and `max`, with its label and an optional value (Ark Progress); `label`, required, names the bar, and `hideLabel` keeps it for assistive technology only.                                                                                                                                                                                                               |
| [`Skeleton`](https://play-horizon.github.io/horizon-design/skeleton)                      | A placeholder block that pulses while content loads (pages show skeletons, not spinners).                                                                                                                                                                                                                                                                                                                                                     |
| [`Spinner`](https://play-horizon.github.io/horizon-design/spinner)                        | A spinning loading indicator, for an action in progress inside a control (a button); `label` shows beside it and is announced, an `aria-label` is only announced, and with neither it is decorative. Under reduced motion it keeps turning, slowly.                                                                                                                                                                                           |
| [`Toaster`](https://play-horizon.github.io/horizon-design/toast)                          | Shows the toasts of a toaster made with `createToaster`, stacked at the window's edge, in a live region; `label` and `closeLabel`, required, name the region and each toast's close button, whose tooltip says the same. The stack narrows to fit a small window.                                                                                                                                                                             |
| [`ToastItem`](https://play-horizon.github.io/horizon-design/toast)                        | One toast message: an info, success, warning or error tint (or, while loading, a neutral one with a spinner), a title, a description and a close button (a 26 px `IconButton`, on the title's first line) named by `closeLabel`, required, which is also its tooltip. It shows while the toast is hovered or focused, and always on a touch screen.                                                                                           |

### Navigation

| Component                                                                             | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`Accordion`](https://play-horizon.github.io/horizon-design/accordion)                | A vertical stack of collapsible sections (Ark Accordion); `AccordionItem` is one section, with its `value` and its `trigger` (its text, or `triggerIcon` named by `triggerLabel`, its tooltip), and `value` binds the open sections.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| [`BottomNavigation`](https://play-horizon.github.io/horizon-design/bottom-navigation) | A bar of navigation `items` fixed to the bottom of a narrow screen, each a 48 px touch target whose long label is cut with an ellipsis, the current page's semibold; `label`, required, names it among the page's landmarks.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| [`TopNavigation`](https://play-horizon.github.io/horizon-design/top-navigation)       | An interface's main navigation as a floating pill, for the top of a wide window over a picture: its `items` (`label`, `href`, `active` for the current page's, filled with the text colour), named by `label`, required. Short of room, the items scroll sideways, the current page's in view. The app places it.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [`Breadcrumb`](https://play-horizon.github.io/horizon-design/breadcrumb)              | The trail of pages leading to the current one, each a link but the last, a long name cut short at 12 rem; `label`, required, names the trail.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| [`Collapsible`](https://play-horizon.github.io/horizon-design/collapsible)            | Content that a trigger shows and hides (Ark Collapsible); the trigger shows `trigger`, its text, or `triggerIcon` named by `triggerLabel`, its tooltip; `open` binds whether it shows, and `disabled` turns the trigger off.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| [`CommandPalette`](https://play-horizon.github.io/horizon-design/command-palette)     | The command palette: a dialog at the top of the window with a search field and every command that matches what is typed (each word whole, ignoring case and accents, through Ark's `useFilter`), ranked by [fuzzysort](https://github.com/farzher/fuzzysort), label matches first, each with its shortcut. The field and the virtualised list are an Ark combobox: Up, Down, Home and End move through the commands that can run, Enter runs one, Escape closes. `open` binds, `onRun` runs the chosen command once the palette has finished closing, so the command can move the focus, and `label` and `emptyText` are required. The highlighted command has a fill, no ring; the scrim, the 30 px rows and the disabled commands (0.5) are the other overlays'. |
| [`LinkOverlay`](https://play-horizon.github.io/horizon-design/link-overlay)           | The link of a `LinkBox`, stretched over the whole box so a click anywhere follows it, while the box's other links and controls stay usable; its text, required, names it, and the box draws its focus ring.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| [`NavLink`](https://play-horizon.github.io/horizon-design/nav-link)                   | A link of a header's navigation (a top bar), where `Sidebar` and `BottomNavigation` cover the side and bottom bars: `href`, already resolved, its text and an optional icon; `current` marks the current page's link (`aria-current="page"`), drawn in the primary tint, its weight unchanged so the bar never shifts. It takes the control focus ring and, under the touch density, a 48 px hit area. `navLinkVariants` gives its classes to a link the app renders itself, the current look following its `aria-current`.                                                                                                                                                                                                                                        |
| [`Pagination`](https://play-horizon.github.io/horizon-design/pagination)              | Page links with previous and next for `count` items, required (Ark Pagination); `page` binds the current page, and Ark `translations` name its controls; the built-in arrows show their names as tooltips, and below `sm` the page links give way to `compactText`, such as "Page 3 of 12". `children` replaces the built-in controls with the parts `PaginationPreviousTrigger` and `PaginationNextTrigger` (icon buttons whose `label`, required, is their tooltip), `PaginationItem`, `PaginationEllipsis` and `PaginationContext`, which reads its state.                                                                                                                                                                                                      |
| [`Sidebar`](https://play-horizon.github.io/horizon-design/sidebar)                    | An app's navigation sidebar: a sunken column with an optional header (the brand), then the navigation landmark (named by the required `label`), holding the navigation itself (`SidebarSection`, and `SidebarItem`s, each an `icon` and a `label` cut short when too long) and an optional footer (the account's entries); `collapsed` narrows it to its icons, and each item then shows its `label` as a tooltip, one shared by every item, whose code loads only once the pointer rests on an item or the keyboard focuses one while collapsed (as `Tooltip`'s).                                                                                                                                                                                                 |
| [`SkipNav`](https://play-horizon.github.io/horizon-design/skip-nav)                   | A link, shown on keyboard focus, that skips to the page's main content; its text, required, names it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| [`Steps`](https://play-horizon.github.io/horizon-design/steps)                        | A multi-step flow (Ark Steps): the `steps` (each an `id`, a `title` and its `content`), the current step's content, and back and next buttons named by `previousLabel` and `nextLabel`, required; `step` binds the current step. The step triggers are a tab list the arrow keys move through, and `linear` moves only through back and next, disabling the other triggers. On a phone, only the current step shows its title; the others show theirs as tooltips.                                                                                                                                                                                                                                                                                                 |

### Overlays

The overlays share their conventions. A trigger shows `trigger`, its visible content, or an icon
alone, `triggerIcon`, which requires `triggerLabel`: its accessible name and its tooltip. A close
button is a 26 px `IconButton` named by `closeLabel`, on the title's first line. A footer is a band
on the surface colour under a border, its buttons at the end. A panel focuses its first field as
it opens (else itself, never its close button), and a popup zooms in from what opened it.

What an overlay shows is created as it first opens, then stays in the page while it is closed: a
page full of closed menus and dialogs costs their triggers alone. The lists of `Select` and
`Combobox` and the popovers of `DatePicker` and `ColorPicker` do the same. It is Ark's `lazyMount`,
on by default: `lazyMount={false}` creates the content with the page, for code that needs it there
before it opens.

| Component                                                                       | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`AlertDialog`](https://play-horizon.github.io/horizon-design/alert-dialog)     | A confirmation dialog for an action that needs an explicit yes: a title, a description, Cancel and the confirming action, named by `cancelLabel` and `actionLabel`, required. Cancel takes the focus; the confirming button calls `onAction`, required, and closes it; `open` binds. That button is red, for a destructive or irreversible action, unless `actionVariant` is `primary`. Its trigger is `trigger`, or an icon, `triggerIcon`, named by its required `triggerLabel`; the buttons sit in a footer band. Without a `title`, `label` names it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| [`ContextMenu`](https://play-horizon.github.io/horizon-design/context-menu)     | A menu opened by a right click or a long press on its content, or by Shift+F10 or the Menu key on its focusable area, named by its required `label` (Ark Menu): its `groups` (each with an `id`, an optional title that names it, and its `items` to choose, each with an `id` and, if keys do the same, its formatted `shortcut`), a line between groups, and Ark's `onSelect` reports the chosen item's `id`; `frosted` for a translucent surface. Its items are `Menu`'s, it stays inside the window, and it gives the focus back to what had it before the right click. A context menu is hard to find: offer its actions elsewhere too.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| [`Dialog`](https://play-horizon.github.io/horizon-design/dialog)                | A modal dialog (Ark Dialog): a title, a description, the content and a footer band, on the raised surface over a scrim; `closeLabel`, required while shown, names its close button (a 26 px `IconButton`) and is its tooltip, `open` binds, and `DialogClose` closes it from inside (its visible content, or without children a close icon whose `label`, required, is its name and tooltip); `frosted` for a translucent surface. Its trigger is `trigger`, or an icon, `triggerIcon`, named by its required `triggerLabel`. Opened, it focuses its first field, else itself. Without a `title`, `label` names it; the footer's buttons wrap when they don't fit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| [`Drawer`](https://play-horizon.github.io/horizon-design/drawer)                | The touch panel: it slides in from the window's end edge and swiped back toward it to dismiss it (Ark Drawer), rounded on its inner edge as `Sheet` is (the panel for other sides, and for a pointer); a title, content and a footer band; `title`, required, names it, `closeLabel`, required while shown, names its close button (a 26 px `IconButton`) and is its tooltip, its trigger is `trigger` or an icon, `triggerIcon`, named by its required `triggerLabel`, `open` binds, and `DrawerClose` closes it from inside (its visible content, or without children a close icon whose `label`, required, is its name and tooltip). Opened, it focuses its first field, else itself.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| [`FloatingPanel`](https://play-horizon.github.io/horizon-design/floating-panel) | A panel that floats over the window, dragged by its header and resized by its edges and corners (Ark FloatingPanel); `title`, required, names it, `closeLabel`, required, names its close button (a 26 px `IconButton`) and is its tooltip, its trigger is `trigger` or an icon, `triggerIcon`, named by its required `triggerLabel`, and `open` binds. The arrows move the focused panel; `onPositionChange` reports every move as it happens and `onPositionChangeEnd` each finished one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| [`HoverCard`](https://play-horizon.github.io/horizon-design/hover-card)         | A card that shows on hover or keyboard focus of its trigger (Ark HoverCard), such as the docs card of a function, zooming in from it: after `openDelay` under the pointer, after `focusOpenDelay` (`openDelay` unless set) on keyboard focus, never on the focus a click or a tap gives; the trigger is `trigger`, or an icon, `triggerIcon`, named by its required `triggerLabel` (its accessible name and tooltip), or the app's own focusable element, `asTrigger`, which spreads the props it receives and keeps its role, name and id (the app's `ids.trigger`, when given, is the id it gets), with no tooltip (a poster card that stays a link); `frosted` for a translucent surface.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| [`HoverCardGroup`](https://play-horizon.github.io/horizon-design/hover-card)    | One hover card shared by many triggers (Ark HoverCard with several triggers), such as a grid of poster cards: one card to run, not one per trigger. Its `children` lay out the triggers, each a `HoverCardTrigger` with its `value` and the app's element (`asTrigger`), anywhere inside it; `card(value)` renders the card of the trigger it is on, and keeps it once closed, so `value` may name a trigger that has gone. It opens as `HoverCard` does, moves to the next trigger the pointer enters, and closes when the trigger it is on, or opening on, goes or changes its value (one it closes from no longer takes the pointer); `ids.trigger(value)` gives each trigger's id, and `data-current` marks the trigger the card is on, opening on, or was last on (`[data-current][data-state=open]`: the trigger of the open card).                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| [`Menu`](https://play-horizon.github.io/horizon-design/menu)                    | A dropdown menu opened by its trigger (Ark Menu), zooming in from it: `MenuItem`s (each a `value`, which Ark's `onSelect` reports, and its visible content, or an `icon` alone named by its required `label`, its tooltip too), `MenuGroup`s named by a `MenuGroupLabel`, and `MenuSeparator`s; `open` binds, the trigger is `trigger` or an icon, `triggerIcon`, named by its required `triggerLabel` (its accessible name and tooltip), and `frosted` gives a translucent surface. It stays inside the window: a long label wraps, and items that don't fit scroll.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| [`Popover`](https://play-horizon.github.io/horizon-design/popover)              | A non-modal panel anchored to its trigger (Ark Popover), zooming in from it, with a title, content and a footer band; without a `title`, `label` names it, `open` binds, its trigger is `trigger` or an icon, `triggerIcon`, named by its required `triggerLabel` (its accessible name and tooltip), `closeLabel` adds a close button at the top right (a 26 px `IconButton`, named and tooltipped by it), and `PopoverClose` closes it from inside (its visible content, or without children a close icon whose `label`, required, is its name and tooltip); `frosted` for a translucent surface. Opened, it focuses its first field, else itself.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| [`Sheet`](https://play-horizon.github.io/horizon-design/sheet)                  | A modal panel that slides in from one `side` of the window (Ark Dialog), rounded on its inner edge; `closeLabel`, required while shown, names its close button (a 26 px `IconButton`) and is its tooltip; its trigger is `trigger`, or an icon, `triggerIcon`, named by its required `triggerLabel` (its accessible name and tooltip); without a `title`, `label` names it; the footer is a band on the surface colour; opened, it focuses its first field, else itself; and `open` binds; `frosted` for a translucent surface. `Drawer` is the panel swiped away.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| [`Tooltip`](https://play-horizon.github.io/horizon-design/tooltip)              | A short label (`content`, required) shown on hover or keyboard focus of its trigger (Ark Tooltip), above every other layer: a button holding `children`, or the app's own element through `trigger`, which receives no `data-scope`, `data-part` or `data-state`; when that element is another component's trigger, `triggerId` is the id that component gives it (through its Ark `ids`). It describes the trigger, so an icon-only trigger still needs an `aria-label`. It closes when the page scrolls unless its trigger holds the keyboard's focus (not a click's) as it opens, however it opened (the scroll that brings a focused trigger into view would close it). It hides while its trigger is out of sight, and `positioning` merges over the kit's options (above the trigger), the app's `placement` winning. The trigger renders without the tooltip's code (Ark's tooltip machine and the positioning), which loads the first time the pointer rests on a trigger or the keyboard focuses one, in one import for every tooltip of the page, or once `open` or `defaultOpen` is true; a tap never loads it (`loadTooltipMachine()` loads it, for a test on a fake clock). The tooltip then opens if the pointer or the focus is still there, the open delay counted from the pointer's entry. |
| [`Tour`](https://play-horizon.github.io/horizon-design/tour)                    | A guided tour of the interface, step by step, with the step's target spotlit (Ark Tour); the app passes the `steps` and their action labels translated, `progressText`, required, and `closeLabel` (the close button's name and tooltip), required while shown; a step takes the focus as it opens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

### Layout

| Component                                                                   | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`Float`](https://play-horizon.github.io/horizon-design/float)              | Pins its content at a corner or the bottom centre of the window (`position`), 1.5 rem inside the device's safe area, over the page, such as floating action buttons; several children stack in a column. It stacks above a `BottomNavigation` (z-index 30); a class such as `bottom-24` lifts it over the bar.                                                                                                                                                                                                                                                                                                                        |
| [`Splitter`](https://play-horizon.github.io/horizon-design/splitter)        | Resizable panels (Ark Splitter), in a row or, with `orientation="vertical"`, a column: `SplitterPanel`s, each with its `id` from `panels`, and a `SplitterResizeTrigger` between each two, named by its `label`, required.                                                                                                                                                                                                                                                                                                                                                                                                            |
| [`VirtualList`](https://play-horizon.github.io/horizon-design/virtual-list) | A scrolling list that renders only the rows in view (plus `overscan` rows on each side), so a list of any length costs the same as one screenful; `items`, `itemHeight`, `key` and `row` are required, and `scrollToIndex` brings a row into view, and `keepIndex` keeps a row (such as the active one) rendered while it is out of view.                                                                                                                                                                                                                                                                                             |
| [`VirtualTree`](https://play-horizon.github.io/horizon-design/virtual-tree) | A virtualised tree (WAI-ARIA tree view, on Ark TreeView): only the rows in view are rendered, so a hierarchy of any size stays fast, with Ark's keyboard, multiple selection and renaming, and its own type-to-find, which takes names with spaces. `collection` (from `createTreeCollection`), `label` and `row` are required; `expandedValue`, `selectedValue` and `focusedValue` bind, `rename` enables F2 renaming, and `focus`, `reveal`, `visibleValues` and `startRenaming` bring a row on screen into view and focus it, open the branches above a node and scroll to it, list the rows on screen, and open the rename field. |

### Editor

| Component                                                                         | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`AssetPreview`](https://play-horizon.github.io/horizon-design/asset-preview)     | Previews an asset in a framed box (16:9 unless `class` sizes it), by `source`'s kind: an `image` (a thumbnail, or a turntable rendered as an animated image) fitted without cropping; an `audio` file (Ogg Opus) played by the browser's own audio element, with the kit's play button, position, position slider and, once known, length (`labels.time` formats them); or a live 3D `model` turntable, drawn by the app's `renderer` (`TurntableRenderer`, below), which the preview turns by itself (one turn every `secondsPerTurn` seconds, 12 by default, except under reduced motion), by a drag sideways and by the keyboard (a slider of the angle). A skeleton shows while a picture or a model loads, and `labels.failed` if the asset can't be shown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| [`ConsolePanel`](https://play-horizon.github.io/horizon-design/console-panel)     | A game editor's console: the output lines of a running game (`ConsoleLine`: a level, a message and optionally its source, time, location and details), one per row of a virtual list, each with its level's icon, its time, its source as muted text in its own column, its message's first line in its level's colour (a warning's in the text colour) and its location. A search field (the message, source and location) and a toggle per level, with its count, filter the lines (`query` and `levels` bind). The list is a listbox: the keyboard or a press chooses a line, shown whole under the list with its details and, with `onOpenLocation`, a button that opens its location (Enter and a double click open it too). That line leaves the list two rows and, in a panel whose height is set, half of the height; a panel too low for both scrolls. Scrolled to its end, the list stays there as lines arrive; a chosen line that isn't the last of `lines` stays in view, until it is scrolled out. `onClear` adds a clear button; `labels`, required, holds every text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| [`CurveEditor`](https://play-horizon.github.io/horizon-design/curve-editor)       | Edits a curve, a value over a line from 0 to 1 (a size over a particle's life, a volume over a fade), set by points (`CurvePoint`: `at` from 0 to 1 and its `value`), linear between them and flat beyond the end points, drawn on a plot spanning `min` to `max` (in the theme's tokens). Each point is a handle (a 2D slider) dragged on the plot or moved with the arrows, Page Up, Page Down, Home and End, never past its neighbours (at least 1 % apart) nor out of the range; Delete removes it and a double click on the plot adds one. The selected point's place (in percent) and value are typed under the plot, beside buttons that add a point on the curve in the widest gap and remove the selected one. `value` and `selected` (the index of the selected point) bind, `onValueChange` reports every change as it happens and `onValueCommit` each finished one; `minPoints` (1) and `maxPoints` bound the count; `labels`, required, names its parts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| [`FileTree`](https://play-horizon.github.io/horizon-design/file-tree)             | A tree of files and folders on `VirtualTree` (only the rows in view are rendered) from a `collection`, with expandable folders and custom icons; only files are selected. `label`, required, names it, and `selectedValue`, `expandedValue` and `focusedValue` bind.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| [`GradientEditor`](https://play-horizon.github.io/horizon-design/gradient-editor) | Edits a colour gradient's stops (`GradientStop`: a point from 0 to 1 and an `RgbaColor`, channels and alpha from 0 to 1), linear between stops: the gradient drawn as a bar over a checkerboard, its stops the thumbs of a slider over it (Ark Slider), dragged or moved with the arrows and never past their neighbours (at least 1 % apart). The selected stop's colour (`ColorPicker`) and point (in percent) are edited under the bar, with buttons that add a stop in the widest gap, in the gradient's colour there, and remove the selected one (Delete on a thumb too). `value` and `selected` (the index of the selected stop) bind, `onValueChange` reports every change as it happens and `onValueCommit` each finished one; `minStops` (1) and `maxStops` bound the count; `labels`, required, names its parts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| [`HierarchyView`](https://play-horizon.github.io/horizon-design/hierarchy-view)   | A game editor's hierarchy of a scene's objects, on `VirtualTree`: keyboard navigation, multiple selection, renaming, deletion, and drag and drop ([horizon-drag-and-drop](#drag-and-drop)) to reparent and reorder, which reports each change of `data` through `onDataChange`. It scrolls under a drag near its edges, and tells screen readers where objects went. `label`, `renameLabel`, `dragLabel` and `movedLabel` are required; `nodeWithName` writes a renamed node when `nodeToString` reads a field other than `name`, `name` draws a node's name (to mark some of its letters), `rowEnd` draws small marks (an avatar, a lock) at the right end of a node's row, `selectedValue` and `expandedValue` bind, and `reveal` opens the branches above an object and scrolls to it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| [`HorizonLayout`](https://play-horizon.github.io/horizon-design/horizon-layout)   | A game editor's docking layout: horizon-layout 2.2.1 styled with horizon-design, taking every prop of its `HorizonLayout`, with rounded panels 6 px apart on the recessed background, floating panels raised over them, and a maximised view shown under a bar with its title and a button that restores the layout; `config` binds, `views` holds the views, horizon-layout's `translations`, required and complete, name the split handles, the tab lists and the floating panels, `formatRatio`, required, writes a split's ratio, and `restoreLabel`, required, names the restore button and is its tooltip; restoring shows the view in its tab group and gives that group the focus, as horizon-layout's `focusView(id)`, reached through `bind:this`, does for any view.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| [`InspectorPanel`](https://play-horizon.github.io/horizon-design/inspector-panel) | A game editor's inspector: a column of flat collapsible sections divided by hairlines (a component each, `cards` in the API), opened by their header rows (whose tooltip shows the title and the subtitle whole while one is cut), that can be reordered by drag ([horizon-drag-and-drop](#drag-and-drop)) or keyboard, and what scrolls the panel does so under a drag near its edges; `cards` and `expandedIds` bind; `reorder` lets the cards be reordered, with the texts of the drag handle, of the menu's Move up and Move down, and of what screen readers are told; `headerEnd` draws small controls at a header's end; `menuLabel` names a menu of the card's other actions: the app's items (`menu`), those that move the card, then, with `onRemove` and `removeLabel`, its removal, except on a card marked `removable: false`. The menu's button and the handle show with the pointer or the keyboard on the header, as an open section's arrow does; a closed section's always shows. A card marked `dimmed` has its body in grey, for values that count for nothing now.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| [`PropertyGrid`](https://play-horizon.github.io/horizon-design/property-grid)     | A game editor's property grid, generated from schema metadata: the fields of a component (`fields`, and `types` for the structs and enums they name; the shape is `FieldMetadata`, `TypeMetadata` and `NamedTypeMetadata`, below), each a row of its label and its editor, which shows `value` and reports each change once it is finished through `onValueChangeEnd(path, value)`, for the app to apply. A number's name, dragged sideways, scrubs it, and one with a short range has a slider. While a number's name or slider, a vector's or a rotation's letter, or a colour's area or sliders, are dragged, `onValueChange(path, value)` reports each value on the way, for the app to preview; a drag let go on the value it started from, or given up with Escape for a number, a vector or a rotation, calls no `onValueChangeEnd`. Each type has its editor (a checkbox, a number field with its unit and range, a text field, a `Vector3Input`, Euler angles in degrees for a rotation, a `ColorPicker`, a select of an enum's variants with the chosen variant's fields under it, a struct's fields indented, an optional's checkbox, a list's elements with add and remove buttons); the app's own kinds (objects, assets, documents, images, texts, types, encoded values) are drawn by its `custom` snippet. A field's tooltip, on its label, shows the label itself when it is cut short, then its description if it has one, under the pointer and on keyboard focus; a field with neither has no tooltip. `labels`, required, holds every text; `translate` shows the metadata's texts in the app's language; `mixed` marks the values that differ between objects edited together; `rowEnd` draws small marks (an avatar, a lock) at the right end of a value's row; `disabled` turns every editor off. |
| [`ThumbnailGrid`](https://play-horizon.github.io/horizon-design/thumbnail-grid)   | A game editor's assets as a grid of square pictures with their names under them, as many side by side as fit at `minTileSize`, on a virtual list. `items`, `keyOf`, `nameOf` and `label` say what it holds, `thumbnail` draws each picture (an image, an icon, the progress of an import) and `marks` what lies over its top right corner. It is a listbox: a press or the keyboard chooses a tile (`selected` binds), a double click or Enter opens it (`onOpen`). `tile` gives a tile attributes of the app's own, such as what makes it draggable, and `reveal` scrolls to an item. With `multiple`, several are chosen, with Ctrl, Shift and the keyboard too (`selection` binds their keys). `caption` writes a second line under a name. `layout="list"` gives each item a line instead: its picture 24 px wide, its name, its marks, and its `details`, such as its kind.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| [`Timeline`](https://play-horizon.github.io/horizon-design/timeline)              | A game editor's history: a document's entries (`TimelineEntry`: a title and a formatted detail, such as who and when), newest first, on a line drawn down a virtual list, each at its dot or the app's `marker` (an author's avatar). The list is a listbox: the keyboard or a press chooses an entry, `selectedId` binds and `onSelect` reports each choice (for a preview); with `actions`, the chosen entry's title and actions (a Restore button, given the title's id for its `aria-describedby`) show in a bar under the list. `label` and `emptyText`, required, name it and fill an empty history.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| [`Vector3Input`](https://play-horizon.github.io/horizon-design/vector3-input)     | A 3D vector's three number fields (Ark NumberInput) side by side, each starting with its axis letter in the axis colour (X red, Y green, Z blue), which scrubs the value when dragged sideways, and the arrows step it, both by ten steps with Shift and a tenth with Alt, Escape gives a drag up and brings back the value it started from, or another the app set meanwhile, and the values are written in the locale's format. `value` binds, `onValueChange` reports every change as it happens (with whether its letter is being dragged) and `onValueCommit` once, as the letter is let go, as the focus leaves or on Enter, unless the value is back to the one it started from, each with its axis; `labels`, required, names the fields; `mixed` shows axes that differ between objects empty, with `mixedText`; `readOnly` shows the values as text with no boxes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

### Windows of their own

horizon-layout shows the views listed in its config's `popouts` in browser windows of their own, run
by the page's scripts. Wrap what such a view shows in `ViewWindow`: its menus, lists, tooltips and
dialogs then open in the window the view is in, and its fields listen to the keys and the pointer
there. In the page, it changes nothing.

```svelte
{#snippet console()}
	<ViewWindow><ConsolePanel {lines} {labels} /></ViewWindow>
{/snippet}
```

With `theme.initialize({ blockContextMenu: true })`, the browser's own context menu is blocked there
too.

One limit comes from the scripts running in the page: overlays wait for the page to show. Ark places
them in the page's animation frames, which a browser stops while the page's tab is in the background or
its window is minimised ([Zag's issue](https://github.com/chakra-ui/zag/issues/3948)). An Electron app
keeps them with `backgroundThrottling: false`.

It gives the kit, and Ark's components, their document through Ark's `EnvironmentProvider`. A
component of the app's own that listens on a document, or carries content to its end, reads it the same way
(`useEnvironmentContext` from `@ark-ui/svelte/environment`), never as the global `document`.

### The turntable's renderer

`AssetPreview` never draws a model itself, so the kit depends on no engine: the app's renderer
draws it on the preview's canvas, and the preview only turns it.

```ts
interface TurntableRenderer {
	// Starts drawing on `canvas` (sized in device pixels); a promise while the model loads, which
	// shows the preview's failure if it rejects.
	mount(canvas: HTMLCanvasElement): TurntableView | Promise<TurntableView>;
}

interface TurntableView {
	setAngle(angle: number): void; // radians about the model's vertical axis, 0 facing the camera
	resize(width: number, height: number): void; // the canvas's new size, in device pixels
	destroy(): void; // the preview is going: stop drawing, release what `mount` took
}
```

```svelte
<AssetPreview source={{ kind: 'model', renderer }} {labels} class="aspect-square" />
```

### Schema metadata

`PropertyGrid` renders schema metadata of one shape, plain data a schema generator writes, passed
to the grid as it is (`horizon-design/editor` exports its types):

```ts
type TypeMetadata =
	| { kind: 'bool' | 'count' | 'float' | 'string' | 'label' | 'text' }
	| { kind: 'vec3' | 'quat' | 'object' | 'image' }
	| { kind: 'color'; opacity?: boolean } // `false`: its opacity means nothing
	| { kind: 'typeDescription' | 'encodedValue' }
	| { kind: 'asset'; asset: string }
	| { kind: 'document'; document: string }
	| { kind: 'optional'; inner: TypeMetadata }
	| { kind: 'list'; element: TypeMetadata }
	| { kind: 'named'; name: string }; // a struct or an enum of `types`

interface FieldMetadata {
	name: string; // the field's key in its owner's value
	label: string;
	description?: string; // shown in the label's tooltip
	type: TypeMetadata;
	unit: string | null; // in camel case, shown through `labels.unit`
	min: number | null;
	max: number | null;
	sliderMax?: number; // where its slider ends, for a number that goes higher; it needs a `min`
}

type NamedTypeMetadata =
	| { kind: 'struct'; fields: readonly FieldMetadata[] }
	| { kind: 'enum'; variants: readonly VariantMetadata[] };
interface VariantMetadata {
	name: string;
	label: string;
	fields: readonly FieldMetadata[];
}
```

(every member is `readonly`). The values the grid reads and writes:

| Type                                                                              | Value                                                                                                   |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `bool`                                                                            | a boolean                                                                                               |
| `count`                                                                           | a whole number from 0 to 2³² − 1                                                                        |
| `float`                                                                           | a finite number                                                                                         |
| `string`, `label`                                                                 | a string                                                                                                |
| `vec3`                                                                            | `{ x, y, z }`                                                                                           |
| `quat`                                                                            | `{ x, y, z, w }`, edited as Euler angles in degrees: yaw about Y, then pitch about X, then roll about Z |
| `color`                                                                           | `{ r, g, b, a }`, sRGB channels and alpha from 0 to 1; edited opaque with `opacity: false`              |
| `optional`                                                                        | the inner type's value, or `null`                                                                       |
| `list`                                                                            | an array                                                                                                |
| a struct                                                                          | an object holding each field's value under its `name`                                                   |
| an enum                                                                           | the variant's `name` when no variant has fields; otherwise `{ kind, …fields }`                          |
| `object`, `asset`, `document`, `image`, `text`, `typeDescription`, `encodedValue` | the app's own, drawn by its `custom` editor                                                             |

A change's path goes from `value` through field names and list indices; a vector's change ends
with its axis (`['position', 'y']`), and the rest are whole values (a rotation, a colour, an
enum's new variant with its fields at their defaults).

## Code, graph and block editors

A game editor's script editors are existing libraries, restyled to the kit by three themes built
from its tokens. The kit depends on none of the three: each theme is plain data or CSS.

- **Monaco** (code): `createMonacoTheme(theme)` gives Monaco's theme data for a theme of the kit,
  in the tokens' hex values (Monaco takes no CSS variables), with the code colours (`code-*`).
  It covers the editor, its widgets and the peek view that lists references and definitions.
  Define one per theme and switch with `theme.resolved`:

  ```ts
  import { createMonacoTheme } from 'horizon-design/editor';

  monaco.editor.defineTheme('horizon-dark', createMonacoTheme('dark'));
  monaco.editor.defineTheme('horizon-light', createMonacoTheme('light'));
  monaco.editor.setTheme(`horizon-${theme.resolved}`);
  ```

- **xyflow** (node graphs): `horizon-design/xyflow.css` sets every colour, border, radius and
  shadow Svelte Flow reads (its `--xy-*` variables) from the tokens, so a graph follows the theme
  by itself; an edge has a contrast of 3:1 or more on the canvas. A hovered, selected or focused
  edge keeps its hue (`--xy-edge-stroke`, which an app may set on each edge) and is drawn thicker and
  brighter, or deeper in the light theme, from its `--xy-edge-stroke-width`, a number of pixels with no
  unit; a selected or focused one also has a soft shadow and a very
  faint halo of its colour. `--xy-edge-stroke-selected` gives a selected one another colour. Import it after Svelte Flow's own
  stylesheet:

  ```ts
  import '@xyflow/svelte/dist/style.css';
  import 'horizon-design/xyflow.css';
  ```

- **Blockly** (blocks): `createBlocklyTheme(theme, { blocks, categories })` gives Blockly's theme
  data: the workspace, toolbox, flyout and scroll bars in the theme's tokens, the blocks' text in
  Horizon Sans, and each block style and toolbox category in one of the eight saturated category
  colours (`BlockHue`, the `block-*` tokens, listed in `blockHues`), the same in both themes,
  each under white text at 4.5:1. A style with `hat: true` draws its top blocks with a hat, for
  event handlers. Blockly derives each block's secondary and tertiary colours from it.

  ```ts
  import { createBlocklyTheme } from 'horizon-design/editor';

  const styles = {
  	blocks: { control: { hue: 'orange' }, events: { hue: 'gold', hat: true } },
  	categories: { control: 'orange', events: 'gold' }
  } as const;
  for (const mode of ['dark', 'light'] as const) {
  	Blockly.Theme.defineTheme(`horizon-${mode}`, createBlocklyTheme(mode, styles));
  }
  ```

## Drag and drop

The editor kit's drag and drop (`HierarchyView`, `InspectorPanel`) uses
[horizon-drag-and-drop](https://github.com/play-horizon/horizon-drag-and-drop) (Apache-2.0), a fork of
Atlassian's Pragmatic drag and drop. It is built on native HTML5 drag and drop, which Electron's
Chromium supports, and depends on no framework. It computes exactly the instructions a hierarchy needs
(reorder above or below, make child, reparent by indent level) and a list's closest edge, and hears the
drags of the [windows the page opens](#windows-of-their-own) too, which upstream doesn't. The keyboard
does the same moves (Shift+arrows).

An app's own draggables (a `ThumbnailGrid`'s tiles, say) look the same under the pointer with
`setTextDragPreview`, the label the kit draws, called from their `onGenerateDragPreview`:

```ts
draggable({
	element,
	onGenerateDragPreview: ({ nativeSetDragImage }) =>
		setTextDragPreview(nativeSetDragImage, 'Player')
});
```

Its automatic scrolling brings the rows out of view under a drag, and its live region tells screen
readers where an item went, in the window that has the focus. They keep a button's arrow keys for
reading, so an `InspectorPanel` card also moves from its menu: `reorder` requires `menuLabel`.

## Upgrading from 10.0.0

- **`Menu` and `ContextMenu` stack at z-index 80**, over the dialogs and panels they may open in, as
  `Select` and `Popover` do; it was 50. Give a layer of the app that must stay over them more than 80.
- **A `Sheet` with a close button but no title or description** starts its content lower, below
  the button. Remove any extra top padding you added to keep the first field clear of it.
- **A `max-w-*` or `max-h-*` in a `Sheet` or `Drawer`'s `class` includes the [reserved edges](#reserved-edges)**.
  To keep the same room for content, add the inset to the limit. For example, on a right panel
  use `max-w-[calc(28rem+var(--overlay-inset-right))]` in place of `max-w-md`.
- **The body of a `Sheet` or a `Drawer` has 8 px of padding above its content**, from 24 px; the
  heading has the other 16 px, so the content stays where it was. Content that reaches the body's
  edges with a negative margin (`-mt-6`, `-m-6`) takes `-mt-2` at the top. A `Sheet` with neither a
  heading nor a close button keeps its 24 px.
- **`PropertyGrid` has no `layers` kind**, nor `labels.layer`: a 32-bit mask shown as 32 numbered
  toggles said nothing of what each bit is. Give such a field the type `encodedValue`, and draw it
  in the `custom` snippet.
- **`PropertyGrid` puts a vector's or a rotation's three fields under their label** in a grid
  narrower than 27 rem, where it was 16 rem, so that numbers such as `-1234.567` show whole. The row
  is then two lines high: give a grid of a fixed height room for it, or let it scroll. A number its
  field still cuts, such as one beside a remove button, shows whole in the field's `title`.

## Upgrading from 9.0.0

- **`HierarchyView` and `InspectorPanel` are dragged in a window of their own too**, as in the page.
- **The drag and drop library is `horizon-drag-and-drop`**, in place of
  `@atlaskit/pragmatic-drag-and-drop` and its hitbox package. Remove both from your `ssr.noExternal`.
  An app whose own drop targets or monitors hear the kit's drags imports them from the new library:
  neither hears the other's.
- **`ThumbnailGrid` has its focus ring for the keyboard only**, no longer once Shift is held to click a range.
- **`HierarchyView` requires `movedLabel`**: what screen readers are told once objects moved, such as
  "Camera moved into Player, 2 of 3", from the objects, their new parent, their place and how many it
  has (`HierarchyMove`).
- **`InspectorPanel`'s `handleLabel` is `reorder.handleLabel`**, beside `moveUpLabel`, `moveDownLabel`
  and `movedLabel`. A card's menu has **Move up** and **Move down**, so `reorder` requires `menuLabel`,
  even without `menu` or `onRemove`.
- **`HierarchyView`, and what scrolls an `InspectorPanel`, scroll under a drag** near their top and
  bottom edges. In jsdom, which has no layout, a test that drags in them needs
  `document.elementsFromPoint = () => []`.
- **Several objects of a `HierarchyView` dropped further down their group** land where the line shows,
  not one or more places below. Objects dropped where they are no longer call `onDataChange`.

## Upgrading from 8.1.0

- **The browser's own scrollbars are thin, 10 px, and have no arrows**, except on a touch screen and
  in forced colours. In Chromium and Safari they are drawn with `::-webkit-scrollbar`, which works
  only while `scrollbar-color` and `scrollbar-width` are `auto`: an element that sets either has the
  system's scrollbar again. On macOS they take their own room, as `ScrollArea`'s don't.
- **`CommandPalette` is quieter**: its highlighted command is filled, with no ring, and the line under
  its field stays neutral. Both were in the accent from the moment it opened.
- **`PropertyGrid` puts a lone checkbox at its line's end**, so its label has the rest of the line; it was
  at the start of the values' column. A struct's checkboxes share the line in thirds, and go under
  their label, as a vector's fields do, in a grid narrower than 16 rem.
- **The editor kit's numbers are at their field's end**, in small monospace digits, as in
  `Vector3Input`, `PropertyGrid`, `CurveEditor` and `GradientEditor`; an axis's letter stays at its
  start. A read-only `Vector3Input`, which has no boxes, writes each number beside its letter.
- **`InspectorPanel`'s headers are plain bold headings**, 32 px high instead of 28. The arrow is at the
  header's end, and shows on an open section only under the pointer or the keyboard's focus.
- **A card of `InspectorPanel` takes `dimmed`**, which greys its texts and the accent of its
  controls while its values count for nothing (a component turned off).
- **`ThumbnailGrid` can have several items chosen** (`multiple`, `selection`, `onSelectionChange`), and
  a second line under each name (`caption`).
- **`GameHero` has one lighter veil** over its whole width, and a soft shadow under the name. The
  `byline` and the `tags` are semibold, in `text-fg`. The `aside` has no veil of its own any more:
  write its text in `text-fg`, since `text-fg-2` can be too quiet at its top.
- **`veil-start` and `veil-end` are gone**: `veil-rise`, along a picture's whole bottom, replaces them.
- **The control and stretched focus rings own the `outline`** of what they are on, at rest too, for a
  band outside the ring, transparent unless `--focus-ring-band` is set. `GameCard` sets it, and draws
  the same band around a `current` card. An `outline` of your own on any of them needs another element.
- **`ThemeSwitch` changes the theme on the click**, and its thumb slides while the page crossfades: the
  crossfade used to wait 200 ms for it. A test that waits for the theme need no longer do so.
- **`Switch`, `Slider` and the ring of `AngleSlider` draw no ring under the pointer** any more, and
  `ThumbCard` no shadow, there or under the keyboard's focus: its border and label change colour.

## Upgrading from 7.1.0

- **Svelte 5.56.4 or later is needed**: before it, a fresh install writes JavaScript that doesn't
  parse for three of the components, and before 5.40 Svelte lacks the `createContext` the package
  imports.
- **`ContextMenu`'s items take a `shortcut`**, the keys that do the same, shown at the item's end.
- **The accent is orange, and the neutrals have no blue in them.** `server`, a game editor's Server
  mode, stays blue. `danger` turns a little towards pink and `warning` towards yellow, away from the
  accent.
- **`Checkbox` and `RadioGroup` have a stronger outline**, at least 3:1 against the page.
- **`primary-strong`** is new: the accent as text, as an icon and as a focus ring. In the light theme
  `primary` is too light to read on a surface, so replace `text-primary` by `text-primary-strong`, and
  the same for `ring-`, `outline-` and a `border-` that has to be seen. `bg-primary` with
  `text-on-primary` stays as it is, but `on-primary` is dark in both themes now.
- **`hover`, `active`, `border` and `border-strong` are translucent**, so they show on every surface,
  a frosted one too. Where one was the only fill of something drawn over other content, put an opaque
  one under it. Their `hex` in `horizon-design/tokens` has an alpha byte.
- **`frosted`** is new: the fill of the `frosted` utility, which is more opaque, so its text is
  readable over any picture, and blurs more.
- **`Toolbar` and `ToolbarSeparator`** are new. `ActionBar` is built on them: replace
  `ActionBarSeparator`, which is gone, by `ToolbarSeparator`.
- **`TopNavigation`** is new.
- **`GameCard` has one look**, its name over the picture: remove `variant`, and rename `action` to
  `end`. `current` is new. What `meta` draws is light text over a dark veil in both themes: leave its
  colour alone, and put a `Badge` or a `PlayerCount` in `corner` or `overlay`.
- **`GameHero` fills its picture:** the page's actions go inside it, as its content; `aside`, and
  `href` for a name that leads to the game's page, are new. A name too long for two lines of its size
  takes a smaller one. `icon` is gone. It has no fixed height: 30 rem at least, or what `class` says.
- **`Shelf`** is new: a row of cards that scrolls sideways.
- **`data-slide-region="alone"`** is new: what floats over a page marked so stays live while it slides.
- **`xl`** is new: a size of `Button`, `IconButton`, `Toggle` and `IconToggle`, 52 px, for the actions a
  page is about. `VoteButtons` has a `floating` look as high.
- **`art-caption`, `veil-start` and `veil-end`** are new: utilities for text over the bottom of a
  picture, readable over any one.
- **`floating`** is new: a utility for the panels of an interface laid over a picture, with the
  `rounded-2xl` radius, and a look of `Button`, `IconButton`, `Toggle` and `IconToggle` to match.
- **`InspectorPanel`'s removal is in a card's menu**, not a button of its own: with `onRemove` and
  `removeLabel`, give `menuLabel`, which names the menu's button ("Actions of Transform"). The app adds
  its own items with `menu`, and small controls at the header's end with `headerEnd`.
- **`InspectorPanel`'s `handleLabel` is optional**: without it, the cards have no handle and can't be
  reordered. The handle and the menu's button show with the pointer or the keyboard on the header,
  and always on a screen without hover.
- **`PropertyGrid` no longer marks what scripts may do with a field, nor a field that is editor only**:
  remove `access`, `editorOnly` and `replicated` from the metadata, and `scriptWritable`,
  `scriptReadOnly` and `editorOnly` from `labels`. The `description` of a field is optional, and those
  of a struct, an enum and a variant are gone: a field without one has a tooltip only while its label
  is cut short.
- **`PropertyGrid`'s labels take three eighths of its width**, from two fifths.
- **`PropertyGrid`'s fields have no border** until they are pointed at or hold the focus, and its text
  is `text-sm`. A number whose range is 1,000 wide at most has a slider beside its field, and `sliderMax`,
  new, ends the slider of one that goes higher. A struct of three checkboxes at most is on one line,
  unless its fields have a `description`. A field that the
  app draws with `custom` loses its border too, if `fieldVariants` draws it: remove a `text-xs` you
  gave it.
- **`PropertyGrid` takes its width from its parent**, never from its content: in a parent that is as
  wide as its content (`w-fit`, a flex row's item without `flex-1`), give it a width.
- **`PropertyGrid` narrower than 22 rem** puts less space round a vector's letters and numbers, and one
  narrower than 16 rem puts a vector's fields under its label.
- **`quiet-fields`** is new: a utility that does the same to every field inside an element.
- **`Vector3Input` writes its numbers in the interface's font**, at `text-sm`, as every number field of
  the editor kit does.
- **`ThumbnailGrid`** is new in `horizon-design/editor`, as a grid or a list.
- **`HorizonLayout`'s panels are rounded and 6 px apart**, on the `sunken` colour, with no line round
  them: leave the same gap round the layout. Tabs are rounded boxes in a 40 px bar. A panel's fill is
  `background` now, where it was `surface`.

## Upgrading from 7.0.0

- **`ViewWindow`** is new, in `horizon-design/editor`: a view shown in a window of its own (`popouts`
  in `HorizonLayout`'s config) is wrapped in it, and its overlays then open in that window.

## Upgrading from 6.3.4

- **The light theme's `warning` is a vivid amber** (`oklch(0.77 0.16 75)`, it was the dark gold
  `oklch(0.51 0.104 84)`), and `warning-border` follows it. It is for fills, icons and marks: text in
  `text-warning` is no longer readable on a light surface. Write it in `text-fg`, beside an icon in
  `text-warning`, as `Badge` and `ConsolePanel` now do in both themes.
- **`on-warning`** is new: text and icons on a `warning` fill (`bg-warning text-on-warning`).
- **`success-solid` and `warning-solid`** are new looks of `Button` and `IconButton`, beside
  `danger-solid`: a solid green and a solid amber. **`on-success`** is new with them: text and icons on
  a `success` fill.

## Upgrading from 6.0.2

- **`Drawer` and `FloatingPanel` stay open when the app refuses to close them**, with a setter of
  `bind:open` that keeps `open` at `true`, as `Dialog`, `AlertDialog`, `Sheet` and `Popover` do. A
  `Drawer` swiped away comes back where it was.
- **`Drawer` calls `onOpenChange` once, as the user closes it**: it called it again after it had
  slid out, and then too for a drawer the app closed by itself. What waits for the end of the slide
  goes in Ark's `onExitComplete`.

## Upgrading from 6.0.1

- **`Dialog`, `AlertDialog`, `Sheet` and `Popover` stay open when the app refuses to close them**: a
  setter of `bind:open` that keeps `open` at `true`, to ask "Discard your changes?" first for example,
  keeps the overlay open on Escape, a click outside and its close button, where it closed anyway. An
  app that turned these off to ask first (`closeOnEscape`, `closeOnInteractOutside`, a close button of
  its own) can drop that.

## Upgrading from 6.0.0

- **`ColorPicker`'s `label` names its swatch button too**, before `labels.trigger` ("Material colour
  Choose a colour"), as it names the hex fields. The button's tooltip is still `labels.trigger`.
- **`PropertyGrid` names a list's elements by their list**, for assistive technology: the second element
  of "Tags" is "Tags 2" (it was "2"), its row's group and its editor alike, and the `label` that a
  `custom` editor receives. The label shown is still `labels.element`'s. `labels.set`, `labels.add` and
  the list given to `labels.remove` receive that name for an element that is itself an optional or a
  list.
- **A number changed back to what it was commits nothing** in `Vector3Input`, `PropertyGrid`,
  `CurveEditor` and `GradientEditor`: a drag let go on the value it started from, or that value typed
  again, calls no `onValueCommit` nor `onValueChangeEnd`, as a field left empty doesn't. The last
  `onValueChange` gives the value it started from, unrounded, at the latest as the change would be
  committed. An app that shows a preview while a number is dragged ends it as the pointer
  is released, as for a colour.

## Upgrading from 5.3.1

- **`PropertyGrid`'s `onChange` is named `onValueChangeEnd`**, as in `Slider` and `ColorPicker`, with
  the same path and value: rename the prop. The new `onValueChange` reports the values a drag passes
  through (a number's name, a vector's or a rotation's letter, a colour's area or sliders), to preview
  them.
- **A number's name in a `PropertyGrid` scrubs it when dragged sideways**, as a vector's letters do. A
  press on it focuses the field.
- **Scrubbing goes ten steps at a time with Shift and a tenth with Alt**, as the arrows do, in
  `Vector3Input` and `PropertyGrid` (by whole steps where the number's format can't write a tenth of
  one), and starts once the pointer has moved by 3 px: a press that
  shakes a little only focuses the field.
- **Letting go of an axis's letter commits the value**, in `Vector3Input` (`onValueCommit`) and
  `PropertyGrid`; it was committed later, as the focus left the field or on Enter.
- **`Vector3Input`'s `onValueChange` receives a third argument**, whether the axis's letter is being
  dragged.
- **A selected edge of a Svelte Flow graph keeps its hue**: `horizon-design/xyflow.css` draws it, and
  a focused one, 1.5 px thicker and brighter (deeper in the light theme), with a soft shadow and a very
  faint halo, where it turned `primary`; a hovered one is 0.5 px thicker and a little brighter. An app
  that wants the `primary` colour back sets `--xy-edge-stroke-selected: var(--primary)`; one that
  already sets the variable keeps its colour, and gets the thickness, the shadow and the halo.
- **The header of an `InspectorPanel` card has a tooltip while its title or subtitle is cut**, which
  shows both whole. An app that gave the text a `title` attribute or a tooltip of its own drops it.
- **The line `ConsolePanel` shows whole never covers the list**: it takes half of the height they
  share at most, less to leave the list two rows, or what is over these two rows in a panel sized by
  its content and a least or greatest height. It still takes 160 px at most, and scrolls inside. A
  panel too low for two rows and a line of text (81 px under its toolbar) scrolls as a whole.
- **The keys of `ColorPicker`'s hue slider turn the hue of a grey by their steps**, where the first one
  went to an end of the slider, then back to red. As with a drag, the colour that a key of the hue or
  opacity slider gives `onValueChange` is in `hsba` (`hsla` under an HSL `format`), which holds the hue
  of a grey: an app that reads its `rgba` channels converts it first, with `toFormat('rgba')`.
- **The hex fields of `ColorPicker` are named by its `label`**, the one in the popover too, and the new
  `hideLabel` keeps the label for assistive technology only. `PropertyGrid` names a colour's by the
  field's label ("Colour Hex", and "Shades 1 Hex" in a list) and `GradientEditor` by the stop's ("Stop 1
  Hex"), where each was only "Hex": a test that finds one by its name changes.
- **`GradientEditor` keeps the hue of a stop's colour dragged through black or grey**; it turned red.

## Upgrading from 5.3.0

- **The edges of a Svelte Flow graph stand out more**: `horizon-design/xyflow.css` draws them in
  `faint`, at 3:1 or more on the canvas, where `border-strong` was hard to see in the dark theme. An
  app that sets `--xy-edge-stroke` itself sees no change.
- **The browser's own scrollbars take the theme's colours**: the base styles set `scrollbar-color`,
  a `faint` thumb over a transparent track. Chromium ignores an app's `::-webkit-scrollbar` colours
  and widths where it is set; `scrollbar-color: auto` on the element gives them back.

## Upgrading from 5.2.1

This version changes what an app may see in the [editor kit](#editor):

- **The colour fields of `GradientEditor` and `PropertyGrid` are 26 px high**, as their other fields,
  through `ColorPicker`'s new `size`, whose default height doesn't change. The slider of
  `GradientEditor` is 24 px high (20 before), the least size of a target.
- **Removing what holds the focus keeps the focus in the component**: Delete on a handle of
  `CurveEditor` or a thumb of `GradientEditor`, and a list's remove button in `PropertyGrid`, give it
  to the part that takes its place, or to the last one, or to the add button when none is left; the
  last card of an `InspectorPanel` and the last object of a `HierarchyView` give it to the empty
  panel or tree. It fell to the page's body. In `PropertyGrid` and `InspectorPanel`, the app must
  apply the removal as it is reported; one that applies it later gives the focus back itself. An
  empty `InspectorPanel` is 28 px high, a header's height, not 0. The point or stop selected after a
  removal is that same next one; it was the one before. Removing a focused row of `PropertyGrid` no
  longer throws `state_unsafe_mutation` either.
- **An entry chosen in `Timeline` or `ConsolePanel` stays in view** as the actions or the chosen
  line's details open under the list. `ConsolePanel` still follows new lines while it is scrolled to
  its end, but a chosen line that isn't the last of `lines` now stays in view, until it is scrolled
  out. It also stays at its end when it is resized, or hidden while lines arrive.
- **In a narrow place, the fields of `CurveEditor` and `GradientEditor` and the toolbar of
  `ConsolePanel` wrap**, a console line's location and source shrink before its message, and the
  chosen line's text wraps inside the panel, its location button too.
- **A mixed text in `PropertyGrid` shows `labels.mixed` as its placeholder**, as a number does; it
  showed one object's value.
- **An empty number field no longer looks invalid when its range leaves out 0**, whether its value is
  mixed or its text was cleared, in `PropertyGrid`, `Vector3Input`, `CurveEditor` and
  `GradientEditor`; one inside an invalid `Field` still does.
- **The last point of a `CurveEditor` with `minPoints` 0, and the last stop of a `GradientEditor` with
  `minStops` 0, are removed without an error**, which left the fields of the point or stop on screen.
- **A disabled `CurveEditor` dims its fields and buttons once**, a number too long for its field ends
  with an ellipsis, and a sound of unknown length in `AssetPreview` shows no length and leaves its
  position slider off until the browser finds the length.
- **The handles of a `CurveEditor` take Page Up, Page Down, Home and End**, which move a point along
  the line, as a `GradientEditor`'s thumbs do, and a key that moves nothing no longer commits.
- **The tooltip of a `PropertyGrid` label shows beside it**; it was drawn above the window, out of
  view. That of a label cut short starts with the whole label.
- **A read-only `Vector3Input` shows its values as text with no boxes**, as `Editable` does.
- **The remove buttons of `InspectorPanel` are 24 px squares**, from 22, the smallest target WCAG 2.2
  asks for; its rows keep their 28 px.

And in the other components:

- **A `Button` keeps the focus while it is `loading`**, as a disabled `IconButton`: it is
  `aria-disabled` in place of `disabled`, which dropped the focus of the button just pressed to the
  page's body, and its presses, a form's submission included, still do nothing. Code or a test that
  looks for a loading button by `disabled` finds it by `aria-busy="true"`.
- **A second press on a button that has just turned off leaves it the focus**: the next button of
  `Steps`, the clear button of `SignaturePad` and a `loading` `Button` still take the pointer, with
  the not-allowed cursor. For a button of your own that is `aria-disabled`, `buttonVariants` takes
  `disabled`, as `iconButtonVariants` does.
- **`NotificationCenter` takes `headingLevel`**, 2 by default as before: 1 where the centre is the
  whole page.
- **The `actions` of `NotificationCenter` and `Timeline` receive the id of the entry's text** as a
  second argument, for the `aria-describedby` of buttons whose text is the same on every entry.
- **`Select`, `Switch` and `Slider` take a `description`**, a help text drawn as a `Field`'s, which
  describes the control to assistive technology after the texts of the `Field` around it, if any.
- **The images of `GameCard` and `AssetCard` load as they come near the view** (`loading="lazy"`), so
  a long list no longer loads them all at once.
- **Only the body of a `Dialog`, a `Drawer`, a `Sheet` or a `FloatingPanel` scrolls**: focusing a
  checkbox or a switch low in a long body could scroll the title out of view for good. The parts of
  `Sidebar`, `Table`, `ScrollArea`, `FacetedSearch` and `ConsolePanel` that scroll now hold what is
  visually hidden in them too: they are `relative`. Something the app places `absolute` in one of
  them is placed from it, no longer from what holds it, and something `sticky` or `absolute` that
  comes before one of them and overlaps it needs a `z-index` to stay on top.
- **Three colours moved a hair, to keep 4.5:1 once the screen rounds them**: the dark theme's
  `danger`, `oklch(0.683 0.205 25.6)` (as text on its own tint over `raised`, a `danger` button in a
  dialog, it is 4.56:1, from 4.496:1), and the light theme's `muted`, `oklch(0.495 0.041 259)`, and
  `code-number`, `oklch(0.522 0.129 55)`.
- **`ColorPicker` hides the input that carries its value in a form** from assistive technology, which
  read a second field, without a name.
- **What an `Alert` holds keeps its own width**: a `Button` in it was stretched over the whole alert.
  Content that should fill the alert (a progress bar, a row laid out with `justify-end` or
  `justify-between`) takes `class="w-full"`, and a `self-start` that undid the stretch can go.
- **A `GameCard` without a thumbnail shows a game icon** in the middle of its art, which was empty.

## Upgrading from 5.1.0

- **`HorizonLayout` follows the page's direction.** In a right-to-left page (`dir="rtl"`), a handle
  between panes side by side follows the pointer, its `←` and `→` move it the way they point, and
  so do a tab list's. The `config` doesn't change with the direction. A `keyboardControls` action
  bound to `←` or `→` reads the direction itself. Left-to-right pages behave as before.

## Upgrading from 4.3.1

5.0.0 changes what an app may see or test:

- **The content of a closed overlay isn't in the page until it first opens**: `Menu`,
  `ContextMenu`, `Popover`, `HoverCard`, `HoverCardGroup`, `Dialog`, `AlertDialog`, `Sheet`,
  `Drawer`, `FloatingPanel`, the lists of `Select` and `Combobox` and the popovers of `DatePicker`
  and `ColorPicker`. It was there from the start, hidden. Code that looks for an element of a closed
  overlay, or needs a component inside it mounted before it opens, passes `lazyMount={false}`.
- **The options of `Select`, `Combobox` and `Listbox` no longer give Ark's item context**
  (`Select.ItemContext`…) to what `itemEnd` and `renderItem` draw: both receive the option.
- **The month and year views of `Calendar` and `DatePicker` are empty while they are hidden**: their
  cells were there from the start.
- **`positioning` is a documented prop of every anchored overlay**, as it was of `Tooltip`; it
  already reached Ark. The kit adds the [reserved edges](#reserved-edges) to its `overflowPadding`,
  8 px by default, as before when the app reserves none.
- **The option or item the keyboard highlights has a focus ring** inside it, in `Select`,
  `Combobox`, `Menu`, `ContextMenu` and `CommandPalette`, as in `Listbox`: its fill alone was hard to
  tell from the list, and from the chosen option's tint. Under the pointer nothing changes.

## Upgrading from 4.2.1

4.2.2 changes what an app may see:

- **`SegmentGroup`, `ToggleGroup`, `VoteButtons`, `ThemeSwitch`, `Badge`, `Announcement`,
  `PlayerCount`, `Kbd` and `CircularProgress` are as wide as their content in a flex column or a
  grid**, which stretched them to its own width (and `CircularProgress`'s ring to its middle). In a
  flex row, a vertical `SegmentGroup` or `ToggleGroup`, `VoteButtons`, `ThemeSwitch`,
  `Announcement` and `Kbd` no longer take the row's height either. One that was stretched on
  purpose, such as an `underline` group whose line runs across a panel, now says so with
  `class="w-full"`, or with `w-auto` when it has margins of its own: `w-auto` (or `h-auto`) gives the
  size back to the layout, as before. `self-stretch` and `justify-self-stretch` no longer do it. A
  `self-start` or a `w-fit` that kept one from stretching can go.
- **A group that scrolls (`overflow-x-auto`) in a flex column or a grid narrower than its segments
  needs `class="w-auto"`**: it scrolled because its parent set its width, and it is now as wide as
  its segments. A vertical one that scrolls in a flex row or a grid needs `h-auto`.
- **One placed by both sides (`absolute inset-x-4`) is as wide as its content**, no longer as the
  space between them, unless its class is `w-auto`.

## Upgrading from 4.2.0

4.2.1 fixes callbacks an app may have worked around:

- **`ColorPicker` calls `onValueChangeEnd` once for every way of choosing a colour**: a hex typed in
  either field, a key pressed on the area, the hue or the opacity slider, and a swatch, as well as a
  drag and a typed opacity, which alone called it. One that ends on the colour it started from (the
  focus going through the opacity field, a press that moves nothing) no longer calls it, and the
  current hex typed again doesn't call `onValueChange` either. A hex typed before the page hydrates,
  in a field the user has left, is reported by both callbacks as the page hydrates. `GradientEditor`
  and `PropertyGrid` commit these colours too.
- **The keys of `ColorPicker`'s hue and opacity sliders work in the default format**, `rgba`: on the
  hue, they did nothing, and Page Up and Page Down cleared the opacity, which they change by 0.1.
- **`FloatingPanel` calls `onPositionChangeEnd` after an arrow moves the panel**, not only after a
  drag.
- **`NumberInput` calls `onValueCommit` when a finger is lifted from a step button** that changed
  the value: a tap doesn't focus the field, so nothing committed the step.

## Upgrading from 4.1.0

- **Under reduced motion**, `base.css` gives transitions no duration, where they lasted 0.01 ms:
  a changed layout shows at once instead of a frame later. No transition starts there any more, so
  code that waits for `transitionrun` or `transitionend` must not depend on them.

## Upgrading from 3.5.4

4.0.0 removes the tv density; the touch density and the default one are unchanged:

- **`data-density="tv"` is gone**: an element carrying it now gets the default density. Use
  `data-density="touch"` instead, whose targets are 3 rem (48 px at the browser's 16 px root font
  size, growing with a raised one) and whose control heights are 32, 48, 48 and 56 px (48 px for a
  navigation entry), where the tv density's targets stayed 48 px and its controls grew with their
  text. An app that picked the density from the screen's width sets `touch` there too.
- **The focus rings are 2 px wide and 2 px out under every density**: the tv density raised the
  [ring tokens](#focus-rings) to a 4 px ring 3 px out. An app that wants that ring sets
  `--focus-ring-width: 4px` and `--focus-ring-offset: 3px` on `:root` itself, after the stylesheet.
  A rule that set the tokens on `[data-density='tv']` no longer matches anything.
- **`--control-pixel` is removed**: it was a CSS pixel outside the tv density. Code that read it
  uses `1px`. `Switch`'s track, thumb and icons, and `ThemeSwitch`'s buttons, keep their pixel
  sizes whatever the root font size (`ThemeSwitch`'s buttons are a touch target, 3 rem, under the
  touch density).
- **The README's "Touch densities" section is now "Touch density"** (`#touch-density`).

No component, prop or script export is removed.

## Upgrading from 3.5.2

3.5.3 changes one stacking layer: the floating content of `Select`, `Combobox`, `Popover`,
`ColorPicker`, `DatePicker` and `HoverCardPanel` stacks at z-index 80, above the panels of
`Sheet`, `Dialog`, `AlertDialog`, `Drawer` and `CommandPalette` (60 and 70) and below `Tour`
(90), so it shows above a panel it is opened from (it stacked at 50, under them). An app that
placed its own layer between 50 and 80 to sit above these floating elements moves it above 80.

## Upgrading from 3.5.1

3.5.2 changes what an app may see or test:

- **The editor kit's number fields (in `Vector3Input`, `PropertyGrid`, `CurveEditor` and
  `GradientEditor`) keep the number typed before the page hydrates**, like `NumberInput` since
  3.5.1: the field writes it with `formatOptions`, as leaving it does, `onValueChange` reports
  it as the page hydrates, and `onValueCommit` too when the user had already left the field. A
  field the user focused before the page hydrated keeps reporting what is typed in it next, and
  commits it when it loses the focus or on Enter.
- **`NumberInput`, `PinInput` and `Combobox` take what is typed into a field the user focused
  before the page hydrated**: `value` follows it, a `PinInput` moves on to its next field (after
  a code typed before the page hydrated, the focus moves on to the field after it), and a
  `Combobox` filters and opens its options. Their machine ignored it until the field was focused
  again.

## Upgrading from 3.5.0

3.5.1 changes what an app may see or test:

- **`Input` and `Textarea` keep the text typed before the page hydrates**, and their bound
  `value` takes it, as a plain `<input bind:value>` does: hydration no longer erases it (a value
  bound to `''`), or leaves the bound value `undefined` while the field shows text. A number typed
  then into an `Input` of `type` `number` binds in its shortest form (`1.50` binds `'1.5'`).
- **`NumberInput`, `PinInput`, `Combobox` and `ColorPicker`'s hex field keep the text typed
  before the page hydrates** too: their machine starts from it, and `value` takes it. A code typed
  into `PinInput`'s first field is spread over its fields, as if typed into each in turn. A hex
  typed into `ColorPicker`'s field is committed if the user has left the field, and stays as typed
  while it still has the focus. A `Combobox` whose `inputValue` the app controls shows the app's
  text instead. These fields carry a `data-hydration-key`, by which the kit finds them.
- **An `oninput` given to `Input` or `Textarea` runs once the bound `value` has taken the new
  text**, as on a plain `<input bind:value>`; it ran before, while `value` still held the previous
  text.

## Upgrading from 3.4.0

3.5.0 changes what an app may see or test:

- **A tooltip's code loads on demand.** `Tooltip` and `Sidebar` render their triggers without
  Ark's tooltip machine or the positioning code, which load the first time the pointer rests on a
  trigger or the keyboard focuses one (or once `open` or `defaultOpen` is true), in one import for
  every tooltip of the page; a tap never loads them. The tooltip's element exists only from then
  on: a test that looked for a hidden tooltip before any hover or focus, or that dispatched a
  `focus` event on a trigger (the trigger listens to `focusin`, as Ark's does), hovers it or tabs
  to it instead. A test that runs on a fake clock awaits `loadTooltipMachine()` once before
  rendering (in its setup file): the first load of that code takes real time, which a fake clock
  doesn't wait for. The tooltip still opens once the open delay has passed since the pointer
  entered, or at once on the keyboard's focus.
- **`--font-sans` and `--font-mono` name size-matched fallback faces** right after Horizon Sans
  and Lilex ([Fallback faces](#fallback-faces)), so text no longer moves when the fonts swap in. An
  app that held its first render until a font had loaded, to avoid that move, no longer needs to.

## Upgrading from 3.3.0

3.4.0 changes what an app may see or test:

- **`HoverCard` opens on keyboard focus only**, as [Hover and focus](#hover-and-focus) says: the
  focus a click or a tap gives, which `:focus-visible` doesn't match, no longer opens it (a tap on
  its trigger, a button or a link, opened its card). A finger on a touchscreen opens it no more,
  as it hovers nothing: what a card shows must also be reachable another way.
- **`HoverCard`'s `asTrigger`** props carry an `id` only when the app gives one, `ids.trigger`,
  which the element then gets: the element keeps its own id, or has none, where it got one of the
  kit's whatever `ids.trigger` said.
- **Under the tv density**, `Switch`'s track, thumb and icons, and `ThemeSwitch`'s buttons, grow
  with the root font size ([Touch densities](#touch-density)). At the browser's 16 px root font
  size they keep their sizes.

It also adds `HoverCard`'s `focusOpenDelay`, `HoverCardGroup` with its `HoverCardTrigger`s (one
card shared by many triggers), and the `--control-pixel` length (a CSS pixel, a 16th of a rem under
the tv density).

## Upgrading from 3.2.0

3.3.0 only adds; nothing an app relies on changes:

- **The editor kit's new components:** `PropertyGrid` (with the schema metadata types it renders),
  `Vector3Input`, `GradientEditor`, `CurveEditor`, `ConsolePanel`, `Timeline` and
  `AssetPreview` (with `TurntableRenderer`, the interface of the app's renderer of a model).
- **Themes for the script editors' libraries:** `createBlocklyTheme` and `blockHues`, and the
  stylesheet `horizon-design/xyflow.css`, beside `createMonacoTheme`.
- **Tokens:** the block editor's category colours, `block-red` to `block-magenta`, the same in
  both themes (CSS variables, Tailwind colours and `tokenValues`).
- **`Select`'s `hideLabel`,** which keeps its label for assistive technology only.

## Upgrading from 3.1.0

3.2.0 changes what an app may see or test:

- **Every segmented track** (`SegmentGroup`'s `default` variant, `ToggleGroup`, `VoteButtons`,
  `ThemeSwitch`) sets its segments further inside it: its padding, and the gap between its
  segments, are 3 px at `sm` and `md` and 4 px at `lg` (2 px before), and a segment's radius is
  the track's less that padding and the 1 px border. The tracks keep their heights, so the
  segments are 2 px lower at `sm` and `md` and 4 px at `lg` (`SegmentGroup`'s segments 18, 22 and
  30 px, `ToggleGroup`'s and `VoteButtons`' items 22 px, `ThemeSwitch`'s buttons 22 px at `md` and
  18 px at `sm`), and their tracks a few pixels wider.
- **`SegmentGroup`** says it is a row (`aria-orientation="horizontal"`), as it is drawn, where it
  said vertical (Ark's default): a fix, since nothing else of it was vertical. Its
  `orientation="vertical"`, which only changed that attribute, now lays it out as a column. Under
  the touch densities its segments are touch targets: a hit area, at least 48 px wide, and 48 px
  high in a column.
- **`ToggleGroup`'s `orientation="vertical"`**, which moved the arrow keys to Up and Down along a
  row, now lays the items out as a column.
- **`Accordion` and `Steps`** refuse `orientation` by their types, and ignore one passed all the
  same: Ark read it while the kit drew only a column (an accordion) or a row (steps).

It also adds `ThemeSwitch`'s other attributes (such as a `data-density` of its own), the tv
density (`data-density="tv"`, see [Touch densities](#touch-density)), whose focus rings are 4 px
wide and 3 px out, the `touch-target` spacing value, and `HoverCard`'s `asTrigger`, for an element
of the app's own as its trigger. The components' touch layouts read `--spacing-touch-target` where
they had `3rem` (`touch:min-h-touch-target` where they had `touch:min-h-12`), with the same value
under the touch density. The README's "Touch density" section is now "Touch densities" (`#touch-densities`).

## Upgrading from 3.0.1

3.1.0 adds the touch density, the focus-ring tokens, the focus lift, `focusRing` and `NavLink`;
nothing changes for an app that doesn't opt in, but for these, which an app's tests may see:

- **`GameCard`'s `feature` variant** lifts under the pointer, as its docs said it does: it never
  did. An interactive `GameCard` and `ThumbCard` also take their look under the pointer (the lift;
  the border, shadow and title colour) while they hold the keyboard's focus.
- **`ToastItem`'s close button** shows while the focus is anywhere in the toast, not only on the
  button.
- **`Breadcrumb`'s links** hold their name in a span (`[data-slot="breadcrumb-link-label"]`), which
  is what is cut short with an ellipsis; the link itself keeps the 12 rem limit.
- **`Carousel`'s dots** are drawn by the indicator's `::after`, no longer its `::before`.
- **A press on an `Input`'s or a `NumberInput`'s frame**, around its text, focuses the text.
- **The ring classes** of the components read the ring tokens
  (`focus-visible:ring-[length:var(--focus-ring-width)]` where they had `focus-visible:ring-2`),
  with the same 2 px values.

## Upgrading from 3.0.0

3.0.1 changes what an app may see or test:

- **Tooltips** hide (`visibility: hidden` on Ark's positioner) while their trigger is scrolled out
  of sight, and show again when it is back in sight.
- **A tooltip whose trigger holds the keyboard's focus** (`:focus-visible`, not a click's) as it
  opens no longer closes when the page scrolls, however it opened, as the scroll that brings a
  focused trigger into view used to close it at once. Any other tooltip still closes, one on a
  trigger focused by a click included.
- **`Tooltip`'s `positioning`** merges over the kit's options instead of replacing them: an app
  that passes options without a `placement` gets the kit's `top` (it got Ark's `bottom`), and its
  own `placement` still wins.
- **`Sidebar`** gives all its entries one tooltip, which shows the text of the entry it is on:
  a sidebar renders one `[data-slot="tooltip-content"]` (while it shows) instead of one per entry,
  only the entry it is on has `aria-describedby`, and an entry's trigger props come from that
  shared tooltip: an entry keeps the `id` the app gives it (a string; `SidebarItem` types it), and
  one without (or with an empty one) takes an id the sidebar generates. A tooltip on an entry that
  goes closes.

## Upgrading from 2.2

3.0.0 changes what code written for 2.2 may rely on:

- **`CircularSlider` is removed**: `AngleSlider` draws its ring with `variant="ring"` (and
  `thickness`), taking the same props; its `size` is 120 px by default (it was 100). The ring's
  track is `border` (it was `hover`, faint on a `Card`), `invalid` fills it in the danger colour,
  and disabled, it is dimmed to 0.5 (it was 0.64). It writes its value only when the circle inside
  its thumb's path is at least 37 px across (`size - thickness - thumb`, the thumb
  `max(thickness + 8, 16)` px); a smaller ring still announces it. Its parts are
  `data-slot="angle-slider"`, `angle-slider-control`, `angle-slider-thumb`,
  `angle-slider-ring-thumb` and `angle-slider-value` (they were `circular-slider…`). Its keyboard
  and pointer are `AngleSlider`'s (below).
- **`ToggleTooltip` is removed**: `IconToggle` replaces it, built on Ark's Toggle, with the same
  `label` (required, its tooltip and its name), `side`, `pressed` and `onPressedChange`; its other
  props go to its button (they went to the `Tooltip`). It takes `Toggle`'s `variant` (`ghost` by
  default) and `size` (`md`, a 30 px square; it was 34), its pressed look (the primary tint, its
  border in the full colour under the pointer) and `disabled`, which keeps it focusable
  (`aria-disabled`). A press shrinks it to 98%, as a button (it was 90%). Its tooltip
  waits the kit's 200 ms (it showed at once), and it is `[data-slot="icon-toggle"]`.
- **Overlay triggers**: `Menu`, `Popover`, `Sheet`, `Dialog`, `AlertDialog`, `Drawer`,
  `FloatingPanel` and `HoverCard` take either `trigger`, the trigger's visible content, or
  `triggerIcon`, an icon alone, with `triggerLabel`, required then, its accessible name and its
  tooltip. `triggerLabel` beside `trigger` no longer type-checks: the icon of an icon-only trigger
  of `Menu`, `Popover` or `Sheet` moves from `trigger` to `triggerIcon`. Each of them sets Ark's
  `ids.trigger`, which wins over the app's.
- **Panels focus their content first**: `Dialog`, `Sheet`, `Drawer` and `Popover` focus, as they
  open, the element marked `autofocus` (or `data-autofocus`), else their first field, else the panel
  itself, where Ark focused the close button; Ark's `initialFocusEl` still chooses another.
  `Dialog`, `Sheet` and `Drawer` set Ark's `ids.content`, and no longer set `ids.closeTrigger`;
  `Popover` sets `ids.content` when the app gives none. A `Tour` step takes the focus as it opens,
  and again when the focused action leaves with its step.
- **Overlay close buttons and footers**: the close buttons of `Dialog`, `Sheet`, `Drawer`,
  `Popover`, `FloatingPanel`, `Toast` and `Tour`, and the icon forms of `DialogClose`,
  `DrawerClose` and `PopoverClose`, are 26 px ghost `IconButton`s in `text-muted`, centred on the
  title's first line, keeping their `data-slot` (`dialog-close`…). They sit 16 px from the top and
  the end in `Dialog` (a 28 px button 14 px from them before), 23 px in `Sheet` and `Drawer` (14),
  20 px in `Tour` (a 32 px button, 70% opaque, 16 px) and 12 px in `Toast` (8); `FloatingPanel`'s,
  in its header, was 24 px. The footers of `Sheet`, `Drawer` and `Popover` are a band on the
  surface colour under a border, their buttons at the end (they were a plain row at the start),
  and every overlay's footer wraps its buttons when they don't fit. `closeLabel` of `Dialog`,
  `Sheet`, `Drawer` and `Tour` may be left out with `showClose={false}`.
- **Popups zoom in from what opened them** (`origin-(--transform-origin)`; they zoomed from their
  centre): the lists of `Combobox` and `Select`, `Menu`, `ContextMenu` (from the pointer),
  `HoverCard`, `Popover` and `Tooltip`, which zooms in as it shows and out toward its trigger as it
  hides (`animate-zoom-in`, `animate-zoom-out`; it faded in and vanished at once). `FloatingPanel`
  zooms out as it closes.
- **Every field is drawn by one recipe, `fieldVariants`** (exported, with its `FieldSize`): a
  sunken box with a border and no shadow, whose border turns `border-strong` under the pointer, and
  primary with a 3 px `primary/20` halo on focus (`danger` and `danger/20` while invalid), dimmed to
  0.5 while disabled. It takes `size` (`sm`, `md`, `lg`: 26, 30 and 40 px high), and draws `Input`,
  `Textarea`, `NativeSelect`, `NumberInput`, `PinInput`'s cells, `InputGroup`'s input and the
  fields of `Select`, `Combobox`, `Editable`, `DatePicker` and `ColorPicker`.
- **Three focus rings**, each drawn on keyboard focus only (`:focus-visible`; a text field shows
  its ring whenever it has the focus), in place of each component's own ring or the browser's
  outline:
  - the control ring, 2 px wide and 2 px outside the element, on the triggers of `Accordion` and
    `Collapsible`, the whole dial or ring of `AngleSlider`, `AssetCard` and `ThumbCard` (around
    their border), `BottomNavigation`'s items, `Breadcrumb`'s links, the days, months, years, arrows
    and view switch of `Calendar` and `DatePicker` (a focused cell raised over its neighbours,
    `z-index: 1`, so a range's band never covers its ring), `Carousel`'s arrows and dots, the copy
    button of `Clipboard`, `ColorPicker`'s trigger, area and slider thumbs and swatches,
    `ContextMenu`'s area, `FileUpload`'s dropzone, `Marquee`, `Pagination`'s links and arrows,
    `RatingGroup`'s stars (only after a key: Ark focuses a star from script after a click),
    `SegmentGroup`'s segments, `SkipNav`, `Slider`'s thumbs, `Splitter`'s handle (outside its line),
    `Steps`' triggers, `TagPicker`'s tags, `ThemeSwitch`'s buttons, `Toast`, `ToggleGroup`'s items,
    `VoteButtons` and the overlays' close buttons; a `LinkBox` draws it, following its radius, for
    its `LinkOverlay`, which draws none;
  - the field ring, the primary border with a soft 3 px halo, on the fields of `Combobox`,
    `DatePicker`, `Editable`, `PinInput` and `Select` (a solid 2 px ring before), on `Editable`'s
    text, `ColorPicker`'s hex and alpha fields, `Clipboard`'s value and `SignaturePad`'s pad;
  - the row ring, 2 px inside, on `Item`, `SidebarItem`, `VirtualList`, the rows of `VirtualTree`,
    `FileTree` and `HierarchyView` (1 px before) and an empty tree, `InspectorPanel`'s headers and
    `Listbox`'s highlighted option (in place of an outline round the list), and inside its frame,
    `ImageCropper`.
- **Labels and titles keep their line height**: the labels of `Field`, `Select`, `NumberInput`,
  `PinInput`, `Checkbox`, `Switch`, `RadioGroup` (the group's), `RatingGroup` and `Slider`, and the
  titles of `Toast` and `Alert`, are no longer `leading-none` (18 px for `text-sm`, they were 12.5
  px), and `Popover`'s and `Tour`'s titles are `leading-snug`: wrapped lines no longer touch. The
  label is 6 px above its control in `Select` (it was 4), `PinInput` and `SignaturePad` (8),
  `Combobox` (10), `RadioGroup` and `FileUpload` (12), as in the other fields.
- **Focus given back after a pointer**: `Menu`, `ContextMenu`, `Select` and `CommandPalette`, closed
  with the pointer, give the focus back without a focus ring (closed with the keyboard, with one).
- **Controls that turn off stay focusable**, as a disabled `IconButton`: `aria-disabled` in place of
  `disabled`, dimmed, refusing clicks and key presses, so the focus stays on a control that turns off
  under it and an icon-only one is still named by its tooltip. They are the arrows of `Pagination`
  (`PaginationPreviousTrigger` and `PaginationNextTrigger`) at the first and last pages, of `Carousel`
  at the first and last slides (without `loop`) and of `Calendar` and `DatePicker` at `min` and
  `max`; the triggers of a disabled `DatePicker` and `ColorPicker`; the disabled items of
  `ToggleGroup` and segments of `SegmentGroup`, which the arrow keys now reach (both groups take
  `disabled` themselves, turning every item off the same way, and a disabled `SegmentGroup` sends no value with its form, while a single segment that is off and chosen through `value` is sent); the buttons of a disabled
  `VoteButtons`; and `Steps`' back on the first step and next once every step is done. A test that
  looks for one of them `disabled` finds it by `aria-disabled="true"`.
- **`Accordion` and `Collapsible`**: `AccordionItem` requires `trigger`, its text; a trigger of
  either that shows only an icon takes it as `triggerIcon`, with `triggerLabel`, required, its
  accessible name and its tooltip. `Accordion` sets Ark's `ids.itemTrigger` and `Collapsible` its
  `ids.trigger`, which win over the app's. `Collapsible`'s trigger aligns a wrapped text to the
  start, and its icons keep their size.
- **`ActionBar`** requires `label`, its accessible name: it is a `toolbar`. It is never wider than
  the window less 2 rem, and sits 1.5 rem above the bottom safe area. It is one stop of the Tab
  order (its actions were one each): Tab reaches the action focused last, the first one at first,
  and the left and right arrow keys, Home and End move between its enabled actions.
- **`Alert`** centres its icon on the title's first line, drops the title's 4 px bottom margin, and
  wraps long words. The `default` variant shows an info icon in `text-muted` (it had none, so its
  text started further left than the others'), and every variant draws its icon in its tint's
  colour: `text-info`, `text-success`, `text-warning`, `text-danger` (they were in the text
  colour). A custom `icon` drawn in `currentColor` takes it too.
- **`AlertDialog`, `Dialog`, `Popover` and `Sheet`** take either `title` or, without one, a
  required `label`, their `aria-label`: one given neither no longer type-checks. `AlertDialog`'s
  buttons wrap a long label (at least 30 px high).
- **`AngleSlider`** takes `variant`: `dial` (the default) or `ring` (`CircularSlider`'s, above);
  `AngleSliderProps` types its props. ArrowUp raises the angle and ArrowDown lowers it, as the ARIA
  slider pattern says (Ark did the reverse). A press anywhere on it turns it to the pointer, and a
  drag keeps the needle or the thumb under the pointer (the dial turned by the angle the pointer
  moved). `showValue` (`true` by default) writes the angle.
- **`Announcement`** takes its text as `children` and what goes around it as the `start` (an icon,
  a tag) and `end` (an arrow) snippets, in place of everything in `children`. It stays on one line,
  never wider than what holds it, and cuts a long text short with an ellipsis (it wrapped into a
  lozenge).
- **`AspectRatio`** clips content that overflows it (`overflow-hidden`; an `overflow-*` class
  undoes it).
- **`AssetCard`** cuts a long kind short (`data-slot="asset-card-kind"`) before the meta
  (`data-slot="asset-card-meta"`).
- **`Avatar`** picks its colour from `personId`, the stable id of whom it shows (a person's account
  id, a studio's), where it summed the initials' code points (many people shared a colour, and
  two people with the same initials always did): `personId` or `tone` is required. `toneOf(id)`
  hashes an id (FNV-1a), no longer initials, and `AvatarProps` types the props.
- **`AvatarStack`** colours each person from their `id`, names each in horizon-design's `Tooltip`
  under the pointer (it was a `title` attribute; the avatar sits in a
  `[data-slot="avatar-stack-item"]` span), and shows one person at least whatever `max` (0 showed
  the chip alone, and a negative one left people out from the end). It overlaps its avatars by
  size (0, 2 and 4 px at `xs`, `sm` and `md`; 4 px before), and its overflow chip
  (`data-slot="avatar-stack-overflow"`) is drawn on top.
- **`Badge`** takes its icon as the `icon` snippet and its text as `children`, now required, in a
  `[data-slot="badge-text"]` span: it is never wider than what holds it (`max-w-full`), and cuts a
  long text short with an ellipsis (it ran out of its container).
- **`BottomNavigation`**'s items are at least 48 px high, and a label stays on one line, cut short
  with an ellipsis. The current page's item is semibold as well as primary (it was medium).
- **`Breadcrumb`** cuts a page's name short with an ellipsis past 12 rem (`max-w-48`) or the
  trail's width, so one long name no longer wraps the trail.
- **`Button`** wraps its content in a `[data-slot="button-content"]` span, and `loading` keeps
  its width: the spinner sits over the content, which turns transparent. Its `icon-xs`, `icon-sm`,
  `icon-md` and `icon-lg` sizes are removed, from `buttonVariants` and `ButtonSize` too: an
  icon-only button is an `IconButton`, and an icon-only trigger an overlay renders itself takes
  `iconButtonVariants({ variant, size })`, the same square (`ghost` by default):
  `buttonVariants({ variant: 'ghost', size: 'icon-md' })` is `iconButtonVariants()`. A button is
  never wider than its container, and a longer text is cut at its end (with an ellipsis in a
  `<span class="truncate">`), and under reduced motion a press no longer shrinks it.
- **`ButtonGroup`** raises a focused button over its neighbours (its children are `relative`); a
  vertical group is as wide as its widest button, and every button takes that width.
- **`Calendar` and `DatePicker`**: the view switch is named by the month, year or decade it shows
  alone; `translations.viewTrigger(view, nextView)` describes what it does (its
  `aria-description`), and is no longer called for the widest view. `translations.visibleRange`,
  required, writes a span of years, the year view's decade, such as `${start} – ${end}`; each view's
  table is named by the view switch's text (Ark named the decade's `2020 - 2029`).
  `Calendar` requires `translations.content`, the name of the calendar: its views sit in Ark's
  `DatePicker.Content` (`data-slot="calendar-content"`), so switching views keeps the keyboard
  focus in the calendar. The view switch holds its text itself (Ark's `RangeText`,
  `data-slot="calendar-range-text"`, is gone). The days follow `--cell-size` (36 px by default),
  and a range is filled between its ends. A disabled calendar disables and dims its days, months
  and years and dims its view switch and weekday headers (they stayed as they were); disabled or
  unavailable days are dimmed to 0.5 (0.64 before), and so are disabled arrows (0.4). The arrows
  are `default` icon buttons and, with the view switch, medium controls, 30 px high (they were 32):
  each view is 2 px shorter. The previous arrow is `data-slot="calendar-previous-trigger"` (it was
  `calendar-prev-trigger`).
- **`Card`**: a header alone keeps a 14 px bottom padding.
- **`Carousel`** centres its arrows on the slides (`data-slot="carousel-viewport"`), its dots are
  drawn by `::before` inside 24 px targets, in a 32 px row, and under reduced motion its arrows,
  dots and the dots' keys change the slide at once. The previous arrow is
  `data-slot="carousel-previous"` (it was `carousel-prev`).
- **`Checkbox`** requires a name: `label`, `children` or, for a box shown alone, an `aria-label`
  (given to its input), one only. Its label is in the regular weight (it was `font-medium`), an
  unchecked box's border turns `border-strong` under the pointer, and Ark's `invalid` turns the box
  danger, filled when checked. The box is centred on the label's first line, and the size's text
  class is set on the root (it was on the label).
- **`CircularProgress`** writes `valueText` in its centre only when the ring's hole is at least 32
  px across (`size - 2 * strokeWidth`); a smaller ring still announces it. Its track is `border`,
  as `Slider`'s (it was `hover`, faint on a `Card`).
- **`Clipboard`** requires `label`, which names its value, now a read-only text field
  (`hideLabel` keeps it for assistive technology only): focusing it selects the value, and a long
  value scrolls. The field and the copy button are 30 px high (they were 32).
- **`ColorPicker`**: `labels.copy(value, copied)`, required, names the copy button now beside each
  value of `formats` (a `Clipboard`), and `labels.format(format)`, required, names the value's
  field for assistive technology (such as "Hex"). The trigger is named by `labels.trigger` alone,
  and the visible `label` names the hex field. The swatches are 24 px squares that wrap onto more
  lines (they shared one line), each named in a tooltip, the chosen one ringed in the text colour
  and pressed (`aria-pressed`). `labels.areaValue` and `labels.hueValue` receive whole numbers, and
  `labels.alphaValue` the alpha to two decimals. The hex field and the trigger are 30 px high (they
  were 32), and the popover's hex and alpha fields 26 px (28), each field drawn by the field recipe,
  without a shadow; the trigger has no shadow either. Disabled, the label, the hex field and the
  trigger are each dimmed to 0.5.
- **`Combobox`** takes `size` (`md` by default): the field is 30 px high at `md` (it was 32), with
  no shadow. Its open button shows `down-line`, as `Select` (it showed `selector-vertical-line`).
  A chosen option is tinted primary beside its check, now primary too, where it took the
  highlighted option's fill. `invalid` turns the field danger, a disabled field and its open
  button are dimmed, and the list scrolls when it doesn't fit.
- **`CommandPalette`** is drawn as the other overlays: the full scrim (`bg-scrim`; it was
  `bg-scrim/50`), 30 px rows (34), disabled commands dimmed to 0.5 (0.45). The line under the
  search field turns primary, twice as thick, while the field has the focus.
- **`ContextMenu`** draws its items, labels and separators with `Menu`'s (16 px icons, wrapping
  labels), stays inside the window and scrolls, and gives the focus back to what had it before the
  right click. Its content sits in an area in the tab order (a `div` with `rounded-lg`, `class`
  merged onto it; it was `display: contents`), named by `label`, required, from which Shift+F10 or
  the Menu key opens the menu at the area's top left corner.
- **`DataList`** is a grid whose labels share one column (at most half the width), so the values
  line up; each item is `display: contents`, so a class on `[data-slot="data-list-item"]` draws no
  box. Long text wraps.
- **`DatePicker`** requires `placeholder`, which Ark replaced with its English `mm/dd/yyyy` when
  it was left out. It takes `size` (`md` by default): the field is 30 px high at `md` (it was 32),
  with no shadow. Its calendar button is a ghost icon button (`data-slot="date-picker-trigger"`;
  it was a bare icon) of 22, 26 or 30 px at `sm`, `md` and `lg`, as far from the field's end as
  from its top and bottom. Disabled, the field and the button are dimmed to 0.5.
- **`DialogClose`** with `children` no longer takes `label`: its visible content names it. Its
  icon form is at full opacity (it was 70%).
- **`Drawer`** is rounded on its inner edge, as `Sheet` is, and keeps its header's text 56 px clear
  of the close button (`pr-14`). **`DrawerClose`** without `children`
  is the close icon at the top right, named by `label`, which is also its tooltip, and it takes
  `class`.
- **`Editable`** takes `size` (`md` by default): the field and the text are 30 px high at `md`
  (they were 32), with the field's 10 px side padding (it was 12). When an edit ends by Enter or
  Escape, the focus returns to the text without starting a new edit; a long value is cut short on
  one line. Disabled, the text is dimmed; disabled or read-only (`readOnly`), it shows no hover
  look and no text cursor.
- **`FacetedSearch`** is a size container (`[data-slot="faceted-search"]`): below 40 rem of its
  own width, the facets (`data-slot="faceted-search-facets"`) go above the results, side by side,
  and the results take the whole width. The sort goes under the search field when the results
  column is too narrow for both.
- **`Field`** marks a `required` field's label with `requiredIndicator` (`*` by default,
  `data-slot="field-required-indicator"`), and dims its label when disabled.
- **`FileUpload`** lists the files it holds under the dropzone (`data-slot="file-upload-item"`):
  an accepted file's name and size, a rejected file's name and why (each reason once), in the
  danger colour, each with a remove button. It requires `removeLabel(file)`, the remove button's name and tooltip, and
  `errorText(error)`, the text of a refusal from Ark's error code (`FILE_INVALID_TYPE`,
  `FILE_TOO_LARGE`, …).
- **`Float`** keeps its 1.5 rem from the window's edges measured from the device's safe area
  (`env(safe-area-inset-*)`), and stacks at z-index 30 (it was 20, `BottomNavigation`'s), above
  the bar.
- **`FloatingPanel`**: a long title wraps beside the close button.
- **`Frame`** takes either `title` or, without one, a required `label`: its content scrolls in a
  `ScrollArea`, a region named by `label`, or else by `title`.
- **`GameCard`** `feature`: the whole card lifts under the pointer and carries the shadow and the
  radius (they were on the art, now `data-slot="game-card-art"`), and a long name is cut short.
- **`GameHero`** is a size container: below 32 rem wide, its name, icon and padding shrink, and the
  name wraps onto two lines (it was cut short on one).
- **`HorizonLayout`** requires `formatRatio`, which writes a split's ratio in the app's language
  (its label while resizing and its handle's `aria-valuetext`), in place of horizon-layout's
  English "40.00%". It shows a maximised view under a 32 px bar
  (`data-slot="horizon-layout-maximized-bar"`) holding the view's title and the restore button (a
  ghost icon button; it was a bordered one floating over the view's top right corner), which shows
  the restored view in its tab group (its active tab) and gives that group the focus; `restoreButton` renders at the bar's end. The
  wrapper is `data-slot="horizon-layout"`. With horizon-layout 2.1.1, a click, a drag or a drop on
  a tab no longer draws the focus ring (the keyboard still does), and a tab keeps its width as it
  becomes active (the titles' hidden `::after` copy, in the active weight).
- **`IconButton`**, `disabled`, is `aria-disabled` instead of `disabled`: it stays focusable and
  hoverable, so its tooltip still names it, and ignores clicks and key presses (its `onclick` isn't
  called, its form isn't submitted). A test that looks for a `disabled` button finds it by
  `aria-disabled="true"`. A `data-slot` given to it wins over `icon-button`, and its tooltip finds
  it by its `id`, so it can be another component's part (its `asChild`).
- **`InputGroup`** takes `size` (`md` by default), which its `Input`s without a `size` and its
  `InputAddon`s follow: an addon's padding is 10 px at `md` (it was 12), and an addon alone is
  rounded on every corner. The group draws the focus ring round all its parts, their borders
  primary (danger when the input is invalid), in place of a ring round the input alone; the
  pointer over it strengthens every part's border, and a disabled input dims the addons.
- **`InspectorPanel`** requires `handleLabel`, the drag handles' tooltip, such as "Drag to
  reorder". Its headers are 28 px high whatever their text, and a subtitle takes at most half the
  header. With `onRemove`, a card marked `removable: false` keeps the remove button's place empty
  (`data-slot="inspector-panel-remove-placeholder"`), so its subtitle lines up with the others'.
- **`Item`**'s children may shrink below their content's width (`min-w-0`, icons excepted) and a
  long word wraps (`wrap-anywhere`), so nothing runs out of the row: give a label `truncate` to cut
  it short instead.
- **`Kbd`**: the command key's icon is `1em` (it was `1.1em`), and its printed name comes first in
  the DOM.
- **`LinkOverlay`** and **`SkipNav`** require `children`, their text.
- **`Listbox`** is a sunken, bordered box without a shadow (it was drawn as a popover); the
  option under the pointer or highlighted by the keyboard takes the surface fill (it was the hover
  fill), and a chosen option keeps its primary tint over it. An option takes an `icon`, and
  `iconOnly` shows the icons alone, each option's `label` as its name and tooltip.
- **`Marquee`** is a tab stop (`tabindex="0"`), and pauses while the focus is in it.
- **`Menu`** stays inside the window and scrolls; an item is at least 30 px high and wraps a long
  label (it was one 30 px line), and `MenuGroupLabel` is semibold. A `MenuItem` takes its visible
  content (`children`, now required), or an `icon` alone with its required `label`, its accessible
  name and its tooltip.
- **`NativeSelect`** takes `size` (`md` by default); its chevron is as far from the end as the text
  from the start (10 px at `md`, it was 12), and is dimmed with a disabled select.
- **`NotificationCenter`** no longer puts `unreadLabel` in parentheses: give it the punctuation it
  needs. Only a notification with an `href` is tinted under the pointer, and the heading takes the
  focus when "Mark all as read" goes.
- **`NumberInput`** takes `size` (`md` by default): the field is 30 px high at `md` (it was 36).
  `children`, a hint, shows under the field (it was between the label and the field), and a step
  button is dimmed at its bound.
- **`Pagination`**'s page links, arrows and ellipses are medium controls, 30 px high (they were
  32), and the page links widen to long numbers (`min-w-control-md`, tabular figures). Below the
  `sm` breakpoint, the built-in controls show `compactText`, required unless `children` replaces
  them, between the arrows in place of the page links (`data-slot="pagination-compact-text"`).
  **`PaginationPrevTrigger` is renamed `PaginationPreviousTrigger`**
  (`data-slot="pagination-previous-trigger"`; it was `pagination-prev-trigger`). It and
  **`PaginationNextTrigger`** require `label`, always their accessible name and tooltip, and are
  30 px squares for an icon.
- **`PinInput`**'s fields take the field recipe at `lg`: 14 px text (`text-md`, it was 12.5).
  `children`, a hint, shows under the fields (it was between the label and the fields).
- **`PlayerCount`** `inline` wraps a long label onto more lines, never wider than what holds it,
  the count kept on one line and the dot centred on the first (it stayed on one line, and ran out).
- **`Popover`**: `closeLabel` adds a close button at the top right. **`PopoverClose`** loses
  `iconOnly`: without `children`, it is the close icon at the top right, named by `label`, which is
  also its tooltip; with `children`, it takes no `label` (its visible content names it, and Ark's
  English "close" is left out).
- **`Progress`** requires `label`, its accessible name (a bar named by its value said nothing of
  what progresses), and `hideLabel` keeps it for assistive technology only. It takes `min` (0 by
  default) and clamps `value` between `min` and `max`; its track is `bg-border`, as `Slider`'s (it
  was `bg-surface`, unseen on a `Card`).
- **`Prose`** styles nested content too (descendant selectors), `h4` to `h6`, nested lists, `pre`
  and the margin under a `blockquote`; a last child loses its bottom margin at every depth.
- **`QrCode`** draws a quiet zone of 4 modules at every size (`encoding.border` is always 4), in
  place of a 12 px padding: `size` includes it, so the modules are smaller.
- **`RadioGroup`** requires the group's name: `label` or, without one, an `aria-label`, one only.
  Under the pointer, an unchosen circle's border turns `border-strong`. Each circle is centred on
  its label's first line, and the size's text class is set on the option (it was on its label).
- **`RatingGroup`** dims its label too when disabled, and read-only stars show no pointer.
- **`ScrollArea`** scrolls wide content too: a horizontal scrollbar, also
  `data-slot="scroll-area-scrollbar"`, shows while the content is wider than the region, which then
  takes the keyboard focus.
- **`SegmentGroup`**'s track is 26, 30 or 40 px high at `sm`, `md` and `lg` (it was about 32, 36
  and 41), and the `default` track is rounded as a `Button` of its size. The `default` track is
  sunken (`bg-sunken`, it was `bg-hover`) with 2 px between its segments (it was 4), and the
  chosen segment is raised as a surface with no border, as `ThemeSwitch`'s thumb. An item's
  `label` is a string, no longer a snippet: an icon goes in its `icon` snippet, and `iconOnly`
  shows it alone, with `label` as its tooltip and accessible name (`SegmentItem` types an item).
- **`Select`** takes `size` (`md` by default): the field is 30 px high at `md` (it was 36), with no
  shadow. A long value or placeholder is cut short with an ellipsis and never widens what holds the
  field (`min-w-0`); the chevron is `text-muted` (it was 50% opaque). The list scrolls, is at most
  28 rem wide and wraps long options; a chosen option is tinted primary beside its check, now
  primary too, and only the highlighted option takes the hover fill (it was also drawn under the
  pointer).
- **`Separator`**, vertical, stretches to its flex or grid row (`self-stretch`, in place of
  `h-full`): elsewhere, give it a height.
- **`Sheet`** keeps its header's text 56 px clear of the close button (`pr-14`; it was 48).
- **`Sidebar`** requires `label`, and its `header` snippet receives `{ collapsed }`, so it can show
  the brand's mark alone in a collapsed sidebar. **`SidebarItem`** takes its text as `label`, a
  required string, and its icon as the `icon` snippet, in place of `children`: a long label is cut
  short with an ellipsis, and a collapsed sidebar shows `label` as the entry's tooltip and hides
  `end`, so the tooltip and the accessible name are the same text.
- **`SignaturePad`** keeps its clear button in place, `aria-disabled` while the pad is empty (Ark
  hid it), and off on a read-only or disabled pad, which it no longer clears; it is a `Button` of
  size `sm`, 26 px high with 12.5 px text (it was 28 px with 11.5 px muted text). `disabled` is its
  own prop. The strokes are drawn in the kit's own `<svg>`, without Ark's English title, and a
  click on the label focuses the pad without a focus ring.
- **`Slider`** requires `label`, which names the thumbs (Ark's `aria-label` did, when given), and
  `hideLabel` keeps it for assistive technology only. A long label wraps beside the values, which
  stay on one line; the thumbs show a grab cursor and a ring under the pointer, and a click on the
  label focuses the first thumb without a focus ring.
- **`Spinner`** keeps turning under reduced motion, one turn in 2 s (it stopped after one turn,
  and read as stuck).
- **`Splitter`**'s handle takes the pointer over 24 px (its line stays 6 px), above the panels.
- **`Steps`** draws its current and completed steps (they looked like the others): the triggers
  are one tab stop (the current step's, or the last once every step is done) moved by the arrow
  keys, Home and End; in a `linear` flow the other triggers
  are disabled; back and next are `Button`s (`default` and `primary`, 30 px high); on a phone the
  current step shows its title, and the others, which show only their numbers, show theirs as
  tooltips. `Steps` sets Ark's `ids.triggerId`, which wins over the app's. `prevLabel` is renamed
  `previousLabel`, and the back button is `data-slot="steps-previous-trigger"` (it was
  `steps-prev-trigger`).
- **`Switch`** requires a name: `label`, `children` or, for a switch shown alone, an `aria-label`
  (given to its input), one only. Its label is in the regular weight (it was `font-medium`), under
  the pointer a 2 px `border-strong` rim rings the track, and Ark's `invalid` turns the track's
  edge danger (and the checked track). The track is centred on the label's first line, and the
  size's text class is set on the root (it was on the label).
- **`Table`**: the header row has no hover tint, no row is tinted when `data-state="selected"`, the
  caption is no longer at the bottom (`caption-bottom` removed), and `<thead>` no longer borders
  each of its rows (the header row keeps its own border).
- **`TagPicker`** dims a tag that can't be chosen (disabled, or past `max`) to 0.5, as the other
  controls (it was 0.4).
- **`Textarea`** has no shadow, and a 10 px side padding (it was 12), as an `Input`.
- **`ThemeSwitch`** is a pill: its track, thumb and buttons are round, and it is 26 px high at `sm`
  and 30 px at `md` (it was 28 and 32).
- **`ThumbCard`** is rounded like the other cards (10 px, `rounded-lg`; it was 14) and no longer
  clips its content: the preview (`data-slot="thumb-card-preview"`) does.
- **`Timer`** has two `IconButton`s (`default`, 30 px) in place of Ark's four action triggers: one
  starts, pauses and resumes, keeping the focus, and one resets.
- **`Toast`**: the close button is at full opacity while the toast is hovered (it was 70%), and
  always shown on a touch screen; the title loses `tracking-tight`. `Toaster` narrows to fit
  between its offsets, at most 24 rem wide.
- **`Toggle`** takes `Button`'s looks and sizes: `variant` is `default` (a bordered button, which
  replaces `outline`), `ghost` (borderless, which replaces the earlier `default`) or `art`, and is
  `default` when left out; `size` adds `xs`, and the sizes are 22, 26,
  30 and 40 px high (`sm`, `md` and `lg` were 28, 36 and 40). Pressed, it takes `Button`'s `tint`,
  the primary tint with primary text (it was filled with the primary colour), its border in the
  full colour under the pointer. Its text, `children`, is required: an icon-only toggle is an
  `IconToggle`. `ToggleVariant` and `ToggleSize` type its looks and sizes.
- **`ToggleGroup`** is for several choices only: `multiple` is removed, and every group lets
  several items be pressed (each a button with `aria-pressed`). For one choice, use
  `SegmentGroup`. An item is `{ value, label, icon?, iconOnly?, disabled? }` (`ToggleGroupItem`):
  `content` is removed, `label`, required, is the item's text, and `iconOnly` shows `icon` alone
  with `label` as its tooltip and accessible name. The track is 30 px high, an `md` control (it
  was 38), sunken (`bg-sunken`, it was `bg-hover`), with 24 px items, and a pressed item is
  raised as a surface with no border.
- **`Tooltip`** requires `content`.
- **`Tour`** has `Dialog`'s surface (`bg-raised`, `rounded-xl`, `border-border-strong`); its
  actions are `Button`s, 30 px high: `default` to dismiss or go back, `primary` otherwise. Its
  title loses `tracking-tight`.
- **`VirtualTree`, `FileTree` and `HierarchyView`** draw the caret in `text-muted` (it was
  `text-faint`). `HierarchyView` draws an object with a box (`box-3-line`) when `icon` doesn't
  replace it (it was a file).
- **`VoteButtons`** shows `labels.up` and `labels.down` in each button's tooltip (they were only
  announced), and keeps its width whatever the vote: the count sits in a `[data-count]` grid. The
  voted button's radius follows the track's curve (7 px, it was 6).
- **The height animations are renamed** for what they do: `animate-slide-down` is
  `animate-expand` and `animate-slide-up` is `animate-collapse` (keyframes `expand` and
  `collapse`).
- **`animate-collapsible-open`, `animate-collapsible-close` and `animate-pulse-soft` are removed**:
  nothing used them. The first two did what `animate-expand` and `animate-collapse` do; for a soft
  pulse, use Tailwind's `animate-pulse`, as `Skeleton` does.
- **New animations and token**: `animate-slide-in-from-below` and `-from-above`, with
  `animate-slide-out-to-below` and `-to-above` (a 0.5 rem slide with a fade); `h-nav-item`
  (`--spacing-nav-item`, 34 px), the height of a `SidebarItem`.
- **Under reduced motion**, `base.css` also sets every `animation-delay` and `transition-delay` to
  0: a delayed animation starts at once (one that fills backwards held its hidden first frame).

## Upgrading from 2.1

2.2.0 changes what a screen reader user may hear:

- **`Combobox`** on Apple devices announces the highlighted option by its label alone, where an
  option already chosen was announced as "…, selected", in English whatever the app's language. An app that wants the choice said gives `translations.highlightedItem`, which makes
  the text from the option's `label` and whether it is `selected`.

## Upgrading from 2.0

2.1.0 changes what an app may see or test:

- **Token values:** the text colours that fell short of 4.5:1 moved in lightness, hue kept: `muted`
  and `faint`, `primary` and `server`, `danger`, and `code-comment` in both themes, and in the light
  theme `success`, `local`, `info` and `code-number`. Code that copied a hex from
  `horizon-design/tokens` gets the new values.
- **`tracking-overline` is removed**, with the uppercase labels it spaced: section labels
  (`SidebarSection`, `FacetedSearch`'s legends) are sentence case, small and semibold.
- **`Button`'s `tint` and `danger` variants** mark their hover with the full-colour border instead of
  a darker tint.
- **`InspectorPanel`** draws its components as flat sections divided by hairlines, not bordered
  cards; its drop line is `[data-slot="inspector-panel-drop-line"]`, with `data-edge` `top` or
  `bottom`.
- **`AssetCard`** shows its `kind` as muted text, no longer a `Badge`.
- **`TagPicker`'s** tags and **`PlayerCount`'s** overlay are rounded like the controls (6 px), no
  longer fully.
- **`GameCard`** without a thumbnail draws its art box with the `sunken` fill (it was `raised`).

## Upgrading from 1.0.0

2.0.0 changes what code written for 1.0.0 may rely on:

- **`Tabs` is removed.** Use `SegmentGroup` with `variant="underline"`, and render the view of its
  `value` below it: `<SegmentGroup variant="underline" items={…} bind:value />` then
  `{#if value === 'overview'}…{/if}`. Its items are `{ value, label, disabled? }` (a tab's
  `content` snippet has no counterpart), and it is a radio group for assistive technology, not a tab
  list.
- **Names are spelled out**: `theme.init()` is `theme.initialize()`, and its options type
  `ThemeInitOptions` is `ThemeInitializeOptions`.
- **`AssetCard`, `Item` and `ThumbCard` are interactive only with an action.** Without `href` or
  `onclick` they are plain displays: no hover, no pointer, no focus. An `AssetCard` with `onclick`
  is a button; it is a toggle (with `aria-pressed` and the chosen look of `selected`) only with
  the new `selectable` prop, so a picker adds `selectable`. An `Item` with `onclick` is now a
  `<button>` (and with `href` an `<a>`): its content must hold no other control.
- **`ColorPicker`**: `labels.formats`, required, names the list of the colour's values now shown
  under the controls (`formats={[]}` hides it). The hex fields show 8 digits (`#RRGGBBAA`).
- **`Calendar` and `DatePicker`** always show six weeks. The view switch's name is now the visible
  month, year or decade, then `translations.viewTrigger`'s text (`"March 2026, show the month
view"`): write that text to follow the date.
- **`ThemeSwitch`** names each mode in a `Tooltip` instead of a `title` attribute.
- **`DatePicker`'s** calendar has `Calendar`'s 36 px cells (they were 32 px). `Calendar`'s size
  follows `--cell-size`, set through its `class` as in 1.0; a `w-full` class no longer stretches it.
- **`ScrollArea`** requires `label`, which names its viewport, a region: the viewport takes the
  keyboard focus while its content overflows (so the keyboard can scroll it), and a test that tabs
  across a scrolling region meets one more stop.
- **Every icon-only button of the kit** shows its accessible name in a tooltip (the close buttons of
  `Dialog`, `Drawer`, `Sheet`, `FloatingPanel`, `Toast` and `Tour`, the arrows and dots of
  `Carousel` and the arrows of `Calendar`, `DatePicker` and `Pagination`, the buttons of `Timer`,
  `NumberInput`, `Clipboard`, `Combobox`, `ColorPicker`, `ThemeSwitch`, a collapsed `Sidebar`'s
  items, `ToggleGroup`'s icon items and `HorizonLayout`'s restore button): a test that counts the
  elements of role `tooltip` finds them.
- **`Table`**: a column renders its `cell` snippet with the row (`cell: Snippet<[Row]>`), in place
  of the per-row snippet cells, and `columns` and `rows` are required; `Table` is generic over the row type, and `TableColumn<Row>` types a column.
- **`DialogClose`** without children (the close icon) requires its `label`, which is also its
  tooltip.
- **`Tooltip`**: the props its `trigger` snippet receives no longer carry `data-scope`, `data-part`
  and `data-state`; give `triggerId` when the element is another component's trigger (with the same
  id in that component's `ids`). Its content now sits above every layer (dialogs, toasts, the tour).
- **`FileUpload`**: the dropzone is named by `prompt` and `hint` together, and the file input is no
  longer inside it: a test that finds the dropzone by `prompt` alone, or the input inside the
  dropzone, needs updating.
- **Tokens**: the light theme's `warning` is a gold (`oklch(0.51 0.104 84)`, it was
  `oklch(0.54 0.116 70)`) and its `warning-subtle` and `warning-border` follow; the five avatar
  tones are darker (white initials keep 4.5:1); `art-scrim-hover` is new. Code that copied a hex
  from `horizon-design/tokens` gets the new values.

## Developing

Requirements: Node 26 and pnpm 12 (`.node-version`, `packageManager`).

```sh
pnpm install
pnpm dev     # the docs site on http://localhost:5173
pnpm lint    # Prettier and ESLint
pnpm check   # svelte-check
pnpm test    # vitest: the token pipeline and component tests (jsdom)
pnpm test:browser  # Playwright: builds the docs site, then measures it in Chromium
pnpm build   # the docs site (build/) and the package (dist/)
```

The browser tests need Playwright's Chromium once: `pnpm exec playwright install chromium`.

- `src/lib/components/<name>/`: one directory per general component, with its `index.ts`, its
  tests (`*.test.ts` in jsdom, `*.browser.ts` in Chromium for what needs layout: sizes,
  positions, radii, focus rings) and any helper module. `src/test/` holds the tests' shared
  setup and helpers.
- `src/lib/editor/`: the editor kit's components, exported as `horizon-design/editor`.
- `src/lib/styles/`: the stylesheet's parts (fonts, scale, base, motion, frosted, overlay
  insets), imported by `src/lib/horizon-design.css`; `src/lib/generated/` holds the generated token
  files (gitignored).
- `src/lib/theme.svelte.ts` and `src/lib/motion/`: the theme controller and page motion.
- `src/lib/focus/`: focus handling shared by the overlays: `QuietFocusReturn` gives the focus
  back without a ring when an overlay is closed with the pointer.
- `scripts/tokens/`: the token source and the generator, which converts OKLCH to hex with [colorjs.io](https://colorjs.io) when the library is built.
- `src/routes/`: the docs site, one page per component (`sections/<Name>.svelte`), listed in
  `src/routes/navigation.ts`; `shell.browser.ts` measures its shell in Chromium, and
  `property-schema.ts` is the example schema `PropertyGrid`'s page and tests share.

Every new component gets a docs page with live examples and component tests. Publishing: a push
to `main` that bumps the version publishes to npm and deploys the docs site.

Upgrading horizon-layout: `src/lib/editor/horizon-layout/horizon-layout.css` is a copy of the
library's default theme with horizon-design's differences, listed in its header. Diff the
library's default theme (`src/lib/horizon-layout.css` in horizon-layout) between the version
pinned in `package.json` and the new one, apply that diff to the copy, keeping the listed
differences, and update the version the header names.

## Fonts

Two variable fonts are self-hosted and bundled with the stylesheet (`src/lib/fonts`, published in
`dist/fonts`), each split into a Latin and an extended subset:

- **Horizon Sans** (`--font-sans`, variable weight and width) is a subset of
  [Encode Sans](https://github.com/thundernixon/Encode-Sans), Copyright 2020 The Encode Project
  Authors, renamed as its licence requires: the SIL Open Font License reserves the name
  "Encode Sans" for the unmodified font, and a subset is a modified version.
- **Lilex** (`--font-mono`, variable weight), Copyright 2019 The Lilex Project Authors
  ([Lilex](https://github.com/mishamyrt/Lilex)), is subset under its own name: its licence reserves
  no name.

Both are under the SIL Open Font License 1.1, shipped next to them: `OFL-EncodeSans.txt` and
`OFL-Lilex.txt`.

The Horizon Sans files are the Encode Sans subsets of commit `12ca3cd` with their names changed by
`scripts/fonts/rename-horizon-sans.py` (family, full name, PostScript name, unique ID and
typographic family; nothing else). fontTools runs once, outside the project's dependencies, here in
a throwaway container; the same input gives the same files:

```sh
mkdir -p /tmp/horizon-sans
for subset in latin latin-ext; do
	git show 12ca3cd:src/lib/fonts/EncodeSans-$subset.woff2 > /tmp/horizon-sans/EncodeSans-$subset.woff2
done
docker run --rm -v /tmp/horizon-sans:/fonts -v "$PWD/scripts/fonts:/scripts:ro" -w /fonts \
	python:3.13-slim sh -c 'pip install fonttools==4.68.0 brotli==1.2.1 && for subset in latin latin-ext; do
		python -I /scripts/rename-horizon-sans.py EncodeSans-$subset.woff2 HorizonSans-$subset.woff2
	done'
cp /tmp/horizon-sans/HorizonSans-*.woff2 src/lib/fonts/
```

### Fallback faces

Until a font file arrives, and while the extended subset of a character outside the Latin one
loads, text is drawn in size-matched fallback faces, which `--font-sans` and `--font-mono` name
right after each font: fonts installed on the device (`local()`), scaled (`size-adjust`) so their
average character is as wide as the kit's font's, and given its ascent, descent and line gap
(`ascent-override`, `descent-override`, `line-gap-override`). Text then takes the same room before
and after the font swaps in, so nothing moves. Each has a face for each weight band, matched to
the kit's font at 400 (weights 100 to 449), 500 (450 to 549), 600 (550 to 649) and 700 (650 to
900), drawn with the device font's regular up to 549 and its bold from 550:

| Font         | Fallback faces, in the order of the stack                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Horizon Sans | `Horizon Sans Fallback Arial` (Arial, Helvetica or Liberation Sans), `… Roboto`, `… DejaVu Sans`                  |
| Lilex        | `Lilex Fallback Menlo` (Menlo or DejaVu Sans Mono), `Lilex Fallback Courier New` (Courier New or Liberation Mono) |

`src/lib/styles/font-fallbacks.css` is generated by `scripts/fonts/fallback-faces.py`, which reads
the kit's fonts and measures each device font in a file of the same widths (Liberation Sans for
Arial and Helvetica, DejaVu Sans Mono for Menlo, Liberation Mono for Courier New), from Debian's
packages. Run it again whenever a font file changes, with fontTools in a throwaway container as
above, its image pinned by digest (Debian 13), so the pinned packages install (the same input gives
the same file):

```sh
docker run --rm -v "$PWD/src/lib/fonts:/fonts:ro" -v "$PWD/scripts/fonts:/scripts:ro" \
	python:3.13-slim@sha256:e48f59cdba69a3cbd9ed2cf0f348d90d45a8d350d98134cf1070bc106ee9ed90 sh -c 'apt-get update -qq && apt-get install -y -qq --no-install-recommends \
		fonts-liberation=1:2.1.5-3 fonts-dejavu-core=2.37-8 fonts-roboto-unhinted=2:0~20170802-4 >/dev/null &&
	pip install -q --root-user-action=ignore fonttools==4.68.0 brotli==1.2.1 &&
	python -I /scripts/fallback-faces.py /fonts' > src/lib/styles/font-fallbacks.css
pnpm exec prettier --write src/lib/styles/font-fallbacks.css
```

`src/lib/styles/fonts.browser.ts` lays a paragraph out in each font, then with the font files
blocked, and checks the fallback takes the same room.

## Licence

MIT, except the fonts in `src/lib/fonts` (`dist/fonts` in the package), which are under the SIL
Open Font License 1.1 (see [Fonts](#fonts)).
