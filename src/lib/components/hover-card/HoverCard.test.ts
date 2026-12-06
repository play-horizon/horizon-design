/**
 * Tests of `HoverCard`: an icon trigger is named by its `triggerLabel` (required by the types),
 * shown as a tooltip, and keeps the id the card finds it by.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { render } from '@testing-library/svelte';
import HoverCard from './HoverCard.svelte';
import { expectTooltip } from '../../../test/tooltip';

const icon = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">i</span>' }));

describe('HoverCard', () => {
	it('names an icon trigger by its triggerLabel, shown as a tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(HoverCard, {
			triggerIcon: icon,
			triggerLabel: 'About the studio',
			ids: { content: 'studio-card' }
		});
		const trigger = getByRole('button', { name: 'About the studio' });
		expect(trigger.dataset.scope).toBe('hover-card');
		await expectTooltip(trigger, 'About the studio');
	});

	it('requires triggerLabel with an icon trigger, and only then', () => {
		// @ts-expect-error An icon trigger needs `triggerLabel`, its name and tooltip.
		const props: ComponentProps<typeof HoverCard> = { triggerIcon: icon };
		expect(props.triggerLabel).toBeUndefined();
		// @ts-expect-error Visible content names the trigger: `triggerLabel` goes with an icon.
		const labelled: ComponentProps<typeof HoverCard> = {
			trigger: icon,
			triggerLabel: 'Settings'
		};
		expect(labelled.triggerLabel).toBe('Settings');
	});
});
