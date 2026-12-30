/**
 * Tests of `createMonacoTheme`: the base theme, the token rules' hex colours without their '#',
 * and the editor and peek view colours, tints included, for each theme. The expected values are the tokens'
 * hex values in `src/lib/generated/tokens.ts`, written out by hand.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { createMonacoTheme } from './monaco-theme';

describe('createMonacoTheme', () => {
	it('builds the dark theme from the dark tokens', () => {
		const theme = createMonacoTheme('dark');
		expect(theme.base).toBe('vs-dark');
		expect(theme.inherit).toBe(false);
		expect(theme.rules).toContainEqual({ token: '', foreground: 'f8f8fa' });
		expect(theme.rules).toContainEqual({
			token: 'comment',
			foreground: '919199',
			fontStyle: 'italic'
		});
		expect(theme.rules).toContainEqual({ token: 'keyword', foreground: 'ba93fb' });
		expect(theme.colors).toMatchObject({
			'editor.background': '#0e0e10',
			'editor.foreground': '#f8f8fa',
			'editor.inactiveSelectionBackground': '#ffffff1f',
			// A translucent token keeps its own alpha byte.
			'editor.lineHighlightBackground': '#ffffff09',
			'editorBracketMatch.background': '#ff934a29',
			// Tints: primary at 0x4d (30 %), faint at 0x40 (25 %), background fully transparent.
			'editor.selectionBackground': '#ff934a4d',
			'scrollbarSlider.background': '#91929740',
			'scrollbarSlider.hoverBackground': '#91929766',
			'scrollbarSlider.activeBackground': '#91929780',
			'editor.lineHighlightBorder': '#0e0e1000',
			'scrollbar.shadow': '#0e0e1000'
		});
	});

	it('builds the light theme from the light tokens', () => {
		const theme = createMonacoTheme('light');
		expect(theme.base).toBe('vs');
		expect(theme.rules).toContainEqual({ token: '', foreground: '16161a' });
		expect(theme.rules).toContainEqual({ token: 'keyword', foreground: '773ac1' });
		expect(theme.colors).toMatchObject({
			'editor.background': '#f6f6f8',
			'editor.lineHighlightBackground': '#15151a09',
			'editor.selectionBackground': '#fd7c234d',
			'scrollbarSlider.background': '#61626940',
			'editor.lineHighlightBorder': '#f6f6f800'
		});
	});

	it.each([
		{
			theme: 'dark' as const,
			colors: {
				'peekView.border': '#ff934a',
				'peekViewTitle.background': '#1b1b1e',
				'peekViewTitleLabel.foreground': '#f8f8fa',
				'peekViewTitleDescription.foreground': '#a1a1a6',
				'peekViewResult.background': '#1b1b1e',
				'peekViewResult.fileForeground': '#f8f8fa',
				'peekViewResult.lineForeground': '#d0d1d3',
				'peekViewResult.selectionBackground': '#ff934a29',
				'peekViewResult.selectionForeground': '#f8f8fa',
				'peekViewResult.matchHighlightBackground': '#ff934a4d',
				'peekViewEditor.background': '#0e0e10',
				'peekViewEditor.matchHighlightBackground': '#ff934a4d'
			}
		},
		{
			theme: 'light' as const,
			colors: {
				'peekView.border': '#ab3f01',
				'peekViewTitle.background': '#ffffff',
				'peekViewTitleLabel.foreground': '#16161a',
				'peekViewTitleDescription.foreground': '#5a5a61',
				'peekViewResult.background': '#ffffff',
				'peekViewResult.fileForeground': '#16161a',
				'peekViewResult.lineForeground': '#37373d',
				'peekViewResult.selectionBackground': '#fd7c2329',
				'peekViewResult.selectionForeground': '#16161a',
				'peekViewResult.matchHighlightBackground': '#fd7c234d',
				'peekViewEditor.background': '#f6f6f8',
				'peekViewEditor.matchHighlightBackground': '#fd7c234d'
			}
		}
	])('gives the peek view the $theme tokens', ({ theme, colors }) => {
		expect(createMonacoTheme(theme).colors).toMatchObject(colors);
	});
});
