/**
 * Browser tests of the fonts' size-matched fallbacks (font-fallbacks.css): a paragraph takes the
 * same room in Horizon Sans (at 400, 500, 600 and 700) and in Lilex as in their fallbacks,
 * measured once with the font files and once with them blocked, so only the fallbacks draw. On one
 * line, it is as wide within 2 %: the fallback matches the font's average character, not each one,
 * so a given text differs by a little. Wrapped, its line boxes, laid out at `line-height: normal`,
 * which the ascent, descent and line-gap overrides set, are as many, each at the same height within
 * half a pixel. The widths at 500 and 400, drawn with the same device font, differ as the size
 * adjustments of their faces do, and so at 600 and 700: each weight is drawn by the face matched to
 * it. Widths are measured at 1000 px: where glyph advances are rounded to whole pixels (Chromium on
 * Linux), the rounding then changes a width by less than a thousandth, where it reaches a hundredth
 * at 96 px.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { openDocsPage } from '../../test/browser.js';

/** A paragraph of English text, the kind the average width is weighed on. */
const text =
	'Saved games sync to every device you sign in on, so a session started on the television in ' +
	'the evening carries on from the same place on a phone the next morning. Friends see what you ' +
	'play, and can join a game that has room for them, or watch it until a seat is free.';

/** The paragraphs measured: the interface font at each weight the fallbacks match, and code. */
const samples = [
	{ name: 'sans 400', font: 'var(--font-sans)', weight: 400 },
	{ name: 'sans 500', font: 'var(--font-sans)', weight: 500 },
	{ name: 'sans 600', font: 'var(--font-sans)', weight: 600 },
	{ name: 'sans 700', font: 'var(--font-sans)', weight: 700 },
	{ name: 'mono 400', font: 'var(--font-mono)', weight: 400 },
	{ name: 'mono 700', font: 'var(--font-mono)', weight: 700 }
] as const;

interface Line {
	top: number;
	height: number;
}

/** What `measure` reads of each sample, by name, and of the page. */
interface Measures {
	/** The width of the text on one line, at 1000 px. */
	widths: Record<string, number>;
	/** The line boxes of the paragraph, wrapped at 96 px. */
	lines: Record<string, Line[]>;
	/** The families of the faces the page has loaded. */
	loaded: string[];
	/** The size adjustment of each face of the page, by family and weight range (`family/weight`). */
	sizeAdjusts: Record<string, number>;
}

/**
 * Lays each sample text out at the top of the page, on one line at 1000 px, and reads its width,
 * then as a paragraph 2880 px wide at 96 px, and reads its line boxes (one client rect per line).
 */
async function measure(page: Page): Promise<Measures> {
	return page.evaluate(
		async ({ text, samples }) => {
			const widths: Record<string, number> = {};
			const lines: Record<string, Line[]> = {};
			for (const sample of samples) {
				const paragraph = document.createElement('p');
				paragraph.textContent = text;
				Object.assign(paragraph.style, {
					position: 'absolute',
					top: '0',
					left: '0',
					width: '2880px',
					margin: '0',
					fontFamily: sample.font,
					fontWeight: String(sample.weight),
					fontSize: '96px',
					lineHeight: 'normal',
					letterSpacing: 'normal'
				});
				document.body.append(paragraph);
				await document.fonts.ready;
				const line = document.createElement('span');
				line.textContent = text;
				Object.assign(line.style, {
					position: 'absolute',
					whiteSpace: 'nowrap',
					fontFamily: sample.font,
					fontWeight: String(sample.weight),
					fontSize: '1000px',
					letterSpacing: 'normal'
				});
				document.body.append(line);
				widths[sample.name] = line.getBoundingClientRect().width;
				line.remove();
				const range = document.createRange();
				range.selectNodeContents(paragraph);
				lines[sample.name] = [...range.getClientRects()].map((rect) => ({
					top: rect.top,
					height: rect.height
				}));
				paragraph.remove();
			}
			const loaded = [...document.fonts]
				.filter((face) => face.status === 'loaded')
				.map((face) => face.family.replaceAll(/["']/g, ''));
			const sizeAdjusts = Object.fromEntries(
				[...document.fonts].map((face) => [
					`${face.family.replaceAll(/["']/g, '')}/${face.weight}`,
					// Chromium has `sizeAdjust`; TypeScript's DOM types don't list it yet.
					parseFloat((face as FontFace & { sizeAdjust: string }).sizeAdjust) / 100
				])
			);
			return { widths, lines, loaded, sizeAdjusts };
		},
		{ text, samples }
	);
}

test('a paragraph takes the same room in the fallback of each font as in the font', async ({
	page,
	browser
}) => {
	await openDocsPage(page, 'button');
	const real = await measure(page);
	expect(real.loaded).toEqual(expect.arrayContaining(['Horizon Sans', 'Lilex']));

	const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
	const fallbackPage = await context.newPage();
	await fallbackPage.route(/\/(HorizonSans|Lilex)-[^/]+\.woff2$/, (route) => route.abort());
	await openDocsPage(fallbackPage, 'button');
	const fallback = await measure(fallbackPage);
	await context.close();
	// The fallbacks drew, not the fonts nor the generic families after them.
	expect(fallback.loaded).not.toContain('Horizon Sans');
	expect(fallback.loaded.some((family) => family.startsWith('Horizon Sans Fallback'))).toBe(true);
	expect(fallback.loaded.some((family) => family.startsWith('Lilex Fallback'))).toBe(true);

	// Text at 500 and at 400 is drawn with the same device font, and so at 600 and 700: each face
	// of a pair scales it by its own size adjustment, so the widths tell which face drew.
	const family = fallback.loaded.find((loaded) => loaded.startsWith('Horizon Sans Fallback'));
	const sizeAdjust = (weights: string) => fallback.sizeAdjusts[`${family}/${weights}`];
	expect(fallback.widths['sans 500'] / fallback.widths['sans 400']).toBeCloseTo(
		sizeAdjust('450 549') / sizeAdjust('100 449'),
		2
	);
	expect(fallback.widths['sans 600'] / fallback.widths['sans 700']).toBeCloseTo(
		sizeAdjust('550 649') / sizeAdjust('650 900'),
		2
	);

	for (const { name } of samples) {
		expect(Math.abs(fallback.widths[name] / real.widths[name] - 1), `${name}: width`).toBeLessThan(
			0.02
		);
		const expected = real.lines[name];
		const actual = fallback.lines[name];
		expect(actual.length, `${name}: lines`).toBe(expected.length);
		for (const [index, line] of actual.entries()) {
			const reference = expected[index];
			expect(Math.abs(line.top - reference.top), `${name}: line ${index} top`).toBeLessThan(0.5);
			expect(
				Math.abs(line.height - reference.height),
				`${name}: line ${index} height`
			).toBeLessThan(0.5);
		}
	}
});
