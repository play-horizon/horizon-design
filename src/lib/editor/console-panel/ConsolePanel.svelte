<!--
@component
A game editor's console: the output lines of a running game (`ConsoleLine`: a level, a message, and
optionally its source, time, location and details), one per row of a virtual list, so any number
of lines costs one screenful. A row shows the level's icon (none for a plain log line), the time,
the source in its own column, as muted text, the message on one line, cut with an ellipsis, in the
level's colour (an error's in the danger colour; a warning's in the text colour, its icon alone in
the warning colour), and the location at its end. In a narrow panel, the location then the source shrink to leave the message its
room, and the toolbar wraps.

A toolbar above the list filters the lines: a search field (the message, the source and the
location, ignoring case) and a toggle per level, each with the level's count of lines, which shows
or hides that level's lines; `query` and `levels` bind. With `onClear`, a button clears the console:
the panel only reports the press, and the app empties `lines`.

The list is a listbox: the arrows, Page Up and Page Down, Home and End choose a line, and so does a
press. Under the list, the chosen line shows whole: its message, its details (a stack trace) in
the code font, both selectable, and with `onOpenLocation`, a button that opens its location; Enter
on a line, or a double click, opens it too. It takes 160 px at most, and what leaves the list
two rows and, in a panel whose height is set (by itself or by its parent), half of the height the two
share, and scrolls inside; a panel too low for two rows and a
line of it scrolls as a whole.

While the list is scrolled to its end, it stays there as lines arrive, so the newest line shows. A
chosen line stays in view, whatever arrives and however the filters change, until it is scrolled
out, unless it was the last of `lines`: the list then follows the next ones. Once `lines` is emptied,
the list starts again at its end.
`labels` holds every text. Under the touch density, every row is at least a touch target high.
-->
<script module lang="ts">
	/** The levels of a console line, from the plainest. */
	export type ConsoleLevel = 'log' | 'info' | 'warning' | 'error';

	/** A line of the console. */
	export interface ConsoleLine {
		/** Unique among the lines. */
		id: string;
		level: ConsoleLevel;
		/** The message; its first line shows in the row, all of it under the list once chosen. */
		message: string;
		/** Where it comes from, formatted, such as "Server". */
		source?: string;
		/** When it was written, formatted, such as "12:04:31". */
		time?: string;
		/** Where it was written, formatted, such as "Score saver:8". */
		location?: string;
		/** More about it, such as a stack trace, shown once the line is chosen. */
		details?: string;
	}
</script>

