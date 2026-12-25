/**
 * Tests of `xyflow.css`, the kit's theme for Svelte Flow: it sets exactly the colour variables
 * Svelte Flow 2 reads (the list below is copied by hand from its `style.css`) but the one of a
 * selected edge, made from the edge's own (`xyflow.browser.ts` measures it), and every value it
 * gives is one of the kit's own variables, defined in the stylesheet, or `transparent`. An edge
 * stands out from the canvas in both themes.
 * @module
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Color from 'colorjs.io';
import { describe, expect, it } from 'vitest';
import { tokenValues, type ColorToken } from '../generated/tokens';

const library = resolve(import.meta.dirname, '..');
const read = (path: string) => readFileSync(resolve(library, path), 'utf8');

/** The `--name: value` declarations of a stylesheet. */
function declarations(css: string): Map<string, string> {
	return new Map([...css.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
}

/**
 * The variables Svelte Flow 2 reads before its defaults, from its `style.css`, without
 * `--xy-edge-stroke-selected`.
 */
const xyflowVariables = [
	'--xy-attribution-background-color',
	'--xy-background-color',
	'--xy-background-pattern-color',
	'--xy-connectionline-stroke',
	'--xy-controls-box-shadow',
	'--xy-controls-button-background-color',
	'--xy-controls-button-background-color-hover',
	'--xy-controls-button-border-color',
	'--xy-controls-button-color',
	'--xy-controls-button-color-hover',
	'--xy-edge-label-background-color',
	'--xy-edge-label-color',
	'--xy-edge-stroke',
	'--xy-handle-background-color',
	'--xy-handle-border-color',
	'--xy-minimap-background-color',
	'--xy-minimap-mask-background-color',
	'--xy-minimap-mask-stroke-color',
	'--xy-minimap-node-background-color',
	'--xy-minimap-node-stroke-color',
	'--xy-node-background-color',
	'--xy-node-border',
	'--xy-node-border-radius',
	'--xy-node-boxshadow-hover',
	'--xy-node-boxshadow-selected',
	'--xy-node-color',
	'--xy-node-group-background-color',
	'--xy-resize-background-color',
	'--xy-selection-background-color',
	'--xy-selection-border'
];

describe('xyflow.css', () => {
	const theme = declarations(read('editor/xyflow.css'));

	it("sets every colour variable of Svelte Flow's but a selected edge's, and nothing else", () => {
		expect([...theme.keys()].sort()).toEqual(xyflowVariables);
	});

	it("takes every value from the kit's variables", () => {
		const defined = new Set(
			['generated/theme.css', 'styles/scale.css', 'styles/focus.css'].flatMap((path) => [
				...declarations(read(path)).keys()
			])
		);
		for (const [name, value] of theme) {
			const used = [...value.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]);
			expect(used.length > 0 || value === 'transparent', name).toBe(true);
			for (const variable of used) expect(defined, `${name}: ${variable}`).toContain(variable);
			// Nothing but the variables, widths and keywords: no colour of its own.
			expect(value.replace(/var\(--[a-z0-9-]+\)/g, ''), name).toMatch(/^[a-z0-9 .]*$/);
		}
	});

	it('draws an edge at 3:1 or more on the canvas', () => {
		const token = (variable: string) =>
			/^var\(--([a-z0-9-]+)\)$/.exec(theme.get(variable) ?? '')?.[1] as ColorToken;
		for (const values of Object.values(tokenValues)) {
			const edge = new Color(values[token('--xy-edge-stroke')].hex);
			const canvas = new Color(values[token('--xy-background-color')].hex);
			expect(edge.contrast(canvas, 'WCAG21')).toBeGreaterThanOrEqual(3);
		}
	});
});
