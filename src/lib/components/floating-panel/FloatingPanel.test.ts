/**
 * Tests of `FloatingPanel`: no trigger button without a `trigger`, the panel named by its title,
 * the close button tooltipped by its label, closing reported through `onOpenChange`, a move by an
 * arrow reported with its end, once, and an icon trigger named by its `triggerLabel` (required by
 * the types), shown as a tooltip.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import FloatingPanel from './FloatingPanel.svelte';
import { expectTooltip } from '../../../test/tooltip';

const icon = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">i</span>' }));

describe('FloatingPanel', () => {
	it('opens without a trigger, named by its title, and closes', async () => {
		const onOpenChange = vi.fn();
		const { findByRole, getAllByRole } = render(FloatingPanel, {
			open: true,
			title: 'Settings',
			closeLabel: 'Close',
			onOpenChange
		});
		expect(await findByRole('dialog', { name: 'Settings' })).toBeTruthy();
		const buttons = getAllByRole('button');
		expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['Close']);
		await fireEvent.click(buttons[0]);
		expect(onOpenChange).toHaveBeenLastCalledWith({ open: false });
	});

	it("reports an arrow's move and its end, once", async () => {
		const calls: string[] = [];
		const { findByRole } = render(FloatingPanel, {
			open: true,
			title: 'Settings',
			closeLabel: 'Close',
			defaultPosition: { x: 100, y: 100 },
			onPositionChange: ({ position }) => calls.push(`change ${position.x} ${position.y}`),
			onPositionChangeEnd: ({ position }) => calls.push(`end ${position.x} ${position.y}`)
		});
		const panel = await findByRole('dialog', { name: 'Settings' });
		// The panel is placed as it opens, which is no move of the user's.
		calls.length = 0;
		await fireEvent.keyDown(panel, { key: 'ArrowRight' });
		await fireEvent.keyDown(panel, { key: 'ArrowUp' });
		expect(calls).toEqual(['change 101 100', 'end 101 100', 'change 101 99', 'end 101 99']);
		// Escape closes it, which ends no move.
		calls.length = 0;
		await fireEvent.keyDown(panel, { key: 'Escape' });
		expect(calls.filter((call) => call.startsWith('end'))).toEqual([]);
	});

	it('shows the close label as the close button tooltip', async () => {
		vi.useFakeTimers();
		const { findByRole } = render(FloatingPanel, {
			open: true,
			title: 'Settings',
			closeLabel: 'Close the settings'
		});
		await expectTooltip(
			await findByRole('button', { name: 'Close the settings' }),
			'Close the settings',
			'pointer'
		);
	});

	it('names an icon trigger by its triggerLabel, shown as a tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(FloatingPanel, {
			title: 'Inspector',
			closeLabel: 'Close',
			triggerLabel: 'Open the inspector',
			triggerIcon: icon
		});
		await expectTooltip(getByRole('button', { name: 'Open the inspector' }), 'Open the inspector');
	});

	it('requires triggerLabel with an icon trigger, and only then', () => {
		// @ts-expect-error An icon trigger needs `triggerLabel`, its name and tooltip.
		const props: ComponentProps<typeof FloatingPanel> = {
			title: 'Inspector',
			closeLabel: 'Close',
			triggerIcon: icon
		};
		expect(props.triggerLabel).toBeUndefined();
		// @ts-expect-error Visible content names the trigger: `triggerLabel` goes with an icon.
		const labelled: ComponentProps<typeof FloatingPanel> = {
			title: 'Inspector',
			closeLabel: 'Close',
			trigger: icon,
			triggerLabel: 'Settings'
		};
		expect(labelled.triggerLabel).toBe('Settings');
	});
});
