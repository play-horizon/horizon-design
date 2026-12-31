/**
 * Tests of `HierarchyView`: keyboard navigation, selection, reordering and reparenting with the
 * keyboard, renaming, deletion, drag and drop, nodes read through custom accessors, the tab stop
 * of an empty tree, following a new `data` and one changed in place, the default icon, a box,
 * names drawn by the app, revealing an object, the marks at a row's end, and what screen readers are
 * told of a move.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, tick, type ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import { cancelDrag, drop, dragOver, startDrag } from '../../../test/drag';
import MingcuteBox3Line from '~icons/mingcute/box-3-line';
import HierarchyView from './HierarchyView.svelte';
import type { AnyNode, HierarchyMove } from '.';

/** Player (Camera, Mesh), Light, UI (HUD); every branch closed. */
function scene(): AnyNode[] {
	return [
		{
			id: 'player',
			name: 'Player',
			children: [
				{ id: 'camera', name: 'Camera' },
				{ id: 'mesh', name: 'Mesh' }
			]
		},
		{ id: 'light', name: 'Light' },
		{ id: 'ui', name: 'UI', children: [{ id: 'hud', name: 'HUD' }] }
	];
}

/** The tree as nested values, so an expectation reads like the hierarchy. */
type Shape = (string | [string, Shape])[];

function shape(nodes: AnyNode[]): Shape {
	return nodes.map((n) => (n.children?.length ? [n.id as string, shape(n.children)] : n.id!));
}

/** The tree moves the focus after scrolling the row into view, in the next animation frame. */
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** What was last said to screen readers; the timers are fake: it is said a second after the move. */
const said = () => document.querySelector('body > [role=status]')?.textContent;

/** Says a move as an app would. */
function movedLabel({ nodes, parent, position, count }: HierarchyMove): string {
	const names = nodes.map((node) => node.name).join(' and ');
	return `${names} moved to ${parent?.name ?? 'the root'}, ${position} of ${count}`;
}

function setup(props: Partial<ComponentProps<typeof HierarchyView>> = {}) {
	const onDataChange = vi.fn();
	const onSelectionChange = vi.fn();
	const onExpandedChange = vi.fn();
	const result = render(HierarchyView, {
		data: scene(),
		label: 'Scene hierarchy',
		renameLabel: 'Name',
		dragLabel: (count: number) => `${count} objects`,
		movedLabel,
		onDataChange,
		onSelectionChange,
		onExpandedChange,
		...props
	});
	const tree = result.getByRole('tree', { name: 'Scene hierarchy' });
	/** A row: the element that takes the focus, the clicks and the drags. */
	const row = (value: string) => {
		const element = tree.querySelector<HTMLElement>(
			`[data-value="${value}"]:is([data-part="item"], [data-part="branch-control"])`
		);
		if (!element) throw new Error(`no row ${value}`);
		return element;
	};
	const item = (value: string) => row(value).closest<HTMLElement>('[role="treeitem"]')!;
	/** Tabs into the tree: its one tab stop takes the focus. */
	const focusTree = async () => {
		tree.querySelector<HTMLElement>('[tabindex="0"]')!.focus();
		await tick();
	};
	/** A click as a browser makes it: the press focuses the row, then the click lands. */
	const click = async (value: string, options: MouseEventInit = {}) => {
		row(value).focus();
		await fireEvent.click(row(value), options);
	};
	const cursor = () => (document.activeElement as HTMLElement | null)?.dataset.value;
	const press = async (key: string, options: KeyboardEventInit = {}) => {
		await fireEvent.keyDown(document.activeElement ?? document.body, { key, ...options });
		await frame();
	};
	const lastData = () => shape(onDataChange.mock.lastCall![0]);
	return {
		...result,
		tree,
		row,
		item,
		focusTree,
		click,
		cursor,
		press,
		lastData,
		onDataChange,
		onSelectionChange,
		onExpandedChange
	};
}

