/**
 * Tests of `CurveEditor`: the curve drawn through its points, flat beyond them; each point a named 2D slider announcing its place and value, moved by
 * the keyboard (and committed when it moves) within its neighbours and the range, the selected point following
 * the focus, its place and value typed in, a point added on the curve in the widest gap and
 * removed (by button or Delete, which gives the focus to the point then selected), the selection
 * bound, the bounds on the number of points, a disabled editor, and the names its icon-only buttons
 * require. Expected values worked out by hand.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { tick, type ComponentProps } from 'svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import CurveEditor from './CurveEditor.svelte';
import type { CurvePoint } from './curve';

const labels = {
	curve: 'Size over life',
	point: (index: number) => `Point ${index + 1}`,
	pointValue: (at: number, value: number) => `${Math.round(at * 100)} percent, ${value}`,
	pointRoleDescription: '2D slider',
	at: 'Position',
	value: 'Value',
	add: 'Add a point',
	remove: 'Remove the point'
};

const twoPoints: CurvePoint[] = [
	{ at: 0.25, value: 2 },
	{ at: 0.75, value: 4 }
];

function setup(
	points: CurvePoint[],
	props: { minPoints?: number; maxPoints?: number; disabled?: boolean } = {}
) {
	const onValueCommit = vi.fn();
	let bound = points;
	const result = render(CurveEditor, {
		labels,
		min: 0,
		max: 10,
		...props,
		// An accessor pair is how Svelte passes `bind:value`.
		get value() {
			return bound;
		},
		set value(next: CurvePoint[]) {
			bound = next;
		},
		onValueCommit
	});
	const point = (index: number) => result.getByRole('slider', { name: `Point ${index + 1}` });
	return { ...result, point, onValueCommit, bound: () => bound };
}

describe('CurveEditor', () => {
	it.each([
		{ points: [], min: 0, max: 1, drawn: undefined },
		{ points: [{ at: 0.4, value: 0.7 }], min: 0, max: 1, drawn: 'M0 30L40 30L100 30' },
		{
			points: [
				{ at: 0.1, value: -20 },
				{ at: 0.5, value: 40 },
				{ at: 0.9, value: 0 }
			],
			min: -20,
			max: 60,
			drawn: 'M0 100L10 100L50 25L90 75L100 75'
		}
	])('draws $points.length points from $min to $max', ({ points, min, max, drawn }) => {
		const { container } = render(CurveEditor, { labels, value: points, min, max });
		const line = container.querySelector('[data-slot=curve-editor-line]');
		expect(line?.getAttribute('d')).toBe(drawn);
	});

	it('names each point and announces its place and value', () => {
		const { point, getByRole } = setup(twoPoints);
		expect(getByRole('group', { name: 'Size over life' })).toBeTruthy();
		expect(point(0).getAttribute('aria-roledescription')).toBe('2D slider');
		expect(point(0).getAttribute('aria-valuetext')).toBe('25 percent, 2');
		expect(point(1).getAttribute('aria-valuenow')).toBe('4');
	});

	it('moves a point with the arrows, and commits each move', async () => {
		const { point, onValueCommit } = setup(twoPoints);
		await fireEvent.keyDown(point(0), { key: 'ArrowRight' });
		expect(onValueCommit).toHaveBeenLastCalledWith([{ at: 0.26, value: 2 }, twoPoints[1]]);
		// A hundredth of the range from 0 to 10, ten of them with Shift.
		await fireEvent.keyDown(point(0), { key: 'ArrowUp', shiftKey: true });
		expect(onValueCommit).toHaveBeenLastCalledWith([{ at: 0.26, value: 3 }, twoPoints[1]]);
	});

	it('moves a point along the line with Page Up, Page Down, Home and End', async () => {
		const { point, onValueCommit, bound } = setup(twoPoints);
		await fireEvent.keyDown(point(1), { key: 'PageUp' });
		expect(bound()[1].at).toBeCloseTo(0.85, 12);
		await fireEvent.keyDown(point(1), { key: 'PageDown' });
		expect(bound()[1].at).toBeCloseTo(0.75, 12);
		await fireEvent.keyDown(point(1), { key: 'End' });
		expect(bound()[1]).toEqual({ at: 1, value: 4 });
		// 1 % after the first point, at 25 %.
		await fireEvent.keyDown(point(1), { key: 'Home' });
		expect(bound()[1]).toEqual({ at: 0.26, value: 4 });
		expect(onValueCommit).toHaveBeenCalledTimes(4);
	});

	it('commits nothing for a key that moves nothing', async () => {
		const { point, onValueCommit } = setup([{ at: 0, value: 10 }, twoPoints[1]]);
		for (const key of ['Home', 'ArrowLeft', 'ArrowUp']) await fireEvent.keyDown(point(0), { key });
		expect(onValueCommit).not.toHaveBeenCalled();
	});

	it('keeps a point short of its neighbour and inside the range', async () => {
		const { point, onValueCommit } = setup([
			{ at: 0.25, value: 9.5 },
			{ at: 0.3, value: 4 }
		]);
		await fireEvent.keyDown(point(0), { key: 'ArrowRight', shiftKey: true });
		await fireEvent.keyDown(point(0), { key: 'ArrowUp', shiftKey: true });
		const [moved] = onValueCommit.mock.lastCall![0];
		expect(moved.at).toBeCloseTo(0.29, 12);
		expect(moved.value).toBe(10);
	});

	it("types the selected point's place and value", async () => {
		const user = userEvent.setup();
		const { point, getByRole, onValueCommit } = setup(twoPoints);
		point(1).focus();
		await tick();
		const value = getByRole('spinbutton', { name: 'Value' }) as HTMLInputElement;
		expect(value.value).toBe('4');
		await user.clear(value);
		await user.type(value, '7.5');
		await user.keyboard('{Enter}');
		expect(onValueCommit).toHaveBeenLastCalledWith([twoPoints[0], { at: 0.75, value: 7.5 }]);
		const at = getByRole('spinbutton', { name: 'Position' });
		await user.clear(at);
		await user.type(at, '90%');
		await user.keyboard('{Enter}');
		expect(onValueCommit.mock.lastCall![0][1].at).toBeCloseTo(0.9, 12);
	});

	it('adds a point on the curve in the widest gap, and selects it', async () => {
		const { getByRole, onValueCommit, point } = setup(twoPoints);
		await fireEvent.click(getByRole('button', { name: 'Add a point' }));
		// Halfway between 25 % (2) and 75 % (4).
		expect(onValueCommit).toHaveBeenLastCalledWith([
			twoPoints[0],
			{ at: 0.5, value: 3 },
			twoPoints[1]
		]);
		expect(point(1).hasAttribute('data-selected')).toBe(true);
	});

	it('binds the selected point, kept by an editor made anew', async () => {
		let selected = 1;
		const props = {
			labels,
			min: 0,
			max: 10,
			value: twoPoints,
			get selected() {
				return selected;
			},
			set selected(next: number) {
				selected = next;
			}
		};
		const isSelected = (name: string) =>
			screen.getByRole('slider', { name }).hasAttribute('data-selected');
		const { unmount } = render(CurveEditor, props);
		expect(isSelected('Point 2')).toBe(true);
		await fireEvent.focus(screen.getByRole('slider', { name: 'Point 1' }));
		expect(selected).toBe(0);
		await fireEvent.focus(screen.getByRole('slider', { name: 'Point 2' }));
		unmount();
		render(CurveEditor, props);
		expect(isSelected('Point 1')).toBe(false);
		expect(isSelected('Point 2')).toBe(true);
	});

	it.each([
		{ selected: 5, nearest: 1 },
		{ selected: -1, nearest: 0 }
	])('selects the nearest point for the index $selected', async ({ selected, nearest }) => {
		const onValueCommit = vi.fn();
		render(CurveEditor, {
			labels,
			min: 0,
			max: 10,
			value: twoPoints,
			selected,
			onValueCommit
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Remove the point' }));
		expect(onValueCommit).toHaveBeenCalledExactlyOnceWith([twoPoints[1 - nearest]]);
	});

	it.each([
		{ action: 'Add a point', before: 0, after: 1, takes: 'between the two, in the widest gap' },
		{ action: 'Remove the point', before: 0, after: 0, takes: 'the one after it takes its place' },
		{ action: 'Remove the point', before: 1, after: 0, takes: 'the one before it is the last' }
	])('binds the point "$action" selects: $takes', async ({ action, before, after }) => {
		let selected = before;
		render(CurveEditor, {
			labels,
			min: 0,
			max: 10,
			value: twoPoints,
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

	it('removes the selected point by button or Delete, down to the fewest points', async () => {
		const three = [...twoPoints, { at: 1, value: 0 }];
		const { getByRole, point, onValueCommit, bound, rerender } = setup(three, { minPoints: 2 });
		await fireEvent.keyDown(point(2), { key: 'Delete' });
		expect(onValueCommit).toHaveBeenLastCalledWith(twoPoints);
		// The app's value, given back.
		await rerender({ value: bound() });
		const remove = getByRole('button', { name: 'Remove the point' });
		expect(remove.getAttribute('aria-disabled')).toBe('true');
		await fireEvent.keyDown(point(0), { key: 'Delete' });
		expect(bound()).toHaveLength(2);
	});

	it('gives the focus to the point then selected once Delete removes the focused one', async () => {
		const three = [...twoPoints, { at: 1, value: 0 }];
		const { getAllByRole, getByRole, queryAllByRole } = render(CurveEditor, {
			labels,
			min: 0,
			max: 10,
			minPoints: 0,
			value: three
		});
		const user = userEvent.setup();
		getByRole('slider', { name: 'Point 2' }).focus();
		await user.keyboard('{Delete}');
		expect(getAllByRole('slider')).toHaveLength(2);
		// The one after it takes its place, and its name; removed as the last, it gives way to the first.
		expect(document.activeElement).toBe(getByRole('slider', { name: 'Point 2' }));
		await user.keyboard('{Delete}');
		expect(document.activeElement).toBe(getByRole('slider', { name: 'Point 1' }));
		await user.keyboard('{Delete}');
		expect(queryAllByRole('slider')).toHaveLength(0);
		expect(document.activeElement).toBe(getByRole('button', { name: 'Add a point' }));
	});

	it('adds no point past the most points', () => {
		const { getByRole } = setup(twoPoints, { maxPoints: 2 });
		expect(getByRole('button', { name: 'Add a point' }).getAttribute('aria-disabled')).toBe('true');
	});

	it('moves and removes nothing when disabled', async () => {
		const { point, onValueCommit, getByRole } = setup(twoPoints, { disabled: true });
		expect(point(0).getAttribute('aria-disabled')).toBe('true');
		await fireEvent.keyDown(point(0), { key: 'ArrowRight' });
		await fireEvent.keyDown(point(1), { key: 'Delete' });
		expect(onValueCommit).not.toHaveBeenCalled();
		expect((getByRole('spinbutton', { name: 'Value' }) as HTMLInputElement).disabled).toBe(true);
	});

	it('starts an empty curve with a point halfway along and halfway up the range', async () => {
		const { getByRole, onValueCommit } = setup([], { minPoints: 0 });
		await fireEvent.click(getByRole('button', { name: 'Add a point' }));
		// The range is 0 to 10.
		expect(onValueCommit).toHaveBeenLastCalledWith([{ at: 0.5, value: 5 }]);
	});

	it('requires the names of its icon-only buttons', () => {
		const { add, ...withoutAdd } = labels;
		const { remove, ...withoutRemove } = labels;
		// @ts-expect-error the add button's name, its tooltip, is required.
		const noAdd: ComponentProps<typeof CurveEditor> = { min: 0, max: 1, labels: withoutAdd };
		// @ts-expect-error the remove button's name, its tooltip, is required.
		const noRemove: ComponentProps<typeof CurveEditor> = { min: 0, max: 1, labels: withoutRemove };
		expect([add, remove]).toEqual(['Add a point', 'Remove the point']);
		expect([noAdd.labels.remove, noRemove.labels.add]).toEqual(['Remove the point', 'Add a point']);
	});
});
