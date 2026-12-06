/**
 * Tests of `Dialog`: its trigger button, an icon trigger named and tooltipped by `triggerLabel`
 * (required by the types), its close button named and tooltipped by `closeLabel` (required while
 * it shows), the frosted surface replacing the opaque one, and `label` naming a dialog without a
 * title.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import Dialog from './Dialog.svelte';
import { expectTooltip } from '../../../test/tooltip';

const icon = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">x</span>' }));

describe('Dialog', () => {
	it('opens from a trigger that is a real button', async () => {
		const { getByRole, findByRole } = render(Dialog, {
			title: 'Delete the game',
			closeLabel: 'Close',
			trigger: createRawSnippet(() => ({ render: () => '<span>Delete</span>' }))
		});
		const trigger = getByRole('button', { name: 'Delete' });
		expect(trigger.tagName).toBe('BUTTON');
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		await fireEvent.click(trigger);
		expect(await findByRole('dialog', { name: 'Delete the game' })).toBeTruthy();
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
	});

	it('is opaque by default, with a named close button', async () => {
		const { findByRole } = render(Dialog, { open: true, title: 'Paused', closeLabel: 'Close' });
		const dialog = await findByRole('dialog');
		expect(dialog.className).toContain('bg-raised');
		expect(dialog.className).not.toContain('frosted');
		expect(await findByRole('button', { name: 'Close' })).toBeTruthy();
	});

	it('shows the close label as the close button tooltip', async () => {
		vi.useFakeTimers();
		const { findByRole } = render(Dialog, {
			open: true,
			title: 'Paused',
			closeLabel: 'Close'
		});
		await expectTooltip(await findByRole('button', { name: 'Close' }), 'Close', 'pointer');
	});

	it('takes the frosted surface instead of the opaque fill', async () => {
		const { findByRole } = render(Dialog, {
			open: true,
			title: 'Paused',
			closeLabel: 'Close',
			frosted: true
		});
		const dialog = await findByRole('dialog');
		expect(dialog.className).toContain('frosted');
		expect(dialog.className).not.toContain('bg-raised');
	});

	it('is named by its label when it has no title', async () => {
		const { findByRole } = render(Dialog, {
			open: true,
			label: 'Game settings',
			description: 'Changes apply at once.',
			closeLabel: 'Close'
		});
		const dialog = await findByRole('dialog', { name: 'Game settings' });
		expect(dialog.getAttribute('aria-labelledby')).toBeNull();
	});

	it('names an icon trigger by its triggerLabel, shown as a tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Dialog, {
			title: 'Game settings',
			closeLabel: 'Close',
			triggerLabel: 'Game settings',
			triggerIcon: icon
		});
		await expectTooltip(getByRole('button', { name: 'Game settings' }), 'Game settings');
	});

	it('requires closeLabel only while the close button shows', () => {
		// @ts-expect-error A shown close button needs `closeLabel`, its name and tooltip.
		const shown: ComponentProps<typeof Dialog> = { title: 'Paused' };
		const hidden: ComponentProps<typeof Dialog> = { title: 'Paused', showClose: false };
		expect([shown.closeLabel, hidden.closeLabel]).toEqual([undefined, undefined]);
	});

	it('requires triggerLabel with an icon trigger, and only then', () => {
		// @ts-expect-error An icon trigger needs `triggerLabel`, its name and tooltip.
		const props: ComponentProps<typeof Dialog> = { title: 'T', closeLabel: 'C', triggerIcon: icon };
		expect(props.triggerLabel).toBeUndefined();
		// @ts-expect-error Visible content names the trigger: `triggerLabel` goes with an icon.
		const labelled: ComponentProps<typeof Dialog> = {
			title: 'T',
			closeLabel: 'C',
			trigger: icon,
			triggerLabel: 'Settings'
		};
		expect(labelled.triggerLabel).toBe('Settings');
		// @ts-expect-error A trigger shows its content or an icon, not both.
		const both: ComponentProps<typeof Dialog> = {
			title: 'T',
			closeLabel: 'C',
			trigger: icon,
			triggerIcon: icon,
			triggerLabel: 'Settings'
		};
		expect(both.trigger).toBe(icon);
	});

	it('requires a title or a label, not both', () => {
		// @ts-expect-error Without a title, `label` names the dialog.
		const unnamed: ComponentProps<typeof Dialog> = {
			closeLabel: 'C'
		};
		expect(unnamed.label).toBeUndefined();
		// @ts-expect-error The title names the dialog: a label beside it would give it two names.
		const both: ComponentProps<typeof Dialog> = {
			closeLabel: 'C',
			title: 'Settings',
			label: 'Preferences'
		};
		expect(both.label).toBe('Preferences');
	});
});
