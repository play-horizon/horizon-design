<!--
@component
A countdown or a stopwatch (Ark Timer): the time as hours, minutes and seconds, led by the days
from one day on (`01:02:00:00`: digits and colons only, so nothing needs translating), and two
icon buttons (`IconButton`s) named by `labels` (their accessible names and their tooltips): one
that starts, pauses and resumes it, its name and icon following the timer's state, and one that
resets it. Both stay in place, so the focus stays on the button pressed. It starts paused, unless
`autoStart` is set.
-->
<script lang="ts" module>
	/** The accessible names of the timer's buttons. */
	export interface TimerLabels {
		/** The start button's name, such as "Start". */
		start: string;
		/** The pause button's name, such as "Pause". */
		pause: string;
		/** The resume button's name, such as "Resume". */
		resume: string;
		/** The reset button's name, such as "Reset". */
		reset: string;
	}
</script>

<script lang="ts">
	import { Timer } from '@ark-ui/svelte';
	import MingcutePlayFill from '~icons/mingcute/play-fill';
	import MingcutePauseFill from '~icons/mingcute/pause-fill';
	import MingcuteRefresh2Line from '~icons/mingcute/refresh-2-line';
	import { cn } from '#lib/utils.js';
	import IconButton from '../icon-button/IconButton.svelte';

	let {
		class: className = '',
		countdown = false,
		startMs = 0,
		autoStart = false,
		labels,
		...rest
	}: {
		/** Classes merged onto Ark's `Timer.Root`. */
		class?: string;
		/** Counts down from `startMs` instead of up. */
		countdown?: boolean;
		/** The time it starts from, in milliseconds. */
		startMs?: number;
		/** Starts it as soon as it shows; otherwise it waits, paused, for its start button. */
		autoStart?: boolean;
		/** The buttons' names, translated: the first button's follows the timer's state. */
		labels: TimerLabels;
		/** Other props of Ark's `Timer.Root`, such as `targetMs` or `onComplete`. */
		[key: string]: unknown;
	} = $props();
</script>

<Timer.Root
	{countdown}
	{startMs}
	{autoStart}
	class={cn('flex flex-col items-center gap-4', className)}
	data-slot="timer"
	{...rest}
>
	<Timer.Context>
		{#snippet render(timer)}
			{@const action = timer().running ? 'pause' : timer().paused ? 'resume' : 'start'}
			<div
				class="flex items-center gap-1 font-mono text-3xl font-bold text-fg tabular-nums"
				data-slot="timer-time"
			>
				{#if timer().time.days > 0}
					<span class="rounded-lg bg-hover px-3 py-2">{timer().formattedTime.days}</span>
					<span class="text-muted">:</span>
				{/if}
				<span class="rounded-lg bg-hover px-3 py-2">{timer().formattedTime.hours}</span>
				<span class="text-muted">:</span>
				<span class="rounded-lg bg-hover px-3 py-2">{timer().formattedTime.minutes}</span>
				<span class="text-muted">:</span>
				<span class="rounded-lg bg-hover px-3 py-2">{timer().formattedTime.seconds}</span>
			</div>
			<!-- One button starts, pauses and resumes: Ark's action triggers hide the one pressed,
			     which would drop the focus to the page. -->
			<div class="flex items-center gap-2">
				<IconButton variant="default" label={labels[action]} onclick={() => timer()[action]()}>
					{#if action === 'pause'}
						<MingcutePauseFill aria-hidden="true" />
					{:else}
						<MingcutePlayFill aria-hidden="true" />
					{/if}
				</IconButton>
				<IconButton variant="default" label={labels.reset} onclick={() => timer().reset()}>
					<MingcuteRefresh2Line aria-hidden="true" />
				</IconButton>
			</div>
		{/snippet}
	</Timer.Context>
</Timer.Root>
