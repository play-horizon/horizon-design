/**
 * Tests of `OptionProps`: an option's attributes stay the same object while none of them changes,
 * whatever else changes in the list, its text's and its check's with them, and its handlers call
 * the ones the list gives as the event comes.
 * @module
 */
import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { OptionProps } from './option-props.svelte.js';

/** A list as Ark's api gives it: made again, handlers included, on each move of its highlight. */
function createList() {
	let highlighted = $state('rally');
	const onclick = vi.fn();
	const api = $derived({
		getItemProps: ({ item }: { item: string }) => {
			const seen = highlighted;
			return {
				id: item,
				'data-highlighted': seen === item ? '' : undefined,
				onclick: () => onclick(item, seen)
			};
		},
		getItemTextProps: ({ item }: { item: string }) => ({
			'data-highlighted': highlighted === item ? '' : undefined
		}),
		getItemIndicatorProps: () => ({ hidden: true })
	});
	return {
		api: () => api,
		onclick,
		highlight(item: string) {
			highlighted = item;
			flushSync();
		}
	};
}

describe('OptionProps', () => {
	it('gives the same attributes to an option the highlight passes by', () => {
		const list = createList();
		const stop = $effect.root(() => {
			const option = new OptionProps(list.api, () => 'drift');
			const runs: unknown[] = [];
			$effect(() => {
				runs.push([option.option, option.text, option.indicator]);
			});
			flushSync();
			expect(runs).toHaveLength(1);

			list.highlight('derby');
			expect(runs).toHaveLength(1);

			list.highlight('drift');
			expect(runs).toHaveLength(2);
			expect(option.option['data-highlighted']).toBe('');
			expect(option.text['data-highlighted']).toBe('');

			list.highlight('derby');
			expect(runs).toHaveLength(3);
			expect(option.option['data-highlighted']).toBeUndefined();
			expect(option.text['data-highlighted']).toBeUndefined();
		});
		stop();
	});

	it("calls the list's handler of the moment", () => {
		const list = createList();
		const stop = $effect.root(() => {
			const option = new OptionProps(list.api, () => 'drift');
			const given = option.option;
			list.highlight('derby');
			expect(option.option).toBe(given);
			Reflect.apply(given.onclick!, undefined, [new MouseEvent('click')]);
			expect(list.onclick).toHaveBeenCalledExactlyOnceWith('drift', 'derby');
		});
		stop();
	});

	it('follows its item', () => {
		const list = createList();
		let item = $state('drift');
		const stop = $effect.root(() => {
			const option = new OptionProps(list.api, () => item);
			expect(option.option.id).toBe('drift');
			item = 'derby';
			expect(option.option.id).toBe('derby');
		});
		stop();
	});
});
