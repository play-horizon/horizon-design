/**
 * Tests of `GradientEditor`: each stop a named thumb announcing its point, moved by the arrows
 * and never past its neighbour, the selected stop following the focus, its point typed in, a stop
 * added in the widest gap in the gradient's colour there and removed (by button or Delete, which
 * gives the focus to the stop then selected), the selected stop's colour typed as hex and committed
 * once, the selection bound, the bounds on the number of stops, a disabled editor, and the names its icon-only buttons
 * require. Expected values worked out by hand.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { tick, type ComponentProps } from 'svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import GradientEditor from './GradientEditor.svelte';
import type { GradientStop } from './gradient';

const labels = {
	gradient: 'Colour over life',
	stop: (index: number) => `Stop ${index + 1}`,
	stopValue: (at: number) => `${Math.round(at * 100)} percent`,
	position: 'Position',
	add: 'Add a stop',
	remove: 'Remove the stop',
	color: {
		trigger: 'Choose a colour',
		area: 'Area',
		areaRoleDescription: '2D slider',
		areaValue: () => '',
		hue: 'Hue',
		hueValue: () => '',
		alpha: 'Opacity',
		alphaValue: () => '',
		hex: 'Hex',
		swatch: (color: string) => color,
		formats: 'Values',
		format: (format: string) => format,
		copy: (value: string) => value
	}
};

const red = { r: 1, g: 0, b: 0, a: 1 };
const clearBlue = { r: 0, g: 0, b: 1, a: 0 };

function setup(
	stops: GradientStop[],
	props: { minStops?: number; maxStops?: number; disabled?: boolean } = {}
) {
	const onValueChange = vi.fn();
	const onValueCommit = vi.fn();
	let bound = stops;
	const result = render(GradientEditor, {
		labels,
		...props,
		// An accessor pair is how Svelte passes `bind:value`.
		get value() {
			return bound;
		},
		set value(next: GradientStop[]) {
			bound = next;
		},
		onValueChange,
		onValueCommit
	});
	const stop = (index: number) => result.getByRole('slider', { name: `Stop ${index + 1}` });
	return { ...result, stop, onValueChange, onValueCommit, bound: () => bound };
}

const twoStops: GradientStop[] = [
	{ at: 0.25, color: red },
	{ at: 0.75, color: clearBlue }
];

describe('GradientEditor', () => {
	it('names each stop and announces its point', () => {
		const { stop, getByRole } = setup(twoStops);
		expect(getByRole('group', { name: 'Colour over life' })).toBeTruthy();
		expect(stop(0).getAttribute('aria-valuetext')).toBe('25 percent');
		expect(stop(1).getAttribute('aria-valuetext')).toBe('75 percent');
	});

	it('moves a stop with the arrows, never past its neighbour', async () => {
		const { stop, bound, onValueChange } = setup([
			{ at: 0.25, color: red },
			{ at: 0.27, color: clearBlue }
		]);
		stop(0).focus();
		await fireEvent.keyDown(stop(0), { key: 'ArrowRight' });
		expect(bound().map((s) => s.at)).toEqual([0.26, 0.27]);
		expect(onValueChange).toHaveBeenLastCalledWith([
			{ at: 0.26, color: red },
			{ at: 0.27, color: clearBlue }
		]);
		// 1 % from its neighbour, it stays.
		await fireEvent.keyDown(stop(0), { key: 'ArrowRight' });
		expect(bound().map((s) => s.at)).toEqual([0.26, 0.27]);
	});

	it("edits the focused stop's point in percent", async () => {
		const user = userEvent.setup();
		const { stop, getByRole, onValueCommit } = setup(twoStops);
		stop(1).focus();
		await tick();
		const position = getByRole('spinbutton', { name: 'Position' }) as HTMLInputElement;
		expect(position.value).toBe('75%');
		await user.clear(position);
		await user.type(position, '60%');
		await user.keyboard('{Enter}');
		expect(onValueCommit).toHaveBeenLastCalledWith([
			{ at: 0.25, color: red },
			{ at: 0.6, color: clearBlue }
		]);
	});

	it('keeps a typed point between its neighbours', async () => {
		const user = userEvent.setup();
		const { stop, getByRole, onValueCommit } = setup(twoStops);
		stop(1).focus();
		await tick();
		const position = getByRole('spinbutton', { name: 'Position' });
		await user.clear(position);
		await user.type(position, '10%');
		await user.keyboard('{Enter}');
		// 1 % past the first stop, at 25 %.
		expect(onValueCommit.mock.lastCall![0][1].at).toBeCloseTo(0.26, 12);
	});

	it("commits each stop's typed colour, once", async () => {
		const { stop, getByRole, onValueCommit, rerender, bound } = setup(twoStops);
		const typeGreen = async () => {
			const hex = getByRole('textbox', { name: /^Stop [12] Hex$/ }) as HTMLInputElement;
			hex.value = '#00ff00';
			await fireEvent.change(hex);
		};
		await typeGreen();
		const green = { r: 0, g: 1, b: 0, a: 1 };
		expect(onValueCommit.mock.calls).toEqual([
			[
				[
					{ at: 0.25, color: green },
					{ at: 0.75, color: clearBlue }
				]
			]
		]);
		// The app's value, given back.
		await rerender({ value: bound() });

		// The second stop takes the first one's colour: a change of its own, committed too.
		stop(1).focus();
		await tick();
		await typeGreen();
		expect(onValueCommit).toHaveBeenCalledTimes(2);
		expect(onValueCommit).toHaveBeenLastCalledWith([
			{ at: 0.25, color: green },
			{ at: 0.75, color: green }
		]);
	});

	it('commits nothing for a typed colour that is the current one', async () => {
		const { getByRole, onValueChange, onValueCommit } = setup(twoStops);
		const hex = getByRole('textbox', { name: /^Stop [12] Hex$/ }) as HTMLInputElement;
		hex.value = 'f00';
		await fireEvent.change(hex);
		expect(onValueChange).not.toHaveBeenCalled();
		expect(onValueCommit).not.toHaveBeenCalled();
	});

	it("adds a stop in the widest gap, in the gradient's colour there, and selects it", async () => {
		const { getByRole, onValueCommit, stop } = setup(twoStops);
		await fireEvent.click(getByRole('button', { name: 'Add a stop' }));
		// The gap from 25 % to 75 %; halfway between red and clear blue.
		expect(onValueCommit).toHaveBeenLastCalledWith([
			{ at: 0.25, color: red },
			{ at: 0.5, color: { r: 0.5, g: 0, b: 0.5, a: 0.5 } },
			{ at: 0.75, color: clearBlue }
		]);
		expect(stop(1).closest('[data-slot=gradient-editor-stop]')?.hasAttribute('data-selected')).toBe(
			true
		);
	});

	it('binds the selected stop, kept by an editor made anew', async () => {
		let selected = 1;
		const props = {
			labels,
			value: twoStops,
			get selected() {
				return selected;
			},
			set selected(next: number) {
				selected = next;
			}
		};
		const isSelected = (name: string) =>
			screen
				.getByRole('slider', { name })
				.closest('[data-slot=gradient-editor-stop]')
				?.hasAttribute('data-selected');
		const { unmount } = render(GradientEditor, props);
		expect(isSelected('Stop 2')).toBe(true);
		await fireEvent.focus(screen.getByRole('slider', { name: 'Stop 1' }));
		expect(selected).toBe(0);
		await fireEvent.focus(screen.getByRole('slider', { name: 'Stop 2' }));
		unmount();
		render(GradientEditor, props);
		expect(isSelected('Stop 1')).toBe(false);
		expect(isSelected('Stop 2')).toBe(true);
	});

	it.each([
		{ selected: 5, nearest: 1 },
		{ selected: -1, nearest: 0 }
	])('selects the nearest stop for the index $selected', async ({ selected, nearest }) => {
		const onValueCommit = vi.fn();
		render(GradientEditor, {
			labels,
			value: twoStops,
			selected,
			onValueCommit
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Remove the stop' }));
		expect(onValueCommit).toHaveBeenCalledExactlyOnceWith([twoStops[1 - nearest]]);
	});

	it.each([
		{ action: 'Add a stop', before: 0, after: 1, takes: 'between the two, in the widest gap' },
		{ action: 'Remove the stop', before: 0, after: 0, takes: 'the one after it takes its place' },
		{ action: 'Remove the stop', before: 1, after: 0, takes: 'the one before it is the last' }
	])('binds the stop "$action" selects: $takes', async ({ action, before, after }) => {
		let selected = before;
		render(GradientEditor, {
			labels,
			value: twoStops,
			get selected() {
				return selected;
			},
			set selected(next: number) {
				selected = next;
			}
		});
		await fireEvent.click(screen.getByRole('button', { name: action }));
		expect(selected).toBe(after);
	});

	it('removes the selected stop by button or Delete, down to the fewest stops', async () => {
		const three: GradientStop[] = [...twoStops, { at: 1, color: red }];
		const { getByRole, stop, onValueCommit, bound, rerender } = setup(three, { minStops: 2 });
		stop(2).focus();
		await fireEvent.keyDown(stop(2), { key: 'Delete' });
		expect(onValueCommit).toHaveBeenLastCalledWith(twoStops);
		expect(bound()).toHaveLength(2);
		// The app's value, given back.
		await rerender({ value: bound() });
		const remove = getByRole('button', { name: 'Remove the stop' }) as HTMLButtonElement;
		expect(remove.getAttribute('aria-disabled') ?? String(remove.disabled)).toBe('true');
		await fireEvent.keyDown(stop(0), { key: 'Delete' });
		expect(bound()).toHaveLength(2);
	});

	it('gives the focus to the stop then selected once Delete removes the focused one', async () => {
		const three: GradientStop[] = [...twoStops, { at: 1, color: red }];
		const { getAllByRole, getByRole, queryAllByRole } = render(GradientEditor, {
			labels,
			minStops: 0,
			value: three
		});
		const user = userEvent.setup();
		getByRole('slider', { name: 'Stop 2' }).focus();
		await user.keyboard('{Delete}');
		expect(getAllByRole('slider')).toHaveLength(2);
		// The one after it takes its place, and its name; removed as the last, it gives way to the first.
		expect(document.activeElement).toBe(getByRole('slider', { name: 'Stop 2' }));
		await user.keyboard('{Delete}');
		expect(document.activeElement).toBe(getByRole('slider', { name: 'Stop 1' }));
		await user.keyboard('{Delete}');
		expect(queryAllByRole('slider')).toHaveLength(0);
		expect(document.activeElement).toBe(getByRole('button', { name: 'Add a stop' }));
	});

	it('adds no stop past the most stops', () => {
		const { getByRole } = setup(twoStops, { maxStops: 2 });
		const add = getByRole('button', { name: 'Add a stop' }) as HTMLButtonElement;
		expect(add.getAttribute('aria-disabled') ?? String(add.disabled)).toBe('true');
	});

	it('turns every control off when disabled, and removes nothing', async () => {
		const { stop, getByRole, onValueCommit } = setup(twoStops, { disabled: true });
		expect(stop(0).getAttribute('aria-disabled')).toBe('true');
		await fireEvent.keyDown(stop(1), { key: 'Delete' });
		expect(onValueCommit).not.toHaveBeenCalled();
		expect((getByRole('spinbutton', { name: 'Position' }) as HTMLInputElement).disabled).toBe(true);
	});

	it('starts an empty gradient with an opaque white stop halfway along', async () => {
		const { getByRole, onValueCommit } = setup([], { minStops: 0 });
		await fireEvent.click(getByRole('button', { name: 'Add a stop' }));
		expect(onValueCommit).toHaveBeenLastCalledWith([
			{ at: 0.5, color: { r: 1, g: 1, b: 1, a: 1 } }
		]);
	});

	it('requires the names of its icon-only buttons', () => {
		const { add, ...withoutAdd } = labels;
		const { remove, ...withoutRemove } = labels;
		// @ts-expect-error the add button's name, its tooltip, is required.
		const noAdd: ComponentProps<typeof GradientEditor> = { labels: withoutAdd };
		// @ts-expect-error the remove button's name, its tooltip, is required.
		const noRemove: ComponentProps<typeof GradientEditor> = { labels: withoutRemove };
		expect([add, remove]).toEqual(['Add a stop', 'Remove the stop']);
		expect([noAdd.labels.remove, noRemove.labels.add]).toEqual(['Remove the stop', 'Add a stop']);
	});
});
