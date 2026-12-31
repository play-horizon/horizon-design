/**
 * The kit reveals nothing on hover alone: a TV, a remote or a keyboard has no pointer to hover
 * with. Every class of the kit's components (`.svelte` and `.ts` sources) that shows something
 * under a hover variant (`hover:`, `group-hover:`, `peer-hover:`, Ark's `data-hover:` and their
 * named groups), by making it fully opaque, visible or displayed, has a twin in the same class
 * string (a quoted string or a `class` attribute) showing it under a focus variant
 * (`focus-visible:`, `focus-within:`, `group-focus-within:`, `has-focus-visible:` and the like;
 * not a negated one, such as `not-focus-visible:`, nor the focus lift's switch, `focus-lift:`).
 * Nor does the pointer draw a ring or an outline around anything: those tell the keyboard's focus.
 * @module
 */
import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>(['../**/*.svelte', '../**/*.ts', '!../**/*.test.ts'], {
	query: '?raw',
	import: 'default',
	eager: true
});

/** Utilities that show an element: full opacity, visibility and display. */
const revealing =
	/^(?:opacity-100|visible|block|inline|inline-block|flex|inline-flex|grid|inline-grid)$/;

/** A class's variants and its utility, split on the colons outside brackets. */
function parse(name: string): { variants: string[]; utility: string } {
	const parts: string[] = [];
	let depth = 0;
	let current = '';
	for (const character of name) {
		if (character === '[' || character === '(') depth += 1;
		if (character === ']' || character === ')') depth -= 1;
		if (character === ':' && depth === 0) {
			parts.push(current);
			current = '';
		} else {
			current += character;
		}
	}
	return { variants: parts, utility: current };
}

const isHover = (variant: string) =>
	/^(?:(?:group|peer)-)?(?:data-)?hover(?:\/[\w-]+)?$/.test(variant);
const isFocus = (variant: string) =>
	variant.includes('focus') && !variant.startsWith('not-') && variant !== 'focus-lift';

/** Every quoted string of a source: its class strings, among others. */
const quoted = /'[^'\n]*'|"[^"\n]*"|`[^`]*`/g;

/** The revealing utilities a class string shows under hover with no focus twin in it. */
function hoverOnlyRevealsOf(classString: string): string[] {
	const classes = classString.split(/[\s'"`{}]+/).map(parse);
	const focused = new Set(
		classes.filter(({ variants }) => variants.some(isFocus)).map(({ utility }) => utility)
	);
	return classes
		.filter(({ variants, utility }) => variants.some(isHover) && revealing.test(utility))
		.filter(({ utility }) => !focused.has(utility))
		.map(({ variants, utility }) => [...variants, utility].join(':'));
}

/** The revealing utilities a source shows under hover with no focus twin in the same string. */
function hoverOnlyReveals(source: string): string[] {
	return (source.match(quoted) ?? []).flatMap(hoverOnlyRevealsOf);
}

/** The rings and outlines a source draws under hover. */
function hoverRings(source: string): string[] {
	return (source.match(quoted) ?? [])
		.flatMap((classString) => classString.split(/[\s'"`{}]+/).map(parse))
		.filter(
			({ variants, utility }) => variants.some(isHover) && /^(?:ring|outline)\b/.test(utility)
		)
		.map(({ variants, utility }) => [...variants, utility].join(':'));
}

describe('hover rings', () => {
	it('finds a ring and an outline under hover, and no focus ring', () => {
		expect(
			hoverRings('class="hover:ring-4 data-hover:not-disabled:outline-2 focus-visible:ring-2"')
		).toEqual(['hover:ring-4', 'data-hover:not-disabled:outline-2']);
	});

	it('has none in the kit', () => {
		const found = Object.entries(sources).flatMap(([file, source]) =>
			hoverRings(source).map((name) => `${file}: ${name}`)
		);
		expect(found).toEqual([]);
	});
});

describe('hover reveals', () => {
	it('finds the sources it checks', () => {
		expect(Object.keys(sources).length).toBeGreaterThan(100);
	});

	it('finds a hover-only reveal, and accepts one with a focus twin', () => {
		expect(hoverOnlyReveals('class="opacity-0 group-hover:opacity-100"')).toEqual([
			'group-hover:opacity-100'
		]);
		expect(hoverOnlyReveals("cn('hidden data-hover:flex')")).toEqual(['data-hover:flex']);
		expect(
			hoverOnlyReveals('class="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"')
		).toEqual([]);
		expect(hoverOnlyReveals('class="hover:bg-hover"')).toEqual([]);
	});

	it('takes neither a negated focus nor a twin in another string as a twin', () => {
		expect(
			hoverOnlyReveals('class="opacity-0 hover:opacity-100 not-focus-visible:opacity-100"')
		).toEqual(['hover:opacity-100']);
		expect(hoverOnlyReveals('class="opacity-0 hover:opacity-100 focus-lift:opacity-100"')).toEqual([
			'hover:opacity-100'
		]);
		expect(
			hoverOnlyReveals(`cn('opacity-0 hover:opacity-100', other && 'focus-within:opacity-100')`)
		).toEqual(['hover:opacity-100']);
	});

	it('has none in the kit', () => {
		const found = Object.entries(sources).flatMap(([file, source]) =>
			hoverOnlyReveals(source).map((name) => `${file}: ${name}`)
		);
		expect(found).toEqual([]);
	});
});
