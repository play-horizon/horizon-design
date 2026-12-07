/**
 * The keys of a list whose rows are chosen one at a time with the keyboard (a listbox with
 * `aria-activedescendant`), as `ConsolePanel` and `Timeline` use them: the arrows, Home and End,
 * and Page Up and Page Down by a page of rows.
 * @module
 */

/**
 * The index of the row `key` moves to from `index` in a list of `count` rows, of which `page`
 * fit in view: up and down by one, Page Up and Page Down by a page (stopping at the ends), Home
 * and End to the ends. From no row (`-1`), a move down starts at the first and a move up at the
 * last. `null` for any other key, or an empty list.
 */
export function rowAfterKey(
	key: string,
	index: number,
	count: number,
	page: number
): number | null {
	if (count === 0) return null;
	const last = count - 1;
	const step = Math.max(1, page);
	switch (key) {
		case 'ArrowDown':
			return index < 0 ? 0 : Math.min(index + 1, last);
		case 'ArrowUp':
			return index < 0 ? last : Math.max(index - 1, 0);
		case 'PageDown':
			return index < 0 ? 0 : Math.min(index + step, last);
		case 'PageUp':
			return index < 0 ? last : Math.max(index - step, 0);
		case 'Home':
			return 0;
		case 'End':
			return last;
		default:
			return null;
	}
}
