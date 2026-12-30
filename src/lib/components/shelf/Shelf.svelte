<!--
@component
A row of cards that scrolls sideways, under its `heading`: with the wheel or a finger, by moving the
focus from card to card, or with the previous and next buttons at the heading's end, which move it by
the cards in view: a card cut by the row's edge comes whole. The buttons are there only while the cards don't all fit; at an end of the row,
the one with nowhere to go is off but stays focusable. The row is a list: each card is an `<li>`
among the children, with a width of its own (`w-56`), and stops at the row's start.

The row runs `--shelf-bleed` (8 px) past its box on both sides, so a card's focus ring and shadow are
never cut; set it to the page's padding for cards that scroll to the page's edges.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { prefersReducedMotion } from '#lib/motion/page-transition.js';
	import { cn } from '#lib/utils.js';
	import IconButton from '../icon-button/IconButton.svelte';
	import MingcuteLeftLine from '~icons/mingcute/left-line';
	import MingcuteRightLine from '~icons/mingcute/right-line';

	let {
		heading,
		labels,
		children,
		class: className = ''
	}: {
		/** What the row holds, at its start: a heading, and a link to the rest. */
		heading?: Snippet;
		/** The names of the two buttons, translated, such as "Previous popular games". */
		labels: { previous: string; next: string };
		/** The cards, in order, each an `<li>` with a width of its own. */
		children: Snippet;
		/** Classes merged onto the root, such as `[--shelf-bleed:2.5rem]`. */
		class?: ClassValue | null;
	} = $props();

	let viewport = $state<HTMLElement>();
	/** Whether cards are out of view before the first one shown, and after the last one. */
	let hidden = $state({ before: false, after: false });

	/** Reads which sides hide cards. The position is negative in a right-to-left page. */
	function measure(element: HTMLElement): void {
		const scrolled = Math.abs(element.scrollLeft);
		const furthest = element.scrollWidth - element.clientWidth;
		// A position can end a fraction of a pixel short of the furthest one.
		hidden = { before: scrolled > 1, after: scrolled < furthest - 1 };
	}

	/** Measures the row again when it is scrolled, and when it or its cards change size. */
	function followRow(element: HTMLElement): () => void {
		const update = () => measure(element);
		const observer = new ResizeObserver(update);
		observer.observe(element);
		if (element.firstElementChild) observer.observe(element.firstElementChild);
		element.addEventListener('scroll', update, { passive: true });
		return () => {
			observer.disconnect();
			element.removeEventListener('scroll', update);
		};
	}

	/** Where each card starts and ends, in the direction of reading, from the start of the row in view. */
	function placeCards(row: HTMLElement, reading: 1 | -1, inView: number) {
		const box = row.getBoundingClientRect();
		const middle = box.left + box.width / 2;
		return [...(row.firstElementChild?.children ?? [])].map((card) => {
			const { left, right } = card.getBoundingClientRect();
			const [start, end] = reading === 1 ? [left, right] : [right, left];
			return {
				start: (start - middle) * reading + inView / 2,
				end: (end - middle) * reading + inView / 2
			};
		});
	}

	/**
	 * Moves the row by the cards in view, on (1) to the first card that isn't whole, or back (-1) to
	 * the card that leaves the last one before the row whole at its end. A card wider than the row
	 * counts as seen once its start is.
	 */
	function move(direction: 1 | -1): void {
		if (!viewport) return;
		const style = getComputedStyle(viewport);
		const inView =
			viewport.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
		const reading = style.direction === 'rtl' ? -1 : 1;
		const cards = placeCards(viewport, reading, inView);
		// A card can lie a fraction of a pixel past an edge it stops at.
		const before = cards.filter((card) => card.start < -1);
		const last = before.at(-1);
		const target =
			direction === 1
				? cards.find((card) => card.start > 1 && card.end > inView + 1)
				: last && (before.find((card) => last.end - card.start <= inView + 1) ?? last);
		// On from a last card wider than the row, the rest of it: the row's end.
		const distance = target?.start ?? direction * viewport.scrollWidth;
		viewport.scrollBy({
			left: distance * reading,
			behavior: prefersReducedMotion() ? 'instant' : 'smooth'
		});
	}

	const overflows = $derived(hidden.before || hidden.after);
</script>

<div class={cn('min-w-0 [--shelf-bleed:0.5rem]', className)} data-slot="shelf">
	{#if heading || overflows}
		<div class="mb-3 flex min-h-control-md items-center gap-3" data-slot="shelf-header">
			<div class="min-w-0 flex-1">{@render heading?.()}</div>
			{#if overflows}
				<div class="flex shrink-0 gap-1">
					<IconButton
						label={labels.previous}
						disabled={!hidden.before}
						onclick={() => move(-1)}
						data-slot="shelf-previous"
					>
						<MingcuteLeftLine class="rtl:-scale-x-100" aria-hidden="true" />
					</IconButton>
					<IconButton
						label={labels.next}
						disabled={!hidden.after}
						onclick={() => move(1)}
						data-slot="shelf-next"
					>
						<MingcuteRightLine class="rtl:-scale-x-100" aria-hidden="true" />
					</IconButton>
				</div>
			{/if}
		</div>
	{/if}
	<div
		bind:this={viewport}
		{@attach followRow}
		class="-mx-(--shelf-bleed) -my-3 snap-x snap-proximity scroll-px-(--shelf-bleed) scrollbar-none overflow-x-auto overscroll-x-contain px-(--shelf-bleed) py-3 [&::-webkit-scrollbar]:hidden"
		data-slot="shelf-viewport"
	>
		<!-- The role is said: Safari drops a list's once its markers are gone. -->
		<ul role="list" class="flex w-max gap-4 *:shrink-0 *:snap-start" data-slot="shelf-cards">
			{@render children()}
		</ul>
	</div>
</div>
