/**
 * Tests of the token pipeline: the OKLCH → hex conversion (colorjs.io), every OKLCH colour of the library
 * inside sRGB, the values the library exports (`horizon-design/tokens`) against hand-computed
 * ones, those values against the CSS variables of each theme in the generated theme CSS, and the
 * WCAG contrast of the text the kit draws on its fills.
 * @module
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import Color from 'colorjs.io';
import { describe, expect, it } from 'vitest';
import { tokenValues } from '../../src/lib/generated/tokens.ts';
import { oklchToHex } from './generate.ts';
import {
	colorTokenDocs,
	colors,
	elevation,
	palette,
	themes,
	toOklchText,
	type Theme
} from './tokens.ts';

const themeCss = readFileSync(
	resolve(import.meta.dirname, '../../src/lib/generated/theme.css'),
	'utf8'
);

/** The `--name: value` declarations of the theme block that opens with `selector`. */
function declarations(selector: string): Map<string, string> {
	const start = themeCss.indexOf(`${selector} {`);
	expect(start).toBeGreaterThanOrEqual(0);
	const block = themeCss.slice(start, themeCss.indexOf('}', start));
	const pairs = [...block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map(
		(m) => [m[1], m[2]] as const
	);
	return new Map(pairs);
}

const blockSelectors: Record<Theme, string> = {
	dark: "[data-theme='dark']",
	light: "[data-theme='light']"
};

describe('oklchToHex', () => {
	it('converts white, black and a mid grey', () => {
		expect(oklchToHex('oklch(1 0 0)')).toBe('#ffffff');
		expect(oklchToHex('oklch(0 0 0)')).toBe('#000000');
		// A neutral of OKLCH lightness 0.6 is linear 0.216 (0.6³), sRGB 128.04.
		expect(oklchToHex('oklch(0.6 0 0)')).toBe('#808080');
	});

	it('appends the alpha byte to translucent colours', () => {
		expect(oklchToHex('oklch(1 0 0 / 0.5)')).toBe('#ffffff80');
		expect(oklchToHex('oklch(0 0 0 / 0.062)')).toBe('#00000010');
	});

	it('refuses a colour outside sRGB', () => {
		expect(() => oklchToHex('oklch(0.76 0.13 264)')).toThrow(/outside sRGB/);
	});

	it('refuses text that is not an oklch() colour', () => {
		expect(() => oklchToHex('#ffffff')).toThrow(/not an oklch/);
		expect(() => oklchToHex('oklch(0.5. 0.1 20)')).toThrow();
		expect(() => oklchToHex('blue')).toThrow(/not an oklch/);
	});
});

describe('tokenValues', () => {
	// Converted by hand with CSS Color 4's matrices (OKLab → LMS → XYZ → linear sRGB) and its sRGB
	// transfer function, then checked against the pixels a Chromium canvas paints for the OKLCH.
	it('gives the OKLCH and hand-converted hex of two tokens of each theme', () => {
		// oklch(0.202 0.029 268.7) → sRGB 16.94, 21.89, 35.79
		expect(tokenValues.dark.background).toEqual({
			oklch: 'oklch(0.202 0.029 268.7)',
			hex: '#111624'
		});
		// oklch(0.672 0.172 263.8) → sRGB 93.68, 144.34, 254.46
		expect(tokenValues.dark.primary).toEqual({ oklch: 'oklch(0.672 0.172 263.8)', hex: '#5e90fe' });
		// oklch(0.985 0.003 255) → sRGB 248.69, 250.16, 252.08
		expect(tokenValues.light.background).toEqual({
			oklch: 'oklch(0.985 0.003 255)',
			hex: '#f9fafc'
		});
		// oklch(0.208 0.04 265.8) → sRGB 15.05, 23.06, 42.16
		expect(tokenValues.light.fg).toEqual({ oklch: 'oklch(0.208 0.04 265.8)', hex: '#0f172a' });
	});

	it('has every colour token in both themes', () => {
		const names = Object.keys(colorTokenDocs).sort();
		for (const theme of themes) expect(Object.keys(tokenValues[theme]).sort()).toEqual(names);
	});

	it.each(themes)('matches the CSS variables of the %s theme', (theme) => {
		const css = declarations(blockSelectors[theme]);
		for (const [name, { oklch, hex }] of Object.entries(tokenValues[theme])) {
			const value = css.get(name);
			expect(value, `--${name} in the ${theme} theme`).toBe(oklch);
			expect(oklchToHex(oklch), `--${name}`).toBe(hex);
		}
	});
});

/** Every file under `dir` whose name ends with one of `extensions`. */
function sourceFiles(dir: string, extensions: readonly string[]): string[] {
	return readdirSync(dir, { recursive: true, encoding: 'utf8' })
		.filter((name) => extensions.some((extension) => name.endsWith(extension)))
		.map((name) => resolve(dir, name));
}

/** The `oklch(…)` colours written in `text` (prose that names the function, `oklch()`, has no digits). */
function oklchLiterals(text: string): string[] {
	return [...text.matchAll(/oklch\(\s*[0-9.][^)]*\)/g)].map((match) => match[0]);
}

