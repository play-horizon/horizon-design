/**
 * Tests of `ColorPicker`: every control takes its accessible name from `labels` (the trigger its
 * tooltip's text even beside a visible label, which names the hex field), the area and sliders
 * announce their role and rounded values from `labels` rather than from Ark's English, the hex
 * fields show and take 8 digits (FF when no alpha is typed), the colour is written in each of
 * `formats` with a copy button, the presets are named in tooltips, the chosen one pressed, or left
 * out when there are none, a disabled picker marks its label and its control and keeps its trigger
 * focusable, the names of its icon-only controls (the trigger, the swatches) are required by the
 * types, and the keys of the hue slider turn the hue.
 * @module
 */
import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { parseColor } from '@ark-ui/svelte';
import ColorPicker from './ColorPicker.svelte';
import RightToLeftColorPicker from './ColorPicker.test.svelte';
import { expectTooltip } from '../../../test/tooltip';

const labels = {
	trigger: 'Choose a colour',
	area: 'Saturation and brightness',
	areaRoleDescription: 'colour field',
	areaValue: (saturation: number, brightness: number) => `S ${saturation} B ${brightness}`,
	hue: 'Hue',
	hueValue: (hue: number) => `${hue} degrees`,
	alpha: 'Opacity',
	alphaValue: (alpha: number) => `${alpha * 100} percent`,
	hex: 'Hex',
	swatch: (color: string) => `Use ${color}`,
	formats: 'Colour values',
	format: (format: string) => format.toUpperCase(),
	copy: (value: string, copied: boolean) => (copied ? 'Copied' : `Copy ${value}`)
};

