/**
 * What a press or a key chooses in a `ThumbnailGrid` of which several tiles can be chosen.
 * @module
 */

/**
 * What choosing a tile does to the others: `only` leaves them, `toggle` keeps them and adds or takes
 * off the tile, `range` chooses all from the last tile chosen by one of these two to it, and `move`
 * goes to the tile and chooses nothing.
 */
export type ChoiceMode = 'only' | 'toggle' | 'range' | 'move';

/** What the keys held say of the tile pressed: Shift a range, Ctrl (Cmd on macOS) one more or less. */
export function choiceModeOf(event: {
	shiftKey: boolean;
	ctrlKey: boolean;
	metaKey: boolean;
}): ChoiceMode {
	if (event.shiftKey) return 'range';
	return event.ctrlKey || event.metaKey ? 'toggle' : 'only';
}

/**
 * The keys chosen, of those of `keys`, once the tile `index` of `keys` is chosen as `mode` says, `selection` being chosen
 * until then. A range starts at the key `anchor`, or at the tile itself when the grid doesn't hold it.
 *
 * @example
 * selectionAfter(['a'], ['a', 'b', 'c'], 2, 'range', 'a'); // ['a', 'b', 'c']
 */
export function selectionAfter(
	selection: readonly string[],
	keys: readonly string[],
	index: number,
	mode: ChoiceMode,
	anchor: string | null
): readonly string[] {
	const key = keys[index];
	switch (mode) {
		case 'only':
			return [key];
		case 'toggle': {
			const held = new Set(keys);
			return [
				...selection.filter((other) => other !== key && held.has(other)),
				...(selection.includes(key) ? [] : [key])
			];
		}
		case 'range': {
			const found = anchor === null ? -1 : keys.indexOf(anchor);
			const start = found < 0 ? index : found;
			return keys.slice(Math.min(start, index), Math.max(start, index) + 1);
		}
		case 'move':
			return selection;
	}
}
