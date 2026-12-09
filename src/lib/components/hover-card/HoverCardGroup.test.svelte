<!--
@component
Test fixture of `HoverCardGroup`: a row of links to titles' pages, each a trigger of the one card
the row shares, which shows the title it is on, and a button after them. `titles` may change (a
title removed takes its trigger away), `valuePrefix` comes before each trigger's value (changing it
changes the values of triggers that stay), and `shown` unmounts the whole group.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import HoverCardGroup from './HoverCardGroup.svelte';
	import HoverCardTrigger from './HoverCardTrigger.svelte';

	let {
		titles,
		valuePrefix = '',
		shown = true,
		ids,
		openDelay,
		focusOpenDelay
	}: {
		/** The titles of the row, by id. */
		titles: { id: string; name: string }[];
		/** What comes before each trigger's value. */
		valuePrefix?: string;
		/** Whether the group is mounted. */
		shown?: boolean;
		/** The group's `ids`, with the content's. */
		ids?: ComponentProps<typeof HoverCardGroup>['ids'];
		/** The group's `openDelay`. */
		openDelay?: number;
		/** The group's `focusOpenDelay`. */
		focusOpenDelay?: number;
	} = $props();
</script>

{#if shown}
	<HoverCardGroup ids={{ content: 'preview', ...ids }} {openDelay} {focusOpenDelay}>
		<ul>
			{#each titles as title (title.id)}
				<li>
					<HoverCardTrigger value={valuePrefix + title.id}>
						{#snippet asTrigger(props)}
							<a href="/titles/{title.id}" {...props}>{title.name}</a>
						{/snippet}
					</HoverCardTrigger>
				</li>
			{/each}
		</ul>
		{#snippet card(value)}
			<p>
				Preview of {titles.find((title) => valuePrefix + title.id === value)?.name ??
					'a title gone'}
			</p>
		{/snippet}
	</HoverCardGroup>
{/if}
<button type="button">Next</button>