<script lang="ts">
	import { tick, untrack } from 'svelte';
	import MingcuteCloseCircleFill from '~icons/mingcute/close-circle-fill';
	import MingcuteWarningFill from '~icons/mingcute/warning-fill';
	import MingcuteInformationFill from '~icons/mingcute/information-fill';
	import MingcuteMessage4Line from '~icons/mingcute/message-4-line';
	import MingcuteSearchLine from '~icons/mingcute/search-line';
	import MingcuteDelete2Line from '~icons/mingcute/delete-2-line';
	import { windowOf } from '#lib/own-window.js';
	import { cn } from '#lib/utils.js';
	import { touchTargetPixels } from '#lib/density.svelte.js';
	import { Button } from '../../components/button/index.js';
	import { IconButton } from '../../components/icon-button/index.js';
	import { Input } from '../../components/input/index.js';
	import { Toggle } from '../../components/toggle/index.js';
	import Tooltip from '../../components/tooltip/Tooltip.svelte';
	import VirtualList from '../../components/virtual-list/VirtualList.svelte';
	import { rowAfterKey } from '../list-keys';

	let {
		class: className = '',
		lines,
		labels,
		query = $bindable(''),
		levels = $bindable(['log', 'info', 'warning', 'error']),
		itemHeight = 24,
		onClear,
		onOpenLocation
	}: {
		/** Classes merged onto the panel. */
		class?: string;
		/** The lines, oldest first. */
		lines: readonly ConsoleLine[];
		/** The panel's texts, translated. */
		labels: {
			/** The list's name, such as "Output". */
			list: string;
			/** The search field's name and placeholder, such as "Filter". */
			search: string;
			/**
			 * A level's toggle's name and tooltip, from the level and its count of lines, such as
			 * `${count} errors`.
			 */
			level: (level: ConsoleLevel, count: number) => string;
			/** The clear button's name and tooltip, such as "Clear the console". */
			clear: string;
			/** The location button's text, from the location, such as `Open ${location}`. */
			openLocation: (location: string) => string;
			/** Shown while there is no line, such as "No output yet." */
			empty: string;
			/** Shown while no line passes the filters, such as "No line matches the filters." */
			noMatch: string;
		};
		/** The search text (bindable). */
		query?: string;
		/** The levels shown (bindable). */
		levels?: ConsoleLevel[];
		/** The height of every row, in pixels; under the touch density, at least a touch target. */
		itemHeight?: number;
		/** Called when the clear button is pressed; without it, there is no clear button. */
		onClear?: () => void;
		/** Called with a line whose location is to be opened; without it, nothing opens one. */
		onOpenLocation?: (line: ConsoleLine) => void;
	} = $props();

	const id = $props.id();
	const allLevels: ConsoleLevel[] = ['error', 'warning', 'info', 'log'];
	const levelIcon = {
		error: MingcuteCloseCircleFill,
		warning: MingcuteWarningFill,
		info: MingcuteInformationFill,
		log: MingcuteMessage4Line
	};
	const iconColour: Record<ConsoleLevel, string> = {
		error: 'text-danger',
		warning: 'text-warning',
		info: 'text-info',
		log: 'text-fg-2'
	};
	/** Each level's message: its icon's colour, but for a warning, whose yellow is no text colour. */
	const messageColour: Record<ConsoleLevel, string> = { ...iconColour, warning: 'text-fg' };

	const counts = $derived.by(() => {
		const count: Record<ConsoleLevel, number> = { log: 0, info: 0, warning: 0, error: 0 };
		for (const line of lines) count[line.level]++;
		return count;
	});
	const shown = $derived.by(() => {
		const search = query.trim().toLocaleLowerCase();
		return lines.filter(
			(line) =>
				levels.includes(line.level) &&
				(search === '' ||
					[line.message, line.source, line.location].some((text) =>
						text?.toLocaleLowerCase().includes(search)
					))
		);
	});

	let chosenId = $state<string | null>(null);
	const chosenIndex = $derived(shown.findIndex((line) => line.id === chosenId));
	const chosen = $derived(chosenIndex >= 0 ? shown[chosenIndex] : undefined);

	let panel = $state<HTMLElement>();
	let list = $state<VirtualList<ConsoleLine>>();
	const rowHeight = $derived(Math.max(itemHeight, (panel && touchTargetPixels(panel)) ?? 0));

	/** The height the list keeps above the line shown whole, in pixels: two rows. */
	const keptHeight = $derived(2 * rowHeight);
	/** The least height of the line shown whole: a line of text, its padding and its border, in pixels. */
	const leastDetails = 33;

	function rowId(line: ConsoleLine): string {
		return `${id}-line-${encodeURIComponent(line.id)}`;
	}

	/** The list's element, which scrolls. */
	let view: HTMLElement | undefined;
	/** Whether the list was at its end when last measured: it then stays there. */
	let isAtEnd = true;
	/** Whether the chosen line stays in view: unless it was the last of all, until scrolled out. */
	let isChosenKept = false;
	/** The view's height when last settled: 0 while the panel is hidden. */
	let settledHeight = 0;

	/** Whether `element` is scrolled to its end, within the pixel the browser rounds heights to. */
	function isScrolledToEnd(element: HTMLElement): boolean {
		return element.scrollTop + element.clientHeight >= element.scrollHeight - 1;
	}

	/**
	 * Scrolls the list to where it belongs, once its lines, their height or its own height changed:
	 * at its end if it was there, but never past a chosen line that is kept.
	 */
	function settle() {
		if (lines.length === 0) {
			isAtEnd = true;
			isChosenKept = false;
		}
		if (!view) return;
		settledHeight = view.clientHeight;
		// Hidden, it has no position. Shown again, it is resized, which settles it.
		if (settledHeight === 0) return;
		if (isAtEnd) view.scrollTop = view.scrollHeight;
		if (isChosenKept && chosenIndex >= 0) list?.scrollToIndex(chosenIndex);
		isAtEnd = isScrolledToEnd(view);
	}

	$effect(() => {
		void [shown, rowHeight];
		untrack(settle);
	});

	/** Settles the list as it is resized, and measures where each scroll leaves it. */
	function trackView(element: HTMLElement) {
		view = element;
		const measure = () => {
			// Resized since it was settled: the observer settles it next, from what was true before.
			// Hidden, it has nothing to measure.
			if (element.clientHeight !== settledHeight || settledHeight === 0) return;
			isAtEnd = isScrolledToEnd(element);
			// A view shorter than a row holds none whole, scrolled or not.
			if (chosenIndex < 0 || settledHeight < rowHeight) return;
			const top = chosenIndex * rowHeight - element.scrollTop;
			const isInView = top >= -1 && top + rowHeight <= element.clientHeight + 1;
			isChosenKept = isChosenKept && isInView;
		};
		const observer = new (windowOf(element).ResizeObserver)(settle);
		observer.observe(element);
		element.addEventListener('scroll', measure);
		return () => {
			observer.disconnect();
			element.removeEventListener('scroll', measure);
			view = undefined;
		};
	}

	async function choose(index: number) {
		chosenId = shown[index]?.id ?? null;
		isChosenKept = chosenId !== lines.at(-1)?.id;
		isAtEnd = !isChosenKept;
		// Once the line shows whole under the list, which takes its height from the list.
		await tick();
		settle();
	}

	function open(line: ConsoleLine | undefined) {
		if (line?.location !== undefined) onOpenLocation?.(line);
	}

	/** The index of the row a pointer event happened in, or `null` outside any row. */
	function rowIndexOf(event: MouseEvent): number | null {
		const row = (event.target as Element).closest<HTMLElement>('[data-index]');
		return row ? Number(row.dataset.index) : null;
	}

	function handleKeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		if (event.key === 'Enter') {
			open(chosen);
			return;
		}
		const page = Math.floor(event.currentTarget.clientHeight / rowHeight);
		const next = rowAfterKey(event.key, chosenIndex, shown.length, page);
		if (next === null) return;
		event.preventDefault();
		choose(next);
	}
