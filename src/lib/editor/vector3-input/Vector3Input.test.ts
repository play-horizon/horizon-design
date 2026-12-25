/**
 * Tests of `Vector3Input`: each field named by its axis and written in the locale's format, typing
 * changing the bound vector as it goes and committing once on Enter or as the focus leaves, a
 * field the focus only passes through committing nothing (even a value it shows rounded), the
 * arrows stepping and the bounds applied on commit, a change that ends where it started committing nothing, mixed axes shown empty with the placeholder,
 * a letter dragged with Alt, by a tenth of a step where the format can write one,
 * the invalid state (out of range, or the field's around it, but not an empty axis's), and disabled and read-only fields.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { moveScrubber, pressScrubber, scrub } from '../../../test/scrub.js';
import InvalidField from './Vector3Input.test.svelte';
import Vector3Input, { type Vector3 } from './Vector3Input.svelte';

const labels = { x: 'X', y: 'Y', z: 'Z' };

function setup(
	props: Partial<{
		value: Vector3;
		min: number;
		max: number;
		step: number;
		formatOptions: Intl.NumberFormatOptions;
	}> = {}
) {
	const onValueChange = vi.fn();
	const onValueCommit = vi.fn();
	let bound: Vector3 = props.value ?? { x: 1, y: 2, z: 3 };
	const result = render(Vector3Input, {
		...props,
		labels,
		label: 'Position',
		// An accessor pair is how Svelte passes `bind:value`.
		get value() {
			return bound;
		},
		set value(next: Vector3) {
			bound = next;
		},
		onValueChange,
		onValueCommit
	});
	const field = (name: string) => result.getByRole('spinbutton', { name }) as HTMLInputElement;
	return { ...result, field, onValueChange, onValueCommit, bound: () => bound };
}

describe('Vector3Input', () => {
	it('names the group and each field, and writes the values', () => {
		const { getByRole, field } = setup({ value: { x: 1520.75, y: 0.1234, z: -3 } });
		expect(getByRole('group', { name: 'Position' })).toBeTruthy();
		// Three decimals at most, and no grouping of thousands.
		expect(field('X').value).toBe('1520.75');
		expect(field('Y').value).toBe('0.123');
		expect(field('Z').value).toBe('-3');
	});

	it('changes the vector while typing, and commits once on Enter', async () => {
		const user = userEvent.setup();
		const { field, onValueChange, onValueCommit, bound } = setup();
		await user.clear(field('Y'));
		await user.type(field('Y'), '4.5');
		expect(bound()).toEqual({ x: 1, y: 4.5, z: 3 });
		expect(onValueChange).toHaveBeenLastCalledWith({ x: 1, y: 4.5, z: 3 }, 'y', false);
		// The text being typed stays as typed, "4." included, while it isn't a full number.
		expect(field('Y').value).toBe('4.5');
		expect(onValueCommit).not.toHaveBeenCalled();
		await user.keyboard('{Enter}');
		expect(onValueCommit).toHaveBeenCalledTimes(1);
		expect(onValueCommit).toHaveBeenLastCalledWith({ x: 1, y: 4.5, z: 3 }, 'y');
	});

	it('commits as the focus leaves the field', async () => {
		const user = userEvent.setup();
		const { field, onValueCommit } = setup();
		await user.clear(field('Z'));
		await user.type(field('Z'), '-8');
		await user.tab();
		expect(onValueCommit).toHaveBeenLastCalledWith({ x: 1, y: 2, z: -8 }, 'z');
	});

	it('commits nothing when the focus only passes through, even over a rounded value', async () => {
		const user = userEvent.setup();
		const { field, onValueChange, onValueCommit, bound } = setup({
			value: { x: 1.23456, y: 2, z: 3 }
		});
		expect(field('X').value).toBe('1.235');
		await user.click(field('X'));
		await user.tab();
		await user.tab();
		expect(onValueChange).not.toHaveBeenCalled();
		expect(onValueCommit).not.toHaveBeenCalled();
		expect(bound()).toEqual({ x: 1.23456, y: 2, z: 3 });
	});

	it('steps with the arrows, and brings a value back into its bounds on commit', async () => {
		const user = userEvent.setup();
		const { field, bound, onValueCommit } = setup({
			value: { x: 9.5, y: 0, z: 0 },
			min: 0,
			max: 10,
			step: 0.5
		});
		await user.click(field('X'));
		await user.keyboard('{ArrowUp}');
		expect(bound().x).toBe(10);
		// Clamped at the maximum.
		await user.keyboard('{ArrowUp}');
		expect(bound().x).toBe(10);
		await user.keyboard('{ArrowDown}{ArrowDown}');
		expect(bound().x).toBe(9);
		// Ten steps with Shift, a tenth of one with Alt.
		await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
		expect(bound().x).toBe(4);
		await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
		expect(bound().x).toBe(4.05);
		await user.keyboard('{Alt>}{ArrowDown}{ArrowDown}{/Alt}{ArrowUp}{ArrowUp}');
		expect(bound().x).toBe(4.95);
		// 4.95 + 0.05 + 5 − 0.5 − 0.5.
		await user.keyboard('{Alt>}{ArrowUp}{/Alt}{Shift>}{ArrowUp}{/Shift}{ArrowDown}{ArrowDown}');
		expect(bound().x).toBe(9);

		await user.clear(field('Y'));
		await user.type(field('Y'), '-4');
		await user.tab();
		// Y came back to the 0 it started from, which commits nothing: the last commit is X's.
		expect(onValueCommit).toHaveBeenLastCalledWith({ x: 9, y: 0, z: 0 }, 'x');
		expect(field('Y').value).toBe('0');
		await user.clear(field('Z'));
		await user.type(field('Z'), '40');
		await user.tab();
		expect(onValueCommit).toHaveBeenLastCalledWith({ x: 9, y: 0, z: 10 }, 'z');
	});

	it('commits nothing for a number brought back only as it is committed, and reports it', async () => {
		const user = userEvent.setup();
		const { field, getByText, onValueCommit, bound } = setup({
			value: { x: 10, y: 1.23456, z: 3 },
			max: 10
		});
		// Over the range, brought back to 10.
		await user.clear(field('X'));
		await user.type(field('X'), '40{Enter}');
		expect(bound().x).toBe(10);
		// Written 1.235, let go of by the letter.
		await user.clear(field('Y'));
		await user.type(field('Y'), '1.2350');
		await fireEvent.mouseDown(getByText('Y'), { button: 0 });
		await fireEvent.mouseUp(document);
		expect(bound().y).toBe(1.23456);
		// Left empty.
		await user.clear(field('Z'));
		await user.type(field('Z'), '7');
		await user.clear(field('Z'));
		await user.tab();
		expect(bound().z).toBe(3);
		expect(onValueCommit).not.toHaveBeenCalled();
	});

	it('writes a number that rounds to −0 as 0, and commits nothing once it is back there', async () => {
		const { field, getByText, onValueChange, onValueCommit } = setup({
			value: { x: 1, y: 2, z: -3.7e-9 }
		});
		expect(field('Z').value).toBe('0');
		await scrub(getByText('Z'), [-1, 1]);
		expect(onValueChange).toHaveBeenLastCalledWith({ x: 1, y: 2, z: -3.7e-9 }, 'z', true);
		expect(onValueCommit).not.toHaveBeenCalled();
	});

	it('commits the first number typed again once the value changed meanwhile', async () => {
		const user = userEvent.setup();
		const onValueCommit = vi.fn();
		const { getByRole, rerender } = render(Vector3Input, {
			value: { x: 5, y: 0, z: 0 },
			labels,
			onValueCommit
		});
		const x = getByRole('spinbutton', { name: 'X' });
		await user.clear(x);
		await user.type(x, '6');
		await rerender({ value: { x: 8, y: 0, z: 0 } });
		await user.clear(x);
		await user.type(x, '5');
		await user.tab();
		expect(onValueCommit).toHaveBeenCalledExactlyOnceWith({ x: 5, y: 0, z: 0 }, 'x');
	});

	it('commits nothing for a change that ends on the text it started from', async () => {
		const user = userEvent.setup();
		const { field, getByText, onValueCommit, bound } = setup({ value: { x: 1.23456, y: 2, z: 3 } });
		await user.clear(field('X'));
		await user.type(field('X'), '1.235{Enter}');
		await scrub(getByText('X'), [2, -2]);
		expect(onValueCommit).not.toHaveBeenCalled();
		// The value it started from, not the text's.
		expect(bound()).toEqual({ x: 1.23456, y: 2, z: 3 });
		// From the text left, a change is committed again.
		await scrub(getByText('X'), 2);
		expect(onValueCommit).toHaveBeenCalledExactlyOnceWith({ x: 1.435, y: 2, z: 3 }, 'x');
	});

	it.each([
		['Escape', () => fireEvent.keyDown(document.body, { key: 'Escape' })],
		// What Escape does while the pointer is locked.
		['the browser unlocking the pointer', () => fireEvent(document, new Event('pointerlockchange'))]
	])('gives a scrub up on %s, and scrubs nothing more until let go', async (_, giveUp) => {
		const { field, getByText, onValueChange, onValueCommit, bound } = setup();
		await pressScrubber(getByText('X'));
		await moveScrubber(2);
		expect(field('X').value).toBe('1.2');
		await giveUp();
		expect(field('X').value).toBe('1');
		expect(bound()).toEqual({ x: 1, y: 2, z: 3 });
		expect(onValueChange).toHaveBeenLastCalledWith({ x: 1, y: 2, z: 3 }, 'x', true);
		await moveScrubber(3);
		await fireEvent.mouseUp(document);
		expect(field('X').value).toBe('1');
		expect(onValueChange).toHaveBeenCalledTimes(3);
		expect(onValueCommit).not.toHaveBeenCalled();
		// The next one scrubs again.
		await scrub(getByText('X'), 1);
		expect(onValueCommit).toHaveBeenCalledExactlyOnceWith({ x: 1.1, y: 2, z: 3 }, 'x');
	});

	it('gives a scrub up to the value it started from in an app that snaps what it writes', async () => {
		const x = { current: 1 };
		const onValueChange = vi.fn((next: Vector3) => {
			x.current = Math.round(next.x * 2) / 2;
			void rerender({ value: { ...next, x: x.current } });
		});
		const { getByText, rerender } = render(Vector3Input, {
			value: { x: 1, y: 2, z: 3 },
			labels,
			onValueChange
		});
		await pressScrubber(getByText('X'));
		await moveScrubber(6);
		expect(x.current).toBe(1.5);
		await fireEvent.keyDown(document.body, { key: 'Escape' });
		expect(onValueChange).toHaveBeenLastCalledWith({ x: 1, y: 2, z: 3 }, 'x', true);
	});

	it.each([
		['another value set meanwhile', 9, 9],
		['the value it started from, though the app writes the ones on the way late', 1.1, 1]
	])('gives a scrub up to %s', async (_, set, back) => {
		const onValueChange = vi.fn();
		const { getByRole, getByText, rerender } = render(Vector3Input, {
			value: { x: 1, y: 2, z: 3 },
			labels,
			onValueChange
		});
		await pressScrubber(getByText('X'));
		await moveScrubber(3);
		await rerender({ value: { x: set, y: 2, z: 3 } });
		await fireEvent.keyDown(document.body, { key: 'Escape' });
		await fireEvent.mouseUp(document);
		expect(onValueChange).toHaveBeenLastCalledWith({ x: back, y: 2, z: 3 }, 'x', true);
		expect((getByRole('spinbutton', { name: 'X' }) as HTMLInputElement).value).toBe(String(back));
	});

	it('changes nothing while the text is no number yet', async () => {
		const user = userEvent.setup();
		const { field, onValueChange, bound } = setup();
		await user.clear(field('X'));
		await user.type(field('X'), '-');
		expect(onValueChange).not.toHaveBeenCalled();
		expect(bound()).toEqual({ x: 1, y: 2, z: 3 });
		expect(field('X').value).toBe('-');
	});

	it('shows a mixed axis empty, with its placeholder, until it is typed in', async () => {
		const user = userEvent.setup();
		const onValueCommit = vi.fn();
		const { getByRole } = render(Vector3Input, {
			value: { x: 1, y: 2, z: 3 },
			labels,
			mixed: { y: true },
			mixedText: 'Mixed',
			onValueCommit
		});
		const y = getByRole('spinbutton', { name: 'Y' }) as HTMLInputElement;
		expect(y.value).toBe('');
		expect(y.placeholder).toBe('Mixed');
		expect((getByRole('spinbutton', { name: 'X' }) as HTMLInputElement).placeholder).toBe('');
		// Passing through commits nothing.
		await user.click(y);
		await user.tab();
		expect(onValueCommit).not.toHaveBeenCalled();
		await user.type(y, '7');
		await user.keyboard('{Enter}');
		expect(onValueCommit).toHaveBeenLastCalledWith({ x: 1, y: 7, z: 3 }, 'y');
	});

	it('looks invalid when out of range, but not while empty', async () => {
		const user = userEvent.setup();
		const { field } = setup({ value: { x: 7, y: 2, z: 3 }, min: 1, max: 5 });
		expect(field('X').getAttribute('aria-invalid')).toBe('true');
		expect(field('Y').getAttribute('aria-invalid')).toBeNull();
		await user.clear(field('Y'));
		expect(field('Y').getAttribute('aria-invalid')).toBeNull();
	});

	it('is invalid inside an invalid field, an empty axis too', () => {
		const { getByRole } = render(InvalidField);
		for (const name of ['X', 'Y', 'Z']) {
			expect(getByRole('spinbutton', { name }).getAttribute('aria-invalid')).toBe('true');
		}
	});

	it('turns every field off when disabled, and keeps them read-only when asked', async () => {
		const disabled = render(Vector3Input, { labels, disabled: true });
		for (const name of ['X', 'Y', 'Z']) {
			expect((disabled.getByRole('spinbutton', { name }) as HTMLInputElement).disabled).toBe(true);
		}
		disabled.unmount();
		const readOnly = render(Vector3Input, { labels, readOnly: true });
		const x = readOnly.getByRole('spinbutton', { name: 'X' }) as HTMLInputElement;
		expect(x.readOnly).toBe(true);
	});

	it('focuses the text on a press on the frame', async () => {
		const { container, field } = setup();
		const frames = container.querySelectorAll('[data-field-frame]');
		expect(frames).toHaveLength(3);
		await fireEvent.pointerDown(frames[2]);
		expect(document.activeElement).toBe(field('Z'));
	});

	it.each([
		[0.5, 0.1, { maximumFractionDigits: 2 }, 2, 0.52],
		[0.5, 0.1, { maximumFractionDigits: 1 }, 2, 0.7],
		[0.5, 0.5, { maximumFractionDigits: 2 }, 2, 0.6],
		[0.5, 0.5, { maximumFractionDigits: 1 }, 2, 1.5],
		[0.5, 0.1, { style: 'percent' }, 2, 0.52],
		[0.5, 0.01, { style: 'percent' }, 2, 0.52],
		[0.5, 0.1, { maximumSignificantDigits: 4 }, 2, 0.52],
		[500, 0.1, { maximumSignificantDigits: 4 }, 2, 500.2],
		[-123, 1, { maximumSignificantDigits: 3 }, 2, -121],
		[-100, 1, { maximumSignificantDigits: 3 }, -2, -102]
	] as const)(
		'drags %d with Alt by a tenth of %d where %o can write it, else by a whole step',
		async (from, step, formatOptions, moves, to) => {
			const { getByText, onValueCommit } = setup({
				value: { x: from, y: 0, z: 0 },
				step,
				formatOptions
			});
			await scrub(getByText('X'), moves, { altKey: true });
			expect(onValueCommit).toHaveBeenCalledExactlyOnceWith({ x: to, y: 0, z: 0 }, 'x');
		}
	);
});
