/**
 * Where a panel (`Dialog`, `Sheet`, `Drawer`, `Popover`, a `Tour` step) puts the focus as it opens:
 * on the element the app marks with `autofocus` (or `data-autofocus`), else on the first field of
 * its content, else on the content itself. Ark's own choice is the first element that takes the
 * focus, which is the close button at the top: opened with the keyboard, the panel would show that
 * button's ring and tooltip at once, before anything was read. The panel passes the returned
 * function as Ark's `initialFocusEl`, or calls it as it opens where Ark has no such option.
 * @module
 */

/** What the app marks as the element to focus first. */
const marked = '[autofocus], [data-autofocus]';

/** The elements that are fields: text fields, lists and the buttons that open them, editors. */
const fields = [
	'input:not([type="hidden"])',
	'select',
	'textarea',
	'[contenteditable]:not([contenteditable="false"])',
	'[role="combobox"]'
].join(', ');

/**
 * Ark's `initialFocusEl` for the panel whose content has the id `contentId` in the document
 * `ownDocument` returns (read as the panel opens): the marked element,
 * else the first field the keyboard can reach, else the content (which Ark makes focusable). It
 * returns `null` while the content isn't in the page, and Ark then falls back on its own choice.
 */
export function firstFieldOrContent(
	contentId: string,
	ownDocument: () => Document
): () => HTMLElement | null {
	return () => {
		const content = ownDocument().getElementById(contentId);
		if (!content) return null;
		return content.querySelector<HTMLElement>(marked) ?? firstField(content) ?? content;
	};
}

/** The first field in `content` that the keyboard can reach. */
function firstField(content: HTMLElement): HTMLElement | null {
	const candidates = content.querySelectorAll<HTMLElement>(fields);
	return Array.from(candidates).find(isReachable) ?? null;
}

/**
 * Whether the keyboard can reach `element`: enabled, in the tab order, shown (not hidden by the
 * `hidden` attribute or by CSS) and not inert.
 */
function isReachable(element: HTMLElement): boolean {
	return (
		!element.matches(':disabled') &&
		element.tabIndex >= 0 &&
		element.checkVisibility({ visibilityProperty: true }) &&
		element.closest('[inert], [aria-hidden="true"]') === null
	);
}
