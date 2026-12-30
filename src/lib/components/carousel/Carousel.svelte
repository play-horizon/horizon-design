<!--
@component
A horizontal slideshow with previous and next controls and indicators (Ark Carousel);
`translations` name the slides and the controls and give the roles the carousel and its slides are
announced as. The arrows and the dots have no text, so each shows its name in a tooltip, the same
text as its accessible name. An arrow with nowhere to go (at the first or the last slide, without
`loop`) is off (`aria-disabled`, dimmed) but stays focusable: the focus stays on it, and its
tooltip still names it. The arrows are centred on the slides; each dot is drawn small inside a
24 px target (48 px under the touch density, where the arrows' hit areas grow to 48 px too), and
the keyboard focus draws the control ring around an arrow or a dot's target. When the system asks
for reduced motion, the arrows, the dots and the dots' keys (arrows, Home, End) change the slide
at once instead of scrolling to it.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { Carousel, type CarouselRootProps, type UseCarouselContext } from '@ark-ui/svelte';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';
	import { prefersReducedMotion } from '#lib/motion/page-transition.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import MingcuteLeftLine from '~icons/mingcute/left-line';
	import MingcuteRightLine from '~icons/mingcute/right-line';

	let {
		slides = [],
		label,
		class: className = '',
		showIndicators = true,
		showArrows = true,
		translations,
		ids: appIds,
		...rest
	}: {
		/** The slides, in order. */
		slides?: Snippet[];
		/** The carousel's accessible name, such as "Featured games". */
		label: string;
		/** Classes merged onto the root. */
		class?: string;
		/** Shows a dot per slide under the slides. */
		showIndicators?: boolean;
		/** Shows the previous and next buttons over the slides. */
		showArrows?: boolean;
		/**
		 * The accessible names Ark gives the slides (`item(index, count)`), the indicators
		 * (`indicator(index)`) and the buttons (`prevTrigger`, `nextTrigger`), and the roles the
		 * carousel and each slide are announced as (`roleDescription`, `slideRoleDescription`, such
		 * as "carousel" and "slide").
		 */
		translations: Required<
			Pick<
				NonNullable<CarouselRootProps['translations']>,
				'item' | 'indicator' | 'prevTrigger' | 'nextTrigger'
			>
		> & { roleDescription: string; slideRoleDescription: string };
		/** Ark's `ids`, merged with the ids the kit gives the buttons it adds a tooltip to, which win. */
		ids?: ComponentProps<typeof Carousel.Root>['ids'];
		/** Other props of Ark's `Carousel.Root`: `page` and `onPageChange`, `loop`, `slidesPerPage`. */
		[key: string]: unknown;
	} = $props();

	/** The look of the previous and next buttons, which differ only by their side. */
	const arrowClass = cn(
		'hit-area inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-raised text-fg shadow-sm transition-colors not-aria-disabled:hover:bg-background aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
		focusRing.control
	);

	// The tooltips and the carousel name each button with the same id: the tooltip finds its
	// trigger by it, and the carousel moves the focus between its dots by it.
	const componentId = $props.id();
	const ids = {
		prevTrigger: `${componentId}-previous`,
		nextTrigger: `${componentId}-next`,
		indicator: (index: number) => `${componentId}-indicator-${index}`
	};

	const slideCount = $derived(slides.length);

	// Ark scrolls to a page smoothly from JavaScript, which no CSS can make instant, unless it is
	// asked to scroll `instant`ly. Under reduced motion, the kit's controls ask it so: they handle
	// the event first (capture), and Ark skips an event already handled (`defaultPrevented`).

	/**
	 * A click handler that, under reduced motion, runs `move` in place of Ark's smooth scroll; a
	 * click already handled, such as one an arrow that is off refuses, is left alone.
	 */
	function atOnce(move: () => void): (event: MouseEvent) => void {
		return (event) => {
			if (event.defaultPrevented || !prefersReducedMotion()) return;
			event.preventDefault();
			move();
		};
	}

	/**
	 * The dots' keys, under reduced motion: the previous or next page (the arrow keys follow the
	 * reading direction), the first or the last, reached at once, then the focus on its dot, as Ark
	 * does.
	 */
	function moveByKey(
		event: KeyboardEvent & { currentTarget: HTMLElement },
		carousel: UseCarouselContext
	): void {
		if (!prefersReducedMotion()) return;
		const rtl = event.currentTarget.dir === 'rtl';
		const moves: Record<string, () => void> = {
			ArrowLeft: () => (rtl ? carousel().scrollNext(true) : carousel().scrollPrev(true)),
			ArrowRight: () => (rtl ? carousel().scrollPrev(true) : carousel().scrollNext(true)),
			Home: () => carousel().scrollTo(0, true),
			End: () => carousel().scrollTo(carousel().pageSnapPoints.length - 1, true)
		};
		const move = moves[event.key];
		if (!move) return;
		event.preventDefault();
		move();
		const { ownerDocument } = event.currentTarget;
		ownerDocument.getElementById(ids.indicator(carousel().page))?.focus({ preventScroll: true });
	}
	const { roleDescription, slideRoleDescription, ...arkTranslations } = $derived(translations);
</script>

<Carousel.Root
	{slideCount}
	ids={{ ...appIds, ...ids }}
	translations={arkTranslations}
	aria-roledescription={roleDescription}
	aria-label={label}
	class={cn('relative w-full overflow-hidden rounded-xl', className)}
	data-slot="carousel"
	{...rest}
>
	<Carousel.Context>
		{#snippet render(carousel)}
			<!-- The arrows are placed against the slides alone, not the dots under them. -->
			<div class="relative" data-slot="carousel-viewport">
				<Carousel.ItemGroup class="flex touch-pan-y items-start" data-slot="carousel-item-group">
					<!-- Slides are snippets with no identity of their own, given in a fixed order: keyed by place. -->
					{#each slides as slide, i (i)}
						<Carousel.Item
							index={i}
							aria-roledescription={slideRoleDescription}
							class="min-w-0 shrink-0 grow-0 basis-full"
							data-slot="carousel-item"
						>
							{@render slide()}
						</Carousel.Item>
					{/each}
				</Carousel.ItemGroup>
				{#if showArrows}
					<Tooltip content={arkTranslations.prevTrigger} triggerId={ids.prevTrigger}>
						{#snippet trigger(props)}
							<!-- At the first slide, Ark would disable it natively: it stays focusable instead. -->
							<Carousel.PrevTrigger
								{...mergeProps(
									props,
									{ onclickcapture: atOnce(() => carousel().scrollPrev(true)) },
									focusableDisabled(!carousel().canScrollPrev)
								)}
								aria-label={arkTranslations.prevTrigger}
								class={['absolute top-1/2 left-3 z-10', arrowClass]}
								data-slot="carousel-previous"
							>
								<MingcuteLeftLine class="size-4" aria-hidden="true" />
							</Carousel.PrevTrigger>
						{/snippet}
					</Tooltip>
					<Tooltip content={arkTranslations.nextTrigger} triggerId={ids.nextTrigger}>
						{#snippet trigger(props)}
							<!-- At the last slide, Ark would disable it natively: it stays focusable instead. -->
							<Carousel.NextTrigger
								{...mergeProps(
									props,
									{ onclickcapture: atOnce(() => carousel().scrollNext(true)) },
									focusableDisabled(!carousel().canScrollNext)
								)}
								aria-label={arkTranslations.nextTrigger}
								class={['absolute top-1/2 right-3 z-10', arrowClass]}
								data-slot="carousel-next"
							>
								<MingcuteRightLine class="size-4" aria-hidden="true" />
							</Carousel.NextTrigger>
						{/snippet}
					</Tooltip>
				{/if}
			</div>
			{#if showIndicators}
				<Carousel.IndicatorGroup
					class="flex items-center justify-center py-1"
					data-slot="carousel-indicators"
					onkeydowncapture={(event: KeyboardEvent & { currentTarget: HTMLElement }) =>
						moveByKey(event, carousel)}
				>
					<!-- eslint-disable-next-line @typescript-eslint/no-unused-vars -->
					{#each slides as _, i (i)}
						{@const name = arkTranslations.indicator(i)}
						<Tooltip content={name} triggerId={ids.indicator(i)}>
							{#snippet trigger(props)}
								<!-- A 24 px target (WCAG 2.5.8; 48 px under the touch density) around the
								     small dot its ::after draws. The dots' row is 4 px taller than them on
								     each side, so the carousel, which clips its slides, leaves their focus
								     ring whole. -->
								<Carousel.Indicator
									{...props}
									index={i}
									aria-label={name}
									class={cn(
										'hit-area flex size-6 items-center justify-center rounded-full after:size-1.5 after:rounded-full after:bg-faint after:transition-all data-current:after:w-4 data-current:after:bg-primary touch:size-touch-target',
										focusRing.control
									)}
									data-slot="carousel-indicator"
									onclickcapture={atOnce(() => carousel().scrollTo(i, true))}
								/>
							{/snippet}
						</Tooltip>
					{/each}
				</Carousel.IndicatorGroup>
			{/if}
		{/snippet}
	</Carousel.Context>
</Carousel.Root>
