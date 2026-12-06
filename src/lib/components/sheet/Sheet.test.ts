/**
 * Tests of `Sheet`: its trigger is a button, its title names the open panel, its close button is
 * named by `closeLabel` (required while it shows) and shows it as a tooltip, and an icon trigger is
 * named by its `triggerLabel` (required by the types), shown as a tooltip; without a title, `label`
 * names the panel.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import Sheet from './Sheet.svelte';
import { expectTooltip } from '../../../test/tooltip';

describe('Sheet', () => {
	it('opens from a button, named by its title, with a named close button', async () => {
		const { getByRole, findByRole } = render(Sheet, {
			title: 'Filters',
			closeLabel: 'Close',
			trigger: createRawSnippet(() => ({ render: () => '<span>Show filters</span>' }))
		});
		const trigger = getByRole('button', { name: 'Show filters' });
		expect(trigger.tagName).toBe('BUTTON');
		await fireEvent.click(trigger);
		const sheet = await findByRole('dialog', { name: 'Filters' });
		expect(sheet.querySelector('[aria-label="Close"]')).toBeTruthy();
	});

	it('shows the close button and an icon-only trigger by their names as tooltips', async () => {
		vi.useFakeTimers();
		const { getByRole, findByRole } = render(Sheet, {
			title: 'Menu',
			closeLabel: 'Close the menu',
			triggerLabel: 'Open the menu',
			triggerIcon: createRawSnippet(() => ({ render: () => '<span aria-hidden="true">=</span>' }))
		});
		const trigger = getByRole('button', { name: 'Open the menu' });
		await expectTooltip(trigger, 'Open the menu');

		await fireEvent.click(trigger);
		const sheet = await findByRole('dialog', { name: 'Menu' });
		const close = getByRole('button', { name: 'Close the menu' });
		expect(sheet.contains(close)).toBe(true);
		await expectTooltip(close, 'Close the menu', 'pointer');
	});

	it('is named by its label when it has no title', async () => {
		const { findByRole } = render(Sheet, { open: true, label: 'Filters', closeLabel: 'Close' });
		const sheet = await findByRole('dialog', { name: 'Filters' });
		expect(sheet.getAttribute('aria-labelledby')).toBeNull();
	});

	it('requires closeLabel only while the close button shows', () => {
		// @ts-expect-error A shown close button needs `closeLabel`, its name and tooltip.
		const shown: ComponentProps<typeof Sheet> = { title: 'Layers' };
		const hidden: ComponentProps<typeof Sheet> = { title: 'Layers', showClose: false };
		expect([shown.closeLabel, hidden.closeLabel]).toEqual([undefined, undefined]);
	});

	it('requires triggerLabel with an icon trigger, and only then', () => {
		const icon = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">=</span>' }));
		// @ts-expect-error An icon trigger needs `triggerLabel`, its name and tooltip.
		const props: ComponentProps<typeof Sheet> = {
			title: 'Menu',
			closeLabel: 'C',
			triggerIcon: icon
		};
		expect(props.triggerLabel).toBeUndefined();
		// @ts-expect-error Visible content names the trigger: `triggerLabel` goes with an icon.
		const labelled: ComponentProps<typeof Sheet> = {
			title: 'Menu',
			closeLabel: 'C',
			trigger: icon,
			triggerLabel: 'Settings'
		};
		expect(labelled.triggerLabel).toBe('Settings');
	});

	it('requires a title or a label, not both', () => {
		// @ts-expect-error Without a title, `label` names the sheet.
		const unnamed: ComponentProps<typeof Sheet> = {
			closeLabel: 'C'
		};
		expect(unnamed.label).toBeUndefined();
		// @ts-expect-error The title names the sheet: a label beside it would give it two names.
		const both: ComponentProps<typeof Sheet> = {
			closeLabel: 'C',
			title: 'Settings',
			label: 'Preferences'
		};
		expect(both.label).toBe('Preferences');
	});
});
