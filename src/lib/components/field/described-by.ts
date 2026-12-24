/**
 * The `aria-describedby` of a control that draws a description of its own: it joins the texts of the
 * `Field` around the control, if any (its help and its error), rather than replacing them.
 * @module
 */
import { useFieldContext } from '@ark-ui/svelte';

/**
 * The control's `aria-describedby`, read as it renders: the ids of the texts of the `Field` around
 * it, then `ownId()`, the id of the control's own description while it has one; `undefined` with
 * none. Called as the component is created, since it reads the field's context.
 *
 * @example
 * const describedBy = useDescribedBy(() => description && `${id}-description`);
 * // <Select.Trigger aria-describedby={describedBy()}>
 */
export function useDescribedBy(ownId: () => string | undefined): () => string | undefined {
	const field = useFieldContext();
	return () => [field?.()?.ariaDescribedby, ownId()].filter(Boolean).join(' ') || undefined;
}
