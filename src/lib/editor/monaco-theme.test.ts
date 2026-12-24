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
		expect(theme.rules).toContainEqual({ token: '', foreground: 'f1f5f9' });
		expect(theme.rules).toContainEqual({
			token: 'comment',
			foreground: '808da6',
			fontStyle: 'italic'
		});
		expect(theme.rules).toContainEqual({ token: 'keyword', foreground: 'ba93fb' });
		expect(theme.colors).toMatchObject({
			'editor.background': '#111624',
			'editor.foreground': '#f1f5f9',
			'editor.inactiveSelectionBackground': '#212c47',
			// A translucent token keeps its own alpha byte.
			'editor.lineHighlightBackground': '#ffffff09',
			'editorBracketMatch.background': '#598dff21',
			// Tints: primary at 0x4d (30 %), faint at 0x40 (25 %), background fully transparent.
			'editor.selectionBackground': '#5e90fe4d',
			'scrollbarSlider.background': '#7c8ba740',
			'scrollbarSlider.hoverBackground': '#7c8ba766',
			'scrollbarSlider.activeBackground': '#7c8ba780',
			'editor.lineHighlightBorder': '#11162400',
			'scrollbar.shadow': '#11162400'
		});
	});

	it('builds the light theme from the light tokens', () => {
		const theme = createMonacoTheme('light');
		expect(theme.base).toBe('vs');
		expect(theme.rules).toContainEqual({ token: '', foreground: '0f172a' });
		expect(theme.rules).toContainEqual({ token: 'keyword', foreground: '773ac1' });
		expect(theme.colors).toMatchObject({
			'editor.background': '#f9fafc',
			'editor.lineHighlightBackground': '#3246730a',
			'editor.selectionBackground': '#1e53de4d',
			'scrollbarSlider.background': '#606c8040',
			'editor.lineHighlightBorder': '#f9fafc00'
		});
	});

	it.each([
		{
			theme: 'dark' as const,
			colors: {
				'peekView.border': '#5e90fe',
				'peekViewTitle.background': '#171e32',
				'peekViewTitleLabel.foreground': '#f1f5f9',
				'peekViewTitleDescription.foreground': '#8a9bb6',
				'peekViewResult.background': '#171e32',
				'peekViewResult.fileForeground': '#f1f5f9',
				'peekViewResult.lineForeground': '#c8d2de',
				'peekViewResult.selectionBackground': '#598dff21',
				'peekViewResult.selectionForeground': '#f1f5f9',
				'peekViewResult.matchHighlightBackground': '#5e90fe4d',
				'peekViewEditor.background': '#111624',
				'peekViewEditor.matchHighlightBackground': '#5e90fe4d'
			}
		},
		{
			theme: 'light' as const,
			colors: {
				'peekView.border': '#1e53de',
				'peekViewTitle.background': '#ffffff',
				'peekViewTitleLabel.foreground': '#0f172a',
				'peekViewTitleDescription.foreground': '#55647a',
				'peekViewResult.background': '#ffffff',
				'peekViewResult.fileForeground': '#0f172a',
				'peekViewResult.lineForeground': '#2a354d',
				'peekViewResult.selectionBackground': '#265de917',
				'peekViewResult.selectionForeground': '#0f172a',
				'peekViewResult.matchHighlightBackground': '#1e53de4d',
				'peekViewEditor.background': '#f9fafc',
				'peekViewEditor.matchHighlightBackground': '#1e53de4d'
			}
		}
	])('gives the peek view the $theme tokens', ({ theme, colors }) => {
		expect(createMonacoTheme(theme).colors).toMatchObject(colors);
	});
});
