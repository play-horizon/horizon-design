/**
 * Tests of `Timeline`: each entry's title and detail in a named listbox, the keyboard and a press
 * choosing an entry (reported once, `selectedId` bound), the chosen entry's actions in the bar
 * under the list, described by its title, the app's marker in place of the dot, and the text of an empty history.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { fireEvent, render, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Timeline, { type TimelineEntry } from './Timeline.svelte';

const entries: TimelineEntry[] = [
	{ id: '3', title: 'Moved Coin', detail: 'Ada · 1 min ago' },
	{ id: '2', title: 'Added Spawner', detail: 'Sam · 2 min ago' },
	{ id: '1', title: 'Renamed Gate' }
];

function setup(props: Partial<{ entries: TimelineEntry[]; selectedId: string | null }> = {}) {
	const onSelect = vi.fn();
	// State, so the timeline sees the choice it binds, as a parent's `bind:selectedId` does.
	let bound = $state<string | null>(props.selectedId ?? null);
	const actions = createRawSnippet<[TimelineEntry, string]>((entry, titleId) => ({
		render: () => `<button aria-describedby="${titleId()}">Restore ${entry().id}</button>`
	}));
	const result = render(Timeline, {
		entries,
		label: 'History',
		emptyText: 'No changes yet.',
		actions,
		onSelect,
		...props,
		get selectedId() {
			return bound;
		},
		set selectedId(next: string | null) {
			bound = next;
		}
	});
	const list = () => result.getByRole('listbox', { name: 'History' });
	return { ...result, list, onSelect, bound: () => bound };
}

describe('Timeline', () => {
	it("shows each entry's title and detail, newest first", () => {
		const { list } = setup();
		const options = within(list()).getAllByRole('option');
		expect(options.map((option) => option.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
			'Moved Coin Ada · 1 min ago',
			'Added Spawner Sam · 2 min ago',
			'Renamed Gate'
		]);
	});

	it('chooses entries with the keyboard, reporting each choice once', async () => {
		const user = userEvent.setup();
		const { list, onSelect, bound } = setup();
		list().focus();
		await user.keyboard('{ArrowDown}');
		expect(onSelect).toHaveBeenLastCalledWith(entries[0]);
		expect(bound()).toBe('3');
		await user.keyboard('{End}');
		expect(onSelect).toHaveBeenLastCalledWith(entries[2]);
		const chosen = within(list()).getByRole('option', { selected: true });
		expect(list().getAttribute('aria-activedescendant')).toBe(chosen.id);
		// At the end already: nothing new is chosen.
		await user.keyboard('{ArrowDown}');
		expect(onSelect).toHaveBeenCalledTimes(2);
	});

	it('chooses an entry on a press, and shows its actions under the list', async () => {
		const { list, onSelect, getByRole, queryByRole } = setup();
		expect(queryByRole('button', { name: /^Restore/ })).toBeNull();
		await fireEvent.click(within(list()).getAllByRole('option')[1].querySelector('span')!);
		expect(onSelect).toHaveBeenCalledExactlyOnceWith(entries[1]);
		const restore = getByRole('button', { name: 'Restore 2' });
		const title = document.getElementById(restore.getAttribute('aria-describedby') ?? '');
		expect(title?.textContent).toBe('Added Spawner');
		expect(document.querySelector('[data-slot=timeline-actions]')?.textContent).toContain(
			'Added Spawner'
		);
	});

	it("draws the app's marker in place of the dot", () => {
		const marker = createRawSnippet<[TimelineEntry]>((entry) => ({
			render: () => `<span data-marker="${entry().id}"></span>`
		}));
		const { container } = render(Timeline, {
			entries,
			label: 'History',
			emptyText: 'No changes yet.',
			marker
		});
		expect(container.querySelectorAll('[data-marker]')).toHaveLength(3);
		expect(container.querySelector('[data-slot=timeline-dot]')).toBeNull();
	});

	it('says so while there is no entry', () => {
		const { getByText } = setup({ entries: [] });
		expect(getByText('No changes yet.')).toBeTruthy();
	});
});
