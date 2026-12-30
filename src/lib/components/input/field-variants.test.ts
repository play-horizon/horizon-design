/**
 * Tests of `fieldVariants`: each size gives its height, radius, padding and text size, a field
 * draws no shadow, and a caller's classes win over the recipe's.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { fieldVariants } from './field-variants';

describe('fieldVariants', () => {
	it('gives each size its classes, `md` when left out', () => {
		const classes = (size?: 'sm' | 'md' | 'lg') => fieldVariants({ size }).split(' ');
		expect(classes('sm')).toEqual(
			expect.arrayContaining(['h-control-sm', 'rounded-md', 'px-2', 'text-sm'])
		);
		expect(classes()).toEqual(
			expect.arrayContaining(['h-control-md', 'rounded-lg', 'px-2.5', 'text-sm'])
		);
		expect(classes('lg')).toEqual(
			expect.arrayContaining(['h-control-lg', 'rounded-lg', 'px-3.5', 'text-md'])
		);
	});

	it('draws a sunken, bordered field without a shadow', () => {
		const classes = fieldVariants().split(' ');
		expect(classes).toEqual(
			expect.arrayContaining([
				'bg-sunken',
				'border',
				'border-[color:var(--field-border,var(--border))]'
			])
		);
		expect(classes.some((name) => name.startsWith('shadow'))).toBe(false);
	});

	it("lets the caller's classes win", () => {
		const classes = fieldVariants({ className: 'h-auto min-h-20' }).split(' ');
		expect(classes).toContain('h-auto');
		expect(classes).not.toContain('h-control-md');
	});

	it('follows the framed input in a frame', () => {
		expect(fieldVariants({ frame: true }).split(' ')).toEqual(
			expect.arrayContaining([
				'has-[input:focus-visible]:border-primary-strong',
				'has-[input:disabled]:opacity-50'
			])
		);
	});
});
