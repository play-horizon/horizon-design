<!--
@component
A game editor's history: the entries of a document's timeline, newest first, one per row of a
virtual list, so any length of history costs one screenful. Each entry sits on a line drawn down
the list, at its dot (or the app's `marker`, such as its author's avatar), with its title and,
under it, its detail (who and when, formatted by the app) in muted text, each cut with an ellipsis.

The list is a listbox: the arrows, Page Up and Page Down, Home and End choose an entry, and so does
a press; `selectedId` binds the chosen entry, and `onSelect` reports each choice, so the app can
preview the document as it was there. The chosen entry is filled with the hover tint, its dot in the
primary colour; with `actions`, the chosen entry's title and its actions (such as a Restore button)
show in a bar under the list, `actions` being given the title's id too, so a button can say which
entry it acts on. `label` names the list, and `emptyText` shows while there is no
entry. Under the touch density, every row is at least a touch target high.
-->
<script module lang="ts">
	/** An entry of the timeline. */
	export interface TimelineEntry {
		/** Unique among the entries. */
		id: string;
		/** What happened, such as "Moved Coin". */
		title: string;
		/** Who and when, formatted, such as "Ada · 2 minutes ago". */
		detail?: string;
	}
</script>

<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { touchTargetPixels } from '#lib/density.svelte.js';
	import VirtualList from '../../components/virtual-list/VirtualList.svelte';
	import { rowAfterKey } from '../list-keys';

	let {
		class: className = '',
		entries,
		label,
		emptyText,
		selectedId = $bindable(null),
		itemHeight = 44,
		marker,
		actions,
		onSelect
	}: {
		/** Classes merged onto the timeline. */
		class?: string;
		/** The entries, newest first. */
		entries: readonly TimelineEntry[];
		/** The list's name, such as "History". */
		label: string;
		/** Shown while there is no entry, such as "No changes yet." */
		emptyText: string;
		/** The chosen entry's id (bindable), or `null`. */
		selectedId?: string | null;
		/** The height of every row, in pixels; under the touch density, at least a touch target. */
		itemHeight?: number;
		/** Drawn on the line at an entry, in a 20 px circle, in place of the dot. */
		marker?: Snippet<[TimelineEntry]>;
		/**
		 * The chosen entry's actions, shown with its title in a bar under the list. The second
		 * argument is the title's id, for a button's `aria-describedby`: it says which entry a
		 * Restore button restores.
		 */
		actions?: Snippet<[TimelineEntry, string]>;
		/** Called with the entry chosen by the keyboard or a press. */
		onSelect?: (entry: TimelineEntry) => void;
	} = $props();

	const id = $props.id();
	const selectedIndex = $derived(entries.findIndex((entry) => entry.id === selectedId));
	const selected = $derived(selectedIndex >= 0 ? entries[selectedIndex] : undefined);

	let timeline = $state<HTMLElement>();
	let list = $state<VirtualList<TimelineEntry>>();
	const rowHeight = $derived(Math.max(itemHeight, (timeline && touchTargetPixels(timeline)) ?? 0));

	function rowId(entry: TimelineEntry): string {
		return `${id}-entry-${encodeURIComponent(entry.id)}`;
	}

	async function choose(index: number) {
		const entry = entries[index];
		if (!entry) return;
		if (entry.id !== selectedId) {
			selectedId = entry.id;
			onSelect?.(entry);
		}
		// Once the bar of actions shows, which takes its height from the list.
		await tick();
		list?.scrollToIndex(index);
	}

	function handleKeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		const page = Math.floor(event.currentTarget.clientHeight / rowHeight);
		const next = rowAfterKey(event.key, selectedIndex, entries.length, page);
		if (next === null) return;
		event.preventDefault();
		choose(next);
	}
</script>

<div
	bind:this={timeline}
	data-slot="timeline"
	class={cn('flex min-h-0 flex-col text-xs', className)}
>
	<div class="relative min-h-0 flex-1">
		<VirtualList
			bind:this={list}
			items={entries}
			itemHeight={rowHeight}
			key={(entry) => entry.id}
			keepIndex={selectedIndex}
			role="listbox"
			aria-label={label}
			aria-activedescendant={selected ? rowId(selected) : undefined}
			tabindex={0}
			class="absolute inset-0"
			onkeydown={handleKeydown}
			onclick={(event: MouseEvent) => {
				const row = (event.target as Element).closest<HTMLElement>('[data-index]');
				if (row) choose(Number(row.dataset.index));
			}}
		>
			{#snippet row(entry, index)}
				<div
					id={rowId(entry)}
					role="option"
					aria-selected={entry.id === selectedId}
					data-slot="timeline-entry"
					data-index={index}
					class={cn(
						'flex h-full cursor-default items-center gap-2.5 overflow-hidden pr-2 pl-2.5 select-none',
						entry.id === selectedId ? 'bg-hover' : 'hover:bg-hover/50'
					)}
				>
					<!-- The line runs through the rail, from the first entry's dot to the last's. -->
					<span
						class="relative flex h-full w-5 shrink-0 items-center justify-center"
						aria-hidden="true"
					>
						<span
							class={cn(
								'absolute left-1/2 w-px -translate-x-1/2 bg-border-strong',
								index === 0 ? 'top-1/2' : 'top-0',
								index === entries.length - 1 ? 'bottom-1/2' : 'bottom-0'
							)}
							data-slot="timeline-line"
						></span>
						{#if marker}
							<span
								class="relative flex size-5 items-center justify-center overflow-hidden rounded-full"
							>
								{@render marker(entry)}
							</span>
						{:else}
							<span
								class={cn(
									'relative size-2.5 rounded-full border-2',
									entry.id === selectedId
										? 'border-primary bg-primary'
										: 'border-border-strong bg-surface'
								)}
								data-slot="timeline-dot"
							></span>
						{/if}
					</span>
					<span class="grid min-w-0 flex-1">
						<span class="truncate text-fg">{entry.title}</span>
						{#if entry.detail}
							<span class="truncate text-muted">{entry.detail}</span>
						{/if}
					</span>
				</div>
			{/snippet}
		</VirtualList>
		{#if entries.length === 0}
			<p
				class="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center text-muted"
				data-slot="timeline-empty"
			>
				{emptyText}
			</p>
		{/if}
	</div>
	{#if selected && actions}
		<div
			class="flex shrink-0 items-center gap-2 border-t border-border p-2"
			data-slot="timeline-actions"
		>
			<span id="{id}-chosen-title" class="min-w-0 flex-1 truncate text-fg-2">{selected.title}</span>
			{@render actions(selected, `${id}-chosen-title`)}
		</div>
	{/if}
</div>
