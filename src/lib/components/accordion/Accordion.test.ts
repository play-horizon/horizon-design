/**
 * Tests of `Accordion`: a trigger that shows only an icon is named by `triggerLabel`, its
 * tooltip, and stays one of the triggers the arrow keys move between; the types refuse an
 * icon-only trigger without its label, a section without a trigger, and an orientation, as the
 * sections are always a column, and one passed all the same doesn't reach Ark.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import { createRawSnippet } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import Accordion from './Accordion.svelte';
import AccordionItem from './AccordionItem.svelte';
import AccordionFixture from './Accordion.test.svelte';
import { expectTooltip } from '../../../test/tooltip';

describe('Accordion', () => {
	it('names an icon-only trigger by its label, shown as its tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(AccordionFixture);
		await expectTooltip(getByRole('button', { name: 'Icon trigger' }), 'Icon trigger');
	});

	it('moves the focus to an icon-only trigger with the arrow keys', async () => {
		const { getByRole } = render(AccordionFixture);
		const text = getByRole('button', { name: 'Text trigger' });
		text.focus();
		await fireEvent.keyDown(text, { key: 'ArrowDown' });
		expect(document.activeElement).toBe(getByRole('button', { name: 'Icon trigger' }));
	});

	it('requires a text, or a label for an icon-only trigger', () => {
		const triggerIcon = createRawSnippet(() => ({ render: () => '<svg></svg>' }));
		// @ts-expect-error An icon-only trigger needs `triggerLabel`, its name and tooltip.
		const iconOnly: ComponentProps<typeof AccordionItem> = { value: 'a', triggerIcon };
		// @ts-expect-error A section needs a trigger: its text, or an icon with its label.
		const none: ComponentProps<typeof AccordionItem> = { value: 'b' };
		expect([iconOnly.triggerLabel, none.trigger]).toEqual([undefined, undefined]);
	});

	it('refuses an orientation: the sections are always a column', () => {
		// @ts-expect-error The kit draws a column, which Up and Down move along.
		const props: ComponentProps<typeof Accordion> = { orientation: 'horizontal' };
		expect(props.orientation).toBe('horizontal');
		// One passed all the same, from untyped code, doesn't reach Ark.
		const { container } = render(Accordion, props);
		const root = container.querySelector<HTMLElement>('[data-slot=accordion]');
		expect(root?.dataset.orientation).toBe('vertical');
	});
});
