/**
 * Tests of `HoverCardGroup` and its `HoverCardTrigger`s: one card for a row of links, which opens
 * on the link the pointer rests on, moves to the next one the pointer enters, and closes as the
 * pointer leaves; on keyboard focus it waits `focusOpenDelay`, and leaving a link for the next one
 * closes it until the focus rests again. Each trigger takes its id from the group's `ids.trigger`;
 * a trigger that goes, or whose value changes, closes the card that is on it or opening on it, and
 * keeps the pointer from holding open a card closing from it; the last trigger keeps
 * `data-current` once the card closes; and the group can go while its card is open. Every delay
 * runs on the fake clock.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Fixture from './HoverCardGroup.test.svelte';

const titles = [
	{ id: '27205', name: 'Skyline Rush' },
	{ id: '31877', name: 'Harbour Lights' },
	{ id: '40112', name: 'Moss Garden' }
];

/** The card the group shares (its content's id is `preview` in the fixture). */
function card(): HTMLElement | null {
	return document.getElementById('preview');
}

describe('HoverCardGroup', () => {
	it('opens one card on the link the pointer rests on, moves it, and closes it', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Fixture, { titles });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const skyline = getByRole('link', { name: 'Skyline Rush' });
		const harbour = getByRole('link', { name: 'Harbour Lights' });

		await user.hover(skyline);
		await vi.advanceTimersByTimeAsync(599);
		expect(card()?.dataset.state).toBe('closed');
		await vi.advanceTimersByTimeAsync(1);
		expect(card()?.dataset.state).toBe('open');
		expect(card()?.textContent?.trim()).toBe('Preview of Skyline Rush');
		expect(skyline.hasAttribute('data-current')).toBe(true);
		expect(document.querySelectorAll('[data-slot=hover-card-content]')).toHaveLength(1);

		// Open, the card moves to the next link the pointer enters at once.
		await user.hover(harbour);
		expect(card()?.dataset.state).toBe('open');
		expect(card()?.textContent?.trim()).toBe('Preview of Harbour Lights');
		expect(harbour.hasAttribute('data-current')).toBe(true);
		expect(skyline.hasAttribute('data-current')).toBe(false);

		await user.unhover(harbour);
		// Ark's default close delay is 300 ms: the card keeps its content while it closes.
		await vi.advanceTimersByTimeAsync(300);
		expect(card()?.dataset.state).toBe('closed');
		expect(card()?.textContent?.trim()).toBe('Preview of Harbour Lights');
	});

	it('opens on keyboard focus after focusOpenDelay, closing as the focus moves on', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Fixture, { titles, openDelay: 700, focusOpenDelay: 1200 });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

		await user.tab();
		expect(document.activeElement).toBe(getByRole('link', { name: 'Skyline Rush' }));
		await vi.advanceTimersByTimeAsync(1199);
		expect(card()?.dataset.state).toBe('closed');
		await vi.advanceTimersByTimeAsync(1);
		expect(card()?.dataset.state).toBe('open');
		expect(card()?.textContent?.trim()).toBe('Preview of Skyline Rush');

		// A remote crossing the row passes the next link: the card waits for the focus to rest.
		await user.tab();
		expect(document.activeElement).toBe(getByRole('link', { name: 'Harbour Lights' }));
		expect(card()?.dataset.state).toBe('closed');
		await vi.advanceTimersByTimeAsync(1199);
		expect(card()?.dataset.state).toBe('closed');
		await vi.advanceTimersByTimeAsync(1);
		expect(card()?.dataset.state).toBe('open');
		expect(card()?.textContent?.trim()).toBe('Preview of Harbour Lights');

		await user.tab();
		await user.tab();
		expect(document.activeElement).toBe(getByRole('button', { name: 'Next' }));
		expect(card()?.dataset.state).toBe('closed');
	});

	it("gives each trigger the id of the group's ids.trigger, or one of its own", () => {
		const { getAllByRole, unmount } = render(Fixture, {
			titles,
			ids: { trigger: (value: string) => `title-${value}` }
		});
		expect(getAllByRole('link').map((link) => link.id)).toEqual([
			'title-27205',
			'title-31877',
			'title-40112'
		]);
		unmount();
		const ids = render(Fixture, { titles })
			.getAllByRole('link')
			.map((link) => link.id);
		expect(ids.every((id) => id.length > 0)).toBe(true);
		expect(new Set(ids).size).toBe(3);
	});

	it('closes the card when the trigger it is on goes', async () => {
		vi.useFakeTimers();
		const { getByRole, rerender } = render(Fixture, { titles });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		await user.hover(getByRole('link', { name: 'Harbour Lights' }));
		await vi.advanceTimersByTimeAsync(600);
		expect(card()?.dataset.state).toBe('open');

		await rerender({ titles: titles.filter((title) => title.id !== '31877') });
		expect(card()?.dataset.state).toBe('closed');
	});

	it('closes the card opening on a trigger that goes', async () => {
		vi.useFakeTimers();
		const { getByRole, rerender } = render(Fixture, { titles });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		await user.hover(getByRole('link', { name: 'Harbour Lights' }));
		await vi.advanceTimersByTimeAsync(300);

		await rerender({ titles: titles.filter((title) => title.id !== '31877') });
		await vi.advanceTimersByTimeAsync(1000);
		expect(card()?.dataset.state).toBe('closed');
	});

	it("lets the card close from a trigger that goes, out of the pointer's reach", async () => {
		vi.useFakeTimers();
		const { getByRole, rerender } = render(Fixture, { titles });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const harbour = getByRole('link', { name: 'Harbour Lights' });
		await user.hover(harbour);
		await vi.advanceTimersByTimeAsync(600);
		expect(card()?.classList.contains('pointer-events-none')).toBe(false);
		// The pointer leaves: the card waits its close delay (300 ms).
		await user.unhover(harbour);
		await vi.advanceTimersByTimeAsync(100);
		expect(card()?.dataset.state).toBe('open');

		// The pointer can't enter it any more (jsdom has no stylesheet: the class is checked), and it
		// closes at the end of its delay.
		await rerender({ titles: titles.filter((title) => title.id !== '31877') });
		expect(card()?.classList.contains('pointer-events-none')).toBe(true);
		await vi.advanceTimersByTimeAsync(200);
		expect(card()?.dataset.state).toBe('closed');

		// The card on a trigger that is there takes the pointer again.
		await user.hover(getByRole('link', { name: 'Moss Garden' }));
		await vi.advanceTimersByTimeAsync(600);
		expect(card()?.dataset.state).toBe('open');
		expect(card()?.classList.contains('pointer-events-none')).toBe(false);
	});

	it('keeps data-current on the last trigger once the card closes', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Fixture, { titles });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const moss = getByRole('link', { name: 'Moss Garden' });
		await user.hover(moss);
		await vi.advanceTimersByTimeAsync(600);
		expect(card()?.dataset.state).toBe('open');
		await user.unhover(moss);
		await vi.advanceTimersByTimeAsync(300);
		expect(card()?.dataset.state).toBe('closed');
		expect(moss.dataset.state).toBe('closed');
		expect(moss.hasAttribute('data-current')).toBe(true);
	});

	it('closes the card when the value of the trigger it is on changes', async () => {
		vi.useFakeTimers();
		const { getByRole, rerender } = render(Fixture, { titles });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const harbour = getByRole('link', { name: 'Harbour Lights' });
		await user.hover(harbour);
		await vi.advanceTimersByTimeAsync(600);
		expect(card()?.dataset.state).toBe('open');

		await rerender({ titles, valuePrefix: 'title-' });
		expect(getByRole('link', { name: 'Harbour Lights' })).toBe(harbour);
		expect(card()?.dataset.state).toBe('closed');
	});

	it('closes the card opening on a trigger whose value changes', async () => {
		vi.useFakeTimers();
		const { getByRole, rerender } = render(Fixture, { titles });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		await user.hover(getByRole('link', { name: 'Harbour Lights' }));
		await vi.advanceTimersByTimeAsync(300);

		await rerender({ titles, valuePrefix: 'title-' });
		await vi.advanceTimersByTimeAsync(1000);
		expect(card()?.dataset.state).toBe('closed');
	});

	it("lets the card close from a trigger whose value changes, out of the pointer's reach", async () => {
		vi.useFakeTimers();
		const { getByRole, rerender } = render(Fixture, { titles });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const harbour = getByRole('link', { name: 'Harbour Lights' });
		await user.hover(harbour);
		await vi.advanceTimersByTimeAsync(600);
		await user.unhover(harbour);
		await vi.advanceTimersByTimeAsync(100);
		expect(card()?.dataset.state).toBe('open');

		await rerender({ titles, valuePrefix: 'title-' });
		expect(card()?.classList.contains('pointer-events-none')).toBe(true);
		await vi.advanceTimersByTimeAsync(200);
		expect(card()?.dataset.state).toBe('closed');
	});

	it('keeps the card open when another trigger goes', async () => {
		vi.useFakeTimers();
		const { getByRole, rerender } = render(Fixture, { titles });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		await user.hover(getByRole('link', { name: 'Harbour Lights' }));
		await vi.advanceTimersByTimeAsync(600);

		await rerender({ titles: titles.filter((title) => title.id !== '40112') });
		expect(card()?.dataset.state).toBe('open');
		expect(card()?.textContent?.trim()).toBe('Preview of Harbour Lights');
	});

	it('goes while its card is open', async () => {
		vi.useFakeTimers();
		const { getByRole, rerender } = render(Fixture, { titles });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		await user.hover(getByRole('link', { name: 'Skyline Rush' }));
		await vi.advanceTimersByTimeAsync(600);
		expect(card()?.dataset.state).toBe('open');

		await rerender({ titles, shown: false });
		await vi.runAllTimersAsync();
		expect(card()).toBeNull();
		expect(document.querySelectorAll('a')).toHaveLength(0);
	});
});
