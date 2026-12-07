/**
 * Tests of `focusInputOnFramePress`: a press on a field's frame itself focuses its input and keeps
 * the press from moving the focus elsewhere; a press inside the frame, or on a frame whose input is
 * disabled, is left alone.
 * @module
 */
import { afterEach, describe, expect, it } from 'vitest';
import { focusInputOnFramePress } from './frame-press';

afterEach(() => document.body.replaceChildren());

/** A frame holding an input and a button, listening as `Input` and `NumberInput` do. */
function frameWithInput(): {
	frame: HTMLDivElement;
	input: HTMLInputElement;
	button: HTMLButtonElement;
} {
	const frame = document.createElement('div');
	const input = document.createElement('input');
	const button = document.createElement('button');
	frame.append(input, button);
	frame.addEventListener('pointerdown', focusInputOnFramePress);
	document.body.append(frame);
	return { frame, input, button };
}

/** Presses `target`, returning whether the press's default (the focus change) was cancelled. */
function press(target: Element): boolean {
	const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
	target.dispatchEvent(event);
	return event.defaultPrevented;
}

describe('focusInputOnFramePress', () => {
	it('focuses the input of a frame pressed on itself, cancelling the press', () => {
		const { frame, input } = frameWithInput();
		expect(press(frame)).toBe(true);
		expect(document.activeElement).toBe(input);
	});

	it('leaves a press on the input or a control inside the frame alone', () => {
		const { input, button } = frameWithInput();
		expect(press(button)).toBe(false);
		expect(press(input)).toBe(false);
		expect(document.activeElement).not.toBe(input);
	});

	it('leaves a frame whose input is disabled alone', () => {
		const { frame, input } = frameWithInput();
		input.disabled = true;
		expect(press(frame)).toBe(false);
		expect(document.activeElement).not.toBe(input);
	});
});
