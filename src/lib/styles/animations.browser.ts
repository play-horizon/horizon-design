/**
 * Browser tests of the theme's slide animations (`scale.css`), played on the docs' first page:
 * each utility exists, runs its keyframes (a 0.5 rem translation with a fade) for its duration,
 * and ends at once under reduced motion. Under reduced motion too, an element's new layout
 * (`base.css`) holds from the moment it changes, never a frame later.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { openDocsPage } from '../../test/browser.js';

/** Each slide, with the translation of its outer frame and its duration in milliseconds. */
const slides = [
	{ name: 'animate-slide-in-from-below', translation: 'translateY(0.5rem)', duration: 200 },
	{ name: 'animate-slide-in-from-above', translation: 'translateY(-0.5rem)', duration: 200 },
	{ name: 'animate-slide-out-to-below', translation: 'translateY(0.5rem)', duration: 150 },
	{ name: 'animate-slide-out-to-above', translation: 'translateY(-0.5rem)', duration: 150 }
];

/**
 * Plays the animation `name` on the first page, and reads what its demo element runs: the
 * keyframes' name and the duration in milliseconds from its computed style, and, from the
 * stylesheets, the outer frame of those keyframes (`from` for an entrance, `to` for an exit).
 * Read from styles rather than from the running animation, which may have ended by then.
 */
async function play(page: Page, name: string) {
	await page.locator(`[data-animation="${name}"]`).click();
	const demo = page.locator(`[data-animation="${name}"] [data-slot=animation-demo]`);
	return demo.evaluate((element, isExit) => {
		const style = getComputedStyle(element);
		const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]);
		const keyframes = rules
			.flatMap((rule) => (rule instanceof CSSLayerBlockRule ? [...rule.cssRules] : [rule]))
			.find(
				(rule): rule is CSSKeyframesRule =>
					rule instanceof CSSKeyframesRule && rule.name === style.animationName
			);
		const outer = keyframes?.findRule(isExit ? 'to' : 'from')?.style;
		return {
			keyframesName: style.animationName,
			duration: parseFloat(style.animationDuration) * 1000,
			opacity: outer?.opacity,
			transform: outer?.transform
		};
	}, name.includes('-out-'));
}

for (const slide of slides) {
	test(`${slide.name} slides 0.5 rem with a fade`, async ({ page }) => {
		await openDocsPage(page, '');
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		const animation = await play(page, slide.name);
		expect(animation).toEqual({
			keyframesName: slide.name.replace('animate-', ''),
			duration: slide.duration,
			opacity: '0',
			transform: slide.translation
		});
	});

	test(`${slide.name} ends at once under reduced motion`, async ({ page }) => {
		await openDocsPage(page, '');
		const animation = await play(page, slide.name);
		expect(animation.keyframesName).toBe(slide.name.replace('animate-', ''));
		// base.css's reduced-motion rule: 0.01 ms, so the animation ends as it starts.
		expect(animation.duration).toBeLessThanOrEqual(0.01);
	});
}

test('a layout that changes under reduced motion is there at once', async ({ page }) => {
	await openDocsPage(page, '');
	const widths = await page.evaluate(() => {
		const element = document.createElement('div');
		element.style.width = '10px';
		document.body.append(element);
		const before = element.getBoundingClientRect().width;
		element.style.width = '50px';
		return [before, element.getBoundingClientRect().width];
	});
	expect(widths).toEqual([10, 50]);
});
