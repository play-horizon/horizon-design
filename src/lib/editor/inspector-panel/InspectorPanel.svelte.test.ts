/**
 * Tests of `InspectorPanel`: opening and closing cards, the cards without a body, moving the focus
 * between headers, reordering with the keyboard, from the menu and by drag, only with `reorder`, and
 * what screen readers are told of it, the ids it reports, the controls at a header's end, and the
 * cards' menus (named, with the app's items and the removal, their button's place kept empty on a card
 * with none, the focus kept after the app removes the card).
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { tick, type ComponentProps } from 'svelte';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { dragOver, drop, startDrag } from '../../../test/drag';
import InspectorPanel from './InspectorPanel.svelte';
import InspectorPanelMenu from './InspectorPanelMenu.test.svelte';
import { expectTooltip, tooltipOpenDelay } from '../../../test/tooltip';

const cards = [
	{ id: 'transform', title: 'Transform' },
	{ id: 'mesh', title: 'Mesh' },
	{ id: 'collider', title: 'Collider' }
];

const reorder = {
	handleLabel: 'Drag to reorder',
	moveUpLabel: 'Move up',
	moveDownLabel: 'Move down',
	movedLabel: (card: { title: string }, position: number, count: number) =>
		`${card.title} moved, ${position} of ${count}`
};

function setup(expandedIds: string[] = []) {
	const onCardsChange = vi.fn();
	const onExpandedChange = vi.fn();
	const result = render(InspectorPanel, {
		cards,
		expandedIds,
		onCardsChange,
		onExpandedChange,
		reorder,
		menuLabel: (card) => `Actions of ${card.title}`
	});
	const header = (title: string) => result.getByRole('button', { name: title });
	const order = () => onCardsChange.mock.lastCall![0].map((c: { id: string }) => c.id);
	return { ...result, header, order, onCardsChange, onExpandedChange };
}

/** Removes the card titled `title` from its menu. */
async function remove(title: string) {
	const user = userEvent.setup();
	await user.click(screen.getByRole('button', { name: `Actions of ${title}` }));
	await user.click(await screen.findByRole('menuitem', { name: `Remove ${title}` }));
}

