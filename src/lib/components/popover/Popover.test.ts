/**
 * Tests of `Popover`: its trigger is a real button, its title and description name and describe
 * the open panel, an icon trigger is named by its `triggerLabel` (required by the types), shown as
 * a tooltip, and the app's own Ark `ids` merge with the trigger's, which the tooltip shares;
 * without a title, `label` names the panel; `closeLabel` adds a close button it names.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import Popover from './Popover.svelte';
import { expectTooltip } from '../../../test/tooltip';

describe('Popover', () => {
	it('opens from a button and names the panel by its title', async () => {
		const { getByRole, findByRole } = render(Popover, {
			title: 'Layer size',
			description: 'Width and height of the layer.',
			trigger: createRawSnippet(() => ({ render: () => '<span>Resize</span>' }))
		});
		const trigger = getByRole('button', { name: 'Resize' });
		expect(trigger.tagName).toBe('BUTTON');
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		await fireEvent.click(trigger);
		const panel = await findByRole('dialog', { name: 'Layer size' });
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		const descriptionId = panel.getAttribute('aria-describedby') ?? '';
		expect(document.getElementById(descriptionId)?.textContent?.trim()).toBe(
			'Width and height of the layer.'
		);
	});

	it('starts open from defaultOpen when open is not bound', async () => {
		const { findByRole } = render(Popover, { title: 'Layer size', defaultOpen: true });
		expect(await findByRole('dialog', { name: 'Layer size' })).toBeTruthy();
	});

	it('names an icon trigger by its triggerLabel, shown as a tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Popover, {
			title: 'Filters',
			triggerLabel: 'Show filters',
			triggerIcon: createRawSnippet(() => ({ render: () => '<span aria-hidden="true">#</span>' }))
		});
		const trigger = getByRole('button', { name: 'Show filters' });
		await expectTooltip(trigger, 'Show filters');
		await fireEvent.click(trigger);
		// Ark names the panel by its title a frame after it is first drawn.
		await vi.runAllTimersAsync();
		expect(getByRole('dialog', { name: 'Filters' })).toBeTruthy();
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
	});

	it("merges the app's ids with the trigger's, which the tooltip shares", async () => {
		const { getByRole, findByRole } = render(Popover, {
			title: 'Filters',
			triggerLabel: 'Show filters',
			ids: { content: 'filters-panel' },
			triggerIcon: createRawSnippet(() => ({ render: () => '<span aria-hidden="true">#</span>' }))
		});
		const trigger = getByRole('button', { name: 'Show filters' });
		expect(trigger.id).not.toBe('');
		await fireEvent.click(trigger);
		const panel = await findByRole('dialog', { name: 'Filters' });
		expect(panel.id).toBe('filters-panel');
		expect(trigger.getAttribute('aria-controls')).toBe('filters-panel');
	});

	it('is named by its label when it has no title', async () => {
		const { findByRole } = render(Popover, { label: 'Layer size', defaultOpen: true });
		expect(await findByRole('dialog', { name: 'Layer size' })).toBeTruthy();
	});

	it('requires triggerLabel with an icon trigger, and only then', () => {
		const icon = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">#</span>' }));
		// @ts-expect-error An icon trigger needs `triggerLabel`, its name and tooltip.
		const props: ComponentProps<typeof Popover> = { title: 'Filters', triggerIcon: icon };
		expect(props.triggerLabel).toBeUndefined();
		// @ts-expect-error Visible content names the trigger: `triggerLabel` goes with an icon.
		const labelled: ComponentProps<typeof Popover> = {
			title: 'Filters',
			trigger: icon,
			triggerLabel: 'Settings'
		};
		expect(labelled.triggerLabel).toBe('Settings');
	});

	it('requires a title or a label, not both', () => {
		// @ts-expect-error Without a title, `label` names the popover.
		const unnamed: ComponentProps<typeof Popover> = {};
		expect(unnamed.label).toBeUndefined();
		// @ts-expect-error The title names the popover: a label beside it would give it two names.
		const both: ComponentProps<typeof Popover> = {
			title: 'Settings',
			label: 'Preferences'
		};
		expect(both.label).toBe('Preferences');
	});

	it('has a close button named by closeLabel, shown as a tooltip, that closes it', async () => {
		vi.useFakeTimers();
		const { findByRole } = render(Popover, {
			title: 'Filters',
			closeLabel: 'Close the filters',
			defaultOpen: true
		});
		const panel = await findByRole('dialog', { name: 'Filters' });
		const close = await findByRole('button', { name: 'Close the filters' });
		await expectTooltip(close, 'Close the filters', 'pointer');
		await fireEvent.click(close);
		await waitFor(() => expect(panel.dataset.state).toBe('closed'));
	});

	it('has no close button without closeLabel', async () => {
		const { findByRole, queryByRole } = render(Popover, { title: 'Filters', defaultOpen: true });
		await findByRole('dialog', { name: 'Filters' });
		expect(queryByRole('button')).toBeNull();
	});
});
