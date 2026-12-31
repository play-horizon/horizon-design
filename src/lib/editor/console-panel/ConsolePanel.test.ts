/**
 * Tests of `ConsolePanel`: each line's row (its message's first line, source, time and location),
 * the levels' counts and toggles, the search over the message, the source and the location, the
 * keyboard and the pointer choosing a line, which then shows whole, its location opened (Enter, a
 * double click, the button), the clear button, the texts of an empty console and of filters that
 * leave no line, and the names its icon-only buttons require.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import { fireEvent, render, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import ConsolePanel, { type ConsoleLine } from './ConsolePanel.svelte';

const labels = {
	list: 'Output',
	search: 'Filter',
	level: (level: string, count: number) => `${count} ${level}`,
	clear: 'Clear the console',
	openLocation: (location: string) => `Open ${location}`,
	empty: 'No output yet.',
	noMatch: 'No line matches the filters.'
};

const lines: ConsoleLine[] = [
	{ id: 'a', level: 'log', message: 'Round started', source: 'Server', time: '12:00:01' },
	{
		id: 'b',
		level: 'error',
		message: 'Index 7 is out of range\nfor a list of 3 items',
		source: 'Server',
		location: 'Score saver:8',
		details: 'at saveScore (Score saver:8)'
	},
	{ id: 'c', level: 'warning', message: 'Too many coins', source: 'Client', location: 'Coins:14' },
	{ id: 'd', level: 'info', message: 'Cells loaded', source: 'Client' }
];

function setup(props: { lines?: ConsoleLine[]; onClear?: () => void } = {}) {
	const onOpenLocation = vi.fn();
	const result = render(ConsolePanel, { lines, labels, onOpenLocation, ...props });
	const list = () => result.getByRole('listbox', { name: 'Output' });
	const messages = () =>
		within(list())
			.queryAllByRole('option')
			.map((option) => option.querySelector('.flex-1')?.textContent?.trim());
	return { ...result, list, messages, onOpenLocation };
}

describe('ConsolePanel', () => {
	it("shows each line's first line, source, time and location", () => {
		const { list, messages } = setup();
		expect(messages()).toEqual([
			'Round started',
			'Index 7 is out of range',
			'Too many coins',
			'Cells loaded'
		]);
		const error = within(list()).getAllByRole('option')[1];
		expect(error.textContent).toContain('Server');
		expect(error.textContent).toContain('Score saver:8');
		expect(within(list()).getAllByRole('option')[0].textContent).toContain('12:00:01');
	});

	it("writes a message in its level's colour, a warning's in the text colour beside its yellow icon", () => {
		const { list } = setup();
		const [, error, warning] = within(list()).getAllByRole('option');
		expect(within(error).getByText('Index 7 is out of range').classList).toContain('text-danger');
		expect(within(warning).getByText('Too many coins').classList).toContain('text-fg');
		expect(warning.querySelector('svg')?.classList).toContain('text-warning');
	});

	it('counts the lines of each level, and hides a level with its toggle', async () => {
		const { getByRole, messages } = setup();
		const errors = getByRole('button', { name: '1 error' });
		expect(errors.getAttribute('aria-pressed')).toBe('true');
		await fireEvent.click(errors);
		expect(messages()).toEqual(['Round started', 'Too many coins', 'Cells loaded']);
		await fireEvent.click(getByRole('button', { name: '1 error' }));
		expect(messages()).toHaveLength(4);
	});

	it('searches the message, the source and the location, ignoring case', async () => {
		const user = userEvent.setup();
		const { getByRole, messages } = setup();
		const search = getByRole('searchbox', { name: 'Filter' });
		await user.type(search, 'client');
		expect(messages()).toEqual(['Too many coins', 'Cells loaded']);
		await user.clear(search);
		await user.type(search, 'SAVER');
		expect(messages()).toEqual(['Index 7 is out of range']);
		await user.clear(search);
		await user.type(search, 'nothing like it');
		expect(messages()).toEqual([]);
		expect(getByRole('listbox').parentElement?.textContent).toContain(
			'No line matches the filters.'
		);
	});

	it('chooses a line with the keyboard, shows it whole, and opens its location on Enter', async () => {
		const user = userEvent.setup();
		const { list, onOpenLocation, getByText } = setup();
		list().focus();
		await user.keyboard('{ArrowDown}{ArrowDown}');
		const chosen = within(list()).getByRole('option', { selected: true });
		expect(list().getAttribute('aria-activedescendant')).toBe(chosen.id);
		expect(chosen.textContent).toContain('Index 7 is out of range');
		// The whole message and the details, under the list.
		expect(getByText('at saveScore (Score saver:8)')).toBeTruthy();
		expect(document.querySelector('[data-slot=console-details] p')?.textContent?.trim()).toBe(
			'Index 7 is out of range\nfor a list of 3 items'
		);
		await user.keyboard('{Enter}');
		expect(onOpenLocation).toHaveBeenCalledExactlyOnceWith(lines[1]);
		await user.keyboard('{End}');
		expect(within(list()).getByRole('option', { selected: true }).textContent).toContain(
			'Cells loaded'
		);
		// No location: Enter opens nothing.
		await user.keyboard('{Enter}');
		expect(onOpenLocation).toHaveBeenCalledTimes(1);
	});

	it('chooses a line on a press, and opens its location on a double click or the button', async () => {
		const { list, onOpenLocation, getByRole } = setup();
		const warning = within(list()).getAllByRole('option')[2];
		await fireEvent.click(warning.querySelector('span')!);
		expect(warning.getAttribute('aria-selected')).toBe('true');
		await fireEvent.click(getByRole('button', { name: 'Open Coins:14' }));
		expect(onOpenLocation).toHaveBeenLastCalledWith(lines[2]);
		await fireEvent.dblClick(within(list()).getAllByRole('option')[1]);
		expect(onOpenLocation).toHaveBeenLastCalledWith(lines[1]);
	});

	it('clears through the app, and has no clear button without it', async () => {
		const onClear = vi.fn();
		const withClear = setup({ onClear });
		await fireEvent.click(withClear.getByRole('button', { name: 'Clear the console' }));
		expect(onClear).toHaveBeenCalledOnce();
		withClear.unmount();
		expect(setup().queryByRole('button', { name: 'Clear the console' })).toBeNull();
	});

	it('says so while there is no line', () => {
		const { getByText } = setup({ lines: [] });
		expect(getByText('No output yet.')).toBeTruthy();
	});

	it('requires the names of its icon-only buttons', () => {
		const { level, ...withoutLevel } = labels;
		const { clear, ...withoutClear } = labels;
		// @ts-expect-error the level toggles' names, their tooltips, are required.
		const noLevel: ComponentProps<typeof ConsolePanel> = { lines, labels: withoutLevel };
		// @ts-expect-error the clear button's name, its tooltip, is required.
		const noClear: ComponentProps<typeof ConsolePanel> = { lines, labels: withoutClear };
		expect([level('log', 1), clear]).toEqual(['1 log', 'Clear the console']);
		expect([noLevel.labels.list, noClear.labels.list]).toEqual(['Output', 'Output']);
	});
});
