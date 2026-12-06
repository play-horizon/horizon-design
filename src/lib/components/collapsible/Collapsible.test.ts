/**
 * Tests of `Collapsible`: the trigger shows and hides the content, a disabled collapsible's
 * trigger is a disabled button that leaves the content as it is, and a trigger that shows only an
 * icon is named by `triggerLabel`, its tooltip, which the types require.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import { createRawSnippet } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import Collapsible from './Collapsible.svelte';
import { expectTooltip } from '../../../test/tooltip';

const trigger = createRawSnippet(() => ({ render: () => '<span>Repositories</span>' }));
const children = createRawSnippet(() => ({ render: () => '<p>horizon-design</p>' }));
const triggerIcon = createRawSnippet(() => ({ render: () => '<svg aria-hidden="true"></svg>' }));

describe('Collapsible', () => {
	it('shows and hides its content from its trigger', async () => {
		const { getByRole } = render(Collapsible, { trigger, children });
		const button = getByRole('button', { name: 'Repositories' });
		expect(button.getAttribute('aria-expanded')).toBe('false');
		await fireEvent.click(button);
		expect(button.getAttribute('aria-expanded')).toBe('true');
	});

	it('turns its trigger off when disabled', async () => {
		const { getByRole } = render(Collapsible, { trigger, children, disabled: true });
		const button = getByRole('button', { name: 'Repositories' });
		expect(button.hasAttribute('disabled')).toBe(true);
		await fireEvent.click(button);
		expect(button.getAttribute('aria-expanded')).toBe('false');
	});

	it('names an icon-only trigger by its label, shown as its tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Collapsible, {
			triggerIcon,
			triggerLabel: 'Repositories',
			children
		});
		const button = getByRole('button', { name: 'Repositories' });
		await expectTooltip(button, 'Repositories');
		await fireEvent.click(button);
		expect(button.getAttribute('aria-expanded')).toBe('true');
	});

	it('requires the label of an icon-only trigger', () => {
		// @ts-expect-error An icon-only trigger needs `triggerLabel`, its name and tooltip.
		const props: ComponentProps<typeof Collapsible> = { triggerIcon, children };
		expect(props.triggerLabel).toBeUndefined();
	});
});
