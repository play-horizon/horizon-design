/**
 * Tests of `Tour`: its progress line comes from `progressText`, each action button is named by its
 * label, the close button's tooltip says its name (`closeLabel`, required while it shows), and the
 * tour's own props (such as `onStatusChange`) reach the tour.
 * @module
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Tour from './Tour.svelte';
import { tooltipOpenDelay } from '../../../test/tooltip';

const steps = [
	{
		id: 'welcome',
		type: 'dialog' as const,
		title: 'Welcome',
		description: 'The first step.',
		actions: [{ label: 'Continue', action: 'next' as const }]
	},
	{
		id: 'done',
		type: 'dialog' as const,
		title: 'Done',
		description: 'The last step.',
		actions: [
			{ label: 'Back', action: 'prev' as const },
			{ label: 'Finish', action: 'dismiss' as const }
		]
	}
];

// jsdom has no visual viewport, which the tour measures to place its steps.
beforeEach(() => {
	vi.stubGlobal('visualViewport', {
		width: 1024,
		height: 768,
		offsetLeft: 0,
		offsetTop: 0,
		scale: 1,
		addEventListener() {},
		removeEventListener() {}
	});
	return () => vi.unstubAllGlobals();
});

const trigger = createRawSnippet((start: () => () => void) => ({
	render: () => '<button>Start tour</button>',
	setup: (node) => {
		node.addEventListener('click', () => start()());
	}
}));

describe('Tour', () => {
	it('requires closeLabel only while the close button shows', () => {
		const progressText = () => '';
		// @ts-expect-error A shown close button needs `closeLabel`, its name and tooltip.
		const shown: ComponentProps<typeof Tour> = { steps, progressText };
		const hidden: ComponentProps<typeof Tour> = { steps, progressText, showClose: false };
		expect([shown.closeLabel, hidden.closeLabel]).toEqual([undefined, undefined]);
	});

	it('shows the translated progress and names the actions by their labels', async () => {
		const { getByRole, findByRole, findByText } = render(Tour, {
			steps,
			closeLabel: 'Close',
			progressText: ({ current, total }: { current: number; total: number }) =>
				`Step ${current + 1} / ${total}`,
			trigger
		});
		await fireEvent.click(getByRole('button', { name: 'Start tour' }));

		expect(await findByText('Step 1 / 2')).toBeTruthy();
		await fireEvent.click(await findByRole('button', { name: 'Continue' }));
		expect(await findByText('Step 2 / 2')).toBeTruthy();
		expect(getByRole('button', { name: 'Finish' })).toBeTruthy();
		expect(getByRole('button', { name: 'Close' })).toBeTruthy();
	});

	it('calls onStatusChange when the tour starts and when it is dismissed', async () => {
		const onStatusChange = vi.fn();
		const { getByRole, findByRole } = render(Tour, {
			steps,
			closeLabel: 'Close',
			progressText: () => '',
			trigger,
			onStatusChange
		});
		await fireEvent.click(getByRole('button', { name: 'Start tour' }));
		await fireEvent.click(await findByRole('button', { name: 'Close' }));
		expect(onStatusChange.mock.calls.map(([details]) => details.status)).toEqual([
			'started',
			'dismissed'
		]);
	});

	it("shows the close button's name as its tooltip", async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const { getByRole } = render(Tour, {
			steps,
			closeLabel: 'End the tour',
			progressText: () => '',
			trigger
		});
		await fireEvent.click(getByRole('button', { name: 'Start tour' }));
		await vi.runAllTimersAsync();
		await user.hover(getByRole('button', { name: 'End the tour' }));
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		expect(getByRole('tooltip').textContent?.trim()).toBe('End the tour');
	});
});