</script>

<div
	bind:this={panel}
	data-slot="console-panel"
	class={cn('flex min-h-0 flex-col overflow-x-hidden overflow-y-auto text-xs', className)}
>
	<div
		class="flex shrink-0 flex-wrap items-center gap-1 border-b border-border p-1"
		data-slot="console-toolbar"
	>
		<Input
			size="sm"
			bind:value={query}
			type="search"
			aria-label={labels.search}
			placeholder={labels.search}
			class="max-w-60 min-w-0 grow basis-20 text-xs"
		>
			{#snippet start()}
				<MingcuteSearchLine class="size-3.5 shrink-0 text-muted" aria-hidden="true" />
			{/snippet}
		</Input>
		<div class="flex flex-wrap items-center gap-1" data-slot="console-levels">
			{#each allLevels as level (level)}
				{@const Icon = levelIcon[level]}
				<Tooltip content={labels.level(level, counts[level])}>
					{#snippet trigger(props)}
						<Toggle
							{...props}
							size="xs"
							variant="ghost"
							aria-label={labels.level(level, counts[level])}
							pressed={levels.includes(level)}
							onPressedChange={(pressed: boolean) =>
								(levels = pressed
									? allLevels.filter((other) => other === level || levels.includes(other))
									: levels.filter((other) => other !== level))}
							class="gap-1 px-1.5 tabular-nums touch:min-w-touch-target"
							data-slot="console-level"
							data-level={level}
						>
							<Icon class={cn('size-3.5', iconColour[level])} aria-hidden="true" />
							{counts[level]}
						</Toggle>
					{/snippet}
				</Tooltip>
			{/each}
		</div>
		{#if onClear}
			<IconButton
				label={labels.clear}
				size="xs"
				class="ml-auto touch:size-touch-target"
				onclick={onClear}
			>
				<MingcuteDelete2Line aria-hidden="true" />
			</IconButton>
		{/if}
	</div>
	<!-- What the list and the chosen line share. The list keeps half of it, and its two rows, and the
	     chosen line shrinks to what is left; where only a least height sizes the panel, half of it is
	     nothing, and the two rows remain. -->
	<div
		class="flex flex-1 flex-col"
		style:min-height="{chosen ? keptHeight + leastDetails : 0}px"
		data-slot="console-output"
	>
		<div
			class="relative flex-[1_0_50%]"
			style:min-height="{chosen ? keptHeight : 0}px"
			data-slot="console-view"
		>
			<VirtualList
				bind:this={list}
				{@attach trackView}
				items={shown}
				itemHeight={rowHeight}
				key={(line) => line.id}
				keepIndex={chosenIndex}
				role="listbox"
				aria-label={labels.list}
				aria-activedescendant={chosen ? rowId(chosen) : undefined}
				tabindex={0}
				class="absolute inset-0 font-mono"
				onkeydown={handleKeydown}
				onclick={(event: MouseEvent) => {
					const index = rowIndexOf(event);
					if (index !== null) choose(index);
				}}
				ondblclick={(event: MouseEvent) => {
					const index = rowIndexOf(event);
					if (index !== null) open(shown[index]);
				}}
			>
				{#snippet row(line, index)}
					{@const Icon = levelIcon[line.level]}
					<div
						id={rowId(line)}
						role="option"
						aria-selected={line.id === chosenId}
						class={cn(
							'flex h-full cursor-default items-center gap-2 overflow-hidden border-b border-border/50 px-2 select-none',
							line.id === chosenId ? 'bg-hover' : 'hover:bg-hover/50'
						)}
						data-slot="console-line"
						data-level={line.level}
						data-index={index}
					>
						{#if line.level === 'log'}
							<span class="size-3.5 shrink-0" aria-hidden="true"></span>
						{:else}
							<Icon class={cn('size-3.5 shrink-0', iconColour[line.level])} aria-hidden="true" />
						{/if}
						{#if line.time}
							<span class="shrink-0 text-muted tabular-nums">{line.time}</span>
						{/if}
						{#if line.source}
							<span class="w-16 truncate text-muted">{line.source}</span>
						{/if}
						<span class={cn('min-w-24 flex-1 truncate', messageColour[line.level])}>
							{line.message.split('\n', 1)[0]}
						</span>
						{#if line.location}
							<span class="max-w-1/3 shrink-10 truncate text-muted">{line.location}</span>
						{/if}
					</div>
				{/snippet}
			</VirtualList>
			{#if shown.length === 0}
				<p
					class="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center text-muted"
					data-slot="console-empty"
				>
					{lines.length === 0 ? labels.empty : labels.noMatch}
				</p>
			{/if}
		</div>
		{#if chosen}
			<!-- `relative`, so a visually hidden text in it scrolls with it rather than stretching what
		     holds it. -->
			<div
				class="relative grid max-h-40 min-h-0 grid-cols-1 gap-1.5 overflow-auto border-t border-border p-2"
				data-slot="console-details"
			>
				<p
					class={cn(
						'font-mono wrap-anywhere whitespace-pre-wrap select-text',
						messageColour[chosen.level]
					)}
				>
					{chosen.message}
				</p>
				{#if chosen.details}
					<pre
						class="font-mono wrap-anywhere whitespace-pre-wrap text-muted select-text">{chosen.details}</pre>
				{/if}
				{#if chosen.location && onOpenLocation}
					<!-- As high as its text, which wraps: a long location shows whole too. -->
					<Button
						size="xs"
						variant="ghost"
						class="h-auto min-h-control-xs justify-self-start text-start wrap-anywhere whitespace-normal"
						onclick={() => open(chosen)}
					>
						{labels.openLocation(chosen.location)}
					</Button>
				{/if}
			</div>
		{/if}
	</div>
</div>
