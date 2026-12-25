/**
 * Browser tests of `xyflow.css`, on edges of the markup Svelte Flow draws, in both themes: an edge
 * that is hovered, selected or focused keeps the hue it has otherwise, its own, the graph's or
 * xyflow's default, brighter in the dark theme, deeper in the light one, and thicker; only a
 * selected or focused one has a shadow and a halo; and a selected edge takes the app's colour for
 * selected edges when there is one.
 * @module
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openDocsPage, styleOf, type Theme } from '../../test/browser.js';

const theme = readFileSync(resolve(import.meta.dirname, 'xyflow.css'), 'utf8');

/** What Svelte Flow 2's `style.css` says of the edges, which `xyflow.css` comes after. */
const flowStyles = `
	.svelte-flow {
		--xy-edge-stroke-default: oklch(0.5 0.02 280);
		--xy-edge-stroke-selected-default: light-dark(#555, #727272);
	}
	.svelte-flow__edge-path {
		stroke: var(--xy-edge-stroke, var(--xy-edge-stroke-default));
		stroke-width: var(--xy-edge-stroke-width, 1);
		fill: none;
	}
	.svelte-flow__edge.selected .svelte-flow__edge-path,
	.svelte-flow__edge.selectable:focus .svelte-flow__edge-path,
	.svelte-flow__edge.selectable:focus-visible .svelte-flow__edge-path {
		stroke: var(--xy-edge-stroke-selected, var(--xy-edge-stroke-selected-default));
	}`;

/** An edge's own colour, as an app gives it. */
const green = '--xy-edge-stroke: oklch(0.5 0.1 140);';

/** Draws a graph's edge, 2 px thick with the style `edgeStyle`, `graphStyle` being its graph's. */
async function drawEdge(
	page: Page,
	state: string,
	{ edgeStyle = green, graphStyle = '' }: { edgeStyle?: string; graphStyle?: string } = {}
) {
	await page.addStyleTag({ content: flowStyles });
	await page.addStyleTag({ content: theme });
	await page.evaluate(
		([state, edgeStyle, graphStyle]) => {
			const graph = document.createElement('div');
			graph.className = 'svelte-flow';
			graph.style.cssText = `position: fixed; inset: 0 auto auto 0; z-index: 9999; ${graphStyle}`;
			graph.innerHTML = `<svg><g class="svelte-flow__edge selectable ${state}" tabindex="0">
				<path class="svelte-flow__edge-path" d="M0,20 L100,20"
					style="${edgeStyle} --xy-edge-stroke-width: 2" />
			</g></svg>`;
			document.body.append(graph);
		},
		[state, edgeStyle, graphStyle]
	);
	return page.locator('.svelte-flow__edge-path');
}

/** The lightness, chroma and hue of the edge's line. */
async function lineOf(edge: Locator): Promise<number[]> {
	const stroke = await styleOf(edge, 'stroke');
	return (/^oklch\(([^/)]+)/.exec(stroke)?.[1] ?? '').trim().split(' ').map(Number);
}

/** Expects the edge's line to be `lightness`, `chroma` and `hue`, and `width` pixels thick. */
async function expectLine(edge: Locator, line: number[], width: string) {
	const drawn = await lineOf(edge);
	expect(drawn).toHaveLength(3);
	for (const [index, value] of line.entries()) expect(drawn[index]).toBeCloseTo(value, 3);
	expect(await styleOf(edge, 'stroke-width')).toBe(width);
}

/** What a selected edge adds to the lightness of its colour, and a hovered one. */
const change: Record<Theme, { selected: number; hovered: number }> = {
	dark: { selected: 0.14, hovered: 0.07 },
	light: { selected: -0.098, hovered: -0.049 }
};

/** A shadow under the line, then a halo around it. */
const shadowAndHalo = /^drop-shadow\(.+ 0px 2px 2\.5px\) drop-shadow\(.+ 0px 0px 3px\)$/;

for (const mode of ['dark', 'light'] as Theme[]) {
	for (const [name, edgeStyle, lightness, chroma, hue] of [
		['with a colour of its own', green, 0.5, 0.1, 140],
		["with the graph's colour", '', 0.6, 0.05, 200],
		['whose colour is a variable nothing sets', '--xy-edge-stroke: var(--unknown);', 0.5, 0.02, 280]
	] as const) {
		test(`an edge ${name} keeps its hue hovered and selected (${mode})`, async ({ page }) => {
			await openDocsPage(page, 'button', mode);
			const edge = await drawEdge(page, '', {
				edgeStyle,
				graphStyle: '--xy-edge-stroke: oklch(0.6 0.05 200)'
			});
			await expectLine(edge, [lightness, chroma, hue], '2px');
			expect(await styleOf(edge, 'filter')).toBe('none');

			await page.mouse.move(50, 20);
			await expectLine(edge, [lightness + change[mode].hovered, chroma, hue], '2.5px');
			expect(await styleOf(edge, 'filter')).toBe('none');

			await page
				.locator('.svelte-flow__edge')
				.evaluate((element) => element.classList.add('selected'));
			await expectLine(edge, [lightness + change[mode].selected, chroma, hue], '3.5px');
			expect(await styleOf(edge, 'filter')).toMatch(shadowAndHalo);
		});
	}
}

test('an edge looks selected while it is focused, and only then', async ({ page }) => {
	await openDocsPage(page, 'button', 'dark');
	const edge = await drawEdge(page, '');
	await expectLine(edge, [0.5, 0.1, 140], '2px');
	await page.locator('.svelte-flow__edge').focus();
	await expectLine(edge, [0.64, 0.1, 140], '3.5px');
	expect(await styleOf(edge, 'filter')).toMatch(shadowAndHalo);
	// The pointer over it doesn't draw it as one only hovered.
	await page.mouse.move(50, 20);
	await expectLine(edge, [0.64, 0.1, 140], '3.5px');
});

test("a selected edge takes the app's colour for selected edges, as it is", async ({ page }) => {
	await openDocsPage(page, 'button');
	const edge = await drawEdge(page, 'selected', {
		graphStyle: '--xy-edge-stroke-selected: rgb(0, 0, 255)'
	});
	expect(await styleOf(edge, 'stroke')).toBe('rgb(0, 0, 255)');
	expect(await styleOf(edge, 'filter')).toMatch(shadowAndHalo);
});
