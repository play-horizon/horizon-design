/**
 * Tests of `ThumbnailGrid`: how many tiles fit in a width, worked out by hand, and the tile each key
 * moves to; then the component: its roles, the tile a press and the keys choose, what opens an item,
 * the tooltip of a tile that goes, and the app's attributes on a tile. jsdom has no layout, so the component's tiles are one a row here.
 * @module
 */
import { onTestFinished, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet, tick } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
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
	// A view tall enough for every item.
	beforeEach(
		() => void vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600)
	);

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

	function setup(props: { selected?: string | null } = {}) {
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

	it("closes a cut name's tooltip as the pointer leaves, though its tile has gone", async () => {
		vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1);
		const { getByText, grid, rerender } = setup();
		const openTooltip = () =>
			document.querySelector('[data-slot=tooltip-content][data-state=open]')?.textContent;
		await fireEvent.pointerOver(getByText('Oak'));
		await fireEvent.pointerEnter(getByText('Oak'));
		await waitFor(() => expect(openTooltip()).toContain('Oak'));
		await rerender({ items: items.slice(0, 2) });
		await fireEvent.pointerLeave(grid);
		await rerender({ items });
		expect(getByText('Oak')).toBeTruthy();
		// The tile's own tooltip would open at once.
		await tick();
		expect(openTooltip()).toBeUndefined();
	});

	it("leaves Escape to the app once the app has chosen a tile other than the focus's", async () => {
		vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1);
		const { grid, rerender } = setup({ selected: 'a' });
		const onKeydown = vi.fn();
		window.addEventListener('keydown', onKeydown);
		onTestFinished(() => window.removeEventListener('keydown', onKeydown));
		grid.focus();
		await fireEvent.keyDown(grid, { key: 'ArrowRight' });
		const openTooltip = () =>
			document.querySelector('[data-slot=tooltip-content][data-state=open]')?.textContent;
		await waitFor(() => expect(openTooltip()).toContain('Pine'));
		onKeydown.mockClear();
		await fireEvent.keyDown(grid, { key: 'Escape' });
		expect(onKeydown).not.toHaveBeenCalled();
		await waitFor(() => expect(openTooltip()).toBeUndefined());

		await fireEvent.keyDown(grid, { key: 'ArrowRight' });
		await waitFor(() => expect(openTooltip()).toContain('Oak'));
		await rerender({ selected: 'a' });
		onKeydown.mockClear();
		await fireEvent.keyDown(grid, { key: 'Escape' });
		expect(onKeydown).toHaveBeenCalledOnce();
	});
});
