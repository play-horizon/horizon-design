/**
 * Tests of `createBlocklyTheme`: the block and category styles in the `block-*` hex values, the
 * hat only on the styles that ask for it, and the workspace's colours from each theme's tokens.
 * The expected values are the tokens' hex values in `src/lib/generated/tokens.ts`, written out by
 * hand. The blocks' font is `--font-sans` as scale.css sets it.
 * @module
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createBlocklyTheme } from './blockly-theme';

const styles = {
	blocks: { control: { hue: 'orange' }, events: { hue: 'gold', hat: true } },
	categories: { control: 'orange', events: 'gold', values: 'blue' }
} as const;

describe('createBlocklyTheme', () => {
	it('gives the blocks and categories their colours, the same in both themes', () => {
		for (const theme of ['dark', 'light'] as const) {
			const data = createBlocklyTheme(theme, styles);
			expect(data.name).toBe(`horizon-design-${theme}`);
			expect(data.blockStyles).toEqual({
				control: { colourPrimary: '#b65a18' },
				events: { colourPrimary: '#8f6d19', hat: 'cap' }
			});
			expect(data.categoryStyles).toEqual({
				control: { colour: '#b65a18' },
				events: { colour: '#8f6d19' },
				values: { colour: '#2f6eeb' }
			});
			expect(data.startHats).toBe(false);
		}
	});

	it('draws the workspace in the dark tokens', () => {
		expect(createBlocklyTheme('dark', styles).componentStyles).toEqual({
			workspaceBackgroundColour: '#111624',
			toolboxBackgroundColour: '#0c111d',
			toolboxForegroundColour: '#f1f5f9',
			flyoutBackgroundColour: '#141a2b',
			flyoutForegroundColour: '#c8d2de',
			flyoutOpacity: 1,
			scrollbarColour: '#7c8ba7',
			scrollbarOpacity: 0.4,
			insertionMarkerColour: '#f1f5f9',
			insertionMarkerOpacity: 0.3,
			markerColour: '#5e90fe',
			cursorColour: '#5e90fe',
			selectedGlowColour: '#5e90fe',
			selectedGlowOpacity: 1
		});
	});

	it('draws the workspace in the light tokens', () => {
		expect(createBlocklyTheme('light', styles).componentStyles).toMatchObject({
			workspaceBackgroundColour: '#f9fafc',
			toolboxBackgroundColour: '#e9edf4',
			toolboxForegroundColour: '#0f172a',
			flyoutBackgroundColour: '#ffffff',
			flyoutForegroundColour: '#2a354d',
			scrollbarColour: '#606c80',
			markerColour: '#1e53de'
		});
	});

	it('sets the blocks in --font-sans, as scale.css sets it', () => {
		const scale = readFileSync(resolve(import.meta.dirname, '../styles/scale.css'), 'utf8');
		const fontSans = /--font-sans:([^;]+);/.exec(scale)?.[1].replaceAll(/\s+/g, ' ').trim();
		expect(createBlocklyTheme('dark', styles).fontStyle?.family).toBe(fontSans);
	});

	it('sets the blocks in the interface font', () => {
		expect(createBlocklyTheme('dark', styles).fontStyle).toEqual({
			family:
				"'Horizon Sans', 'Horizon Sans Fallback Arial', 'Horizon Sans Fallback Roboto', 'Horizon Sans Fallback DejaVu Sans', system-ui, sans-serif",
			weight: '600',
			size: 12
		});
	});
});
