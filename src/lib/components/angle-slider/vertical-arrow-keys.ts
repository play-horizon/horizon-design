/**
 * The vertical arrow keys of Ark's angle slider, turned the way the ARIA slider pattern says:
 * ArrowUp raises the value and ArrowDown lowers it, where Zag (1.49) does the reverse.
 * `AngleSlider` listens with `turnVerticalArrowKeys` on its thumb, in the capture phase, so it runs
 * before Zag's own listener; remove it once Zag turns them itself.
 * @module
 */

/**
 * Stops ArrowUp and ArrowDown before Zag reads them, and sends the thumb instead the horizontal
 * arrow key that moves its value the same way (ArrowRight raises it, or ArrowLeft right to left),
 * with Shift kept: Zag then moves the value by its step, or its Shift step, and reports the change
 * as for any key. Other keys pass untouched.
 */
export function turnVerticalArrowKeys(event: KeyboardEvent): void {
	if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
	const thumb = event.currentTarget;
	if (!(thumb instanceof HTMLElement)) return;
	const raise = event.key === 'ArrowUp';
	const rightToLeft = thumb.dir === 'rtl';
	event.preventDefault();
	event.stopImmediatePropagation();
	thumb.dispatchEvent(
		new KeyboardEvent('keydown', {
			key: raise !== rightToLeft ? 'ArrowRight' : 'ArrowLeft',
			shiftKey: event.shiftKey,
			bubbles: true,
			cancelable: true
		})
	);
}
