/**
 * `handFocusToMachine`, used by the kit's fields whose text an Ark machine owns (`NumberInput`,
 * `PinInput`, `Combobox`, the editor kit's number field). On a server-rendered page, the user can
 * focus a field before the page's scripts have hydrated it. The machine then starts idle, and an
 * idle machine takes no typing, stepping or commit: it waits for a focus it never sees, since the
 * field already has it. Once the machine has started, the component hands it that focus.
 *
 * Fields are found by their `data-hydration-key`, as `textsTypedBeforeHydration` finds them.
 * @module
 */

/**
 * When the focused element is the field whose `data-hydration-key` is one of `keys`, hands its
 * focus to the field's machine: sends the `focusin` that Ark's machines listen for to that field,
 * or to the component's field `to` names, where the machine then moves the browser's focus itself.
 * Call it from `onMount`, once the machine has started: Ark starts it in its own `onMount`, which
 * runs first (in the machine's component, a child of the caller, or earlier in the caller's
 * script).
 *
 * It never moves the focus, and it waits for a microtask: `PinInput`'s machine moves the focus to
 * the field of each focus it takes, in a microtask, and so does it as it starts (Ark's
 * `autoFocus`). Two such moves to different fields pending at once would bounce the focus between
 * them forever.
 */
export function handFocusToMachine(keys: readonly string[], to?: string): void {
	queueMicrotask(() => {
		const focused = document.activeElement;
		if (!(focused instanceof HTMLElement)) return;
		const key = focused.dataset.hydrationKey;
		if (key === undefined || !keys.includes(key)) return;
		const target =
			to === undefined
				? focused
				: (document.querySelector(`[data-hydration-key="${to.replace(/["\\]/g, '\\$&')}"]`) ??
					focused);
		target.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
	});
}
