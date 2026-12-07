/**
 * Tests of a list's keys: each key's row, the ends, a page, and a list with no row chosen yet.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { rowAfterKey } from './list-keys';

describe('rowAfterKey', () => {
	it('moves by one, a page, or to the ends, and stops at them', () => {
		expect(rowAfterKey('ArrowDown', 3, 10, 4)).toBe(4);
		expect(rowAfterKey('ArrowDown', 9, 10, 4)).toBe(9);
		expect(rowAfterKey('ArrowUp', 0, 10, 4)).toBe(0);
		expect(rowAfterKey('PageDown', 3, 10, 4)).toBe(7);
		expect(rowAfterKey('PageDown', 8, 10, 4)).toBe(9);
		expect(rowAfterKey('PageUp', 3, 10, 4)).toBe(0);
		expect(rowAfterKey('Home', 5, 10, 4)).toBe(0);
		expect(rowAfterKey('End', 5, 10, 4)).toBe(9);
	});

	it('starts from an end when no row is chosen', () => {
		expect(rowAfterKey('ArrowDown', -1, 10, 4)).toBe(0);
		expect(rowAfterKey('ArrowUp', -1, 10, 4)).toBe(9);
	});

	it('moves nowhere in an empty list, or for another key', () => {
		expect(rowAfterKey('ArrowDown', -1, 0, 4)).toBeNull();
		expect(rowAfterKey('Enter', 2, 10, 4)).toBeNull();
	});
});
