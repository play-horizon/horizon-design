/**
 * Tests of `QuietFocusReturn`: once armed, the next focus after a pointer input is given again
 * without the ring; after a keyboard input, on a text field, or unarmed or no longer listening, it is left alone.
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuietFocusReturn } from './quiet-focus-return';

/** A focus return listening on the document. */
function listening(): { focusReturn: QuietFocusReturn; stop: () => void } {
	const focusReturn = new QuietFocusReturn();
	return { focusReturn, stop: focusReturn.listen(document) };
}

/** Appends `element` to the page and spies on its `focus`. */
function placed(element: HTMLElement) {
	document.body.append(element);
	return vi.spyOn(element, 'focus');
}

const microtask = () => new Promise<void>((done) => queueMicrotask(done));

let stop = () => {};

afterEach(() => {
	stop();
	document.body.replaceChildren();
});

describe('QuietFocusReturn', () => {
	it('focuses the element again without the ring after a pointer close', async () => {
		const listener = listening();
		stop = listener.stop;
		const trigger = document.createElement('button');
		const focus = placed(trigger);
		document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		listener.focusReturn.arm();
		trigger.focus();
		await microtask();
		expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: false });
		expect(focus).toHaveBeenCalledTimes(2);
		expect(document.activeElement).toBe(trigger);
	});

	it('leaves the focus of a keyboard close alone', async () => {
		const listener = listening();
		stop = listener.stop;
		const trigger = document.createElement('button');
		const focus = placed(trigger);
		document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
		listener.focusReturn.arm();
		trigger.focus();
		await microtask();
		expect(focus).toHaveBeenCalledTimes(1);
	});

	it('leaves a text field its ring', async () => {
		const listener = listening();
		stop = listener.stop;
		const field = document.createElement('input');
		const focus = placed(field);
		document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		listener.focusReturn.arm();
		field.focus();
		await microtask();
		expect(focus).toHaveBeenCalledTimes(1);
	});

	it('acts only on the first focus after a close', async () => {
		const listener = listening();
		stop = listener.stop;
		const first = document.createElement('button');
		const second = document.createElement('button');
		placed(first);
		const secondFocus = placed(second);
		document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		listener.focusReturn.arm();
		first.focus();
		await microtask();
		second.focus();
		await microtask();
		expect(secondFocus).toHaveBeenCalledTimes(1);
	});

	it('does nothing until armed', async () => {
		const listener = listening();
		stop = listener.stop;
		const trigger = document.createElement('button');
		const focus = placed(trigger);
		document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		trigger.focus();
		await microtask();
		expect(focus).toHaveBeenCalledTimes(1);
	});

	it('hears nothing more once stopped', async () => {
		const listener = listening();
		const trigger = document.createElement('button');
		const focus = placed(trigger);
		document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		listener.focusReturn.arm();
		listener.stop();
		document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Tab' }));
		expect(listener.focusReturn.keyboard).toBe(false);
		trigger.focus();
		await microtask();
		expect(focus).toHaveBeenCalledTimes(1);
	});
});
