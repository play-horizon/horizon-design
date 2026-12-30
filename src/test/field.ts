/**
 * Field helper of the browser tests: checks that an element is drawn with the kit's field recipe
 * (`fieldVariants`), the same in every field: a sunken box with a plain border and no shadow, a
 * stronger border under the pointer, and, once its control has the keyboard focus, the primary
 * border with a 3 px halo, kept while the pointer is still over it.
 * @module
 */
import { expect, type Locator } from '@playwright/test';
import { styleOf } from './browser.js';
import { tokenColour } from './token.js';

/**
 * Checks the field recipe on `field`, the element drawn as the field, whose control `control`
 * (the field itself, or the input it frames) takes the focus. The pointer ends over the field,
 * and the focus in the control.
 */
export async function expectFieldRecipe(field: Locator, control: Locator = field): Promise<void> {
	const page = field.page();
	const name = String(field);
	await page.mouse.move(0, 0);
	expect(await styleOf(field, 'box-shadow'), name).toBe('none');
	expect(await styleOf(field, 'background-color'), name).toBe(await tokenColour(page, '--sunken'));
	expect(await styleOf(field, 'border-top-color'), name).toBe(await tokenColour(page, '--border'));

	await field.hover();
	expect(await styleOf(field, 'border-top-color'), name).toBe(
		await tokenColour(page, '--border-strong')
	);

	// The pointer only moved, so a focus given by script is a keyboard one, as after Tab.
	await control.focus();
	expect(await styleOf(field, 'border-top-color'), name).toBe(
		await tokenColour(page, '--primary-strong')
	);
	// The halo: a 3 px ring of the primary colour at 20%, among the shadow layers Tailwind writes.
	expect(await styleOf(field, 'box-shadow'), name).toMatch(/ \/ 0\.2\) 0px 0px 0px 3px/);
}
