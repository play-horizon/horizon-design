/**
 * Tests of `ThumbnailGrid`: how many tiles fit in a width, worked out by hand, and the tile each key
 * moves to; then the component: its roles, the tile a press and the keys choose, what opens an item,
 * the tooltip of a tile that goes, the app's attributes on a tile, and the list's lines. jsdom has no
 * layout, so the component's tiles are one a row here.
 * @module
 */
import { onTestFinished, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAttachmentKey } from 'svelte/attachments';
import { createRawSnippet, tick, type ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tooltipOpenDelay } from '../../../test/tooltip';
import { gridLayout, tileAfterKey } from './grid-layout';
import ThumbnailGrid from './ThumbnailGrid.svelte';

describe('gridLayout', () => {
	it('puts as many tiles side by side as fit, and shares what is left', () => {
		// 300 px less 6 at each side: 288, less the 6 px gaps between the tiles.
		expect(gridLayout(300, 80)).toEqual({ columns: 3, tileSize: 92 });
		expect(gridLayout(300, 92)).toEqual({ columns: 3, tileSize: 92 });
		expect(gridLayout(300, 93)).toEqual({ columns: 2, tileSize: 141 });
	});

	it('keeps one tile in a view narrower than it, or not measured yet', () => {
		expect(gridLayout(52, 80)).toEqual({ columns: 1, tileSize: 40 });
		expect(gridLayout(0, 80)).toEqual({ columns: 1, tileSize: 0 });
	});
});

describe('tileAfterKey', () => {
	// Rows 0–3, 4–7 and 8–9.
	const grid = { count: 10, columns: 4, rowsInView: 2 };
	const after = (key: string, index: number) => tileAfterKey(key, index, grid);

	it('moves by a tile sideways, across the rows, and stops at the ends', () => {
		expect(after('ArrowRight', 3)).toBe(4);
		expect(after('ArrowLeft', 4)).toBe(3);
		expect(after('ArrowLeft', 0)).toBe(0);
		expect(after('ArrowRight', 9)).toBe(9);
	});

	it('moves by a row up and down, to the last tile where the last row is shorter', () => {
		expect(after('ArrowDown', 1)).toBe(5);
		expect(after('ArrowUp', 5)).toBe(1);
		expect(after('ArrowUp', 1)).toBe(1);
		expect(after('ArrowDown', 7)).toBe(9);
		expect(after('ArrowDown', 8)).toBe(8);
	});

	it('moves by a view of rows, and to the ends', () => {
		expect(after('PageDown', 0)).toBe(8);
		expect(after('PageUp', 9)).toBe(1);
		expect(after('PageUp', 5)).toBe(1);
		expect(after('Home', 7)).toBe(0);
		expect(after('End', 0)).toBe(9);
	});

	it('starts at the first tile from none, and leaves other keys and an empty grid', () => {
		expect(after('ArrowDown', -1)).toBe(0);
		expect(after('End', -1)).toBe(9);
		expect(after('a', 0)).toBeNull();
		expect(after('toString', 0)).toBeNull();
		expect(tileAfterKey('Home', -1, { ...grid, count: 0 })).toBeNull();
	});
});