describe('ColorPicker', () => {
	it('names its controls from labels', async () => {
		const { getByRole, getAllByLabelText, getByLabelText } = render(ColorPicker, {
			labels,
			swatches: ['#ff0000']
		});
		await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
		await waitFor(() => expect(getAllByLabelText('Hex')).toHaveLength(2));
		expect(getAllByLabelText('Opacity')).toHaveLength(2);
		expect(getByLabelText('Hue')).toBeTruthy();
		expect(getByLabelText('Saturation and brightness')).toBeTruthy();
		expect(getByLabelText('Use #ff0000')).toBeTruthy();
		expect(getByRole('dialog', { name: 'Choose a colour' })).toBeTruthy();
	});

	it('announces the area and the sliders from labels', async () => {
		const { getByRole } = render(ColorPicker, {
			labels,
			defaultValue: parseColor('hsba(200, 50%, 40%, 0.5)')
		});
		await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
		const area = await waitFor(() => getByRole('slider', { name: 'Saturation and brightness' }));
		expect(area.getAttribute('aria-roledescription')).toBe('colour field');
		expect(area.getAttribute('aria-valuetext')).toBe('S 50 B 40');
		expect(getByRole('slider', { name: 'Hue' }).getAttribute('aria-valuetext')).toBe('200 degrees');
		expect(getByRole('slider', { name: 'Opacity' }).getAttribute('aria-valuetext')).toBe(
			'50 percent'
		);
		expect(document.querySelectorAll('[aria-roledescription]')).toHaveLength(1);
	});

	it('announces lightness as the second value of the area under an HSL format', async () => {
		const { getByRole } = render(ColorPicker, {
			labels,
			format: 'hsla',
			defaultValue: parseColor('hsla(200, 50%, 40%, 1)')
		});
		await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
		const area = await waitFor(() => getByRole('slider', { name: 'Saturation and brightness' }));
		expect(area.getAttribute('aria-valuetext')).toBe('S 50 B 40');
	});

	it('shows 8 hex digits and reads a typed 6-digit hex as opaque', async () => {
		const onValueChange = vi.fn();
		const { getAllByLabelText } = render(ColorPicker, {
			labels,
			defaultValue: parseColor('#3b82f680'),
			onValueChange
		});
		const [field] = getAllByLabelText('Hex') as HTMLInputElement[];
		expect(field.value).toBe('#3B82F680');

		field.value = '22c55e';
		await fireEvent.change(field);
		expect(onValueChange.mock.lastCall?.[0].value.toString('hexa')).toBe('#22C55EFF');
		expect(field.value).toBe('#22C55EFF');

		field.value = 'not a colour';
		await fireEvent.change(field);
		expect(field.value).toBe('#22C55EFF');
	});

	it('writes the colour in each format with a copy button, and offers its presets', async () => {
		const { getByRole } = render(ColorPicker, {
			labels,
			defaultValue: parseColor('#ff000080'),
			swatches: ['#000000', '#ffffff']
		});
		await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
		const values = await waitFor(() => getByRole('list', { name: 'Colour values' }));
		const fields = values.querySelectorAll('input');
		expect([...fields].map((field) => field.value)).toEqual([
			'#FF000080',
			'rgba(255, 0, 0, 0.5)',
			'hsla(0, 100%, 50%, 0.5)'
		]);
		expect(getByRole('textbox', { name: 'RGBA' })).toBe(fields[1]);
		expect(getByRole('button', { name: 'Copy rgba(255, 0, 0, 0.5)' })).toBeTruthy();
		expect(getByRole('button', { name: 'Use #000000' })).toBeTruthy();
	});

	it('presses the swatch of the chosen colour, and only it', async () => {
		const { getByRole } = render(ColorPicker, {
			labels,
			defaultValue: parseColor('#000000'),
			swatches: ['#000000', '#ffffff']
		});
		await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
		const black = await waitFor(() => getByRole('button', { name: 'Use #000000' }));
		const white = getByRole('button', { name: 'Use #ffffff' });
		expect(black.getAttribute('aria-pressed')).toBe('true');
		expect(white.getAttribute('aria-pressed')).toBe('false');
		await fireEvent.click(white);
		await waitFor(() => expect(white.getAttribute('aria-pressed')).toBe('true'));
		expect(black.getAttribute('aria-pressed')).toBe('false');
	});

	it('leaves out the values and the presets when given none', async () => {
		const { getByRole, queryByRole } = render(ColorPicker, { labels, formats: [] });
		await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
		await waitFor(() => getByRole('dialog', { name: 'Choose a colour' }));
		expect(queryByRole('list', { name: 'Colour values' })).toBeNull();
		expect(document.querySelector('[data-slot="color-picker-swatches"]')).toBeNull();
	});

	it('names its swatch button in a tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(ColorPicker, { labels });
		await expectTooltip(getByRole('button', { name: 'Choose a colour' }), 'Choose a colour');
	});

	it('keeps its swatch button its own, under the tooltip', () => {
		const { getByRole } = render(ColorPicker, { labels });
		const button = getByRole('button', { name: 'Choose a colour' });
		expect(button.getAttribute('data-scope')).toBe('color-picker');
		expect(button.getAttribute('data-part')).toBe('trigger');
		expect(button.getAttribute('aria-controls')).toBeTruthy();
	});

	it('names its trigger by its tooltip text, and the hex field by the visible label', async () => {
		vi.useFakeTimers();
		const { getByRole, getByText } = render(ColorPicker, { label: 'Material colour', labels });
		const trigger = getByRole('button', { name: 'Choose a colour' });
		await expectTooltip(trigger, 'Choose a colour');
		const field = getByRole('textbox', { name: 'Material colour Hex' });
		await fireEvent.click(getByText('Material colour'));
		expect(document.activeElement).toBe(field);
	});

	it('announces the area and the hue rounded, and the alpha to two decimals', async () => {
		// #737efa4d: hue 235.11°, saturation 54%, brightness 98.04%, alpha 77 / 255 = 0.302.
		const { getByRole } = render(ColorPicker, {
			labels: { ...labels, alphaValue: (alpha: number) => `alpha ${alpha}` },
			defaultValue: parseColor('#737efa4d')
		});
		await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
		const area = await waitFor(() => getByRole('slider', { name: 'Saturation and brightness' }));
		expect(area.getAttribute('aria-valuetext')).toBe('S 54 B 98');
		expect(getByRole('slider', { name: 'Hue' }).getAttribute('aria-valuetext')).toBe('235 degrees');
		expect(getByRole('slider', { name: 'Opacity' }).getAttribute('aria-valuetext')).toBe(
			'alpha 0.3'
		);
	});

	it('names each preset in a tooltip, and marks the chosen one', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(ColorPicker, {
			labels,
			defaultValue: parseColor('#ffffff'),
			swatches: ['#000000', '#ffffff']
		});
		await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
		const white = await waitFor(() => getByRole('button', { name: 'Use #ffffff' }));
		expect(white.getAttribute('data-state')).toBe('checked');
		expect(getByRole('button', { name: 'Use #000000' }).getAttribute('data-state')).toBe(
			'unchecked'
		);
		await expectTooltip(white, 'Use #ffffff', 'pointer');
	});

	it('marks its label and its control disabled, its trigger off but focusable', async () => {
		const { getByRole } = render(ColorPicker, { label: 'Material colour', labels, disabled: true });
		expect(document.querySelector('[data-part="label"]')?.hasAttribute('data-disabled')).toBe(true);
		expect(document.querySelector('[data-part="control"]')?.hasAttribute('data-disabled')).toBe(
			true
		);
		const trigger = getByRole('button', { name: 'Choose a colour' });
		expect(trigger.getAttribute('aria-disabled')).toBe('true');
		expect(trigger.hasAttribute('disabled')).toBe(false);
		await fireEvent.click(trigger);
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
	});

	it('turns the hue by the keys of its slider, mirrored right to left', async () => {
		const { getByRole } = render(RightToLeftColorPicker, {
			labels,
			defaultValue: parseColor('#ff0000')
		});
		await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
		const hue = await waitFor(() => getByRole('slider', { name: 'Hue' }));
		await fireEvent.keyDown(hue, { key: 'ArrowLeft', shiftKey: true });
		expect(hue.getAttribute('aria-valuetext')).toBe('10 degrees');
		await fireEvent.keyDown(hue, { key: 'ArrowRight' });
		expect(hue.getAttribute('aria-valuetext')).toBe('9 degrees');
	});

	it('takes no key when it is read-only', async () => {
		const onValueChange = vi.fn();
		const { getByRole } = render(ColorPicker, {
			labels,
			// Its trigger opens nothing when it is read-only, but an app may show it open.
			open: true,
			readOnly: true,
			defaultValue: parseColor('#336699'),
			onValueChange
		});
		await waitFor(() => getByRole('dialog', { name: 'Choose a colour' }));
		for (const name of ['Saturation and brightness', 'Hue', 'Opacity']) {
			await fireEvent.keyDown(getByRole('slider', { name }), { key: 'ArrowDown' });
		}
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('requires the names of its icon-only trigger and swatches', () => {
		const { trigger, ...withoutTrigger } = labels;
		const { swatch, ...withoutSwatch } = labels;
		// @ts-expect-error the trigger's name, its tooltip, is required.
		const noTrigger: ComponentProps<typeof ColorPicker> = { labels: withoutTrigger };
		// @ts-expect-error the swatches' names, their tooltips, are required.
		const noSwatch: ComponentProps<typeof ColorPicker> = { labels: withoutSwatch };
		expect([trigger, swatch('#FFFFFF')]).toEqual(['Choose a colour', 'Use #FFFFFF']);
		expect([noTrigger.labels.hex, noSwatch.labels.hex]).toEqual(['Hex', 'Hex']);
	});
});
