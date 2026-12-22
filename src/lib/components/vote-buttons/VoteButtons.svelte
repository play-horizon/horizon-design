<!--
@component
Up and down votes, side by side on a segmented track, each with its count: the current account's
vote is raised, the look of every segmented track of the kit. Pressing it again takes the vote back
(`vote` becomes null). Each button is named in a tooltip, `labels.up` or `labels.down`, which also
starts its accessible name, before the count. The app passes the counts formatted by the i18n layer
and the labels translated; `disabled` when the account may not vote, with the reason said next to
the buttons: the buttons are dimmed and refuse presses, but stay focusable (`aria-disabled`), so
their tooltips still name them. A vote doesn't change the buttons' size. The track is as wide as its
buttons in any layout, a flex column or a grid included; `class="w-full"` stretches it.
-->
<script lang="ts" module>
	/** An account's vote: up, down, or none. */
	export type Vote = 'up' | 'down' | null;

	/** The accessible texts of the vote buttons. */
	export interface VoteLabels {
		/** The group's name, such as "Vote". */
		group: string;
		/** The up button's name and tooltip, such as "Vote up"; the count follows it in its name. */
		up: string;
		/** The down button's name and tooltip, such as "Vote down". */
		down: string;
	}
</script>

<script lang="ts">
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';
	import { segmentedTrack } from '#lib/segmented-track/segmented-track.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import MingcuteThumbUp2Line from '~icons/mingcute/thumb-up-2-line';
	import MingcuteThumbDown2Line from '~icons/mingcute/thumb-down-2-line';

	let {
		vote = $bindable(null),
		upCount,
		downCount,
		labels,
		disabled = false,
		onVote,
		class: className = ''
	}: {
		/** The account's vote. */
		vote?: Vote;
		/** The number of up votes, formatted for display. */
		upCount: string;
		/** The number of down votes, formatted for display. */
		downCount: string;
		/** The buttons' accessible names, translated. */
		labels: VoteLabels;
		/**
		 * Refuses votes, for an account that may not vote; the counts still show, and the buttons
		 * stay focusable.
		 */
		disabled?: boolean;
		/** Called with the new vote when the account votes or takes its vote back. */
		onVote?: (vote: Vote) => void;
		/** Classes merged onto the `<div>`. */
		class?: string;
	} = $props();

	function press(choice: 'up' | 'down') {
		if (disabled) return;
		vote = vote === choice ? null : choice;
		onVote?.(vote);
	}

	const buttons = [
		{ choice: 'up', Icon: MingcuteThumbUp2Line },
		{ choice: 'down', Icon: MingcuteThumbDown2Line }
	] as const;
</script>

<div
	role="group"
	aria-label={labels.group}
	class={cn(
		'inline-flex h-fit w-fit',
		segmentedTrack.track,
		segmentedTrack.sizes.md.track,
		className
	)}
	data-slot="vote-buttons"
>
	{#each buttons as { choice, Icon } (choice)}
		{@const label = choice === 'up' ? labels.up : labels.down}
		{@const count = choice === 'up' ? upCount : downCount}
		<Tooltip content={label}>
			{#snippet trigger(props)}
				<!-- An `md` control's height less the track's border and padding (2 × 4 px). -->
				<!-- The press runs beside the tooltip's own click handler, which closes it. -->
				<button
					{...mergeProps(props, { onclick: () => press(choice) }, focusableDisabled(disabled))}
					type="button"
					aria-pressed={vote === choice}
					class={cn(
						'hit-area inline-flex h-5.5 items-center gap-1.5 px-2.5 text-sm text-muted tabular-nums transition-colors not-aria-disabled:hover:text-fg aria-disabled:cursor-not-allowed aria-disabled:opacity-50 touch:min-w-touch-target',
						segmentedTrack.sizes.md.segment,
						focusRing.control,
						vote === choice && ['font-semibold text-fg', segmentedTrack.raised]
					)}
					data-slot="vote-button"
				>
					<Icon class="size-3.5" aria-hidden="true" />
					<span class="sr-only">{label}</span>
					<!-- A hidden semibold copy of the count (generated content, so it is neither read nor
					     found as text) reserves its width: the button keeps its size when a vote makes it
					     semibold. -->
					<span
						class="inline-grid after:invisible after:col-start-1 after:row-start-1 after:font-semibold after:content-[attr(data-count)]"
						data-count={count}
					>
						<span class="col-start-1 row-start-1">{count}</span>
					</span>
				</button>
			{/snippet}
		</Tooltip>
	{/each}
</div>