describe('the sRGB gamut', () => {
	it('holds every colour of the token source', () => {
		const sourceColors = [
			...Object.values(palette),
			...themes.flatMap((theme) => Object.values(colors[theme]).map(toOklchText)),
			...themes.flatMap((theme) => Object.values(elevation[theme]).flatMap(oklchLiterals))
		];
		expect(sourceColors.length).toBeGreaterThan(100);
		for (const color of sourceColors) {
			expect(() => oklchToHex(color), color).not.toThrow();
		}
	});

	it('holds every OKLCH colour written in the library and the docs site', () => {
		const files = sourceFiles(resolve(import.meta.dirname, '../../src'), [
			'.css',
			'.svelte',
			'.ts'
		]);
		for (const file of files) {
			for (const color of oklchLiterals(readFileSync(file, 'utf8'))) {
				expect(() => oklchToHex(color), `${color} in ${file}`).not.toThrow();
			}
		}
	});
});

/**
 * `color` (translucent or not) laid over the opaque `backdrop`, as the screen shows it: each channel
 * of the backdrop and of the result one of 256 levels, which moves a contrast by some hundredths.
 */
function over(color: string, backdrop: string): Color {
	const top = new Color(color).to('srgb');
	const under = new Color(backdrop).to('srgb');
	const level = (channel: number) => Math.round(channel * 255) / 255;
	const alpha = top.alpha;
	return new Color(
		'srgb',
		// A channel is null only for a missing (`none`) component, which no token has: read it as 0.
		top.coords.map((channel, index) =>
			level((channel ?? 0) * alpha + level(under.coords[index] ?? 0) * (1 - alpha))
		) as [number, number, number]
	);
}

/** The WCAG 2 contrast of the opaque `text` on `fill` (laid over `backdrop` when translucent). */
function contrast(text: string, fill: string, backdrop = fill): number {
	return over(text, backdrop).contrast(over(fill, backdrop), 'WCAG21');
}

