/**
 * The arithmetic of `ThumbnailGrid`: how many tiles fit side by side, how large each is, and the tile
 * a key moves to.
 * @module
 */

/** The room at each side of the tiles, in pixels: the chosen tile's ring is drawn in it. */
export const sidePadding = 6;
/** The room between two tiles of a row, in pixels. */
export const tileGap = 6;

/** How the tiles are laid out in a given width. */
export interface GridLayout {
	/** The tiles of a row: one at least. */
	columns: number;
	/** The side of a tile's square picture, in pixels. */
	tileSize: number;
}

/**
 * The layout of tiles at least `minTileSize` pixels wide in a view `width` pixels wide: as many side by
 * side as fit, sharing what is left.
 *
 * @example
 * gridLayout(300, 80);
 * // { columns: 3, tileSize: 92 }: 288 px without the sides, less two gaps, for three
 */
export function gridLayout(width: number, minTileSize: number): GridLayout {
	const room = Math.max(0, width - 2 * sidePadding);
	const columns = Math.max(1, Math.floor((room + tileGap) / (minTileSize + tileGap)));
	return { columns, tileSize: (room - tileGap * (columns - 1)) / columns };
}

/**
 * The index of the tile `key` moves to from `index`, among `count` tiles of which `columns` are side by
 * side and `rowsInView` rows fit in view: left and right by one tile, up and down by one row, Page Up
 * and Page Down by a view of rows, Home and End to the ends. Down from the row before a shorter last
 * one goes to the last tile. From no tile (`-1`), any of these keys but End goes to the first. `null`
 * for any other key, or an empty grid.
 */
export function tileAfterKey(
	key: string,
	index: number,
	{ count, columns, rowsInView }: { count: number; columns: number; rowsInView: number }
): number | null {
	if (count === 0) return null;
	const last = count - 1;
	const page = Math.max(1, rowsInView);
	const lastRow = Math.floor(last / columns);
	/** The tile `rows` rows away in the same column, in the first or the last row at the furthest. */
	const moveRows = (rows: number) => {
		const row = Math.min(Math.max(Math.floor(index / columns) + rows, 0), lastRow);
		return Math.min(row * columns + (index % columns), last);
	};
	const moves: Record<string, () => number> = {
		ArrowLeft: () => Math.max(index - 1, 0),
		ArrowRight: () => Math.min(index + 1, last),
		ArrowUp: () => moveRows(-1),
		ArrowDown: () => moveRows(1),
		PageUp: () => moveRows(-page),
		PageDown: () => moveRows(page),
		Home: () => 0,
		End: () => last
	};
	if (!Object.hasOwn(moves, key)) return null;
	return index < 0 && key !== 'End' ? 0 : moves[key]();
}
