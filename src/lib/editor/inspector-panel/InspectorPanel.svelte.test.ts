/**
 * Tests of `InspectorPanel`: opening and closing cards, moving the focus between headers,
 * reordering with the keyboard and by drag, the ids it reports, the remove buttons (named and
 * with a tooltip, their place kept empty on unremovable cards, the focus kept after the app removes
 * the card), and the drag handles' tooltip, which the types require.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { tick, type ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { dragOver, drop, startDrag } from '../../../test/drag';
import InspectorPanel from './InspectorPanel.svelte';
import { expectTooltip, tooltipOpenDelay } from '../../../test/tooltip';

const cards = [
	{ id: 'transform', title: 'Transform' },
	{ id: 'mesh', title: 'Mesh' },
	{ id: 'collider', title: 'Collider' }
];

function setup(expandedIds: string[] = []) {
	const onCardsChange = vi.fn();
	const onExpandedChange = vi.fn();
	const result = render(InspectorPanel, {
		cards,
		expandedIds,
		onCardsChange,
		onExpandedChange,
		handleLabel: 'Drag to reorder'
	});
	const header = (title: string) => result.getByRole('button', { name: title });
	const order = () => onCardsChange.mock.lastCall![0].map((c: { id: string }) => c.id);
	return { ...result, header, order, onCardsChange, onExpandedChange };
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

	it('moves a dropped card before or after the card under the pointer, and none dropped in place', async () => {
		const { container, order, onCardsChange } = setup();
		const rows = [...container.querySelectorAll<HTMLElement>('[data-slot="inspector-panel-card"]')];
		rows.forEach((row, i) => {
			row.getBoundingClientRect = () => new DOMRect(0, i * 40, 200, 40);
		});
		const handle = rows[0].querySelector<HTMLElement>('[data-slot="inspector-panel-handle"]')!;
		// Pointer only: assistive technologies reorder with the header's Shift+arrows.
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

	it('offers no remove buttons without onRemove', () => {
		const { container } = setup();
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
				handleLabel: 'Drag to reorder'
			}
		});
		expect(queryByRole('button', { name: 'Remove Name' })).toBeNull();
		// The button's place is kept on the unremovable card, and only there.
		const placeholders = document.querySelectorAll(
			'[data-slot=inspector-panel-remove-placeholder]'
		);
		expect(placeholders).toHaveLength(1);
		expect(placeholders[0]!.closest('[data-slot=inspector-panel-card]')?.textContent).toContain(
			'Name'
		);
		const remove = getByRole('button', { name: 'Remove Mesh' });
		await expectTooltip(remove, 'Remove Mesh');

		await fireEvent.click(remove);
		await tick();
		await tick();
		expect(onRemove).toHaveBeenCalledWith(expect.objectContaining({ id: 'mesh' }));
		expect(queryByRole('button', { name: 'Mesh' })).toBeNull();
		expect(document.activeElement).toBe(getByRole('button', { name: 'Collider' }));
	});

	it('takes the focus itself once the last card is removed', async () => {
		const shown = $state({ cards: [cards[0]] });
		const { container, getByRole } = render(InspectorPanel, {
			props: {
				get cards() {
					return shown.cards;
				},
				onRemove: () => (shown.cards = []),
				removeLabel: (card: { title: string }) => `Remove ${card.title}`,
				handleLabel: 'Drag to reorder'
			}
		});
		const remove = getByRole('button', { name: 'Remove Transform' });
		remove.focus();
		await fireEvent.click(remove);
		await tick();
		const panel = container.querySelector('[data-slot=inspector-panel]');
		expect(document.activeElement).toBe(panel);
	});

	it('leaves the focus to an app that removes the card later, after asking', async () => {
		const shown = $state({ cards: [...cards] });
		let confirm: (() => void) | undefined;
		const { getByRole } = render(InspectorPanel, {
			props: {
				get cards() {
					return shown.cards;
				},
				onRemove: (card: { id: string }) => {
					confirm = () => (shown.cards = shown.cards.filter((c) => c.id !== card.id));
				},
				removeLabel: (card: { title: string }) => `Remove ${card.title}`,
				handleLabel: 'Drag to reorder'
			}
		});
		await fireEvent.click(getByRole('button', { name: 'Remove Transform' }));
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
				handleLabel: 'Drag to reorder'
			}
		});
		const remove = getByRole('button', { name: 'Remove Mesh' });
		remove.focus();
		await fireEvent.click(remove);
		await tick();
		expect(document.activeElement).toBe(getByRole('button', { name: 'Collider' }));
	});

	it('takes no focus back after a removal the app declined', async () => {
		const shown = $state({ cards: [...cards] });
		const outside = document.createElement('button');
		document.body.append(outside);
		const { getByRole } = render(InspectorPanel, {
			props: {
				get cards() {
					return shown.cards;
				},
				// The app asks, and the user says no: nothing is removed.
				onRemove: () => {},
				removeLabel: (card: { title: string }) => `Remove ${card.title}`,
				handleLabel: 'Drag to reorder'
			}
		});
		await fireEvent.click(getByRole('button', { name: 'Remove Transform' }));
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

	it('keeps no place for a remove button on a panel that removes nothing', () => {
		const { container } = setup();
		expect(container.querySelector('[data-slot=inspector-panel-remove-placeholder]')).toBeNull();
	});

	it("requires the drag handle's tooltip", () => {
		// @ts-expect-error `handleLabel`, the icon-only handle's tooltip, is required.
		const props: ComponentProps<typeof InspectorPanel> = { cards };
		expect(props.handleLabel).toBeUndefined();
	});
});
