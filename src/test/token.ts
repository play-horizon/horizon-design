/**
 * Token helper of the browser tests: the computed value of a colour token, written as the browser
 * writes the computed colour of an element painted with it, so a test compares an element's colour
 * to the token it should have without copying the token's value.
 * @module
 */
import type { Page } from '@playwright/test';

/** The computed colour of the token `name`, such as `--danger`, in the page's current theme. */
export function tokenColour(page: Page, name: string): Promise<string> {
	return page.evaluate((token) => {
		const probe = document.createElement('span');
		probe.style.color = `var(${token})`;
		document.body.append(probe);
		const colour = getComputedStyle(probe).color;
		probe.remove();
		return colour;
	}, name);
}