describe('HierarchyView', () => {
	it('draws every object with a box by default', () => {
		const { row } = setup();
		const box = render(MingcuteBox3Line).container.querySelector('svg')?.innerHTML;
		expect(box).toBeTruthy();
		for (const value of ['player', 'light', 'ui']) {
			// The icon comes after a branch's caret, the last icon of the row.
			const icons = row(value).querySelectorAll('svg');
			expect(icons[icons.length - 1]?.innerHTML).toBe(box);
		}
	});

	it('draws a name with the `name` snippet, but the rename field while it is renamed', async () => {
		const name = createRawSnippet((node: () => AnyNode) => ({
			render: () => `<span><mark>${node().name!.slice(0, 2)}</mark>${node().name!.slice(2)}</span>`
		}));
		const { item, click, press, getByRole } = setup({ name });
		expect(item('light').querySelector('mark')?.textContent).toBe('Li');
		expect(getByRole('treeitem', { name: 'Light' })).toBe(item('light'));
		await click('light');
		await press('F2');
		expect(item('light').querySelector('mark')).toBeNull();
		expect(getByRole('textbox', { name: 'Name' })).toHaveProperty('value', 'Light');
	});

	it('reveals an object under a closed branch, without selecting or focusing it', async () => {
		const { component, item, onExpandedChange, onSelectionChange } = setup();
		component.reveal('hud');
		await tick();
		expect(onExpandedChange.mock.calls).toEqual([[{ expandedValue: ['ui'] }]]);
		expect(item('hud').isConnected).toBe(true);
		expect(onSelectionChange).not.toHaveBeenCalled();
		expect(document.activeElement).toBe(document.body);
	});

	it('moves the cursor and opens and closes branches with the keyboard', async () => {
		const { focusTree, item, cursor, press, onExpandedChange } = setup();
		await focusTree();
		expect(cursor()).toBe('player');

		await press('ArrowDown');
		expect(cursor()).toBe('light');
		await press('ArrowUp');
		expect(cursor()).toBe('player');
		await press('End');
		expect(cursor()).toBe('ui');
		await press('Home');
		expect(cursor()).toBe('player');

		await press('ArrowRight');
		expect(onExpandedChange).toHaveBeenLastCalledWith({ expandedValue: ['player'] });
		expect(item('player').getAttribute('aria-expanded')).toBe('true');
		expect(cursor()).toBe('player');
		await press('ArrowRight');
		expect(cursor()).toBe('camera');
		await press('ArrowDown');
		expect(cursor()).toBe('mesh');
		await press('ArrowLeft');
		expect(cursor()).toBe('player');
		await press('ArrowLeft');
		expect(onExpandedChange).toHaveBeenLastCalledWith({ expandedValue: [] });
		expect(item('player').getAttribute('aria-expanded')).toBe('false');
	});

	it('selects with clicks: one, Ctrl to add or remove, Shift for a range', async () => {
		const { click, item, onSelectionChange } = setup();
		await click('light');
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['light'] });

		await click('player');
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['player'] });

		await click('light', { ctrlKey: true });
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['player', 'light'] });

		await click('player', { ctrlKey: true });
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['light'] });

		// The range runs from Light, the first selected object, to UI.
		await click('ui', { shiftKey: true });
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['light', 'ui'] });
		expect(item('light').getAttribute('aria-selected')).toBe('true');
		expect(item('player').getAttribute('aria-selected')).toBe('false');
	});

	it('ranges from the closed branch over the first selected object', async () => {
		const { click, onSelectionChange } = setup({ selectedValue: ['camera'] });
		await click('light', { shiftKey: true });
		expect(onSelectionChange.mock.calls).toEqual([[{ selectedValue: ['player', 'light'] }]]);
	});

	it('clears the selection on a click on empty space', async () => {
		const { click, getByRole, onSelectionChange } = setup();
		await click('light');
		await fireEvent.click(getByRole('tree'));
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: [] });
	});

	it('toggles the selection with Space and Enter, and clears it with Escape', async () => {
		const { focusTree, press, onSelectionChange } = setup();
		await focusTree();
		await press(' ');
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['player'] });
		await press('ArrowDown');
		await press('Enter');
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['player', 'light'] });
		await press(' ');
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['player'] });
		await press('Escape');
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: [] });
	});

	it('leaves a Space typed inside a name to type-to-find', async () => {
		const { focusTree, cursor, press, onSelectionChange } = setup({ selectedValue: ['light'] });
		await focusTree();
		// No other object starts with p, so the focus stays on Player.
		await press('p');
		await press(' ');
		expect(cursor()).toBe('player');
		expect(onSelectionChange).not.toHaveBeenCalled();
	});

	it('moves, indents and outdents the focused object with Shift+arrows', async () => {
		const { focusTree, cursor, press, lastData, onExpandedChange } = setup();
		await focusTree();

		await press('ArrowDown', { shiftKey: true });
		expect(lastData()).toEqual(['light', ['player', ['camera', 'mesh']], ['ui', ['hud']]]);
		expect(cursor()).toBe('player');

		await press('ArrowRight', { shiftKey: true });
		expect(lastData()).toEqual([
			['light', [['player', ['camera', 'mesh']]]],
			['ui', ['hud']]
		]);
		expect(onExpandedChange).toHaveBeenLastCalledWith({ expandedValue: ['light'] });
		expect(cursor()).toBe('player');

		await press('ArrowLeft', { shiftKey: true });
		expect(lastData()).toEqual(['light', ['player', ['camera', 'mesh']], ['ui', ['hud']]]);

		await press('ArrowUp', { shiftKey: true });
		expect(lastData()).toEqual([['player', ['camera', 'mesh']], 'light', ['ui', ['hud']]]);
		expect(cursor()).toBe('player');

		await press('ArrowUp', { shiftKey: true });
		expect(lastData()).toEqual([['player', ['camera', 'mesh']], 'light', ['ui', ['hud']]]);
	});

	it('tells screen readers where the keyboard moved an object, and nothing when it stays', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		const { focusTree, press } = setup();
		await focusTree();
		await press('ArrowUp', { shiftKey: true });
		vi.runAllTimers();
		expect(said()).toBeUndefined();

		await press('ArrowDown', { shiftKey: true });
		vi.runAllTimers();
		expect(said()).toBe('Player moved to the root, 2 of 3');
		// Into Light, the sibling above it.
		await press('ArrowRight', { shiftKey: true });
		vi.runAllTimers();
		expect(said()).toBe('Player moved to Light, 1 of 1');
	});

	it('says nothing of a move the app refuses', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		let data = $state.raw(scene());
		const { getByRole } = render(HierarchyView, {
			props: {
				get data() {
					return data;
				},
				label: 'Scene hierarchy',
				renameLabel: 'Name',
				dragLabel: (count: number) => `${count} objects`,
				movedLabel,
				onDataChange: () => (data = scene())
			}
		});
		const player = getByRole('treeitem', { name: 'Player' });
		await fireEvent.keyDown(player, { key: 'ArrowDown', shiftKey: true });
		vi.runAllTimers();
		expect(said()).toBeUndefined();
	});

	it('renames with F2 and Enter, and keeps the name on Escape', async () => {
		const { focusTree, row, press, getByRole, getByText, onDataChange } = setup();
		await focusTree();
		await press('F2');
		const input = getByRole('textbox', { name: 'Name' }) as HTMLInputElement;
		expect(input.value).toBe('Player');
		await fireEvent.input(input, { target: { value: '  Hero ' } });
		await fireEvent.keyDown(input, { key: 'Enter' });
		expect(onDataChange.mock.lastCall![0][0].name).toBe('Hero');
		expect(getByText('Hero')).toBeTruthy();
		expect(document.activeElement).toBe(row('player'));

		await fireEvent.dblClick(row('light'));
		const second = getByRole('textbox', { name: 'Name' }) as HTMLInputElement;
		// Ark fills the field in the next frame, its callback asked for before this one.
		await frame();
		expect(second.value).toBe('Light');
		await fireEvent.input(second, { target: { value: 'Sun' } });
		await fireEvent.keyDown(second, { key: 'Escape' });
		expect(onDataChange).toHaveBeenCalledTimes(1);
		expect(getByText('Light')).toBeTruthy();
	});

	it('moves the cursor to the parent a click closes over it, and the keys act there', async () => {
		const { focusTree, row, cursor, press, lastData } = setup({ expandedValue: ['player'] });
		await focusTree();
		await press('ArrowDown');
		expect(cursor()).toBe('camera');

		await fireEvent.click(
			row('player').querySelector<HTMLElement>('[data-part="branch-indicator"]')!
		);
		expect(row('player').tabIndex).toBe(0);
		// The press on the caret focuses its row, as in a browser.
		row('player').focus();
		await press('Delete');
		expect(lastData()).toEqual(['light', ['ui', ['hud']]]);
		expect(cursor()).toBe('light');
	});

	it('deletes the whole selection when the cursor is in it', async () => {
		const { click, cursor, press, lastData, onSelectionChange } = setup();
		await click('light');
		await click('ui', { ctrlKey: true });
		await press('Delete');
		expect(lastData()).toEqual([['player', ['camera', 'mesh']]]);
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: [] });
		expect(cursor()).toBe('player');
	});

	it('deletes the cursor object with its children and moves the cursor to the next row', async () => {
		const { click, focusTree, cursor, press, lastData, onSelectionChange } = setup();
		await click('light');
		await focusTree();
		await press('Home');
		await press('Backspace');
		expect(lastData()).toEqual(['light', ['ui', ['hud']]]);
		// Light, selected but not under the cursor, stays.
		expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['light'] });
		expect(cursor()).toBe('light');
	});

	it('takes the focus itself once its last object is deleted', async () => {
		const { focusTree, press, lastData, tree } = setup({ data: [{ id: 'cube', name: 'Cube' }] });
		await focusTree();
		await press('Delete');
		expect(lastData()).toEqual([]);
		expect(document.activeElement).toBe(tree);
	});

	it('follows a new data after a change of its own', async () => {
		const { focusTree, press, rerender, queryByText, onDataChange } = setup();
		await focusTree();
		await press('ArrowDown', { shiftKey: true });
		expect(onDataChange).toHaveBeenCalledTimes(1);
		await rerender({ data: [{ id: 'cube', name: 'Cube' }] });
		expect(queryByText('Cube')).toBeTruthy();
		expect(queryByText('Player')).toBeNull();
	});

	it('shows an object added in place to an open one', async () => {
		const data: AnyNode[] = $state(scene());
		const { getAllByRole } = setup({ data, expandedValue: ['player'] });
		data[0].children?.push({ id: 'collider', name: 'Collider' });
		await tick();
		expect(getAllByRole('treeitem').map((item) => item.textContent.trim())).toEqual([
			'Player',
			'Camera',
			'Mesh',
			'Collider',
			'Light',
			'UI'
		]);
	});

	it('is a tab stop itself only when empty', async () => {
		const empty = setup({ data: [] });
		expect(empty.tree.tabIndex).toBe(0);
		empty.unmount();

		const { tree } = setup();
		expect(tree.tabIndex).toBe(-1);
		expect(tree.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
	});

	describe('with marks at the end of the rows', () => {
		const rowEnd = createRawSnippet<[AnyNode]>((node) => ({
			render: () => `<i>${node().id} mark</i>`
		}));

		it("draws each node's marks after its name", () => {
			const { row } = setup({ rowEnd });
			expect(row('player').textContent?.trim()).toMatch(/^Player\s*player mark$/);
			expect(row('light').textContent?.trim()).toMatch(/^Light\s*light mark$/);
		});

		it('takes a click on a mark as a click on its row, and a double click too', async () => {
			const { getByText, getByRole, onSelectionChange } = setup({ rowEnd });
			await fireEvent.click(getByText('player mark'));
			expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['player'] });
			await fireEvent.click(getByText('light mark'), { ctrlKey: true });
			expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['player', 'light'] });
			await fireEvent.dblClick(getByText('light mark'));
			expect(getByRole('textbox', { name: 'Name' })).toBeTruthy();
			expect(getByText('light mark')).toBeTruthy();
		});

		it('dims the marks with their row while it is dragged', async () => {
			const { row, getByText } = setup({ rowEnd });
			const drag = await startDrag(row('light'), { clientX: 5, clientY: 5 });
			expect(getByText('light mark').closest('.opacity-50')).not.toBeNull();
			expect(getByText('player mark').closest('.opacity-50')).toBeNull();
			await cancelDrag(row('light'), drag);
			expect(getByText('light mark').closest('.opacity-50')).toBeNull();
		});
	});

	describe('drag and drop', () => {
		/** Lays a row out at `top` (20 px high, 200 px wide), for the drop hitbox. */
		function layOut(element: HTMLElement, top: number) {
			element.getBoundingClientRect = () => new DOMRect(0, top, 200, 20);
		}

		it('changes nothing, selection included, when a drag ends without a drop', async () => {
			const { click, row, item, onDataChange, onSelectionChange } = setup();
			await click('player');
			const drag = await startDrag(row('light'), { clientX: 5, clientY: 5 });
			await cancelDrag(row('light'), drag);
			expect(onDataChange).not.toHaveBeenCalled();
			expect(onSelectionChange).toHaveBeenCalledTimes(1);
			expect(item('player').getAttribute('aria-selected')).toBe('true');
			expect(item('light').getAttribute('aria-selected')).toBe('false');
		});

		it('moves a selected parent and child once, inside the row it is dropped on', async () => {
			const { click, row, item, lastData, onSelectionChange } = setup({
				expandedValue: ['player']
			});
			await click('player');
			await click('camera', { ctrlKey: true });

			const drag = await startDrag(row('player'), { clientX: 50, clientY: 5 });
			const image = vi.mocked(drag.setDragImage).mock.calls[0][0];
			expect(image.textContent).toBe('2 objects');

			layOut(row('ui'), 100);
			// 110 is the middle of the row: a drop inside it, drawn around the row.
			await dragOver(row('ui'), { clientX: 50, clientY: 110 }, drag);
			expect(row('ui').querySelector('.ring-2')).not.toBeNull();
			await drop(row('ui'), { clientX: 50, clientY: 110 }, drag);
			expect(lastData()).toEqual(['light', ['ui', ['hud', ['player', ['camera', 'mesh']]]]]);
			// The moved objects stay selected.
			expect(onSelectionChange).toHaveBeenCalledTimes(2);
			expect(item('player').getAttribute('aria-selected')).toBe('true');
			expect(item('camera').getAttribute('aria-selected')).toBe('true');
		});

		it('drops before and after a row on its upper and lower quarters', async () => {
			const { row, lastData } = setup();
			layOut(row('ui'), 100);
			let drag = await startDrag(row('player'), { clientX: 50, clientY: 5 });
			await drop(row('ui'), { clientX: 50, clientY: 102 }, drag);
			expect(lastData()).toEqual(['light', ['player', ['camera', 'mesh']], ['ui', ['hud']]]);

			layOut(row('light'), 0);
			drag = await startDrag(row('ui'), { clientX: 50, clientY: 110 });
			await drop(row('light'), { clientX: 50, clientY: 18 }, drag);
			expect(lastData()).toEqual(['light', ['ui', ['hud']], ['player', ['camera', 'mesh']]]);
		});

		it('drops several objects of a group further down it, in their order', async () => {
			const names = ['a', 'b', 'c', 'd', 'e'];
			const { row, lastData } = setup({
				data: names.map((id) => ({ id, name: id })),
				selectedValue: ['a', 'b', 'c']
			});
			layOut(row('d'), 80);
			const drag = await startDrag(row('a'), { clientX: 50, clientY: 5 });
			// D's lower quarter: just after it.
			await drop(row('d'), { clientX: 50, clientY: 98 }, drag);
			expect(lastData()).toEqual(['d', 'a', 'b', 'c', 'e']);
		});

		it('drops into an object that follows those moved', async () => {
			const { row, lastData } = setup({
				expandedValue: ['ui'],
				selectedValue: ['player', 'light']
			});
			layOut(row('hud'), 80);
			const drag = await startDrag(row('player'), { clientX: 50, clientY: 5 });
			// HUD's upper quarter: before it, in UI, whose own place changes.
			await drop(row('hud'), { clientX: 50, clientY: 82 }, drag);
			expect(lastData()).toEqual([['ui', [['player', ['camera', 'mesh']], 'light', 'hud']]]);
		});

		it('drops out of a group from the left of its last row, at the level pointed at', async () => {
			const { row, lastData } = setup({ expandedValue: ['player'] });
			layOut(row('mesh'), 40);
			const drag = await startDrag(row('ui'), { clientX: 50, clientY: 85 });
			// Mesh is level 2, indented by 14 px: 5 px is over its indentation, in the lower half.
			await drop(row('mesh'), { clientX: 5, clientY: 55 }, drag);
			expect(lastData()).toEqual([['player', ['camera', 'mesh']], ['ui', ['hud']], 'light']);
		});

		it('never drops objects into themselves', async () => {
			const { row, onDataChange } = setup({ expandedValue: ['player'] });
			layOut(row('camera'), 20);
			const drag = await startDrag(row('player'), { clientX: 50, clientY: 5 });
			await drop(row('camera'), { clientX: 50, clientY: 30 }, drag);
			expect(onDataChange).not.toHaveBeenCalled();
		});

		it('moves the dragged object to the end of the root when dropped on empty space', async () => {
			const { row, tree, lastData, onSelectionChange } = setup();
			const drag = await startDrag(row('player'), { clientX: 50, clientY: 5 });
			await drop(tree, { clientX: 50, clientY: 300 }, drag);
			expect(lastData()).toEqual(['light', ['ui', ['hud']], ['player', ['camera', 'mesh']]]);
			// The dragged object wasn't selected: it becomes the selection.
			expect(onSelectionChange).toHaveBeenLastCalledWith({ selectedValue: ['player'] });
		});

		it('tells screen readers where dropped objects are', async () => {
			vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
			const { row } = setup({
				expandedValue: ['player', 'ui'],
				selectedValue: ['camera', 'light']
			});
			layOut(row('ui'), 100);
			const drag = await startDrag(row('camera'), { clientX: 50, clientY: 30 });
			await drop(row('ui'), { clientX: 50, clientY: 110 }, drag);
			vi.runAllTimers();
			// Camera and Light, after HUD.
			expect(said()).toBe('Camera and Light moved to UI, 2 of 3');
		});

		it('reports and says nothing of objects dropped where they are', async () => {
			vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
			const { row, onDataChange } = setup({ selectedValue: ['player', 'light'] });
			layOut(row('ui'), 100);
			const drag = await startDrag(row('player'), { clientX: 50, clientY: 5 });
			// UI's upper quarter: just before it, where Player and Light are.
			await drop(row('ui'), { clientX: 50, clientY: 102 }, drag);
			vi.runAllTimers();
			expect(onDataChange).not.toHaveBeenCalled();
			expect(said()).toBeUndefined();
		});

		it('still follows data changed in place after a drop that moves nothing', async () => {
			const data = $state(scene());
			const { row } = setup({ data });
			layOut(row('light'), 80);
			const drag = await startDrag(row('player'), { clientX: 50, clientY: 5 });
			// Light's upper quarter: just before it, where Player is.
			await drop(row('light'), { clientX: 50, clientY: 82 }, drag);
			data.push({ id: 'sky', name: 'Sky' });
			await tick();
			expect(row('sky')).toBeTruthy();
		});

		it('drags a row in another window', async () => {
			const other = document.body.appendChild(document.createElement('iframe'));
			const own = other.contentDocument as Document;
			// A browser has it in every window; `src/test/setup.ts` gives it to the page's alone.
			Object.assign(own.defaultView as Window, { ResizeObserver });
			own.elementsFromPoint = () => [];
			const onDataChange = vi.fn<(data: AnyNode[]) => void>();
			const { unmount } = render(
				HierarchyView,
				{
					target: own.body,
					props: {
						data: scene(),
						label: 'Scene hierarchy',
						renameLabel: 'Name',
						dragLabel: (count: number) => `${count} objects`,
						movedLabel,
						onDataChange
					}
				},
				{ baseElement: own.body }
			);
			await tick();
			const row = (value: string) => own.querySelector<HTMLElement>(`[data-value="${value}"]`)!;
			layOut(row('ui'), 100);
			const drag = await startDrag(row('player'), { clientX: 50, clientY: 5 });
			await drop(row('ui'), { clientX: 50, clientY: 118 }, drag);
			expect(onDataChange.mock.lastCall?.[0].map(({ id }) => id)).toEqual([
				'light',
				'ui',
				'player'
			]);
			await unmount();
			other.remove();
		});
	});

	describe('with custom accessors', () => {
		type Entity = { meta: { id: string }; title: string; children?: Entity[] };

		function entities(): Entity[] {
			return [
				{ meta: { id: 'player' }, title: 'Player' },
				{ meta: { id: 'ui' }, title: 'UI', children: [{ meta: { id: 'hud' }, title: 'HUD' }] }
			];
		}

		function titles(nodes: Entity[]): unknown[] {
			return nodes.map((n) => (n.children?.length ? [n.title, titles(n.children)] : n.title));
		}

		function setupEntities() {
			return setup({
				data: entities(),
				nodeToValue: (n) => (n as Entity).meta.id,
				nodeToString: (n) => (n as Entity).title,
				nodeWithName: (n, title) => ({ ...n, title })
			});
		}

		it('renames through nodeWithName', async () => {
			const { focusTree, press, getByRole, getByText, onDataChange } = setupEntities();
			await focusTree();
			await press('F2');
			const input = getByRole('textbox', { name: 'Name' }) as HTMLInputElement;
			expect(input.value).toBe('Player');
			await fireEvent.input(input, { target: { value: 'Hero' } });
			await fireEvent.keyDown(input, { key: 'Enter' });
			expect(titles(onDataChange.mock.lastCall![0])).toEqual(['Hero', ['UI', ['HUD']]]);
			expect(getByText('Hero')).toBeTruthy();
		});

		it('drops inside a row', async () => {
			const { row, onDataChange } = setupEntities();
			row('ui').getBoundingClientRect = () => new DOMRect(0, 100, 200, 20);
			const drag = await startDrag(row('player'), { clientX: 50, clientY: 5 });
			await drop(row('ui'), { clientX: 50, clientY: 110 }, drag);
			expect(titles(onDataChange.mock.lastCall![0])).toEqual([['UI', ['HUD', 'Player']]]);
		});
	});
});
