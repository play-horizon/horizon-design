/**
 * `textsTypedBeforeHydration`, used by the kit's fields whose text an Ark machine owns
 * (`NumberInput`, `PinInput`, `Combobox`, `ColorPicker`'s hex field, the editor kit's number
 * field). On a server-rendered page, the
 * user can type into a field before the page's scripts have hydrated it; hydration then writes the
 * machine's value into the field, which erases the text. While a component's script starts during
 * hydration, its server-rendered fields are already in the document, so it reads what was typed
 * there and starts its machine from it: hydration then writes that text back.
 *
 * A field is found by its `data-hydration-key`, which the component builds from `$props.id()`: the
 * same on the server and during hydration, and new on every mount in the browser, so a component
 * mounted later never finds another one's field (such as the one it replaces, still in the
 * document while it starts).
 * @module
 */

/**
 * The texts of the fields whose `data-hydration-key` is each of `keys` (`<input>` or `<textarea>`
 * elements), in order, when the user changed any of them from what the server rendered;
 * `undefined` when none was changed, on the server, and outside hydration, where the fields don't
 * exist yet.
 */
export function textsTypedBeforeHydration(keys: readonly string[]): string[] | undefined {
	if (typeof document === 'undefined') return undefined;
	const texts: string[] = [];
	let changed = false;
	for (const key of keys) {
		const field = document.querySelector(`[data-hydration-key="${key.replace(/["\\]/g, '\\$&')}"]`);
		if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) {
			return undefined;
		}
		texts.push(field.value);
		changed ||= field.value !== field.defaultValue;
	}
	return changed ? texts : undefined;
}
