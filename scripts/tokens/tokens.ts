/**
 * The single source of horizon-design's colour and elevation tokens: one OKLCH palette and, for
 * each theme, the semantic tokens mapped onto it (values from the approved U0 mockups).
 *
 * Every value lies inside sRGB (the generator refuses one that doesn't), so the CSS and the
 * exported hex show the same colour on every display; where a mockup value fell just outside sRGB,
 * its chroma was lowered to the sRGB boundary, which changes nothing visible on an sRGB screen.
 *
 * `generate.ts` turns this file into the library's theme CSS (CSS variables per theme plus the
 * Tailwind theme) and into the exported hex values. Components use only the semantic tokens,
 * through Tailwind (`bg-surface`, `text-muted`, `border-border`…) or `var(--surface)`.
 * @module
 */

/**
 * The shared palette: neutrals with a trace of violet, an orange ramp and the status hues, the same
 * in both themes.
 */
export const palette = {
	'neutral-0': 'oklch(1 0 0)',
	'neutral-25': 'oklch(0.975 0.002 285)',
	'neutral-100': 'oklch(0.945 0.003 285)',
	'neutral-800': 'oklch(0.225 0.006 285)',
	'neutral-850': 'oklch(0.215 0.006 285)',
	'neutral-950': 'oklch(0.165 0.005 285)',
	'neutral-1000': 'oklch(0.128 0.005 285)',
	ink: 'oklch(0.2 0.01 285)',
	'orange-300': 'oklch(0.82 0.12 58)',
	'orange-400': 'oklch(0.765 0.156 52)',
	'orange-500': 'oklch(0.725 0.182 49)',
	'orange-600': 'oklch(0.69 0.185 46)',
	'orange-800': 'oklch(0.512 0.154 42)',
	'red-400': 'oklch(0.69 0.2 19)',
	'red-600': 'oklch(0.52 0.207 19)',
	'green-400': 'oklch(0.72 0.15 162.5)',
	'green-600': 'oklch(0.506 0.109 162.6)',
	'yellow-400': 'oklch(0.86 0.17 95)',
	'yellow-500': 'oklch(0.82 0.165 92)',
	'sky-400': 'oklch(0.754 0.139 232.7)',
	'sky-600': 'oklch(0.52 0.13 245)',
	'violet-400': 'oklch(0.7 0.16 300)',
	'violet-600': 'oklch(0.52 0.19 300)'
} as const;

/** A palette entry's name. */
export type PaletteName = keyof typeof palette;

/** The two themes. Dark is the default (`:root`); light applies under `data-theme="light"`. */
export const themes = ['dark', 'light'] as const;

/** A theme's name. */
export type Theme = (typeof themes)[number];

/**
 * A token's value: a palette entry, the same entry with an alpha (`[name, alpha]`), or an OKLCH
 * literal for a colour one token alone has, among them the text colours, whose lightness is the
 * one that keeps 4.5:1 on every surface.
 */
export type ColorValue = PaletteName | readonly [PaletteName, number] | `oklch(${string})`;