describe('InspectorPanel', () => {
	it('opens and closes a card from its header, and keeps a closed body out of reach', async () => {
		const { header, onExpandedChange } = setup();
		const transform = header('Transform');
		const body = document.getElementById(transform.getAttribute('aria-controls')!)!;
		expect(transform.getAttribute('aria-expanded')).toBe('false');
		expect(body.inert).toBe(true);

		await fireEvent.click(transform);
		expect(onExpandedChange).toHaveBeenLastCalledWith(['transform']);
		expect(transform.getAttribute('aria-expanded')).toBe('true');
		expect(body.inert).toBe(false);

		await fireEvent.click(transform);
		expect(onExpandedChange).toHaveBeenLastCalledWith([]);
	});

	it('leaves out the ids of cards no longer shown', async () => {
		const { header, onExpandedChange } = setup(['transform', 'removed']);
		await fireEvent.click(header('Mesh'));
		expect(onExpandedChange).toHaveBeenLastCalledWith(['transform', 'mesh']);
	});

	it('moves the focus between headers with the arrows, Home and End', async () => {
		const { header } = setup();
		header('Transform').focus();
		await fireEvent.keyDown(header('Transform'), { key: 'ArrowDown' });
		expect(document.activeElement).toBe(header('Mesh'));
		await fireEvent.keyDown(header('Mesh'), { key: 'End' });
		expect(document.activeElement).toBe(header('Collider'));
		await fireEvent.keyDown(header('Collider'), { key: 'ArrowDown' });
		expect(document.activeElement).toBe(header('Transform'));
		await fireEvent.keyDown(header('Transform'), { key: 'ArrowUp' });
		expect(document.activeElement).toBe(header('Collider'));
		await fireEvent.keyDown(header('Collider'), { key: 'Home' });
		expect(document.activeElement).toBe(header('Transform'));
	});

	it('neither opens nor closes a card without a body, which the keyboard still reaches', async () => {
		const onExpandedChange = vi.fn();
		const onCardsChange = vi.fn();
		const { container } = render(InspectorPanel, {
			cards: [cards[0], { ...cards[1], hasBody: false }, cards[2]],
			expandedIds: ['mesh'],
			onExpandedChange,
			onCardsChange,
			reorder,
			menuLabel: (card) => `Actions of ${card.title}`
		});
		const mesh = screen.getByRole('group', { name: 'Mesh' });
		expect(screen.queryByRole('button', { name: 'Mesh' })).toBeNull();
		expect(mesh.hasAttribute('aria-expanded')).toBe(false);
		expect(mesh.hasAttribute('aria-controls')).toBe(false);
		expect(mesh.querySelector('svg')).toBeNull();
		expect(container.querySelectorAll('[data-slot=inspector-panel-body]')).toHaveLength(2);

		const user = userEvent.setup();
		await user.click(mesh);
		expect(document.activeElement).toBe(mesh);
		await user.keyboard('{Enter} ');
		expect(onExpandedChange).not.toHaveBeenCalled();

		await user.keyboard('{ArrowDown}');
		expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Collider' }));
		await user.keyboard('{ArrowUp}');
		expect(document.activeElement).toBe(mesh);
		await user.keyboard('{Shift>}{ArrowUp}{/Shift}');
		expect(onCardsChange.mock.lastCall![0].map(({ id }: { id: string }) => id)).toEqual([
			'mesh',
			'transform',
			'collider'
		]);
		expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Mesh' }));
	});

	it('moves a card with Shift+arrows and keeps the focus on it', async () => {
		const { header, order, onCardsChange } = setup();
		header('Transform').focus();
		await fireEvent.keyDown(header('Transform'), { key: 'ArrowDown', shiftKey: true });
		await tick();
		expect(order()).toEqual(['mesh', 'transform', 'collider']);
		expect(document.activeElement).toBe(header('Transform'));

		await fireEvent.keyDown(header('Mesh'), { key: 'ArrowUp', shiftKey: true });
		expect(onCardsChange).toHaveBeenCalledTimes(1);
	});

	it("moves a card from its menu, up to the ends, and keeps the focus on the menu's button", async () => {
		const user = userEvent.setup();
		const onCardsChange = vi.fn();
		render(InspectorPanel, {
			cards,
			onCardsChange,
			reorder,
			menuLabel: (card) => `Actions of ${card.title}`
		});
		const button = screen.getByRole('button', { name: 'Actions of Transform' });
		await user.click(button);
		const items = await screen.findAllByRole('menuitem');
		expect(items.map((item) => item.textContent?.trim())).toEqual(['Move up', 'Move down']);
		expect(items.map((item) => item.getAttribute('aria-disabled'))).toEqual(['true', null]);

		await user.click(items[1]);
		expect(onCardsChange.mock.lastCall![0].map((c: { id: string }) => c.id)).toEqual([
			'mesh',
			'transform',
			'collider'
		]);
		await waitFor(() => expect(document.activeElement).toBe(button));
	});

	it('has no menu for a lone card that only could be moved', () => {
		const { queryByRole } = render(InspectorPanel, {
			cards: [cards[0]],
			reorder,
			menuLabel: (card) => `Actions of ${card.title}`
		});
		expect(queryByRole('button', { name: 'Actions of Transform' })).toBeNull();
	});

	it('tells screen readers where a card is once it moved, by keyboard and by drag', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		const said = () => document.querySelector('body > [role=status]')?.textContent;
		const { container, header } = setup();
		await fireEvent.keyDown(header('Transform'), { key: 'ArrowDown', shiftKey: true });
		vi.runAllTimers();
		expect(said()).toBe('Transform moved, 2 of 3');

		const [mesh, , collider] = [
			...container.querySelectorAll<HTMLElement>('[data-slot="inspector-panel-card"]')
		];
		collider.getBoundingClientRect = () => new DOMRect(0, 80, 200, 40);
		const handle = mesh.querySelector<HTMLElement>('[data-slot="inspector-panel-handle"]')!;
		const drag = await startDrag(handle, { clientX: 10, clientY: 10 });
		await drop(collider, { clientX: 10, clientY: 110 }, drag);
		vi.runAllTimers();
		expect(said()).toBe('Mesh moved, 3 of 3');
	});

	it('says nothing of a move the app refuses', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		const shown = $state({ cards: [...cards] });
		render(InspectorPanel, {
			props: {
				get cards() {
					return shown.cards;
				},
				onCardsChange: () => (shown.cards = [...cards]),
				reorder,
				menuLabel: (card: { title: string }) => `Actions of ${card.title}`
			}
		});
		const header = screen.getByRole('button', { name: 'Transform' });
		await fireEvent.keyDown(header, { key: 'ArrowDown', shiftKey: true });
		vi.runAllTimers();
		expect(document.querySelector('body > [role=status]')).toBeNull();
	});

	it('requires the name of the menu to reorder from', () => {
		// @ts-expect-error a screen reader reorders the cards from their menu, whose button has a name
		const props: ComponentProps<typeof InspectorPanel> = { cards, reorder };
		expect(props.menuLabel).toBeUndefined();
	});

	it('moves a dropped card before or after the card under the pointer, and none dropped in place', async () => {
		const { container, order, onCardsChange } = setup();
		const rows = [...container.querySelectorAll<HTMLElement>('[data-slot="inspector-panel-card"]')];
		rows.forEach((row, i) => {
			row.getBoundingClientRect = () => new DOMRect(0, i * 40, 200, 40);
		});
		const handle = rows[0].querySelector<HTMLElement>('[data-slot="inspector-panel-handle"]')!;
		// Pointer only: assistive technologies reorder with the card's menu.
		expect(handle.getAttribute('aria-hidden')).toBe('true');

		let drag = await startDrag(handle, { clientX: 10, clientY: 10 });
		expect(vi.mocked(drag.setDragImage).mock.calls[0][0].textContent).toBe('Transform');
		// Mesh's upper half (40 to 60): just before Mesh, which is where Transform already is.
		await drop(rows[1], { clientX: 10, clientY: 50 }, drag);
		expect(onCardsChange).not.toHaveBeenCalled();

		drag = await startDrag(handle, { clientX: 10, clientY: 10 });
		// Collider's lower half (100 to 120): after the last card, the line drawn below it.
		await dragOver(rows[2], { clientX: 10, clientY: 110 }, drag);
		expect(
			rows[2].querySelector('[data-slot="inspector-panel-drop-line"][data-edge="bottom"]')
		).not.toBeNull();
		await drop(rows[2], { clientX: 10, clientY: 110 }, drag);
		expect(order()).toEqual(['mesh', 'collider', 'transform']);
	});

	it('moves nothing when the card is dropped outside the panel', async () => {
		const { container, onCardsChange } = setup();
		const rows = [...container.querySelectorAll<HTMLElement>('[data-slot="inspector-panel-card"]')];
		rows.forEach((row, i) => {
			row.getBoundingClientRect = () => new DOMRect(0, i * 40, 200, 40);
		});
		const handle = rows[0].querySelector<HTMLElement>('[data-slot="inspector-panel-handle"]')!;
		const elsewhere = document.body.appendChild(document.createElement('div'));

		const drag = await startDrag(handle, { clientX: 10, clientY: 10 });
		// Mesh's lower half, then out of the panel.
		await dragOver(rows[1], { clientX: 10, clientY: 70 }, drag);
		await drop(elsewhere, { clientX: 500, clientY: 500 }, drag);
		expect(onCardsChange).not.toHaveBeenCalled();
		elsewhere.remove();
	});

	it('has no menu without menuLabel', () => {
		const { container } = render(InspectorPanel, { cards });
		// The three headers, and nothing else.
		expect(container.querySelectorAll('button')).toHaveLength(3);
	});

	it('reports a removal, and focuses the next header once the app removes the card', async () => {
		vi.useFakeTimers();
		const shown = $state({ cards: [...cards, { id: 'name', title: 'Name', removable: false }] });
		const onRemove = vi.fn((card: { id: string }) => {
			shown.cards = shown.cards.filter((c) => c.id !== card.id);
		});
		const { getByRole, queryByRole } = render(InspectorPanel, {
			props: {
				get cards() {
					return shown.cards;
				},
				set cards(next) {
					shown.cards = next;
				},
				onRemove,
				removeLabel: (card: { title: string }) => `Remove ${card.title}`,
				menuLabel: (card: { title: string }) => `Actions of ${card.title}`
			}
		});
		expect(queryByRole('button', { name: 'Actions of Name' })).toBeNull();
		await expectTooltip(getByRole('button', { name: 'Actions of Mesh' }), 'Actions of Mesh');
		vi.useRealTimers();

		await remove('Mesh');
		await tick();
		await tick();
		expect(onRemove).toHaveBeenCalledWith(expect.objectContaining({ id: 'mesh' }));
		expect(queryByRole('button', { name: 'Mesh' })).toBeNull();
		expect(document.activeElement).toBe(getByRole('button', { name: 'Collider' }));
	});

	it('takes the focus itself once the last card is removed', async () => {
		const shown = $state({ cards: [cards[0]] });
		const { container } = render(InspectorPanel, {
			props: {
				get cards() {
					return shown.cards;
				},
				onRemove: () => (shown.cards = []),
				removeLabel: (card: { title: string }) => `Remove ${card.title}`,
				menuLabel: (card: { title: string }) => `Actions of ${card.title}`
			}
		});
		await remove('Transform');
		await tick();
		const panel = container.querySelector('[data-slot=inspector-panel]');
		expect(document.activeElement).toBe(panel);
	});

	it('leaves the focus to an app that removes the card later, after asking', async () => {
		const shown = $state({ cards: [...cards] });
		let confirm: (() => void) | undefined;
		render(InspectorPanel, {
			props: {
				get cards() {
					return shown.cards;
				},
				onRemove: (card: { id: string }) => {
					confirm = () => (shown.cards = shown.cards.filter((c) => c.id !== card.id));
				},
				removeLabel: (card: { title: string }) => `Remove ${card.title}`,
				menuLabel: (card: { title: string }) => `Actions of ${card.title}`
			}
		});
		await remove('Transform');
		await tick();
		// The question took the focus away, and the user answers it later.
		(document.activeElement as HTMLElement | null)?.blur();
		confirm?.();
		await tick();
		expect(document.activeElement).toBe(document.body);
	});

	it('refocuses after a removal in place, as by splice', async () => {
		const shown = $state({ cards: [...cards] });
		const { getByRole } = render(InspectorPanel, {
			props: {
				get cards() {
					return shown.cards;
				},
				onRemove: (card: { id: string }) => {
					shown.cards.splice(
						shown.cards.findIndex((c) => c.id === card.id),
						1
					);
				},
				removeLabel: (card: { title: string }) => `Remove ${card.title}`,
				menuLabel: (card: { title: string }) => `Actions of ${card.title}`
			}
		});
		await remove('Mesh');
		await tick();
		expect(document.activeElement).toBe(getByRole('button', { name: 'Collider' }));
	});

	it('takes no focus back after a removal the app declined', async () => {
		const shown = $state({ cards: [...cards] });
		const outside = document.createElement('button');
		document.body.append(outside);
		render(InspectorPanel, {
			props: {
				get cards() {
					return shown.cards;
				},
				// The app asks, and the user says no: nothing is removed.
				onRemove: () => {},
				removeLabel: (card: { title: string }) => `Remove ${card.title}`,
				menuLabel: (card: { title: string }) => `Actions of ${card.title}`
			}
		});
		await remove('Transform');
		outside.focus();
		// Later, the selection changes and the inspector shows other cards.
		shown.cards = [{ id: 'light', title: 'Light' }];
		await tick();
		expect(document.activeElement).toBe(outside);
		// Nor once the focus is on the body, as after a click on a canvas.
		outside.blur();
		shown.cards = [...cards];
		await tick();
		expect(document.activeElement).toBe(document.body);
		outside.remove();
	});

	it("shows the drag handle's tooltip under the pointer", async () => {
		vi.useFakeTimers();
		const { container } = setup();
		const handle = container.querySelector<HTMLElement>('[data-slot=inspector-panel-handle]')!;
		await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).hover(handle);
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		const id = handle.getAttribute('aria-describedby');
		expect(id && document.getElementById(id)?.textContent?.trim()).toBe('Drag to reorder');
	});

	it("shows the app's items, then the removal, and the controls at a header's end", async () => {
		const chosen = vi.fn();
		const { getByRole, getAllByRole, queryByRole } = render(InspectorPanelMenu, { chosen });
		await fireEvent.click(getByRole('checkbox', { name: 'Mesh on' }));
		expect(chosen).toHaveBeenLastCalledWith('on', 'mesh');
		// The control doesn't open the card.
		expect(getByRole('button', { name: 'Mesh' }).getAttribute('aria-expanded')).toBe('false');

		await userEvent.click(getByRole('button', { name: 'Actions of Mesh' }));
		expect(getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual([
			'Open Mesh',
			'Remove Mesh'
		]);
		await userEvent.click(getByRole('menuitem', { name: 'Open Mesh' }));
		expect(chosen).toHaveBeenLastCalledWith('open', 'mesh');

		// Unremovable: the app's items alone.
		await userEvent.click(getByRole('button', { name: 'Actions of Transform' }));
		await waitFor(() => getByRole('menuitem', { name: 'Open Transform' }));
		expect(queryByRole('menuitem', { name: 'Remove Transform' })).toBeNull();
	});

	it('keeps the order without a handle', async () => {
		const onCardsChange = vi.fn();
		const { container, getByRole } = render(InspectorPanel, { cards, onCardsChange });
		expect(container.querySelector('[data-slot=inspector-panel-handle]')).toBeNull();
		const header = getByRole('button', { name: 'Transform' });
		expect(header.hasAttribute('aria-keyshortcuts')).toBe(false);
		await fireEvent.keyDown(header, { key: 'ArrowDown', shiftKey: true });
		expect(onCardsChange).not.toHaveBeenCalled();
	});
});
