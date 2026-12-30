/**
 * The field recipe, `fieldVariants`: the one look every field of the kit shares (`Input`,
 * `Textarea`, `NativeSelect`, `NumberInput`, `PinInput`'s cells, `InputGroup`, and the fields of
 * `Select`, `Combobox`, `Editable`, `DatePicker` and `ColorPicker`), and app code drawing an
 * element as a field. A sunken box with a border and no shadow; the border turns stronger under
 * the pointer, primary with `focusRing.field`'s soft ring while the field has the focus, danger
 * while it is invalid, and the field is dimmed while disabled; the height, radius, side padding
 * and text size are its size's, from `fieldSizes`. Inside an element with the `quiet-fields` utility
 * (`styles/fields.css`), a field has no border until it is pointed at or holds the focus.
 * @module
 */
import type { ClassValue } from 'clsx';
import { cn } from '#lib/utils.js';
import { focusRing } from '#lib/focus/focus-ring.js';
import { fieldSizes, type FieldSize } from './sizes.js';

const surface =
	'flex w-full min-w-0 items-center border border-[color:var(--field-border,var(--border))] bg-sunken text-fg transition-[border-color,box-shadow] placeholder:text-muted';

// The pointer's border is the weakest state: it is written with no other condition, so every state
// below, as specific or more and generated after it, wins over it (a guard such as `enabled:` would
// make it win over them instead); a disabled field puts the plain border back.
//
// The element is the field itself (an `<input>`, a `<select>`, the button of a select). Ark marks
// its own parts invalid by `data-invalid`, native fields by `aria-invalid`; the danger border wins
// over the focus's primary one, and the halo turns danger too.
const self = cn(
	focusRing.field,
	'hover:border-border-strong disabled:border-[color:var(--field-border,var(--border))]',
	'aria-invalid:border-danger aria-invalid:focus-visible:border-danger aria-invalid:focus-visible:ring-danger/20',
	'data-invalid:border-danger data-invalid:focus-visible:border-danger data-invalid:focus-visible:ring-danger/20',
	'disabled:cursor-not-allowed disabled:opacity-50 data-disabled:opacity-50'
);

// The element frames the field's `<input>`, with icons or buttons beside it: `focusRing.field`'s
// look, drawn while the input has the focus. Ark marks a frame it renders (`NumberInput`'s
// control) with `data-invalid` and `data-disabled`; a frame of the kit follows its input's state.
const frame = cn(
	'has-[input:focus-visible]:border-primary-strong has-[input:focus-visible]:ring-[length:calc(var(--focus-ring-width)*1.5)] has-[input:focus-visible]:ring-primary/20',
	'hover:border-border-strong has-[input:disabled]:border-[color:var(--field-border,var(--border))]',
	'has-[input[aria-invalid=true]]:border-danger has-[input[aria-invalid=true]:focus-visible]:border-danger has-[input[aria-invalid=true]:focus-visible]:ring-danger/20',
	'data-invalid:border-danger data-invalid:has-[input:focus-visible]:border-danger data-invalid:has-[input:focus-visible]:ring-danger/20',
	'has-[input:disabled]:opacity-50 data-disabled:opacity-50'
);

/**
 * The classes of a field of the given size, with `className` merged last.
 *
 * @example
 * <input class={fieldVariants({ size: 'sm' })} />
 * <div class={fieldVariants({ frame: true })}><Icon /><input class="flex-1 outline-none" /></div>
 */
export function fieldVariants({
	size = 'md',
	frame: framed = false,
	className = ''
}: {
	/** The height, radius, side padding and text size. */
	size?: FieldSize;
	/**
	 * Whether the element frames the field's `<input>` (with icons or buttons beside it) rather
	 * than being the field: its states then follow the input's.
	 */
	frame?: boolean;
	/** Classes merged last, so they win over the field's own. */
	className?: ClassValue | null;
} = {}): string {
	const sizing = fieldSizes[size];
	return cn(
		surface,
		framed ? frame : self,
		sizing.height,
		sizing.gap,
		sizing.radius,
		sizing.padding,
		sizing.text,
		className
	);
}
