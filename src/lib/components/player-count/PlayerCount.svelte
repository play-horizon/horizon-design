<!--
@component
How many people are playing a game now: a live dot and the count. `inline` (the game page) shows the
count in bold followed by its label, wrapping onto more lines, the dot on the first, when it is
wider than what holds it; `overlay` (on game art) is a dark label with the count only, its label
kept for assistive technology. Either is as wide as its content in any layout, a flex column or a
grid included; `class="w-full"` stretches it. The app passes the count already formatted by the i18n
layer (`9,870`, `4.2k`) and the label translated (`playing now`). `live` false shows an idle dot,
for a game nobody is playing.
-->
<script lang="ts">
	import { cn } from '#lib/utils.js';

	let {
		count,
		label,
		variant = 'inline',
		live = true,
		class: className = '',
		...rest
	}: {
		/** The count, formatted for display. */
		count: string;
		/** What the count counts, such as "playing now". */
		label: string;
		/** `inline` for a page, `overlay` for a label over game art. */
		variant?: 'inline' | 'overlay';
		/** False when nobody is playing: the dot turns idle. */
		live?: boolean;
		/** Classes added to the outer element. */
		class?: string;
		/** Other attributes, passed on to the `<span>`. */
		[key: string]: unknown;
	} = $props();
</script>

<span
	class={cn(
		'inline-flex w-fit shrink-0 tabular-nums',
		variant === 'inline'
			? 'max-w-full items-start gap-1.75 text-base text-fg'
			: 'h-5 items-center gap-1.25 rounded-md bg-art-scrim px-1.75 text-xs font-semibold whitespace-nowrap text-on-art',
		className
	)}
	data-slot="player-count"
	data-variant={variant}
	{...rest}
>
	<!-- One line high, so the dot is centred on the first line of a wrapped label. Over art, the label is
	     dark in both themes, so the dot takes the dark theme's colours. -->
	<span class="flex h-[1lh] shrink-0 items-center" aria-hidden="true">
		<span
			class={cn(
				'rounded-full',
				variant === 'inline' ? 'size-1.75' : 'size-1.5',
				live ? 'bg-success' : 'bg-faint',
				live && variant === 'inline' && 'ring-3 ring-success/20'
			)}
			data-slot="player-count-dot"
			data-theme={variant === 'overlay' ? 'dark' : undefined}
		></span>
	</span>
	{#if variant === 'inline'}
		<span class="min-w-0" data-slot="player-count-text">
			<b class="font-bold whitespace-nowrap">{count}</b>
			{label}
		</span>
	{:else}
		<span>{count}</span>
		<span class="sr-only">{label}</span>
	{/if}
</span>