describe('contrast', () => {
	const value = (theme: Theme, token: keyof typeof colorTokenDocs) =>
		toOklchText(colors[theme][token]);

	const surfaces = ['background', 'sunken', 'surface', 'raised'] as const;

	/** Asserts 4.5:1 for `text` on `fill` laid over each of `backdrops` (`fill` alone when opaque). */
	function expectReadable(theme: Theme, text: string, fill: string, label: string): void {
		for (const backdrop of surfaces) {
			expect(
				contrast(text, fill, value(theme, backdrop)),
				`${theme}: ${label} over ${backdrop}`
			).toBeGreaterThanOrEqual(4.5);
		}
	}

	it('keeps the neutral text at 4.5:1 on every neutral fill, in both themes', () => {
		for (const theme of themes) {
			for (const text of ['fg', 'fg-2', 'muted', 'faint'] as const) {
				for (const fill of [...surfaces, 'hover'] as const) {
					expect(
						contrast(value(theme, text), value(theme, fill)),
						`${theme}: ${text} on ${fill}`
					).toBeGreaterThanOrEqual(4.5);
				}
			}
			// Alerts, toasts and selected rows set neutral text on a status tint.
			for (const tint of ['primary', 'danger', 'success', 'warning', 'info', 'accent'] as const) {
				for (const text of ['fg', 'fg-2', 'muted'] as const) {
					expectReadable(
						theme,
						value(theme, text),
						value(theme, `${tint}-subtle`),
						`${text} on the ${tint} tint`
					);
				}
			}
			// A pressed or current item (`active`) carries the three louder neutral texts only.
			for (const text of ['fg', 'fg-2', 'muted'] as const) {
				expect(
					contrast(value(theme, text), value(theme, 'active')),
					`${theme}: ${text} on active`
				).toBeGreaterThanOrEqual(4.5);
			}
		}
	});

	it('keeps coloured text at 4.5:1 on every surface, on a hovered row and on its own tint', () => {
		for (const theme of themes) {
			// The light theme's `warning` is the one exception: a vivid amber, about 2:1 on white, for
			// fills, icons and marks. An amber dark enough for text would be brown, so text beside it is
			// `fg`, and text on it is `on-warning`.
			const tinted = (
				['primary', 'danger', 'success', 'warning', 'info', 'accent'] as const
			).filter((tint) => !(theme === 'light' && tint === 'warning'));
			for (const text of [...tinted, 'primary-hover', 'server', 'local'] as const) {
				for (const fill of [...surfaces, 'hover'] as const) {
					expect(
						contrast(value(theme, text), value(theme, fill)),
						`${theme}: ${text} on ${fill}`
					).toBeGreaterThanOrEqual(4.5);
				}
			}
			for (const text of tinted) {
				expectReadable(
					theme,
					value(theme, text),
					value(theme, `${text}-subtle`),
					`${text} on its tint`
				);
			}
			// A game editor's mode badges: the mode's colour on itself at 12% (`bg-server/12`).
			for (const mode of ['server', 'local'] as const) {
				const color = value(theme, mode);
				expectReadable(theme, color, color.replace(/\)$/, ' / 0.12)'), `${mode} on its badge`);
			}
		}
	});

	it('keeps the ring of a highlighted option at 3:1 on its fill, chosen or not', () => {
		for (const theme of themes) {
			const primary = value(theme, 'primary');
			const hover = value(theme, 'hover');
			expect(contrast(primary, hover), theme).toBeGreaterThanOrEqual(3);
			expect(
				contrast(primary, value(theme, 'primary-subtle'), hover),
				`${theme}: chosen`
			).toBeGreaterThanOrEqual(3);
		}
	});

	it('keeps text on the solid primary, danger, success and warning fills at 4.5:1', () => {
		for (const theme of themes) {
			for (const [text, fill] of [
				['on-primary', 'primary'],
				['on-primary', 'primary-hover'],
				['on-danger', 'danger'],
				['on-success', 'success'],
				['on-warning', 'warning']
			] as const) {
				expect(
					contrast(value(theme, text), value(theme, fill)),
					`${theme}: ${text} on ${fill}`
				).toBeGreaterThanOrEqual(4.5);
			}
		}
	});

	it('keeps every code colour at 4.5:1 on the current line, on every surface', () => {
		const code = [
			'keyword',
			'function',
			'string',
			'number',
			'type',
			'comment',
			'attribute'
		] as const;
		for (const theme of themes) {
			for (const name of code) {
				expectReadable(
					theme,
					value(theme, `code-${name}`),
					value(theme, 'code-line'),
					`code-${name}`
				);
			}
		}
	});

	it('keeps the initials on every avatar tone at 4.5:1', () => {
		for (const tone of [1, 2, 3, 4, 5] as const) {
			expect(
				contrast(value('dark', 'on-art'), value('dark', `avatar-${tone}`)),
				`avatar-${tone}`
			).toBeGreaterThanOrEqual(4.5);
		}
	});

	it("keeps white text on every block editor's category colour at 4.5:1", () => {
		const hues = ['blue', 'violet', 'magenta', 'red', 'orange', 'gold', 'green', 'teal'] as const;
		for (const theme of themes) {
			for (const hue of hues) {
				expect(
					contrast(value(theme, 'paper'), value(theme, `block-${hue}`)),
					`${theme} block-${hue}`
				).toBeGreaterThanOrEqual(4.5);
			}
		}
	});

	it('keeps text on the scrims over game art at 4.5:1, even over white art', () => {
		for (const scrim of ['art-scrim', 'art-scrim-hover'] as const) {
			expect(
				contrast(value('light', 'on-art'), value('light', scrim), 'oklch(1 0 0)'),
				scrim
			).toBeGreaterThanOrEqual(4.5);
		}
	});
});