/** What each semantic colour token is for (shown in the generated CSS and the docs). */
export const colorTokenDocs = {
	background: 'The page and window background.',
	sunken: 'Recessed areas: sidebars, title bars, input fields, segmented-control tracks, code.',
	surface: 'Cards, panels and default buttons.',
	raised: 'Popovers, menus, dialogs and hover cards.',
	frosted:
		'The translucent fill of what floats over a picture, with the backdrop blurred behind it.',
	hover: 'The translucent fill of a hovered row, item or ghost button.',
	active: 'The translucent fill of a pressed or current item.',
	border: 'Default borders and dividers.',
	'border-strong': 'Borders that must stand out: overlays, the window frame, keyboard keys.',
	fg: 'Primary text.',
	'fg-2': 'Secondary text: body copy next to primary text.',
	muted: 'Labels, metadata and placeholder text.',
	faint:
		'The quietest text: hints, counts and disabled text, still 4.5:1 on every surface; never on a tint.',
	primary: 'The accent as a fill or a mark: the one main action, selection, progress.',
	'primary-hover': 'A hovered primary action.',
	'primary-strong':
		'The accent where it must be read on a surface: links, icons, the text of tinted elements, focus rings.',
	'on-primary': 'Text and icons on a primary fill.',
	'primary-subtle': 'Tinted primary fills: selected rows, tint buttons, chips.',
	'primary-border': 'Borders of tinted primary elements.',
	danger: 'Errors and destructive actions.',
	'danger-subtle': 'Tinted danger fills.',
	'danger-border': 'Borders of tinted danger elements.',
	'on-danger': 'Text and icons on a danger fill.',
	success: 'Success, running and online states.',
	'success-subtle': 'Tinted success fills.',
	'success-border': 'Borders of tinted success elements.',
	'on-success': 'Text and icons on a success fill.',
	warning:
		'Warnings and unapplied changes: fills, icons and marks; text beside them takes `fg` (in light, this yellow is too pale to read).',
	'warning-subtle': 'Tinted warning fills.',
	'warning-border': 'Borders of tinted warning elements.',
	'on-warning': 'Text and icons on a warning fill.',
	info: 'Neutral information: banners, console info lines.',
	'info-subtle': 'Tinted info fills.',
	'info-border': 'Borders of tinted info elements.',
	accent: 'Information badges, the one violet hue.',
	'accent-subtle': 'Tinted accent fills.',
	'accent-border': 'Borders of tinted accent elements.',
	server: "The Server mode's colour in a game editor.",
	local: "The Local mode's colour in a game editor.",
	scrim: 'The dimmed backdrop behind modal overlays.',
	paper: 'Always white: switch and slider thumbs, QR code backgrounds.',
	'on-art': 'Text and icons drawn over game art, in both themes.',
	'art-scrim': 'Translucent labels and buttons drawn over game art, in both themes.',
	'art-scrim-hover': 'A hovered translucent button over game art, in both themes.',
	'art-shadow': 'The soft shadow under a title drawn over game art.',
	'avatar-1': 'Avatar fallback tone 1.',
	'avatar-2': 'Avatar fallback tone 2.',
	'avatar-3': 'Avatar fallback tone 3.',
	'avatar-4': 'Avatar fallback tone 4.',
	'avatar-5': 'Avatar fallback tone 5.',
	'block-blue': "A block editor's blue category, under white text, in both themes.",
	'block-violet': "A block editor's violet category, under white text, in both themes.",
	'block-magenta': "A block editor's magenta category, under white text, in both themes.",
	'block-red': "A block editor's red category, under white text, in both themes.",
	'block-orange': "A block editor's orange category, under white text, in both themes.",
	'block-gold': "A block editor's gold category, under white text, in both themes.",
	'block-green': "A block editor's green category, under white text, in both themes.",
	'block-teal': "A block editor's teal category, under white text, in both themes.",
	'grid-line': 'Lines of background grids (graph, viewport).',
	'code-line': 'The highlight of the current line in code.',
	'code-keyword': 'Code: keywords.',
	'code-function': 'Code: function names.',
	'code-string': 'Code: strings.',
	'code-number': 'Code: numbers.',
	'code-type': 'Code: type names.',
	'code-comment': 'Code: comments.',
	'code-attribute': 'Code: attributes and properties.'
} as const;

/** A semantic colour token's name. */
export type ColorToken = keyof typeof colorTokenDocs;

/** Each theme's per-theme elevation: three shadows and the inset highlight on raised edges. */
export interface Elevation {
	sm: string;
	md: string;
	lg: string;
	highlight: string;
}

