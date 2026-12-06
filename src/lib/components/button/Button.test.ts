/**
 * Tests of `Button`: its variant, the art variant's hover that stays dark over game art, and the
 * loading state that disables it; and of `iconButtonVariants`, the square icon-only button's
 * classes, the only square ones: `buttonVariants` has no icon size.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from '@testing-library/svelte';
import Button from './Button.svelte';
import { buttonVariants, iconButtonVariants } from './button-variants';

const children = createRawSnippet(() => ({ render: () => '<span>Publish</span>' }));

describe('Button', () => {
	it('renders a button of its variant', () => {
		const { getByRole } = render(Button, { variant: 'primary', children });
		const button = getByRole('button', { name: 'Publish' });
		expect(button.dataset.variant).toBe('primary');
		expect(button.getAttribute('type')).toBe('button');
	});

	it('is busy and disabled while loading', () => {
		const { getByRole } = render(Button, { loading: true, children });
		const button = getByRole('button', { name: 'Publish' }) as HTMLButtonElement;
		expect(button.disabled).toBe(true);
		expect(button.getAttribute('aria-busy')).toBe('true');
		expect(button.querySelector('[data-slot=button-spinner] [data-slot=spinner]')).toBeTruthy();
	});

	it('keeps the art variant a dark scrim with light text, hovered too', () => {
		const { getByRole } = render(Button, { variant: 'art', children });
		const classes = getByRole('button', { name: 'Publish' }).classList;
		expect(classes).toContain('bg-art-scrim');
		expect(classes).toContain('hover:bg-art-scrim-hover');
		expect(classes).toContain('text-on-art');
		expect(classes).not.toContain('hover:bg-hover');
	});
});

describe('iconButtonVariants', () => {
	it('draws a ghost square a control high, md by default', () => {
		const classes = iconButtonVariants().split(' ');
		expect(classes).toContain('size-control-md');
		expect(classes).toContain('rounded-lg');
		expect(classes).toContain('border-transparent');
		expect(classes).not.toContain('h-control-md');
	});

	it('takes the variant and the size asked for', () => {
		const classes = iconButtonVariants({ variant: 'default', size: 'xs' }).split(' ');
		expect(classes).toContain('size-control-xs');
		expect(classes).toContain('rounded-md');
		expect(classes).toContain('bg-surface');
	});

	it('is the only square: buttonVariants has no icon size', () => {
		// @ts-expect-error `icon-md` is no size of a button: an icon-only button is square.
		const classes = buttonVariants({ size: 'icon-md' });
		expect(classes).not.toContain('size-control-md');
	});
});
