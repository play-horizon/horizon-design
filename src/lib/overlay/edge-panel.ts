/**
 * Sheet and Drawer draw to the window's edge. The header, scrolling body and footer share
 * the same gutters, so the footer's colour and the scroll area reach the edge too.
 * @module
 */
import { cn } from '#lib/utils.js';
import { overlayFooterClass } from './footer.js';

type Side = 'top' | 'bottom' | 'left' | 'right';

/** A side panel grows by its inset. On a narrow screen its other edge can reach the opposite inset too. */
export function edgePanelClass(side: Side) {
	return cn(
		'group/edge-panel pt-(--panel-top)',
		side === 'left' && 'max-w-[calc(var(--container-sm)+var(--overlay-inset-left))]',
		side === 'right' && 'max-w-[calc(var(--container-sm)+var(--overlay-inset-right))]',
		side === 'top' && 'max-h-[min(80vh,100%-var(--overlay-inset-bottom))]',
		side === 'bottom' && 'max-h-[min(80vh,100%-var(--overlay-inset-top))]',
		side === 'bottom' ? '[--panel-top:0px]' : '[--panel-top:var(--overlay-inset-top)]',
		side === 'top' ? '[--panel-bottom:0px]' : '[--panel-bottom:var(--overlay-inset-bottom)]',
		side === 'right'
			? '[--panel-left:max(0px,var(--overlay-inset-left)+100%-100vw)]'
			: '[--panel-left:var(--overlay-inset-left)]',
		side === 'left'
			? '[--panel-right:max(0px,var(--overlay-inset-right)+100%-100vw)]'
			: '[--panel-right:var(--overlay-inset-right)]'
	);
}

const gutters =
	'pl-[calc(--spacing(6)+var(--panel-left))] pr-[calc(--spacing(6)+var(--panel-right))]';

// Without a footer the body (or a heading on its own) reaches the bottom edge.
const lastPadding = 'last:pb-[calc(--spacing(6)+var(--panel-bottom))]';

/**
 * Leave part of the gap below the heading inside the scroller for the first field's focus ring.
 * A DrawerClose icon in the body needs the same room beside the title as the panel's own close button.
 */
export const edgeHeaderClass = cn(
	'flex shrink-0 flex-col space-y-1.5 pt-6 pb-4',
	gutters,
	lastPadding,
	'group-has-[[data-panel-close]]/edge-panel:pr-[calc(--spacing(7.5)+var(--spacing-control-sm)+var(--panel-right))]'
);

/** The scroll padding keeps a focused field, scrolled into view, far enough from the edge for its ring. */
export const edgeBodyClass = cn(
	'flex-1 scroll-py-2 overflow-auto pt-2 pb-6',
	gutters,
	lastPadding,
	'last:scroll-pb-[calc(--spacing(6)+var(--panel-bottom))]'
);

export const edgeFooterClass = cn(
	overlayFooterClass,
	gutters,
	'pb-[calc(--spacing(3)+var(--panel-bottom))]'
);

/** The first line is centred 2.25 rem below the inset. The small button grows at touch density. */
export const edgeCloseClass =
	'absolute top-[calc(var(--panel-top)+--spacing(9)-var(--spacing-control-sm)/2)] right-[calc(var(--panel-right)+--spacing(5.75))] text-muted';