/** Tokens that are the same in both themes. */
const shared = {
	paper: 'neutral-0',
	'on-art': 'neutral-0',
	'art-scrim': 'oklch(0.15 0.005 285 / 0.72)',
	'art-scrim-hover': 'oklch(0.15 0.005 285 / 0.86)',
	'avatar-1': 'oklch(0.56 0.17 264)',
	'avatar-2': 'oklch(0.54 0.12 160)',
	'avatar-3': 'oklch(0.56 0.15 45)',
	'avatar-4': 'oklch(0.58 0.18 330)',
	'avatar-5': 'oklch(0.54 0.09 200)',
	'block-blue': 'oklch(0.57 0.2 262)',
	'block-violet': 'oklch(0.58 0.22 300)',
	'block-magenta': 'oklch(0.585 0.21 340)',
	'block-red': 'oklch(0.58 0.2 25)',
	'block-orange': 'oklch(0.57 0.14 50)',
	'block-gold': 'oklch(0.555 0.105 85)',
	'block-green': 'oklch(0.545 0.135 150)',
	'block-teal': 'oklch(0.55 0.085 205)'
} as const satisfies Partial<Record<ColorToken, ColorValue>>;

/**
 * The semantic colour tokens of each theme. Every text colour keeps 4.5:1 (WCAG 2.2 AA) on every fill
 * it is drawn on, which `tokens.test.ts` checks pair by pair; the light theme's `warning`, a vivid
 * yellow, is no text colour.
 */
export const colors: Record<Theme, Record<ColorToken, ColorValue>> = {
	dark: {
		background: 'neutral-950',
		sunken: 'neutral-1000',
		surface: 'neutral-850',
		raised: 'neutral-800',
		frosted: ['neutral-950', 0.88],
		hover: ['neutral-0', 0.07],
		active: ['neutral-0', 0.12],
		border: ['neutral-0', 0.09],
		'border-strong': ['neutral-0', 0.17],
		fg: 'oklch(0.98 0.002 285)',
		'fg-2': 'oklch(0.86 0.004 285)',
		muted: 'oklch(0.71 0.008 285)',
		faint: 'oklch(0.66 0.008 285)',
		primary: 'orange-400',
		'primary-hover': 'orange-300',
		'primary-strong': 'orange-400',
		'on-primary': 'oklch(0.19 0.045 45)',
		'primary-subtle': ['orange-400', 0.16],
		'primary-border': ['orange-400', 0.5],
		danger: 'red-400',
		'danger-subtle': ['red-400', 0.13],
		'danger-border': ['red-400', 0.45],
		'on-danger': 'oklch(0.18 0.03 19)',
		success: 'green-400',
		'success-subtle': ['green-400', 0.13],
		'success-border': ['green-400', 0.4],
		'on-success': 'oklch(0.18 0.03 162)',
		warning: 'yellow-400',
		'warning-subtle': ['yellow-400', 0.14],
		'warning-border': ['yellow-400', 0.45],
		'on-warning': 'oklch(0.18 0.03 95)',
		info: 'sky-400',
		'info-subtle': ['sky-400', 0.13],
		'info-border': ['sky-400', 0.4],
		accent: 'violet-400',
		'accent-subtle': ['violet-400', 0.13],
		'accent-border': ['violet-400', 0.35],
		server: 'oklch(0.672 0.172 263.8)',
		local: 'green-400',
		scrim: 'oklch(0.1 0.004 285 / 0.64)',
		...shared,
		'art-shadow': 'oklch(0.15 0.005 285 / 0.61)',
		'grid-line': ['neutral-0', 0.045],
		'code-line': ['neutral-0', 0.035],
		'code-keyword': 'oklch(0.74 0.15 300)',
		'code-function': 'oklch(0.8 0.12 230)',
		'code-string': 'oklch(0.8 0.13 150)',
		'code-number': 'oklch(0.8 0.13 65)',
		'code-type': 'oklch(0.82 0.1 190)',
		'code-comment': 'oklch(0.66 0.012 285)',
		'code-attribute': 'oklch(0.82 0.08 25)'
	},
	light: {
		background: 'neutral-25',
		sunken: 'neutral-100',
		surface: 'neutral-0',
		raised: 'neutral-0',
		frosted: ['neutral-25', 0.9],
		hover: ['ink', 0.06],
		active: ['ink', 0.1],
		border: ['ink', 0.1],
		'border-strong': ['ink', 0.2],
		fg: 'oklch(0.2 0.008 285)',
		'fg-2': 'oklch(0.34 0.01 285)',
		muted: 'oklch(0.47 0.012 285)',
		faint: 'oklch(0.497 0.012 285)',
		primary: 'orange-500',
		'primary-hover': 'orange-600',
		'primary-strong': 'orange-800',
		'on-primary': 'oklch(0.19 0.045 45)',
		'primary-subtle': ['orange-500', 0.16],
		'primary-border': ['orange-500', 0.6],
		danger: 'red-600',
		'danger-subtle': ['red-600', 0.08],
		'danger-border': ['red-600', 0.4],
		'on-danger': 'neutral-0',
		success: 'oklch(0.477 0.103 162.6)',
		'success-subtle': ['green-600', 0.1],
		'success-border': ['green-600', 0.4],
		'on-success': 'neutral-0',
		// A vivid yellow for fills, icons and marks, not for text: dark enough to read on white, it
		// would be brown.
		warning: 'yellow-500',
		'warning-subtle': ['yellow-500', 0.2],
		'warning-border': ['yellow-500', 0.7],
		'on-warning': 'oklch(0.18 0.03 95)',
		info: 'oklch(0.495 0.124 245)',
		'info-subtle': ['sky-600', 0.09],
		'info-border': ['sky-600', 0.4],
		accent: 'violet-600',
		'accent-subtle': ['violet-600', 0.08],
		'accent-border': ['violet-600', 0.35],
		server: 'oklch(0.5 0.219 264)',
		local: 'oklch(0.477 0.103 162.6)',
		scrim: 'oklch(0.2 0.01 285 / 0.4)',
		...shared,
		'art-shadow': 'oklch(0.15 0.005 285 / 0.29)',
		'grid-line': ['ink', 0.07],
		'code-line': ['ink', 0.035],
		'code-keyword': 'oklch(0.5 0.2 300)',
		'code-function': 'oklch(0.48 0.12 245)',
		'code-string': 'oklch(0.495 0.13 150)',
		'code-number': 'oklch(0.522 0.129 55)',
		'code-type': 'oklch(0.5 0.085 200)',
		'code-comment': 'oklch(0.5 0.015 285)',
		'code-attribute': 'oklch(0.5 0.15 25)'
	}
};

