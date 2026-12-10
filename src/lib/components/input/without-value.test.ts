/**
 * Tests of `withoutValue`: it drops the `value` key, whether set or `undefined`, and keeps every
 * other key, symbol keys (Svelte's attachments) included, without changing the props it is given.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { withoutValue } from './without-value.js';

describe('withoutValue', () => {
	it('drops the value and keeps the rest', () => {
		const attachment = Symbol('attachment');
		const props = { id: 'name', value: undefined, [attachment]: 'attach' };
		const rest = withoutValue(props);
		expect('value' in rest).toBe(false);
		expect(rest).toEqual({ id: 'name', [attachment]: 'attach' });
		expect(rest[attachment]).toBe('attach');
		expect('value' in props).toBe(true);
	});
});
