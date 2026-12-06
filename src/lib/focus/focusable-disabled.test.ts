/**
 * Tests of `focusableDisabled`: a control that is off is never natively disabled, is marked
 * `aria-disabled`, and stops its clicks before the handlers beyond it; a control that is on keeps
 * its clicks; and of `withFocusableDisabled`, which runs the control's own capture-phase handler
 * only while it is on.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { focusableDisabled, withFocusableDisabled } from './focusable-disabled';

/** A button inside a container, both listening for clicks, the button guarded by the helper. */
function guardedButton(disabled: boolean) {
	const attributes = focusableDisabled(disabled);
	const container = document.createElement('div');
	const button = document.createElement('button');
	container.append(button);
	document.body.append(container);
	button.addEventListener('click', attributes.onclickcapture, { capture: true });
	const onButtonClick = vi.fn();
	const onContainerClick = vi.fn();
	button.addEventListener('click', onButtonClick);
	container.addEventListener('click', onContainerClick);
	return { button, onButtonClick, onContainerClick };
}

describe('focusableDisabled', () => {
	it('marks a control that is off aria-disabled, never natively disabled', () => {
		expect(focusableDisabled(true)).toMatchObject({ disabled: false, 'aria-disabled': true });
		expect(focusableDisabled(false)).toMatchObject({ disabled: false, 'aria-disabled': undefined });
	});

	it('stops the click of a control that is off before anything else sees it', () => {
		const { button, onButtonClick, onContainerClick } = guardedButton(true);
		const click = new MouseEvent('click', { bubbles: true, cancelable: true });
		button.dispatchEvent(click);
		expect(click.defaultPrevented).toBe(true);
		expect(onButtonClick).not.toHaveBeenCalled();
		expect(onContainerClick).not.toHaveBeenCalled();
	});

	it('lets the click of a control that is on through', () => {
		const { button, onButtonClick, onContainerClick } = guardedButton(false);
		const click = new MouseEvent('click', { bubbles: true, cancelable: true });
		button.dispatchEvent(click);
		expect(click.defaultPrevented).toBe(false);
		expect(onButtonClick).toHaveBeenCalledTimes(1);
		expect(onContainerClick).toHaveBeenCalledTimes(1);
	});
});

describe('withFocusableDisabled', () => {
	it("runs the control's own capture-phase handler only while it is on", () => {
		const own = vi.fn();
		const click = new MouseEvent('click', { cancelable: true });
		withFocusableDisabled({ onclickcapture: own, title: 'Kept' }, true).onclickcapture(click);
		expect(own).not.toHaveBeenCalled();
		expect(click.defaultPrevented).toBe(true);

		const on = withFocusableDisabled({ onclickcapture: own, title: 'Kept' }, false);
		on.onclickcapture(new MouseEvent('click'));
		expect(own).toHaveBeenCalledTimes(1);
		expect(on).toMatchObject({ title: 'Kept', disabled: false, 'aria-disabled': undefined });
	});
});
