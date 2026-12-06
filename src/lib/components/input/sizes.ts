/**
 * The field sizes, one table shared by every field of the kit (`Input`, `InputGroup` and its
 * `InputAddon`s, `Select`, `Combobox`, `NumberInput`, `NativeSelect`, `Editable`, `DatePicker`,
 * `ColorPicker`), through `fieldVariants`, so fields of the same size match: the height, the gap
 * between a field's icons and its text, the radius, the side padding and the text size.
 * @module
 */

/** A field's size: 26, 30 or 40 px high, as the controls of that size. */
export type FieldSize = 'sm' | 'md' | 'lg';

/** One size's classes. */
export interface FieldSizeClasses {
	/** The field's height. */
	height: string;
	/** The gap between the field's icons or controls and its text. */
	gap: string;
	/** The radius of the field, and of an addon (whose inner corners its group squares). */
	radius: string;
	/** The side padding of the field and of an addon. */
	padding: string;
	/** The text size of the field and of an addon. */
	text: string;
}

/** Each size's classes. */
export const fieldSizes: Record<FieldSize, FieldSizeClasses> = {
	sm: {
		height: 'h-control-sm',
		gap: 'gap-1.5',
		radius: 'rounded-md',
		padding: 'px-2',
		text: 'text-sm'
	},
	md: {
		height: 'h-control-md',
		gap: 'gap-2',
		radius: 'rounded-lg',
		padding: 'px-2.5',
		text: 'text-sm'
	},
	lg: {
		height: 'h-control-lg',
		gap: 'gap-2.5',
		radius: 'rounded-lg',
		padding: 'px-3.5',
		text: 'text-md'
	}
};
