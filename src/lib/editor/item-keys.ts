/**
 * Keys for the items of a list that have no identity of their own, for a keyed `{#each}`: the
 * elements of `PropertyGrid`'s list fields, and the stops of `GradientEditor` and `CurveEditor`.
 * @module
 */

/**
 * Keys for the items of a list that have no identity of their own (the stops of an editor's line,
 * a list field's elements): an item's key follows it through the component's own inserts and
 * removals (`insert`, `remove`), so its element (a thumb, a handle, a row) lasts as long as the
 * item, through a drag, an insert before it or the removal of another. A change of the count from
 * elsewhere (the app's value replaced) gives every item a new key.
 */
export class ItemKeys {
	#keys: string[] = [];
	#next = 0;

	/** The key of the stop at `index`, among `count` stops. */
	at(index: number, count: number): string {
		this.#sync(count);
		return this.#keys[index];
	}

	/** Gives a new key to a stop inserted at `index` among `count` stops (before the insert). */
	insert(index: number, count: number): void {
		this.#sync(count);
		this.#keys.splice(index, 0, this.#newKey());
	}

	/** Drops the key of the stop removed at `index`, among `count` stops (before the removal). */
	remove(index: number, count: number): void {
		this.#sync(count);
		this.#keys.splice(index, 1);
	}

	#sync(count: number) {
		if (this.#keys.length !== count)
			this.#keys = Array.from({ length: count }, () => this.#newKey());
	}

	#newKey(): string {
		return String(this.#next++);
	}
}
