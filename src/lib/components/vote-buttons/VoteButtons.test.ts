/**
 * Tests of `VoteButtons`: voting, changing the vote, taking it back, and the disabled state, its
 * buttons focusable and named by their tooltips; each button shows its label, required, in a
 * tooltip, which a press from the keyboard closes.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { expectTooltip } from '../../../test/tooltip';
import VoteButtons from './VoteButtons.svelte';

const labels = { group: 'Vote', up: 'Vote up', down: 'Vote down' };

describe('VoteButtons', () => {
	it('votes, changes the vote, and takes it back', async () => {
		const onVote = vi.fn();
		const { getByRole } = render(VoteButtons, {
			upCount: '4.2k',
			downCount: '310',
			labels,
			onVote
		});
		const up = getByRole('button', { name: /^Vote up/ });
		const down = getByRole('button', { name: /^Vote down/ });

		await fireEvent.click(up);
		expect(onVote).toHaveBeenLastCalledWith('up');
		expect(up.getAttribute('aria-pressed')).toBe('true');

		await fireEvent.click(down);
		expect(onVote).toHaveBeenLastCalledWith('down');
		expect(up.getAttribute('aria-pressed')).toBe('false');

		await fireEvent.click(down);
		expect(onVote).toHaveBeenLastCalledWith(null);
		expect(down.getAttribute('aria-pressed')).toBe('false');
	});

	it('names each button with its count', () => {
		const { getByRole } = render(VoteButtons, { upCount: '4.2k', downCount: '310', labels });
		expect(getByRole('button', { name: 'Vote up 4.2k' })).toBeTruthy();
		expect(getByRole('button', { name: 'Vote down 310' })).toBeTruthy();
	});

	it('shows the counts and refuses votes when disabled, its buttons staying focusable', async () => {
		vi.useFakeTimers();
		const onVote = vi.fn();
		const { getByRole, getByText } = render(VoteButtons, {
			upCount: '4.2k',
			downCount: '310',
			labels,
			onVote,
			disabled: true
		});
		expect(getByText('4.2k')).toBeTruthy();
		const up = getByRole('button', { name: /^Vote up/ });
		expect(up.getAttribute('aria-disabled')).toBe('true');
		expect(up.hasAttribute('disabled')).toBe(false);
		await fireEvent.click(up);
		expect(onVote).not.toHaveBeenCalled();
		expect(up.getAttribute('aria-pressed')).toBe('false');
		await expectTooltip(getByRole('button', { name: /^Vote down/ }), 'Vote down');
	});

	it('names each button in a tooltip, its label', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(VoteButtons, { upCount: '4.2k', downCount: '310', labels });
		await expectTooltip(getByRole('button', { name: 'Vote up 4.2k' }), 'Vote up');
		await expectTooltip(getByRole('button', { name: 'Vote down 310' }), 'Vote down');
	});

	it('closes the tooltip of the button pressed from the keyboard', async () => {
		vi.useFakeTimers();
		const onVote = vi.fn();
		const { getByRole } = render(VoteButtons, {
			upCount: '4.2k',
			downCount: '310',
			labels,
			onVote
		});
		const up = getByRole('button', { name: 'Vote up 4.2k' });
		await expectTooltip(up, 'Vote up');
		await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).keyboard('{Enter}');
		expect(onVote).toHaveBeenLastCalledWith('up');
		await vi.runOnlyPendingTimersAsync();
		expect(up.hasAttribute('aria-describedby')).toBe(false);
	});

	it('requires the labels that name its icon buttons', () => {
		const withoutDown = { group: 'Vote', up: 'Vote up' };
		// @ts-expect-error `labels.down` is required: it names the down button.
		const named: ComponentProps<typeof VoteButtons>['labels'] = withoutDown;
		expect(named.group).toBe('Vote');
	});
});
