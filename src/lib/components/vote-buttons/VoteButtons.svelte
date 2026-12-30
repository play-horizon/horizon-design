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
`variant="floating"` is the row of actions of a page over a picture: a frosted pill as high as an
`xl` button, a line between the two, and the vote in the accent, its icon filled.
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
	import MingcuteThumbDown2Fill from '~icons/mingcute/thumb-down-2-fill';
	import MingcuteThumbDown2Line from '~icons/mingcute/thumb-down-2-line';
	import MingcuteThumbUp2Fill from '~icons/mingcute/thumb-up-2-fill';
	import MingcuteThumbUp2Line from '~icons/mingcute/thumb-up-2-line';

	let {
		vote = $bindable(null),
		upCount,
		downCount,
		labels,
		variant = 'default',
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
		/** The look: a segmented track, or a pill over a picture, beside other `floating` controls. */
		variant?: 'default' | 'floating';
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
		{ choice: 'up', Icon: MingcuteThumbUp2Line, FilledIcon: MingcuteThumbUp2Fill },
		{ choice: 'down', Icon: MingcuteThumbDown2Line, FilledIcon: MingcuteThumbDown2Fill }
	] as const;

	/** Each look: the track's, a button's, its icon's, and the button's of the vote given. */
	const looks = {
		default: {
			track: [segmentedTrack.track, segmentedTrack.sizes.md.track],
			// An `md` control's height less the track's border and padding (2 × 4 px).
			button: ['h-5.5 gap-1.5 px-2.5 text-sm', segmentedTrack.sizes.md.segment],
			icon: 'size-3.5',
			voted: ['text-fg', segmentedTrack.raised]
		},
		floating: {
			track: 'h-control-xl floating rounded-full shadow-md',
			button:
				'h-full gap-2 rounded-full px-5 text-md not-first:before:absolute not-first:before:start-0 not-first:before:h-5 not-first:before:w-px not-first:before:bg-border-strong',
			icon: 'size-5',
			voted: 'text-primary-strong not-aria-disabled:hover:text-primary-strong'
		}
	} as const;
	const look = $derived(looks[variant]);
</script>

<div
	role="group"
	aria-label={labels.group}
	class={cn('inline-flex h-fit w-fit', look.track, className)}
	data-slot="vote-buttons"
	data-variant={variant}
>
	{#each buttons as { choice, Icon, FilledIcon } (choice)}
		{@const label = choice === 'up' ? labels.up : labels.down}
		{@const count = choice === 'up' ? upCount : downCount}
		<Tooltip content={label}>
			{#snippet trigger(props)}
				<!-- The press runs beside the tooltip's own click handler, which closes it. -->
				<button
					{...mergeProps(props, { onclick: () => press(choice) }, focusableDisabled(disabled))}
					type="button"
					aria-pressed={vote === choice}
					class={cn(
						'hit-area relative inline-flex items-center text-muted tabular-nums transition-colors not-aria-disabled:hover:text-fg aria-disabled:cursor-not-allowed aria-disabled:opacity-50 touch:min-w-touch-target',
						look.button,
						focusRing.control,
						vote === choice && ['font-semibold', look.voted]
					)}
					data-slot="vote-button"
				>
					{#if variant === 'floating' && vote === choice}
						<FilledIcon class={look.icon} aria-hidden="true" />
					{:else}
						<Icon class={look.icon} aria-hidden="true" />
					{/if}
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
