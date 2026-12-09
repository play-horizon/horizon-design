/**
 * The Blockly theme of horizon-design: the workspace, toolbox, flyout and scroll bars in the
 * colour tokens of a theme, the interface font, and the block editor's saturated category colours
 * (the `block-*` tokens, the same in both themes, each under white text at 4.5:1). Blockly takes
 * colours as hex, so the theme is built from the tokens' hex values; it is plain data shaped as
 * Blockly's `ITheme`, so the kit doesn't depend on Blockly.
 * @module
 */
import { tokenValues, type Theme } from '../generated/tokens';

/** A category colour of the block editor: the `block-<hue>` token. */
export type BlockHue = 'blue' | 'violet' | 'magenta' | 'red' | 'orange' | 'gold' | 'green' | 'teal';

/** The hues of `BlockHue`, in the order of the colour wheel. */
export const blockHues: readonly BlockHue[] = [
	'red',
	'orange',
	'gold',
	'green',
	'teal',
	'blue',
	'violet',
	'magenta'
];

/** A block style: its category colour, and whether its blocks wear a hat (event handlers). */
export interface BlockStyleOptions {
	hue: BlockHue;
	/** Draws the style's top blocks with a hat (Blockly's `cap`). */
	hat?: boolean;
}

/** Blockly's `ITheme`, without depending on Blockly's types. */
export interface BlocklyThemeData {
	name: string;
	blockStyles: Record<string, { colourPrimary: string; hat?: string }>;
	categoryStyles: Record<string, { colour: string }>;
	componentStyles: {
		workspaceBackgroundColour: string;
		toolboxBackgroundColour: string;
		toolboxForegroundColour: string;
		flyoutBackgroundColour: string;
		flyoutForegroundColour: string;
		flyoutOpacity: number;
		scrollbarColour: string;
		scrollbarOpacity: number;
		insertionMarkerColour: string;
		insertionMarkerOpacity: number;
		markerColour: string;
		cursorColour: string;
		selectedGlowColour: string;
		selectedGlowOpacity: number;
	};
	fontStyle: { family: string; weight: string; size: number };
	startHats: boolean;
}

/**
 * The Blockly theme for a theme of horizon-design, named `horizon-design-<theme>`. `blocks` maps
 * each block style the app's block definitions name (their `style`) to its category colour, and
 * `categories` each toolbox category (its `categorystyle`) to its own. Blockly derives each block's
 * secondary and tertiary colours (shadow blocks, borders) from its colour. Define the theme once
 * per theme and switch with the app's resolved theme.
 *
 * @example
 * const styles = {
 * 	blocks: { control: { hue: 'orange' }, events: { hue: 'gold', hat: true } },
 * 	categories: { control: 'orange', events: 'gold' }
 * } as const;
 * const dark = createBlocklyTheme('dark', styles);
 * workspace.setTheme(Blockly.Theme.defineTheme('horizon-dark', dark));
 */
export function createBlocklyTheme(
	theme: Theme,
	{
		blocks,
		categories
	}: {
		blocks: Readonly<Record<string, BlockStyleOptions>>;
		categories: Readonly<Record<string, BlockHue>>;
	}
): BlocklyThemeData {
	const tokens = tokenValues[theme];
	const hex = (hue: BlockHue) => tokens[`block-${hue}`].hex;
	return {
		name: `horizon-design-${theme}`,
		blockStyles: Object.fromEntries(
			Object.entries(blocks).map(([name, { hue, hat }]) => [
				name,
				{ colourPrimary: hex(hue), ...(hat ? { hat: 'cap' } : {}) }
			])
		),
		categoryStyles: Object.fromEntries(
			Object.entries(categories).map(([name, hue]) => [name, { colour: hex(hue) }])
		),
		componentStyles: {
			workspaceBackgroundColour: tokens.background.hex,
			toolboxBackgroundColour: tokens.sunken.hex,
			toolboxForegroundColour: tokens.fg.hex,
			flyoutBackgroundColour: tokens.surface.hex,
			flyoutForegroundColour: tokens['fg-2'].hex,
			flyoutOpacity: 1,
			scrollbarColour: tokens.faint.hex,
			scrollbarOpacity: 0.4,
			insertionMarkerColour: tokens.fg.hex,
			insertionMarkerOpacity: 0.3,
			markerColour: tokens.primary.hex,
			cursorColour: tokens.primary.hex,
			selectedGlowColour: tokens.primary.hex,
			selectedGlowOpacity: 1
		},
		// `--font-sans`, the interface font and its fallbacks, which the blocks' text is drawn in.
		fontStyle: {
			family:
				"'Horizon Sans', 'Horizon Sans Fallback Arial', 'Horizon Sans Fallback Roboto', 'Horizon Sans Fallback DejaVu Sans', system-ui, sans-serif",
			weight: '600',
			size: 12
		},
		startHats: false
	};
}
