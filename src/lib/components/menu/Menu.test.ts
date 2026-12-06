/**
 * Tests of `Menu`: an icon trigger is named by its `triggerLabel` (required by the types), shows
 * it as a tooltip, and still opens the menu it names; an icon `MenuItem` is named by its `label`
 * (required by the types), shown as a tooltip, and keeps the id Ark gives it.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Menu from './Menu.svelte';
import MenuItem from './MenuItem.svelte';
import IconItemFixture from './MenuItem.test.svelte';
import { expectTooltip, tooltipOpenDelay } from '../../../test/tooltip';

const icon = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">…</span>' }));

describe('Menu', () => {
	it('names an icon trigger by its triggerLabel, shown as a tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Menu, { triggerLabel: 'More actions', triggerIcon: icon });
		const trigger = getByRole('button', { name: 'More actions' });

		await expectTooltip(trigger, 'More actions');

		await fireEvent.click(trigger);
		await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'));
		expect(getByRole('menu', { hidden: true }).getAttribute('aria-labelledby')).toBe(trigger.id);
	});

	it('requires triggerLabel with an icon trigger, and only then', () => {
		// @ts-expect-error An icon trigger needs `triggerLabel`, its name and tooltip.
		const props: ComponentProps<typeof Menu> = { triggerIcon: icon };
		expect(props.triggerLabel).toBeUndefined();
		// @ts-expect-error Visible content names the trigger: `triggerLabel` goes with an icon.
		const labelled: ComponentProps<typeof Menu> = {
			trigger: icon,
			triggerLabel: 'Settings'
		};
		expect(labelled.triggerLabel).toBe('Settings');
	});
});

describe('MenuItem', () => {
	it('names an icon item by its label, shown as a tooltip, and keeps its id', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(IconItemFixture);
		// The menu opens once the fixture has mounted it.
		await vi.advanceTimersByTimeAsync(0);
		const item = getByRole('menuitem', { name: 'Like' });
		// Ark's `<menu id>/<value>`, which it finds the highlighted item by.
		expect(item.id).toMatch(/\/like$/);
		await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).hover(item);
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		const id = item.getAttribute('aria-describedby');
		expect(id && document.getElementById(id)?.textContent?.trim()).toBe('Like');
	});

	it('requires the label of an icon item', () => {
		// @ts-expect-error An icon item needs `label`, its name and tooltip.
		const props: ComponentProps<typeof MenuItem> = { value: 'like', icon };
		expect(props.label).toBeUndefined();
	});
});
