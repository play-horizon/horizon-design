/**
 * The attributes of an option's elements in `Select`, `Combobox` and `Listbox`, set again only when
 * one of them changes. Ark rebuilds its whole api on each change of a list, such as each move of
 * its highlight, and its own option components (`Select.Item`, `Select.ItemText`…) then merge and
 * set the attributes of every option again, though a move changes two. The kit's options read them
 * from Ark's api through `OptionProps` instead: asking for an option's attributes costs little,
 * setting them on its elements is most of the work.
 * @module
 */
import { untrack } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

type Props = HTMLAttributes<HTMLElement>;
/** Attributes by their name, as they are compared. */
type Named = Record<string, unknown>;

/** What an option reads of Ark's api, the same in the three lists. */
interface OptionApi<Item> {
	getItemProps: (props: { item: Item }) => Props;
	getItemTextProps: (props: { item: Item }) => Props;
	getItemIndicatorProps: (props: { item: Item }) => Props;
}

/** The attributes of one option's elements: the option, its text and its check. */
export class OptionProps<Item> {
	readonly #api: () => OptionApi<Item>;
	readonly #item: () => Item;
	/** The option's attributes given last. */
	#given: Named = {};

	/** The option's: the same object until an attribute changes. */
	readonly option: Props = $derived.by(() => {
		const next: Named = { ...this.#api().getItemProps({ item: this.#item() }) };
		if (sameAttributes(this.#given, next)) return this.#given;
		for (const name in next) if (typeof next[name] === 'function') next[name] = this.#handler(name);
		return (this.#given = next);
	});

	/** Its text's, whose states are all among the option's: they change with it only. */
	readonly text: Props = $derived.by(() => {
		void this.option;
		return untrack(() => this.#api().getItemTextProps({ item: this.#item() }));
	});

	/** Its check's, as its text's. */
	readonly indicator: Props = $derived.by(() => {
		void this.option;
		return untrack(() => this.#api().getItemIndicatorProps({ item: this.#item() }));
	});

	/**
	 * @param api - Ark's api of the list, from its context.
	 * @param item - The option, one of the list's collection.
	 */
	constructor(api: () => OptionApi<Item>, item: () => Item) {
		this.#api = api;
		this.#item = item;
	}

	/**
	 * A handler that calls the one Ark gives as the event comes: Ark's own read the state of the
	 * change they were made for, which an option left as it was may be several changes behind.
	 */
	#handler(name: string): (event: Event) => void {
		return (event) => {
			const props: Named = { ...this.#api().getItemProps({ item: this.#item() }) };
			const handler = props[name];
			if (typeof handler === 'function') handler(event);
		};
	}
}

/** Whether two sets of props have the same names and attributes, whatever their handlers. */
function sameAttributes(one: Named, other: Named): boolean {
	const names = Object.keys(other);
	return (
		names.length === Object.keys(one).length &&
		names.every(
			(name) =>
				name in one &&
				(one[name] === other[name] ||
					(typeof one[name] === 'function' && typeof other[name] === 'function'))
		)
	);
}
