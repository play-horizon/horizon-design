/**
 * Tests of the keys of a list's items: each key follows its item through the component's inserts
 * and removals, and a change of the count from elsewhere gives every item a new key.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { ItemKeys } from './item-keys';

describe('ItemKeys', () => {
	it("follows each item through the editor's inserts and removals", () => {
		const keys = new ItemKeys();
		expect([0, 1, 2].map((index) => keys.at(index, 3))).toEqual(['0', '1', '2']);
		keys.insert(1, 3);
		expect([0, 1, 2, 3].map((index) => keys.at(index, 4))).toEqual(['0', '3', '1', '2']);
		keys.remove(0, 4);
		expect([0, 1, 2].map((index) => keys.at(index, 3))).toEqual(['3', '1', '2']);
	});

	it('gives every item a new key when the count changes from elsewhere', () => {
		const keys = new ItemKeys();
		expect(keys.at(0, 2)).toBe('0');
		expect([0, 1, 2].map((index) => keys.at(index, 3))).toEqual(['2', '3', '4']);
	});
});