describe('ThumbnailGrid', () => {
	/** Has `:focus-visible` match, as when the keyboard gives the focus, or not, until the test ends. */
	function matchFocusVisible(isVisible: boolean) {
		const matches = Element.prototype.matches;
		const spy = vi.spyOn(Element.prototype, 'matches');
		spy.mockImplementation(function (this: Element, selectors) {
			return selectors === ':focus-visible' ? isVisible : matches.call(this, selectors);
		});
		onTestFinished(() => spy.mockRestore());
	}

	/** The text of the open tooltip, once every open delay has passed on the fake clock. */
	async function openTooltip() {
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		return document
			.querySelector('[data-slot=tooltip-content][data-state=open]')
			?.textContent.trim();
	}

	// A view tall enough for every item, whose lines have a height.
	beforeEach(() => {
		vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
		vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(32);
	});

	interface Asset {
		id: string;
		name: string;
	}
	const items: Asset[] = [
		{ id: 'a', name: 'Beacon' },
		{ id: 'b', name: 'Pine' },
		{ id: 'c', name: 'Oak' }
	];
	const thumbnail = createRawSnippet(() => ({ render: () => '<i></i>' }));

	function setup(props: Partial<ComponentProps<typeof ThumbnailGrid<Asset>>> = {}) {
		const onSelectedChange = vi.fn();
		const onOpen = vi.fn();
		const result = render(ThumbnailGrid<Asset>, {
			items,
			keyOf: ({ id }) => id,
			nameOf: ({ name }) => name,
			label: 'Assets',
			thumbnail,
			tile: ({ id }) => ({ title: `asset ${id}` }),
			onSelectedChange,
			onOpen,
			...props
		});
		const option = (name: string) => result.getByRole('option', { name });
		const grid = result.getByRole('listbox', { name: 'Assets' });
		return { ...result, option, grid, onSelectedChange, onOpen };
	}

	it('is a listbox whose options are named, counted, and carry the attributes of the app', () => {
		const { option, grid } = setup({ selected: 'b' });
		const pine = option('Pine');
		expect(pine.getAttribute('aria-selected')).toBe('true');
		expect(option('Oak').getAttribute('aria-selected')).toBe('false');
		expect(pine.getAttribute('aria-posinset')).toBe('2');
		expect(pine.getAttribute('aria-setsize')).toBe('3');
		expect(pine.title).toBe('asset b');
		expect(grid.getAttribute('aria-activedescendant')).toBe(pine.id);
	});

	it('chooses the tile pressed with any button, and none beside the tiles', async () => {
		const { option, grid, onSelectedChange } = setup();
		await fireEvent.pointerDown(option('Pine'), { button: 0 });
		await fireEvent.pointerDown(option('Oak'), { button: 2 });
		expect(option('Oak').getAttribute('aria-selected')).toBe('true');
		await fireEvent.pointerDown(option('Oak'), { button: 0 });
		await fireEvent.pointerDown(grid.firstElementChild as Element);
		expect(onSelectedChange.mock.calls).toEqual([['b'], ['c'], [null]]);
	});

	it('chooses with the keys and opens with Enter', async () => {
		const user = userEvent.setup();
		const { onSelectedChange, onOpen } = setup();
		await user.tab();
		await user.keyboard('{Enter}');
		expect(onOpen).not.toHaveBeenCalled();
		await user.keyboard('{ArrowRight}{End}{ArrowLeft}{Control>}{Home}{/Control}{Enter}');
		expect(onSelectedChange.mock.calls).toEqual([['a'], ['c'], ['b']]);
		expect(onOpen.mock.calls).toEqual([[items[1]]]);
	});

	it('opens the tile pressed twice', async () => {
		const { option, grid, onOpen } = setup();
		await fireEvent.dblClick(grid);
		expect(onOpen).not.toHaveBeenCalled();
		await fireEvent.dblClick(option('Oak'));
		expect(onOpen.mock.calls).toEqual([[items[2]]]);
	});

	it('says in a list what else the app knows of an item, and in the grid nothing', async () => {
		const details = createRawSnippet((asset: () => Asset) => ({
			render: () => `<b>kind of ${asset().id}</b>`
		}));
		const { option, queryByText, rerender } = setup({ layout: 'list', details, selected: 'b' });
		expect(option('Pine kind of b').getAttribute('aria-selected')).toBe('true');
		expect(option('Oak kind of c').title).toBe('asset c');
		await rerender({ layout: 'grid' });
		expect(queryByText('kind of b')).toBeNull();
		expect(option('Pine').getAttribute('aria-selected')).toBe('true');
	});

	it('chooses and opens the lines of a list as the tiles of the grid', async () => {
		const user = userEvent.setup();
		const { option, onSelectedChange, onOpen } = setup({ layout: 'list' });
		await user.tab();
		await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
		await fireEvent.pointerDown(option('Oak'), { button: 0 });
		await fireEvent.dblClick(option('Oak'));
		expect(onSelectedChange.mock.calls).toEqual([['a'], ['b'], ['c']]);
		expect(onOpen.mock.calls).toEqual([[items[1]], [items[2]]]);
	});

	it.each(['grid', 'list'] as const)(
		"keeps the app's attachments on the tiles of a %s as one is chosen",
		async (layout) => {
			const changes: string[] = [];
			const { option } = setup({
				layout,
				tile: ({ id }) => ({
					[createAttachmentKey()]: () => {
						changes.push(`+${id}`);
						return () => changes.push(`-${id}`);
					}
				})
			});
			await tick();
			changes.length = 0;
			await fireEvent.pointerDown(option('Pine'), { button: 0 });
			expect(option('Pine').getAttribute('aria-selected')).toBe('true');
			expect(changes).toEqual([]);
		}
	);

	it("closes a cut name's tooltip as the layout changes to one that shows it whole", async () => {
		vi.useFakeTimers();
		const width = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1);
		const { grid, rerender } = setup();
		// As in a browser where a click gave the focus, whatever key follows.
		matchFocusVisible(false);
		grid.focus();
		await fireEvent.keyDown(grid, { key: 'ArrowRight' });
		expect(await openTooltip()).toBe('Beacon');
		width.mockReturnValue(0);
		await rerender({ layout: 'list' });
		expect(await openTooltip()).toBeUndefined();
		width.mockReturnValue(1);
		await rerender({ layout: 'grid' });
		expect(await openTooltip()).toBe('Beacon');
	});

	it('closes the tooltip the focus opened as the layout changes to one that shows the name whole', async () => {
		vi.useFakeTimers();
		const width = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1);
		const { grid, rerender } = setup({ selected: 'b' });
		matchFocusVisible(true);
		grid.focus();
		expect(await openTooltip()).toBe('Pine');
		width.mockReturnValue(0);
		await rerender({ layout: 'list' });
		expect(await openTooltip()).toBeUndefined();
	});

	it('opens no tooltip as a click gives the focus', async () => {
		vi.useFakeTimers();
		vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1);
		const { grid } = setup({ selected: 'b' });
		matchFocusVisible(false);
		grid.focus();
		expect(await openTooltip()).toBeUndefined();
	});

	it('opens no tooltip as the layout changes once the pointer was used after the keys', async () => {
		vi.useFakeTimers();
		vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1);
		const { grid, option, rerender } = setup();
		grid.focus();
		await fireEvent.keyDown(grid, { key: 'ArrowRight' });
		await fireEvent.pointerDown(option('Oak'), { button: 0 });
		await rerender({ layout: 'list' });
		expect(document.activeElement).toBe(grid);
		expect(await openTooltip()).toBeUndefined();
	});

	it('closes the tooltip the pointer opened as the layout changes', async () => {
		vi.useFakeTimers();
		vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1);
		const { getByText, rerender } = setup();
		await fireEvent.pointerOver(getByText('Oak'));
		await fireEvent.pointerEnter(getByText('Oak'));
		expect(await openTooltip()).toBe('Oak');
		await rerender({ layout: 'list' });
		expect(await openTooltip()).toBeUndefined();
	});

	it("closes a cut name's tooltip as the pointer leaves, though its tile has gone", async () => {
		vi.useFakeTimers();
		vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1);
		const { getByText, grid, rerender } = setup();
		await fireEvent.pointerOver(getByText('Oak'));
		await fireEvent.pointerEnter(getByText('Oak'));
		expect(await openTooltip()).toBe('Oak');
		await rerender({ items: items.slice(0, 2) });
		await fireEvent.pointerLeave(grid);
		await rerender({ items });
		expect(getByText('Oak')).toBeTruthy();
		expect(await openTooltip()).toBeUndefined();
	});

	it("leaves Escape to the app once the app has chosen a tile other than the focus's", async () => {
		vi.useFakeTimers();
		vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1);
		const { grid, rerender } = setup({ selected: 'a' });
		const onKeydown = vi.fn();
		window.addEventListener('keydown', onKeydown);
		onTestFinished(() => window.removeEventListener('keydown', onKeydown));
		grid.focus();
		await fireEvent.keyDown(grid, { key: 'ArrowRight' });
		expect(await openTooltip()).toBe('Pine');
		onKeydown.mockClear();
		await fireEvent.keyDown(grid, { key: 'Escape' });
		expect(onKeydown).not.toHaveBeenCalled();
		expect(await openTooltip()).toBeUndefined();

		await fireEvent.keyDown(grid, { key: 'ArrowRight' });
		expect(await openTooltip()).toBe('Oak');
		await rerender({ selected: 'a' });
		onKeydown.mockClear();
		await fireEvent.keyDown(grid, { key: 'Escape' });
		expect(onKeydown).toHaveBeenCalledOnce();
	});
});
