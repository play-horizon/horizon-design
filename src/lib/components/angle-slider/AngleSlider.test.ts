/**
 * Tests of `AngleSlider`, in both variants: its accessible name, its `defaultValue`, its value text
 * (the ring's written only where its thumb can't cover it, and spoken), its range, a keyboard turn
 * (ArrowUp raising the angle, as the ARIA slider pattern says), the dial's needle drawn upward from
 * the centre (angle 0 is at the top), the invalid ring's danger fill, and `thickness` typed for the
 * ring alone.
 * @module
 */
import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import AngleSlider from './AngleSlider.svelte';

const degrees = (value: number) => `${value}°`;

describe('AngleSlider', () => {
	it('starts at its default angle and turns by a step on an arrow key', async () => {
		const onValueChange = vi.fn();
		const { getByRole, getByText } = render(AngleSlider, {
			label: 'Rotation',
			valueText: degrees,
			defaultValue: 45,
			onValueChange
		});
		const thumb = getByRole('slider', { name: 'Rotation' });
		expect(thumb.getAttribute('aria-valuenow')).toBe('45');
		expect(thumb.getAttribute('aria-valuetext')).toBe('45°');
		expect(getByText('45°')).toBeTruthy();
		thumb.focus();
		await fireEvent.keyDown(thumb, { key: 'ArrowRight' });
		expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ value: 46 }));
		expect(thumb.getAttribute('aria-valuenow')).toBe('46');
		expect(thumb.getAttribute('aria-valuetext')).toBe('46°');
		expect(getByText('46°')).toBeTruthy();
	});

	it('raises the angle on ArrowUp and lowers it on ArrowDown, by ten steps with Shift', async () => {
		const onValueChangeEnd = vi.fn();
		const { getByRole } = render(AngleSlider, {
			label: 'Rotation',
			valueText: degrees,
			defaultValue: 40,
			onValueChangeEnd
		});
		const thumb = getByRole('slider', { name: 'Rotation' });
		thumb.focus();
		await fireEvent.keyDown(thumb, { key: 'ArrowUp', shiftKey: true });
		expect(thumb.getAttribute('aria-valuenow')).toBe('50');
		await fireEvent.keyDown(thumb, { key: 'ArrowUp' });
		expect(thumb.getAttribute('aria-valuenow')).toBe('51');
		await fireEvent.keyDown(thumb, { key: 'ArrowDown' });
		await fireEvent.keyDown(thumb, { key: 'ArrowDown' });
		expect(thumb.getAttribute('aria-valuenow')).toBe('49');
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(expect.objectContaining({ value: 49 }));
	});

	it('raises the angle on ArrowUp right to left too', async () => {
		const { getByRole } = render(AngleSlider, {
			label: 'Rotation',
			valueText: degrees,
			defaultValue: 40,
			dir: 'rtl'
		});
		const thumb = getByRole('slider', { name: 'Rotation' });
		thumb.focus();
		await fireEvent.keyDown(thumb, { key: 'ArrowUp' });
		expect(thumb.getAttribute('aria-valuenow')).toBe('41');
		await fireEvent.keyDown(thumb, { key: 'ArrowDown' });
		await fireEvent.keyDown(thumb, { key: 'ArrowDown' });
		expect(thumb.getAttribute('aria-valuenow')).toBe('39');
	});

	it('announces the range zag clamps the angle to', async () => {
		const { getByRole } = render(AngleSlider, { label: 'Rotation', valueText: degrees });
		const thumb = getByRole('slider', { name: 'Rotation' });
		expect(thumb.getAttribute('aria-valuemin')).toBe('0');
		expect(thumb.getAttribute('aria-valuemax')).toBe('359');
		thumb.focus();
		await fireEvent.keyDown(thumb, { key: 'End' });
		expect(thumb.getAttribute('aria-valuenow')).toBe('359');
	});

	it('draws its needle from the centre to the top, where angle 0 is', () => {
		const { getByRole } = render(AngleSlider, {
			label: 'Rotation',
			valueText: degrees,
			size: 120
		});
		const needle = getByRole('slider', { name: 'Rotation' }).querySelector<HTMLElement>(
			'[data-slot="angle-slider-needle"]'
		);
		expect(needle?.style.bottom).toBe('50%');
		expect(needle?.style.top).toBe('');
		expect(needle?.style.height).toBe('calc(48px)');
	});

	it('names its ring, starting at its default angle, with its value text', () => {
		const { getByRole, getByText } = render(AngleSlider, {
			variant: 'ring',
			label: 'Hue',
			valueText: degrees,
			defaultValue: 120
		});
		const thumb = getByRole('slider', { name: 'Hue' });
		expect(thumb.getAttribute('aria-valuenow')).toBe('120');
		expect(thumb.getAttribute('aria-valuetext')).toBe('120°');
		expect(getByText('120°')).toBeTruthy();
	});

	it("writes the ring's value in a circle of 37 px or more inside the thumb, and announces it in any", () => {
		// 59 px, less a 6 px ring and a 16 px thumb: 37 px. 58 px leaves 36.
		const roomy = render(AngleSlider, {
			variant: 'ring',
			label: 'Hue',
			valueText: degrees,
			defaultValue: 120,
			size: 59
		});
		expect(roomy.getByText('120°')).toBeTruthy();
		roomy.unmount();

		const { getByRole, queryByText } = render(AngleSlider, {
			variant: 'ring',
			label: 'Hue',
			valueText: degrees,
			defaultValue: 120,
			size: 58
		});
		expect(queryByText('120°')).toBeNull();
		expect(getByRole('slider', { name: 'Hue' }).getAttribute('aria-valuetext')).toBe('120°');
	});

	it('keeps its spoken value when the written one is hidden, in both variants', () => {
		for (const variant of ['dial', 'ring'] as const) {
			const { getByRole, queryByText, unmount } = render(AngleSlider, {
				variant,
				label: 'Hue',
				valueText: degrees,
				defaultValue: 30,
				showValue: false
			});
			expect(getByRole('slider', { name: 'Hue' }).getAttribute('aria-valuetext')).toBe('30°');
			expect(queryByText('30°')).toBeNull();
			unmount();
		}
	});

	it("raises the ring's value on ArrowUp and lowers it on ArrowDown", async () => {
		const { getByRole } = render(AngleSlider, {
			variant: 'ring',
			label: 'Hue',
			valueText: degrees,
			defaultValue: 120
		});
		const thumb = getByRole('slider', { name: 'Hue' });
		thumb.focus();
		await fireEvent.keyDown(thumb, { key: 'ArrowUp' });
		expect(thumb.getAttribute('aria-valuenow')).toBe('121');
		await fireEvent.keyDown(thumb, { key: 'ArrowDown' });
		await fireEvent.keyDown(thumb, { key: 'ArrowDown' });
		expect(thumb.getAttribute('aria-valuenow')).toBe('119');
	});

	it('fills an invalid ring in the danger colour, and marks the dial', () => {
		const ring = render(AngleSlider, {
			variant: 'ring',
			label: 'Hue',
			valueText: degrees,
			defaultValue: 90,
			invalid: true
		});
		const fill = ring.container.querySelector<HTMLElement>('[data-slot="ring"] > div');
		expect(fill?.style.background).toBe('conic-gradient(var(--danger) 0.25turn, var(--border) 0)');
		ring.unmount();

		const dial = render(AngleSlider, { label: 'Rotation', valueText: degrees, invalid: true });
		expect(
			dial.container
				.querySelector('[data-slot="angle-slider-control"]')
				?.hasAttribute('data-invalid')
		).toBe(true);
	});

	it('takes a thickness for the ring alone', () => {
		const ring: ComponentProps<typeof AngleSlider> = {
			variant: 'ring',
			label: 'Hue',
			valueText: degrees,
			thickness: 4
		};
		// @ts-expect-error a dial has no ring, so no thickness.
		const dial: ComponentProps<typeof AngleSlider> = {
			label: 'Hue',
			valueText: degrees,
			thickness: 4
		};
		expect([ring.thickness, dial.thickness]).toEqual([4, 4]);
	});
});
