/**
 * Tests of `ColorPicker`: every control takes its accessible name from `labels` (the trigger its
 * tooltip's text even beside a label, which names the hex fields, hidden or not), the area and sliders
 * announce their role and rounded values from `labels` rather than from Ark's English, the hex
 * fields show and take 8 digits (FF when no alpha is typed), the colour is written in each of
 * `formats` with a copy button, the presets are named in tooltips, the chosen one pressed, or left
 * out when there are none, a disabled picker marks its label and its control and keeps its trigger
 * focusable, the names of its icon-only controls (the trigger, the swatches) are required by
 * the types, each way of choosing a colour (a typed hex, the keys of the area and the sliders, a
 * swatch, a typed opacity, a drag) reports its end once, after its last change, and a picker without
 * opacity has no alpha control and shows, takes and reports opaque colours alone. A colour that turns
 * black, and a grey whose hue is turned by the keys, keep their hue when the app stores them as hex.
 * The input that carries the colour in a form is hidden from assistive technology.
 * @module
 */
import { tick, type ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { parseColor } from '@ark-ui/svelte';
import ColorPicker from './ColorPicker.svelte';
import RightToLeftColorPicker from './ColorPicker.test.svelte';
import HexColorPicker from './HexColorPicker.test.svelte';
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

/**
 * Renders an open picker, of #336699 unless `props` says otherwise (hue 210, saturation 66.67 %, brightness 60 %), and records
 * its callbacks in the order they are called, each with the colour it is given.
 */
async function openRecorded(
	props: Partial<ComponentProps<typeof ColorPicker>> = {},
	target: HTMLElement = document.body
) {
	const calls: string[] = [];
	const allProps: ComponentProps<typeof ColorPicker> = {
		labels,
		defaultValue: parseColor('#336699'),
		onValueChange: (details) => calls.push(`change ${details.value.toString('hexa')}`),
		onValueChangeEnd: (details) => calls.push(`end ${details.value.toString('hexa')}`),
		...props
	};
	const result = render(ColorPicker, { props: allProps, target }, { baseElement: document.body });
	await fireEvent.click(result.getByRole('button', { name: 'Choose a colour' }));
	await waitFor(() => result.getByRole('dialog', { name: 'Choose a colour' }));
	return { ...result, calls };
}

describe('ColorPicker', () => {
	it('hides the input that carries its value in a form from assistive technology', () => {
		const { container } = render(ColorPicker, {
			labels,
			label: 'Fog',
			name: 'fog',
			value: parseColor('#336699')
		});
		const carried = container.querySelector<HTMLInputElement>('input[name=fog]');
		expect(carried?.value).toBe('rgba(51, 102, 153, 1)');
		expect(carried?.getAttribute('aria-hidden')).toBe('true');
		expect(carried?.tabIndex).toBe(-1);
	});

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

	it('names its trigger and the hex field by its label, then each by its own name', async () => {
		vi.useFakeTimers();
		const { getByRole, getByText } = render(ColorPicker, { label: 'Material colour', labels });
		const trigger = getByRole('button', { name: 'Material colour Choose a colour' });
		await expectTooltip(trigger, 'Choose a colour');
		const field = getByRole('textbox', { name: 'Material colour Hex' });
		await fireEvent.click(getByText('Material colour'));
		expect(document.activeElement).toBe(field);
	});

	it.each([false, true])('names both hex fields by its label (hidden: %s)', async (hideLabel) => {
		const { getByRole, getAllByRole, getByText } = render(ColorPicker, {
			label: 'Material colour',
			hideLabel,
			labels
		});
		await fireEvent.click(getByRole('button', { name: 'Material colour Choose a colour' }));
		await waitFor(() =>
			expect(getAllByRole('textbox', { name: 'Material colour Hex' })).toHaveLength(2)
		);
		expect(getByText('Material colour').classList.contains('sr-only')).toBe(hideLabel);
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
		const trigger = getByRole('button', { name: 'Material colour Choose a colour' });
		expect(trigger.getAttribute('aria-disabled')).toBe('true');
		expect(trigger.hasAttribute('disabled')).toBe(false);
		await fireEvent.click(trigger);
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
	});

	it.each([
		['beside the trigger', 0],
		['in the popover', 1]
	])('reports the end of a hex typed in the field %s, once', async (_, index) => {
		const { getAllByLabelText, calls } = await openRecorded();
		const field = getAllByLabelText('Hex')[index] as HTMLInputElement;
		field.value = '#22c55e';
		await fireEvent.change(field);
		expect(calls).toEqual(['change #22C55EFF', 'end #22C55EFF']);

		// Enter takes the text, and the change event that follows it, as the focus leaves, adds nothing.
		calls.length = 0;
		field.value = '#abc';
		await fireEvent.keyDown(field, { key: 'Enter' });
		await fireEvent.change(field);
		expect(calls).toEqual(['change #AABBCCFF', 'end #AABBCCFF']);
	});

	it('reports nothing for a hex that is no colour, or the current one', async () => {
		const { getAllByLabelText, calls } = await openRecorded();
		const [field] = getAllByLabelText('Hex') as HTMLInputElement[];
		for (const text of ['not a colour', '369', '#336699ff']) {
			field.value = text;
			await fireEvent.change(field);
			expect(field.value).toBe('#336699FF');
		}
		expect(calls).toEqual([]);
	});

	it.each([
		// Saturation 68 %, 66 %, then brightness 61 %, 59 %, then saturation 77 %, 57 %.
		['Saturation and brightness', 'ArrowRight', '#316599FF'],
		['Saturation and brightness', 'ArrowLeft', '#346799FF'],
		['Saturation and brightness', 'ArrowUp', '#34689CFF'],
		['Saturation and brightness', 'ArrowDown', '#326496FF'],
		['Saturation and brightness', 'PageUp', '#235E99FF'],
		['Saturation and brightness', 'PageDown', '#426D99FF'],
		// Hue 211, 209, 220, 200, 0 and 360.
		['Hue', 'ArrowRight', '#336499FF'],
		['Hue', 'ArrowDown', '#336899FF'],
		['Hue', 'PageUp', '#335599FF'],
		['Hue', 'PageDown', '#337799FF'],
		['Hue', 'Home', '#993333FF'],
		['Hue', 'End', '#993333FF'],
		// Opacity 0.99, 0.9 and 0.
		['Opacity', 'ArrowLeft', '#336699FC'],
		['Opacity', 'PageDown', '#336699E6'],
		['Opacity', 'Home', '#33669900']
	])('reports the end of a change of the %s by %s, once', async (name, key, color) => {
		const { getByRole, calls } = await openRecorded();
		await fireEvent.keyDown(getByRole('slider', { name }), { key });
		expect(calls).toEqual([`change ${color}`, `end ${color}`]);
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

	describe('without opacity', () => {
		it('has no opacity slider or field, and writes the colour without its alpha', async () => {
			const { getByRole, getAllByLabelText, queryByLabelText } = await openRecorded({
				opacity: false,
				defaultValue: parseColor('#ff000080')
			});
			expect(queryByLabelText('Opacity')).toBeNull();
			expect(getByRole('slider', { name: 'Hue' })).toBeTruthy();
			const hexes = getAllByLabelText('Hex') as HTMLInputElement[];
			expect(hexes.map((field) => field.value)).toEqual(['#FF0000', '#FF0000']);
			const values = getByRole('list', { name: 'Colour values' }).querySelectorAll('input');
			expect([...values].map((field) => field.value)).toEqual([
				'#FF0000',
				'rgb(255, 0, 0)',
				'hsl(0, 100%, 50%)'
			]);
		});

		it('reports a translucent first colour changed as opaque', async () => {
			const { getByRole, calls } = await openRecorded({
				opacity: false,
				defaultValue: parseColor('#33669980')
			});
			await fireEvent.keyDown(getByRole('slider', { name: 'Hue' }), { key: 'PageUp' });
			expect(calls).toEqual(['change #335599FF', 'end #335599FF']);
		});

		it('reads its first colour once', async () => {
			const { rerender, getAllByLabelText } = render(ColorPicker, {
				labels,
				opacity: false,
				defaultValue: parseColor('#336699')
			});
			await rerender({ defaultValue: parseColor('#ff0000') });
			expect((getAllByLabelText('Hex')[0] as HTMLInputElement).value).toBe('#336699');
		});

		it('shows and reports opaque colours once the opacity is turned off, after a reset too', async () => {
			const form = document.body.appendChild(document.createElement('form'));
			const { rerender, getByRole, getAllByLabelText, calls } = await openRecorded(
				{ defaultValue: parseColor('#33669980'), name: 'colour' },
				form
			);
			await rerender({ opacity: false });
			const written = () => new FormData(form).get('colour');
			expect(written()).toBe('rgba(51, 102, 153, 1)');
			await fireEvent.keyDown(getByRole('slider', { name: 'Hue' }), { key: 'PageUp' });
			expect(calls).toEqual(['change #335599FF', 'end #335599FF']);

			// The reset gives back the first colour, and with it the alpha the machine started with.
			calls.length = 0;
			form.reset();
			await waitFor(() => expect(written()).toBe('rgba(51, 102, 153, 1)'));
			expect(calls).toEqual(['change #336699FF']);
			expect((getAllByLabelText('Hex')[0] as HTMLInputElement).value).toBe('#336699');
			await fireEvent.keyDown(getByRole('slider', { name: 'Hue' }), { key: 'PageUp' });
			expect(written()).toBe('rgba(51, 85, 153, 1)');
			form.remove();
		});

		it('reports every colour opaque, whatever alpha it was given', async () => {
			const { getByRole, getAllByLabelText, calls } = await openRecorded({
				opacity: false,
				defaultValue: undefined,
				value: parseColor('#33669980'),
				swatches: ['#ff000080']
			});
			await fireEvent.keyDown(getByRole('slider', { name: 'Hue' }), { key: 'PageUp' });
			expect(calls).toEqual(['change #335599FF', 'end #335599FF']);

			calls.length = 0;
			const [field] = getAllByLabelText('Hex') as HTMLInputElement[];
			field.value = '#22c55e40';
			await fireEvent.change(field);
			expect(field.value).toBe('#22C55E');
			expect(calls).toEqual(['change #22C55EFF', 'end #22C55EFF']);

			calls.length = 0;
			const swatch = getByRole('button', { name: 'Use #ff000080' });
			await fireEvent.click(swatch);
			expect(calls).toEqual(['change #FF0000FF', 'end #FF0000FF']);
			await waitFor(() => expect(swatch.getAttribute('aria-pressed')).toBe('true'));
		});

		it('reports nothing for the current colour typed with an alpha', async () => {
			const { getAllByLabelText, calls } = await openRecorded({ opacity: false });
			const [field] = getAllByLabelText('Hex') as HTMLInputElement[];
			field.value = '#33669980';
			await fireEvent.change(field);
			expect(field.value).toBe('#336699');
			expect(calls).toEqual([]);
		});
	});

	it.each([true, false])(
		'keeps the hue of a colour that turns black, stored as hex by the app (opacity: %s)',
		async (opacity) => {
			// #010203: hue 210, brightness 1.2 %, which two steps of 1 % bring to 0.
			const { getByRole, getAllByLabelText } = render(HexColorPicker, {
				labels,
				hex: '#010203',
				opacity
			});
			await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
			const area = await waitFor(() => getByRole('slider', { name: 'Saturation and brightness' }));
			await fireEvent.keyDown(area, { key: 'ArrowDown' });
			await fireEvent.keyDown(area, { key: 'ArrowDown' });
			const [field] = getAllByLabelText('Hex') as HTMLInputElement[];
			expect(field.value).toBe(opacity ? '#000000FF' : '#000000');
			expect(getByRole('slider', { name: 'Hue' }).getAttribute('aria-valuetext')).toBe(
				'210 degrees'
			);
		}
	);

	it.each([true, false])(
		'keeps the hue a grey is turned to by the keys, stored as hex by the app (opacity: %s)',
		async (opacity) => {
			const { getByRole, getAllByLabelText } = render(HexColorPicker, {
				labels,
				hex: '#808080',
				opacity
			});
			await fireEvent.click(getByRole('button', { name: 'Choose a colour' }));
			const hue = await waitFor(() => getByRole('slider', { name: 'Hue' }));
			const turnedTo = () => hue.getAttribute('aria-valuetext');
			await fireEvent.keyDown(hue, { key: 'ArrowRight' });
			expect(turnedTo()).toBe('1 degrees');
			await fireEvent.keyDown(hue, { key: 'End' });
			expect(turnedTo()).toBe('360 degrees');
			for (let press = 0; press < 12; press++) await fireEvent.keyDown(hue, { key: 'PageDown' });
			expect(turnedTo()).toBe('240 degrees');
			const [field] = getAllByLabelText('Hex') as HTMLInputElement[];
			expect(field.value).toBe(opacity ? '#808080FF' : '#808080');
			// Saturated then, it is a blue: 10 % less red and green than the blue's 128, 115.2.
			const area = getByRole('slider', { name: 'Saturation and brightness' });
			await fireEvent.keyDown(area, { key: 'ArrowRight', shiftKey: true });
			expect(field.value).toBe(opacity ? '#737380FF' : '#737380');
			expect(turnedTo()).toBe('240 degrees');
		}
	);

	it('reports nothing for a key at the end of its slider', async () => {
		const { getByRole, calls } = await openRecorded({ defaultValue: parseColor('#808080') });
		await fireEvent.keyDown(getByRole('slider', { name: 'Hue' }), { key: 'ArrowLeft' });
		await fireEvent.keyDown(getByRole('slider', { name: 'Opacity' }), { key: 'ArrowRight' });
		expect(calls).toEqual([]);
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

	it('turns the hue of a dull colour, which has few hues', async () => {
		const { getByRole, calls } = await openRecorded({ defaultValue: parseColor('#2a2d33') });
		const hue = getByRole('slider', { name: 'Hue' });
		await fireEvent.keyDown(hue, { key: 'ArrowRight' });
		await fireEvent.keyDown(hue, { key: 'ArrowRight' });
		expect(calls.filter((call) => call.startsWith('end'))).toEqual([
			'end #2A2C33FF',
			'end #2A2B33FF'
		]);
	});

	it('reports no end for a key that leaves the colour as it was', async () => {
		const { getByRole, calls } = await openRecorded({ defaultValue: parseColor('#ff0000') });
		const alpha = getByRole('slider', { name: 'Opacity' });
		// Opaque and saturated already, and a key the slider has no use for.
		await fireEvent.keyDown(alpha, { key: 'ArrowRight' });
		await fireEvent.keyDown(alpha, { key: 'a' });
		await fireEvent.keyDown(getByRole('slider', { name: 'Saturation and brightness' }), {
			key: 'ArrowRight'
		});
		expect(calls.filter((call) => call.startsWith('end'))).toEqual([]);
	});

	it('reports the end of a swatch, once, and nothing for the chosen one', async () => {
		const { getByRole, calls } = await openRecorded({ swatches: ['#ff0000', '#ffffff'] });
		const red = getByRole('button', { name: 'Use #ff0000' });
		await fireEvent.click(red);
		expect(calls).toEqual(['change #FF0000FF', 'end #FF0000FF']);
		await fireEvent.click(red);
		expect(calls).toHaveLength(2);
	});

	it('reports the end of a typed opacity, once', async () => {
		const { getByRole, calls } = await openRecorded();
		const field = getByRole('spinbutton', { name: 'Opacity' }) as HTMLInputElement;
		field.focus();
		field.value = '0.2';
		await fireEvent.keyDown(field, { key: 'Enter' });
		expect(calls).toEqual(['change #33669933', 'end #33669933']);
		// The focus leaves the field: nothing more has changed.
		field.blur();
		expect(calls).toHaveLength(2);

		calls.length = 0;
		field.focus();
		field.value = '1';
		field.blur();
		expect(calls).toEqual(['change #336699FF', 'end #336699FF']);
	});

	/** The opacity slider, given a track of 100 px from the window's left edge (jsdom has no layout). */
	function laidOutOpacitySlider(thumb: HTMLElement): HTMLElement {
		const slider = thumb.closest<HTMLElement>('[data-part=channel-slider]');
		const track = slider?.querySelector<HTMLElement>('[data-part=channel-slider-track]');
		if (!slider || !track) throw new Error('the opacity slider has no track');
		for (const element of [slider, track]) {
			element.getBoundingClientRect = () => new DOMRect(0, 0, 100, 12);
		}
		return slider;
	}
	const pointerAt = (clientX: number) => ({ button: 0, buttons: 1, clientX, clientY: 6 });

	it('reports the end of a drag, once, as it is released', async () => {
		const { getByRole, calls } = await openRecorded();
		const thumb = getByRole('slider', { name: 'Opacity' });
		await fireEvent.pointerDown(laidOutOpacitySlider(thumb), pointerAt(80));
		await fireEvent.pointerMove(document, pointerAt(40));
		// A key pressed during the drag belongs to it.
		await fireEvent.keyDown(thumb, { key: 'Shift' });
		await fireEvent.keyDown(thumb, { key: 'ArrowLeft' });
		expect(calls).toEqual(['change #336699CC', 'change #33669966']);
		await fireEvent.pointerUp(document, pointerAt(40));
		expect(calls.slice(2)).toEqual(['end #33669966']);
	});

	it('reports the end of a drag cut short by Escape, which closes the picker', async () => {
		const onOpenChange = vi.fn();
		const { getByRole, calls } = await openRecorded({ onOpenChange });
		const thumb = getByRole('slider', { name: 'Opacity' });
		await fireEvent.pointerDown(laidOutOpacitySlider(thumb), pointerAt(80));
		await fireEvent.keyDown(thumb, { key: 'Escape' });
		await waitFor(() =>
			expect(onOpenChange).toHaveBeenLastCalledWith(expect.objectContaining({ open: false }))
		);
		await fireEvent.pointerUp(document, pointerAt(80));
		expect(calls).toEqual(['change #336699CC', 'end #336699CC']);
	});

	it('reports one end for a drag during which other controls are used', async () => {
		const { getByRole, getAllByLabelText, calls } = await openRecorded({ swatches: ['#ff0000'] });
		const slider = laidOutOpacitySlider(getByRole('slider', { name: 'Opacity' }));
		await fireEvent.pointerDown(slider, pointerAt(80));
		await fireEvent.click(getByRole('button', { name: 'Use #ff0000' }));
		const hex = getAllByLabelText('Hex')[1] as HTMLInputElement;
		hex.value = '#22c55e';
		await fireEvent.change(hex);
		const opacity = getByRole('spinbutton', { name: 'Opacity' }) as HTMLInputElement;
		opacity.value = '0.2';
		await fireEvent.keyDown(opacity, { key: 'Enter' });
		opacity.focus();
		opacity.value = '0.6';
		opacity.blur();
		await fireEvent.pointerMove(document, pointerAt(40));
		await fireEvent.pointerUp(document, pointerAt(40));
		expect(calls).toEqual([
			'change #336699CC',
			'change #FF0000FF',
			'change #22C55EFF',
			'change #22C55E33',
			'change #22C55E99',
			'change #22C55E66',
			'end #22C55E66'
		]);
	});

	it.each([
		// Pressed at the left edge: hue 0, or no saturation at half the brightness.
		['the hue slider', 'Hue', '[data-part=channel-slider]', '#99333333'],
		['the area', 'Saturation and brightness', '[data-part=area]', '#80808033']
	])('takes the opacity being typed before a press on %s', async (_, name, part, color) => {
		const { getByRole, calls } = await openRecorded();
		const field = getByRole('spinbutton', { name: 'Opacity' }) as HTMLInputElement;
		const pressed = getByRole('slider', { name }).closest(part);
		if (!pressed) throw new Error(`the thumb is in no ${part}`);
		pressed.getBoundingClientRect = () => new DOMRect(0, 0, 100, 12);
		field.focus();
		field.value = '0.2';
		await fireEvent.pointerDown(pressed, pointerAt(0));
		await fireEvent.pointerUp(document, pointerAt(0));
		expect(calls).toEqual(['change #33669933', 'end #33669933', `change ${color}`, `end ${color}`]);
	});

	it('reports no end for a drag that ends on the colour it started from', async () => {
		const { getByRole, calls } = await openRecorded();
		const slider = laidOutOpacitySlider(getByRole('slider', { name: 'Opacity' }));
		await fireEvent.pointerDown(slider, pointerAt(80));
		await fireEvent.pointerMove(document, pointerAt(100));
		await fireEvent.pointerUp(document, pointerAt(100));
		expect(calls).toEqual(['change #336699CC', 'change #336699FF']);
	});

	it("reports no end for a form's reset, even as the focus then goes through a field", async () => {
		const form = document.body.appendChild(document.createElement('form'));
		const { getByRole, calls } = await openRecorded({}, form);
		const field = getByRole('spinbutton', { name: 'Opacity' }) as HTMLInputElement;
		field.focus();
		field.value = '0.2';
		field.blur();
		await tick();
		calls.length = 0;
		form.reset();
		await tick();
		expect(calls).toEqual(['change #336699FF']);
		field.focus();
		field.blur();
		expect(calls).toHaveLength(1);
		form.remove();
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
