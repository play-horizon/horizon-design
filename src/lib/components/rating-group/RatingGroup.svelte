<!--
@component
A row of stars to give a rating (Ark RatingGroup). `label` names the group; `translations` names
each star (`ratingValueText`, "3 stars") and gives the role a star is announced as
(`roleDescription`). `value` binds the rating; without it, Ark's `defaultValue` sets the first one.
With Ark's `allowHalf`, a half rating fills half a star. A star shows its focus ring only when the
keyboard moved to it: Ark focuses the chosen star from script after a click, which the browser's
`:focus-visible` counts as keyboard focus. The ring is the kit's control ring, 2 px outside the
star. Read-only stars show no pointer, and a disabled group dims its label and its stars.
-->
<script lang="ts">
	import {
		RatingGroup,
		type RatingGroupRootProps,
		type RatingGroupValueChangeDetails
	} from '@ark-ui/svelte';
	import { on } from 'svelte/events';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import { cn } from '#lib/utils.js';
	import MingcuteStarFill from '~icons/mingcute/star-fill';

	let {
		class: className = '',
		label,
		count = 5,
		value = $bindable(),
		onValueChange,
		translations,
		...rest
	}: {
		/** Classes added to the root, around the label and the stars. */
		class?: string;
		/** The group's visible label, which names it, such as "Your rating". */
		label: string;
		/** How many stars there are. */
		count?: number;
		/** The rating, from 1 to `count`. */
		value?: number;
		/** Called on every change of the rating, after `value` is updated. */
		onValueChange?: (details: RatingGroupValueChangeDetails) => void;
		/**
		 * `ratingValueText(index)` names each star, such as "3 stars"; `roleDescription` is the role
		 * a star is announced as, such as "rating".
		 */
		translations: Required<
			Pick<NonNullable<RatingGroupRootProps['translations']>, 'ratingValueText'>
		> & { roleDescription: string };
		/** Other props of Ark's `RatingGroup.Root`. */
		[key: string]: unknown;
	} = $props();

	const { roleDescription, ...arkTranslations } = $derived(translations);

	// Whether the last input was the keyboard, as the browser's own heuristic for `:focus-visible`
	// decides for focus it gives itself: a key other than a modifier shortcut sets it, a pointer
	// press clears it.
	let keyboardModality = $state(true);

	function onKeyDown(event: KeyboardEvent) {
		if (event.metaKey || event.altKey || event.ctrlKey) return;
		keyboardModality = true;
	}

	const environment = useEnvironmentContext();
	$effect(() => {
		const document = environment().getDocument();
		const stopKeys = on(document, 'keydown', onKeyDown, { capture: true });
		const stopPresses = on(document, 'pointerdown', () => (keyboardModality = false), {
			capture: true
		});
		return () => {
			stopKeys();
			stopPresses();
		};
	});
</script>

<RatingGroup.Root
	translations={arkTranslations}
	{count}
	{value}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	class={cn('flex flex-col gap-1.5', className)}
	data-slot="rating-group"
	{...rest}
>
	<RatingGroup.Label
		class="text-sm font-medium data-disabled:opacity-50"
		data-slot="rating-group-label"
	>
		{label}
	</RatingGroup.Label>
	<RatingGroup.Context>
		{#snippet render(api)}
			<RatingGroup.Control
				class="group/rating flex items-center gap-1 data-disabled:opacity-50 touch:gap-7"
				data-keyboard-modality={keyboardModality || undefined}
			>
				{#each api().items as item (item)}
					<RatingGroup.Item
						index={item}
						aria-roledescription={roleDescription}
						class="group/star hit-area relative rounded-sm text-muted transition-colors outline-none group-data-keyboard-modality/rating:focus-visible:ring-[length:var(--focus-ring-width)] group-data-keyboard-modality/rating:focus-visible:ring-primary-strong group-data-keyboard-modality/rating:focus-visible:ring-offset-[length:var(--focus-ring-offset)] group-data-keyboard-modality/rating:focus-visible:ring-offset-background data-highlighted:not-data-half:text-warning data-readonly:cursor-default focus-lift:group-data-keyboard-modality/rating:focus-visible:[scale:var(--focus-lift-scale)]"
					>
						<MingcuteStarFill class="size-5" aria-hidden="true" />
						<MingcuteStarFill
							class="absolute inset-0 hidden size-5 text-warning [clip-path:inset(0_50%_0_0)] group-data-half/star:block rtl:[clip-path:inset(0_0_0_50%)]"
							aria-hidden="true"
						/>
					</RatingGroup.Item>
				{/each}
			</RatingGroup.Control>
		{/snippet}
	</RatingGroup.Context>
	<RatingGroup.HiddenInput />
</RatingGroup.Root>
