/**
 * `withoutValue`, used by the kit's text fields (`Input`, `Textarea`) that render their element
 * through Ark's `asChild` and bind its text with Svelte's own `bind:value`. Ark's field parts
 * always put a `value` in the props they hand over, `undefined` when none was given to them;
 * spread onto the element, it would set (or reset) the element's text on the first render, before
 * `bind:value` reads the text the user typed while the page was hydrating, and erase it.
 * @module
 */

/** The props without their `value` key, the rest untouched (attachments included). */
export function withoutValue<Props extends object>(props: Props): Omit<Props, 'value'> {
	const rest: Props & { value?: unknown } = { ...props };
	delete rest.value;
	return rest;
}
