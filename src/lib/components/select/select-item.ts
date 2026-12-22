/**
 * The options of a `Select`.
 * @module
 */

/** One option: its text, its unique value, and whether it can't be chosen. */
export type SelectItem = { label: string; value: string; disabled?: boolean };
