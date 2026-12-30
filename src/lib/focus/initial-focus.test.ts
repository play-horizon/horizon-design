/**
 * Tests of `firstFieldOrContent`: a panel focuses the element the app marks, else its first
 * field the keyboard can reach, else its content; never its close button.
 * @module
 */
import { afterEach, describe, expect, it } from 'vitest';
import { firstFieldOrContent } from './initial-focus';

/** Puts a panel content with the id `panel` and the given inside in the page. */
function content(html: string): HTMLElement {
	const element = document.createElement('div');
	element.id = 'panel';
	element.tabIndex = -1;
	element.innerHTML = html;
	document.body.append(element);
	return element;
}

const close = '<button type="button" aria-label="Close">x</button>';

describe('firstFieldOrContent', () => {
	afterEach(() => document.body.replaceChildren());

	it('picks the first field, not the close button before it', () => {
		const panel = content(`${close}<p>Text</p><input name="name" /><textarea></textarea>`);
		expect(firstFieldOrContent('panel', () => document)()).toBe(panel.querySelector('input'));
	});

	it('skips disabled, hidden, inert and untabbable fields', () => {
		const panel = content(
			`${close}<input disabled /><input type="hidden" /><div hidden><input /></div>` +
				'<div inert><input /></div><input tabindex="-1" /><select name="mode"></select>'
		);
		expect(firstFieldOrContent('panel', () => document)()).toBe(panel.querySelector('select'));
	});

	it('skips the fields CSS hides', () => {
		const panel = content(
			`${close}<div style="display: none"><input /></div><input style="visibility: hidden" />` +
				'<textarea></textarea>'
		);
		expect(firstFieldOrContent('panel', () => document)()).toBe(panel.querySelector('textarea'));
	});

	it('counts the button of a select as a field', () => {
		const panel = content(`${close}<button type="button" role="combobox">Mode</button>`);
		expect(firstFieldOrContent('panel', () => document)()).toBe(
			panel.querySelector('[role="combobox"]')
		);
	});

	it('prefers the element the app marks', () => {
		const panel = content(`${close}<input /><button type="button" data-autofocus>Save</button>`);
		expect(firstFieldOrContent('panel', () => document)()).toBe(
			panel.querySelector('[data-autofocus]')
		);
	});

	it('falls back on the content when it holds no field', () => {
		const panel = content(`${close}<p>Text</p><button type="button">Save</button>`);
		expect(firstFieldOrContent('panel', () => document)()).toBe(panel);
	});

	it('returns null while the content is not in the page', () => {
		expect(firstFieldOrContent('panel', () => document)()).toBeNull();
	});
});
