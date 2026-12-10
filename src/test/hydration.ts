/**
 * Hydration helper of the browser tests: opens a docs page with its scripts held back, so it shows
 * its prerendered HTML and nothing on it reacts yet, as on a slow network, and hands back the step
 * that lets the scripts load and resolves once the page has hydrated. A test types into the page
 * in between, to check what hydration does with what the user did before it.
 * @module
 */
import type { Page } from '@playwright/test';

/**
 * Opens the docs page of the component `id` (its route, such as `input`) without running its
 * scripts, and resolves once its HTML has started to arrive (the test's locators wait for the
 * elements they need). The function it resolves to releases the scripts and resolves once the page
 * is hydrated.
 */
export async function openDocsPageBeforeHydration(
	page: Page,
	id: string
): Promise<() => Promise<void>> {
	let release = () => {};
	const released = new Promise<void>((resolve) => (release = resolve));
	await page.route(/\.js(\?.*)?$/, async (route) => {
		await released;
		await route.continue();
	});
	// The page's `load` event waits for its scripts, which are held back.
	await page.goto(`/${id}`, { waitUntil: 'commit' });
	return async () => {
		release();
		await page.locator('html[data-hydrated]').waitFor({ state: 'attached' });
	};
}