/** The elevation of each theme: deeper, darker shadows in dark; softer, lighter ones in light. */
export const elevation: Record<Theme, Elevation> = {
	dark: {
		sm: '0 1px 2px oklch(0 0 0 / 0.3)',
		md: '0 6px 18px oklch(0 0 0 / 0.32), 0 1px 2px oklch(0 0 0 / 0.3)',
		lg: '0 18px 50px oklch(0 0 0 / 0.42), 0 2px 8px oklch(0 0 0 / 0.28)',
		highlight: 'inset 0 1px 0 oklch(1 0 0 / 0.06)'
	},
	light: {
		sm: '0 1px 2px oklch(0.2 0.01 285 / 0.08)',
		md: '0 6px 18px oklch(0.2 0.01 285 / 0.12), 0 1px 2px oklch(0.2 0.01 285 / 0.08)',
		lg: '0 18px 50px oklch(0.2 0.01 285 / 0.2), 0 2px 8px oklch(0.2 0.01 285 / 0.1)',
		highlight: 'inset 0 1px 0 oklch(1 0 0 / 0.7)'
	}
};

/** Resolves a token value to the OKLCH text the CSS uses. */
export function toOklchText(value: ColorValue): string {
	if (typeof value === 'string') {
		return value.startsWith('oklch(') ? value : palette[value as PaletteName];
	}
	const [name, alpha] = value;
	return palette[name].replace(/\)$/, ` / ${alpha})`);
}
