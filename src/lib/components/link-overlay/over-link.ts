/**
 * What a card draws over its stretched link or button (the `::after` that covers the card): marks,
 * counts and lines of text, with maybe a control among them. A click on them is a click on the
 * card, while their own links and controls stay on top of it.
 *
 * `overLink` is the class string of the element drawn over the link. It leaves the pointer to the
 * link beneath, so everything a link does (a middle click, its context menu) works there too, but
 * for its controls, and for what shows something under the pointer (a tooltip's trigger, a
 * `title`). `clicksTo` hands the link the clicks on those last ones.
 * @module
 */
import type { Attachment } from 'svelte/attachments';

/**
 * What keeps its clicks to itself, a disabled one included. The list is spelled out in `overLink`
 * too, which Tailwind reads.
 */
const controls =
	'a[href],button,input,select,textarea,label,summary,[role=button],[tabindex],[aria-disabled=true]';

/**
 * The classes of an element drawn over a card's stretched link, itself at `z-1`. A tooltip's trigger
 * is known by Ark's `data-ownedby`. `:where` keeps the specificity at zero, so an element's own
 * `pointer-events` wins, except a disabled control's: a click on it does nothing, it doesn't
 * follow the card's link.
 */
export const overLink = [
	'relative z-2 pointer-events-none',
	'[:where(&_:is(a[href],button,input,select,textarea,label,summary,[role=button],[tabindex],[data-ownedby],[title]))]:pointer-events-auto',
	'[&_:is(:disabled,[aria-disabled=true])]:pointer-events-auto!'
].join(' ');

/**
 * An attachment for an element that has `overLink`: a click on one of its tooltip triggers or
 * titled elements, but not on a control, becomes the same click, with its modifier keys, on
 * `link()`, and that click only: the first one goes no further.
 */
export function clicksTo(link: () => HTMLElement | undefined): Attachment<HTMLElement> {
	return (element) => {
		const forward = (event: MouseEvent) => {
			if (event.defaultPrevented) return;
			if (event.target instanceof Element && event.target.closest(controls)) return;
			event.stopPropagation();
			link()?.dispatchEvent(new MouseEvent('click', event));
		};
		element.addEventListener('click', forward);
		return () => element.removeEventListener('click', forward);
	};
}
