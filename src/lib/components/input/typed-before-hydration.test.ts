/**
 * Tests of `textsTypedBeforeHydration`: it gives the texts of every field, found by its
 * `data-hydration-key`, once the user has changed one of them from what the server rendered, and
 * nothing when none was changed or a field is missing.
 * @module
 */
import { afterEach, describe, expect, it } from 'vitest';
import { textsTypedBeforeHydration } from './typed-before-hydration.js';

function addField(key: string, rendered: string): HTMLInputElement {
	const field = document.createElement('input');
	field.dataset.hydrationKey = key;
	field.defaultValue = rendered;
	document.body.append(field);
	return field;
}

describe('textsTypedBeforeHydration', () => {
	afterEach(() => document.body.replaceChildren());

	it('gives every text once one was changed', () => {
		addField('first', '4');
		addField('second', '').value = '2';
		expect(textsTypedBeforeHydration(['first', 'second'])).toEqual(['4', '2']);
	});

	it('gives nothing when no text was changed', () => {
		addField('first', '4');
		expect(textsTypedBeforeHydration(['first'])).toBeUndefined();
	});

	it('gives nothing when a field is missing', () => {
		addField('first', '').value = '2';
		expect(textsTypedBeforeHydration(['first', 'missing'])).toBeUndefined();
	});
});
