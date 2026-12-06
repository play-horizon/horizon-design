/**
 * Tests of `Drawer`: its title and description name and describe it, its close button is named and
 * tooltipped by `closeLabel` (required while it shows), an icon trigger by its `triggerLabel`
 * (required by the types), it is swiped toward the right edge it slides in from, and
 * `DrawerClose`'s icon form requires its label and has an id of its own, apart from the drawer's
 * close button.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { render } from '@testing-library/svelte';
import Drawer from './Drawer.svelte';
import DrawerClose from './DrawerClose.svelte';
import DrawerCloseFixture from './DrawerClose.test.svelte';
import { expectTooltip } from '../../../test/tooltip';

const icon = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">x</span>' }));

describe('Drawer', () => {
	it('is named by its title and described by its description', async () => {
		const { findByRole } = render(Drawer, {
			open: true,
			title: 'Filters',
			description: 'Narrow the list of games.',
			closeLabel: 'Close'
		});
		const drawer = await findByRole('dialog', { name: 'Filters' });
		const describedBy = drawer.getAttribute('aria-describedby') ?? '';
		expect(document.getElementById(describedBy)?.textContent?.trim()).toBe(
			'Narrow the list of games.'
		);
		expect(await findByRole('button', { name: 'Close' })).toBeTruthy();
	});

	it('shows the close label as the close button tooltip', async () => {
		vi.useFakeTimers();
		const { findByRole } = render(Drawer, {
			open: true,
			title: 'Filters',
			closeLabel: 'Close the filters'
		});
		await expectTooltip(
			await findByRole('button', { name: 'Close the filters' }),
			'Close the filters',
			'pointer'
		);
	});

	it('is swiped toward the right edge it slides in from', async () => {
		const { findByRole } = render(Drawer, { open: true, title: 'Filters', closeLabel: 'Close' });
		const drawer = await findByRole('dialog', { name: 'Filters' });
		expect(drawer.dataset.swipeDirection).toBe('right');
	});

	it('names an icon trigger by its triggerLabel, shown as a tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Drawer, {
			title: 'Profile',
			closeLabel: 'Close',
			triggerLabel: 'Show the profile',
			triggerIcon: icon
		});
		await expectTooltip(getByRole('button', { name: 'Show the profile' }), 'Show the profile');
	});

	it('requires closeLabel only while the close button shows', () => {
		// @ts-expect-error A shown close button needs `closeLabel`, its name and tooltip.
		const shown: ComponentProps<typeof Drawer> = { title: 'Players' };
		const hidden: ComponentProps<typeof Drawer> = { title: 'Players', showClose: false };
		expect([shown.closeLabel, hidden.closeLabel]).toEqual([undefined, undefined]);
	});

	it('requires triggerLabel with an icon trigger, and only then', () => {
		// @ts-expect-error An icon trigger needs `triggerLabel`, its name and tooltip.
		const props: ComponentProps<typeof Drawer> = { title: 'P', closeLabel: 'C', triggerIcon: icon };
		expect(props.triggerLabel).toBeUndefined();
		// @ts-expect-error Visible content names the trigger: `triggerLabel` goes with an icon.
		const labelled: ComponentProps<typeof Drawer> = {
			title: 'P',
			closeLabel: 'C',
			trigger: icon,
			triggerLabel: 'Settings'
		};
		expect(labelled.triggerLabel).toBe('Settings');
	});
});

describe('DrawerClose', () => {
	it("gives its icon form an id of its own, apart from the drawer's close button", async () => {
		vi.useFakeTimers();
		const { findByRole } = render(DrawerCloseFixture);
		const own = await findByRole('button', { name: 'Close' });
		const close = await findByRole('button', { name: 'Close the players' });
		expect(close.id).not.toBe('');
		expect(close.id).not.toBe(own.id);
		expect(document.querySelectorAll(`[id="${close.id}"]`)).toHaveLength(1);
		await expectTooltip(close, 'Close the players', 'pointer');
	});

	it('requires the label of its icon form, and takes none beside its content', () => {
		// @ts-expect-error Without children it is an icon: `label` names it.
		const iconForm: ComponentProps<typeof DrawerClose> = {};
		expect(iconForm.label).toBeUndefined();
		// @ts-expect-error Its visible content names it: an icon child takes the icon form instead.
		const both: ComponentProps<typeof DrawerClose> = { children: icon, label: 'Close' };
		expect(both.label).toBe('Close');
	});
});
