/**
 * Tests of `Frame`: the title bar puts the title first and the window controls at its end, with
 * the close control (red) last; no title, no title bar; the scrolling content is a region named by
 * the label, or by the title when there is no label.
 * @module
 */
import { describe, expect, it } from 'vitest';
import type { ComponentProps } from 'svelte';
import { render } from '@testing-library/svelte';
import Frame from './Frame.svelte';

describe('Frame', () => {
	it('puts the window controls at the end of the title bar, close last', () => {
		const { container } = render(Frame, { title: 'main.hzs' });
		const bar = container.querySelector('[data-slot="frame-title-bar"]');
		expect(bar?.firstElementChild?.textContent).toBe('main.hzs');
		const controls = bar?.lastElementChild;
		expect(controls?.getAttribute('data-slot')).toBe('frame-controls');
		expect(controls?.lastElementChild?.classList.contains('bg-danger/60')).toBe(true);
	});

	it('has no title bar without a title', () => {
		const { container } = render(Frame, { label: 'Code sample' });
		expect(container.querySelector('[data-slot="frame-title-bar"]')).toBeNull();
	});

	it('names its scrolling content by its title, or by its label', () => {
		const titled = render(Frame, { title: 'main.hzs' });
		expect(titled.getByRole('region', { name: 'main.hzs' })).toBeTruthy();
		titled.unmount();
		const labelled = render(Frame, { title: 'main.hzs', label: 'Main script' });
		expect(labelled.getByRole('region', { name: 'Main script' })).toBeTruthy();
		labelled.unmount();
		const untitled = render(Frame, { label: 'Code sample' });
		expect(untitled.getByRole('region', { name: 'Code sample' })).toBeTruthy();
	});

	it('requires a title or a label, and takes both', () => {
		// @ts-expect-error Without a title, `label` names the scrolling content.
		const unnamed: ComponentProps<typeof Frame> = {};
		expect(unnamed.label).toBeUndefined();
		const both: ComponentProps<typeof Frame> = { title: 'main.hzs', label: 'Main script' };
		expect(both.label).toBe('Main script');
	});
});
